import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';

const walk = dir => fs.readdirSync(dir,{withFileTypes:true}).flatMap(entry=>entry.isDirectory()?walk(path.join(dir,entry.name)):[path.join(dir,entry.name)]);
const localAsset = value => /^(?:\.{1,2}\/|\/(?!\/))/.test(value) && /\.(?:m?js|css)(?:[?#]|$)/.test(value);

export function versionedAssetURL(value,version) {
  if(!localAsset(value))return value;
  const [withoutHash,...fragment]=value.split('#');
  const [pathname,...query]=withoutHash.split('?');
  const params=new URLSearchParams(query.join('?'));
  params.set('v',version);
  return pathname+'?'+params.toString()+(fragment.length?'#'+fragment.join('#'):'');
}

// Tokenize only enough JavaScript to locate literal module specifiers. Strings,
// comments and regex literals are not code; template expressions are scanned.
// This keeps prose, rendered HTML and every scientific calculation unchanged.
function tokens(source) {
  const result=[];let i=0;
  const add=(type,start,end)=>result.push({type,start,end,value:source.slice(start,end)});
  function scan(expression=false) {
    let braces=0;
    while(i<source.length) {
      const c=source[i],next=source[i+1];
      if(/\s/.test(c)){i++;continue;}
      if(c==='/'&&next==='/'){i=source.indexOf('\n',i+2);if(i<0)i=source.length;continue;}
      if(c==='/'&&next==='*'){const end=source.indexOf('*/',i+2);if(end<0)throw Error('Unclosed JavaScript comment');i=end+2;continue;}
      if(c==='"'||c==="'") {
        const start=i++,quote=c;while(i<source.length&&source[i]!==quote){if(source[i]==='\\')i++;i++;}
        if(i>=source.length)throw Error('Unclosed JavaScript string');add('string',start,++i);continue;
      }
      if(c==='`') {
        i++;let closed=false;
        while(i<source.length) {
          if(source[i]==='\\'){i+=2;continue;}
          if(source[i]==='`'){i++;closed=true;break;}
          if(source[i]==='$'&&source[i+1]==='{'){i+=2;scan(true);continue;}
          i++;
        }
        if(!closed)throw Error('Unclosed JavaScript template');
        add('literal',i,i);continue;
      }
      if(c==='/') {
        const prior=result.at(-1);
        const startsRegex=!prior||/^(?:return|throw|case|delete|void|typeof|yield|await|in|of)$/.test(prior.value)||prior.type==='punct'&&!/^[\)\]\}]$/.test(prior.value);
        if(startsRegex) {
          const start=i++;let bracket=false,closed=false;
          while(i<source.length) {
            if(source[i]==='\\'){i+=2;continue;}
            if(source[i]==='[')bracket=true;
            else if(source[i]===']')bracket=false;
            else if(source[i]==='/'&&!bracket){i++;closed=true;break;}
            i++;
          }
          if(!closed)throw Error('Unclosed JavaScript regex');while(/[a-z]/i.test(source[i]||'')&&i<source.length)i++;
          add('literal',start,i);continue;
        }
      }
      if(/[A-Za-z_$]/.test(c)){const start=i++;while(/[\w$]/.test(source[i]||'')&&i<source.length)i++;add('identifier',start,i);continue;}
      if(/[0-9]/.test(c)){const start=i++;while(/[\w.]/.test(source[i]||'')&&i<source.length)i++;add('literal',start,i);continue;}
      if(c==='{')braces++;
      if(c==='}'){if(expression&&braces===0){i++;return;}braces--;}
      add('punct',i,++i);
    }
    if(expression)throw Error('Unclosed JavaScript template expression');
  }
  scan();return result;
}

export function moduleSpecifiers(source) {
  const list=tokens(source),found=[];
  for(let i=0;i<list.length;i++) {
    const token=list[i];
    if(token.type!=='identifier'||!['import','export'].includes(token.value)||list[i-1]?.value==='.')continue;
    let spec;
    if(token.value==='import'&&list[i+1]?.value==='(') {
      spec=list[i+2];
      if(spec?.type!=='string'||![')',','].includes(list[i+3]?.value))throw Error('Build requires literal dynamic import specifiers');
    } else if(token.value==='import'&&list[i+1]?.type==='string')spec=list[i+1];
    else if(token.value==='import'&&list[i+1]?.value!=='.'||token.value==='export'&&['{','*'].includes(list[i+1]?.value)) {
      for(let j=i+1;j<list.length&&list[j].value!==';';j++) {
        if(list[j].value==='from'&&list[j+1]?.type==='string'){spec=list[j+1];break;}
        if(j>i+1&&['import','export'].includes(list[j].value))break;
      }
    }
    if(spec) {
      const value=spec.value.slice(1,-1);
      if(value.includes('\\'))throw Error('Build requires unescaped module specifiers');
      if(!found.some(item=>item.start===spec.start+1))found.push({start:spec.start+1,end:spec.end-1,value});
    }
  }
  return found;
}

export function rewriteModuleImports(source,version) {
  let output=source;
  for(const item of moduleSpecifiers(source).reverse()) {
    if(/^(?:\.{1,2}\/|\/(?!\/))/.test(item.value)&&!localAsset(item.value))throw Error('Unsupported local module asset: '+item.value);
    output=output.slice(0,item.start)+versionedAssetURL(item.value,version)+output.slice(item.end);
  }
  return output;
}

export function createAssetVersioning(root) {
  // Include markup and content inputs: a changed HTML/controller contract must
  // receive a new module identity even if its entry file itself is unchanged.
  const files=[path.join(root,'build.mjs'),...['modules','content','assets'].flatMap(dir=>walk(path.join(root,dir)))].filter(file=>/\.(?:m?js|css|json)$/.test(file)).map(file=>({file,relative:path.relative(root,file).replaceAll('\\','/')}));
  const hash=createHash('sha256');
  for(const {file,relative} of files.sort((a,b)=>a.relative<b.relative?-1:a.relative>b.relative?1:0))hash.update(relative).update('\0').update(fs.readFileSync(file,'utf8').replaceAll('\r\n','\n')).update('\0');
  const version=hash.digest('hex').slice(0,20);
  return {
    version,
    assetURL:value=>versionedAssetURL(value,version),
    writeJavaScriptAssets(out) {
      for(const file of walk(path.join(root,'assets')).filter(file=>/\.m?js$/.test(file))) {
        const source=fs.readFileSync(file,'utf8');
        const rewritten=rewriteModuleImports(source,version);
        for(const item of moduleSpecifiers(rewritten).filter(item=>localAsset(item.value))) {
          const pathname=item.value.split(/[?#]/)[0];
          const target=pathname.startsWith('/')?path.join(root,pathname):path.resolve(path.dirname(file),pathname);
          if(!fs.existsSync(target))throw Error('Missing module dependency: '+path.relative(root,file)+' → '+item.value);
        }
        fs.writeFileSync(path.join(out,path.relative(root,file)),rewritten);
      }
    }
  };
}
