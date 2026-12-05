import {initializeDemoOnce,releasePendingControls} from './demo-readiness.js?v=8bb06d343a7db5a3cb3f';

const storyCopy={
 telegrapher:[['Read the source','Three pieces of information determine who qualifies. Keep their colors in view as the wording changes.'],['Identify the claims','The action, deadline, and qualifying condition each carry part of the meaning.'],['Change the representation','The words become a compact fact line. The relation between the facts stays explicit.'],['Check against the source','A shorter representation is useful when the relevant distinctions still survive. Try dropping the condition below.']],
 skillfed:[['Start with the capability','One public request needs workspace setup, caching, and bundling. Follow its three recorded matches.'],['Match workspace setup','Workspace setup points to a pnpm skill for package-directory patterns and local package links.'],['Compare a different capability','Bundling points to tsdown, with guidance for library entries, output formats, and declarations.'],['Read the instructions','Caching points to Turborepo. Read its guidance for consulting the installed version’s documentation.']]
};
const relationCopy=[['Read the two links','The source describes two parent relationships. Together, they answer a question about a grandparent.'],['Identify what must survive','The identities and the direction of each relationship both matter. A list of names alone would lose that structure.'],['Change the representation','parent_of(child) = parent makes the direction explicit. Each endpoint stays attached to its role.'],['Choose the question','Dropping the second endpoint affects the grandparent question but leaves the first parent relation intact. Compare the two questions below.']];
export const telegramExamples={
 refund:{source:['Refunds are available',' within 30 days',', only for unopened items.'],target:['Refund:',' ≤30 days;',' unopened only.'],labels:['Action','Deadline','Condition'],toggle:'Try dropping the condition',questions:{
  dependent:{label:'Qualification',question:'Does an opened item qualify after 20 days?',answer:'No',kept:'Compact answer: No. The unopened-item condition remains explicit.',lost:'Compact answer: Not specified. The deadline alone cannot decide whether an opened item qualifies.'},
  retained:{label:'Deadline',question:'What is the refund deadline?',answer:'Within 30 days',kept:'Compact answer: Within 30 days. The deadline is explicit.',lost:'Compact answer: Within 30 days. The deadline survives even though the qualifying condition is missing.'}
 }},
 relation:{source:['Orion’s parent is Vega.',' Vega’s parent',' is Lyra.'],target:['parent_of(Orion) = Vega;',' parent_of(Vega) =',' Lyra.'],labels:['First relation','Second relation','Its endpoint'],toggle:'Try dropping the endpoint',questions:{
  dependent:{label:'Grandparent',question:'Who is Orion’s grandparent?',answer:'Lyra',kept:'Compact answer: Lyra. Both parent links remain explicit.',lost:'Compact answer: Not specified. The second parent link has lost its endpoint.'},
  retained:{label:'Parent',question:'Who is Orion’s parent?',answer:'Vega',kept:'Compact answer: Vega. The first parent relation supplies the answer.',lost:'Compact answer: Vega. The first relation survives even though the second endpoint is missing.'}
 }}
};
export const skillfedExampleRequest='Set up a pnpm workspace monorepo with Turbo remote caching and a fast bundler.';
export const skillfedMatches={
 turbo:{name:'turborepo',publisher:'vercel',repo:'vercel/turborepo',path:'vercel/turborepo/turborepo',part:'caching',clause:'Turbo remote caching',why:'This recorded match supplies instructions for Turborepo workflows and caching.',document:'skills/turborepo/SKILL.md',documentUrl:'https://github.com/vercel/turborepo/blob/main/skills/turborepo/SKILL.md',license:'MIT',payload:['Read the docs bundled with the installed Turbo version.','Consult the relevant task and cache guidance before changing configuration.']},
 tsdown:{name:'tsdown',publisher:'rolldown',repo:'rolldown/tsdown',path:'rolldown/tsdown/tsdown',part:'bundler',clause:'a fast bundler',why:'This recorded match supplies instructions for configuring a TypeScript library build.',document:'skills/tsdown/SKILL.md',documentUrl:'https://github.com/rolldown/tsdown/blob/main/skills/tsdown/SKILL.md',license:'MIT',payload:['Set the library entry in tsdown.config.ts, such as src/index.ts.','Choose ESM and CommonJS outputs, and enable type declarations with dts: true.']},
 pnpm:{name:'Pnpm Workspace',publisher:'oakoss',repo:'oakoss/agent-skills',path:'oakoss/agent-skills/pnpm-workspace',part:'workspace',clause:'a pnpm workspace monorepo',why:'This recorded match supplies instructions for organizing and linking workspace packages.',document:'skills/pnpm-workspace/SKILL.md',documentUrl:'https://github.com/oakoss/agent-skills/blob/main/skills/pnpm-workspace/SKILL.md',license:'MIT',payload:['Declare package-directory patterns in pnpm-workspace.yaml.','Use workspace:* when a dependency should resolve to a local workspace package.']}
};
export function skillfedStepState(step=0){
 if(!Number.isInteger(step)||step<0||step>3)throw new RangeError('Choose one of the four recorded steps');
 return {match:['turbo','pnpm','tsdown','turbo'][step],highlight:step>0,showPayload:step===3};
}
export function storyDelayMs(caption){
 const words=String(caption).trim().split(/\s+/).filter(Boolean).length;
 return Math.min(10000,Math.max(6500,1200+words*220));
}
export function telegramAnswerState(example='refund',omit=false,query='dependent'){
 const e=telegramExamples[example],q=e?.questions[query];
 if(!q)throw new RangeError('Choose a known example and question');
 const unsupported=omit&&query==='dependent';
 return {question:q.question,source:q.answer,compact:unsupported?'Not specified':q.answer,announcement:omit?q.lost:q.kept,unsupported};
}
export function storyRevealTarget(rect,viewportHeight,scrollTop=0){
 const top=96,bottom=viewportHeight-24,available=bottom-top;
 if(rect.width<=0||rect.height<=0||available<=0)return null;
 const needsReveal=rect.height<=available?rect.top<top||rect.bottom>bottom:Math.abs(rect.top-top)>1;
 return needsReveal?Math.max(0,scrollTop+rect.top-top):null;
}

function initializeInitiative(root){
  const kind=root.dataset.initiativeDemo,copy=storyCopy[kind];
  if(!copy)throw new Error('Unknown initiative demo.');
  let step=0,timer=null,pendingTimer=null,pendingPlay=false,example='refund',query='dependent',selectedMatch='turbo',manualMatch=false;
  const play=root.querySelector('[data-story-play]'),progress=root.querySelector('[data-story-progress]');
  const phoneToolbar=root.querySelector('[data-telegram-toolbar]'),phonePlay=root.querySelector('[data-telegram-toolbar-play]');
  const visual=root.querySelector('[data-story-visual]')||root.querySelector(kind==='telegrapher'?'.telegram-workbench':'.skillfed-pipeline');
  const activeResult=kind==='skillfed'?(root.querySelector('[data-match-name]')||visual):visual;
  const playText=kind==='telegrapher'?'Play the rewrite':'Play the search path';
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
  const activeCopy=()=>kind==='telegrapher'&&example==='relation'?relationCopy:copy;
  function syncPhoneToolbar(){
   if(!phoneToolbar)return;
   const playing=root.classList.contains('is-playing'),last=step===copy.length-1;
   root.querySelector('[data-telegram-toolbar-label]').textContent=activeCopy()[step][0];
   root.querySelector('[data-telegram-toolbar-progress]').textContent=`Step ${step+1} of ${copy.length}`;
   phonePlay.textContent=reduced.matches?(last?'Replay':'Next step'):(playing?'Pause':last?'Replay':'Resume');
   phonePlay.setAttribute('aria-pressed',String(playing));
   phonePlay.setAttribute('aria-label',reduced.matches?(last?'Replay from the beginning; automatic playback is disabled for reduced motion':'Advance one rewrite step; automatic playback is disabled for reduced motion'):(playing?'Pause the rewrite':last?'Replay the rewrite from the beginning':'Resume the rewrite'));
  }
  function showPhoneToolbar(){if(phoneToolbar){phoneToolbar.hidden=false;root.classList.add('has-telegram-playback');syncPhoneToolbar();}}
  function hidePhoneToolbar(){if(phoneToolbar){phoneToolbar.hidden=true;root.classList.remove('has-telegram-playback');}}
  function pause(){
   clearTimeout(timer);clearTimeout(pendingTimer);timer=null;pendingTimer=null;pendingPlay=false;
   play.textContent=reduced.matches?(kind==='skillfed'?'Step':'Advance one step'):(kind==='skillfed'?'Play':playText);
   play.setAttribute('aria-label',reduced.matches?'Advance one step; automatic playback is disabled for reduced motion':playText+', with time to read each caption');
   play.setAttribute('aria-pressed','false');root.classList.remove('is-playing');
   syncPhoneToolbar();
  }
  function render(){
   const current=kind==='skillfed'&&manualMatch?['Inspect the selected skill',`${skillfedMatches[selectedMatch].name} addresses ${skillfedMatches[selectedMatch].clause}. Read its source-linked guidance below.`]:activeCopy()[step];root.dataset.storyStep=step;
   root.querySelector('[data-story-label]').textContent=current[0];root.querySelector('[data-story-caption]').textContent=current[1];
   progress.textContent=`Step ${step+1} of ${copy.length}`;
   root.querySelectorAll('[data-pipeline-node]').forEach((node,i)=>{node.classList.toggle('is-current',i===step);node.classList.toggle('is-done',i<step);});
   if(kind==='skillfed'){
    const state=skillfedStepState(step);
    showMatch(manualMatch?selectedMatch:state.match,{highlight:state.highlight,showPayload:state.showPayload,fullRequest:step===0});
   }
   syncPhoneToolbar();
  }
  function restart(){
   step=0;query='dependent';manualMatch=false;selectedMatch='turbo';
   if(kind==='telegrapher'){root.querySelector('[data-telegram-omit]').checked=false;updateTelegram();}
   else showTool('skills');
  }
  function next(){manualMatch=false;if(step===copy.length-1)restart();else step++;render();}
  function sceneVisible(){
   if(!activeResult||document.hidden)return false;
   const rect=activeResult.getBoundingClientRect(),bottom=window.innerHeight-24;
   const visible=Math.max(0,Math.min(rect.bottom,bottom)-Math.max(rect.top,96));
   return rect.width>0&&rect.height>0&&rect.right>0&&rect.left<window.innerWidth&&visible>=Math.min(rect.height,bottom-96)*.15;
  }
  function revealScene(){
   if(!visual)return;
   const top=storyRevealTarget(visual.getBoundingClientRect(),window.innerHeight,window.scrollY);
   if(top!==null)window.scrollTo({top,behavior:reduced.matches?'instant':'smooth'});
  }
  function schedule(){
   timer=setTimeout(()=>{
    timer=null;if(!sceneVisible()){pause();return;}
    next();if(step===copy.length-1)pause();else schedule();
   },storyDelayMs(activeCopy()[step][1]));
  }
  function beginVisiblePlayback(){
   if(!pendingPlay||!sceneVisible())return;
   clearTimeout(pendingTimer);pendingTimer=null;pendingPlay=false;schedule();
  }
  function start(){
   if(timer!==null||pendingPlay){pause();return;}
   if(document.hidden){pause();return;}
   showPhoneToolbar();
   if(reduced.matches){pause();revealScene();next();return;}
   if(step===copy.length-1)restart();render();
   pendingPlay=true;play.textContent='Pause';play.setAttribute('aria-label','Pause the walkthrough');play.setAttribute('aria-pressed','true');root.classList.add('is-playing');
   syncPhoneToolbar();
   revealScene();beginVisiblePlayback();
   if(pendingPlay)pendingTimer=setTimeout(()=>{if(sceneVisible())beginVisiblePlayback();else pause();},1200);
  }
  play.addEventListener('click',start);
  phonePlay?.addEventListener('click',start);
  root.querySelector('[data-story-next]').addEventListener('click',()=>{pause();revealScene();next();});
  root.querySelector('[data-story-reset]').addEventListener('click',()=>{
   pause();hidePhoneToolbar();restart();render();
  });
  document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();});
  window.addEventListener('pagehide',pause);
  if(activeResult&&'IntersectionObserver'in window){
   const observer=new IntersectionObserver(entries=>{
    const entry=entries.find(e=>e.target===activeResult);if(!entry)return;
    if(pendingPlay){if(entry.isIntersecting&&sceneVisible())beginVisiblePlayback();}
    else if(!entry.isIntersecting||!sceneVisible())pause();
   },{rootMargin:'-96px 0px -24px 0px',threshold:[0,.15]});
   observer.observe(activeResult);
  }else{
   window.addEventListener('scroll',()=>{if(pendingPlay)beginVisiblePlayback();else if(timer!==null&&!sceneVisible())pause();},{passive:true});
  }
  reduced.addEventListener('change',()=>{pause();root.classList.toggle('reduce-motion',reduced.matches);});
  root.classList.toggle('reduce-motion',reduced.matches);
  root.addEventListener('click',event=>{if(event.target.closest('a'))pause();});
  function updateTelegram(){
   const e=telegramExamples[example],omit=root.querySelector('[data-telegram-omit]').checked,result=telegramAnswerState(example,omit,query);
   root.dataset.telegramExample=example;
   root.classList.toggle('condition-omitted',omit);
   root.classList.toggle('answer-unsupported',result.unsupported);
   root.querySelectorAll('[data-fact]').forEach((n,i)=>n.textContent=e.source[i]);
   root.querySelectorAll('[data-target-fact]').forEach((n,i)=>{n.textContent=i===2&&omit?(example==='refund'?'':' …'):e.target[i];});
   root.querySelectorAll('.fact-legend span').forEach((n,i)=>n.textContent=e.labels[i]);
   root.querySelectorAll('.telegram-facts span').forEach((n,i)=>n.textContent=i===2&&omit?'Missing':e.labels[i]);
   root.querySelector('[data-telegram-question]').textContent=result.question;
   root.querySelector('[data-telegram-source-answer]').textContent=result.source;
   root.querySelector('[data-telegram-target-answer]').textContent=result.compact;
   root.querySelector('[data-telegram-toggle-label]').textContent=e.toggle;
   root.querySelector('[data-telegram-notation]').hidden=example!=='relation';
   root.querySelectorAll('[data-telegram-query]').forEach(button=>{button.textContent=e.questions[button.dataset.telegramQuery].label;button.setAttribute('aria-pressed',String(button.dataset.telegramQuery===query));});
   const announcement=root.querySelector('[data-telegram-result]');
   if(announcement.textContent!==result.announcement)announcement.textContent=result.announcement;
  }
  root.querySelector('[data-telegram-omit]')?.addEventListener('change',()=>{pause();step=3;render();updateTelegram();});
  root.querySelectorAll('[data-telegram-example]').forEach(button=>button.addEventListener('click',()=>{pause();hidePhoneToolbar();example=button.dataset.telegramExample;query='dependent';step=0;root.querySelector('[data-telegram-omit]').checked=false;root.querySelectorAll('[data-telegram-example]').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));updateTelegram();render();}));
  root.querySelectorAll('[data-telegram-query]').forEach(button=>button.addEventListener('click',()=>{pause();query=button.dataset.telegramQuery;step=3;updateTelegram();render();}));
  const descriptions={skills:'Find reusable instructions for a task, then inspect the originating repository.',packages:'Find software packages for a capability, then inspect their documentation and releases.',research:'Find research relevant to the task, then read the paper and its evidence.'};
  function showMatch(key,{highlight=true,showPayload=step===3,fullRequest=false}={}){
   const m=skillfedMatches[key];selectedMatch=key;
   root.dataset.skillfedMatch=key;
   root.querySelectorAll('[data-skillfed-match]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.skillfedMatch===key)));
   root.querySelector('[data-match-request-label]').textContent=fullRequest?'Public example request':'Matched part of the request';
   root.querySelector('[data-match-request]').textContent=fullRequest?skillfedExampleRequest:m.clause;
   root.querySelector('[data-match-name]').textContent=m.name;root.querySelector('[data-match-publisher]').textContent=m.publisher;
   const license=root.querySelector('[data-match-license]');license.textContent=m.license;license.setAttribute('aria-label',m.license+' license');
   const source=root.querySelector('[data-match-source]');source.textContent='Repository';source.href='https://github.com/'+m.repo;source.setAttribute('aria-label','Open '+m.repo+' repository');
   const entry=root.querySelector('[data-match-entry]');entry.href='https://skillfed.io/'+m.path;entry.setAttribute('aria-label','Read the '+m.name+' catalogue entry');
   const documentLink=root.querySelector('[data-match-document]');documentLink.href=m.documentUrl;documentLink.setAttribute('title',m.document);documentLink.setAttribute('aria-label','Read '+m.name+' SKILL.md from '+m.publisher);
   root.querySelector('[data-match-payload]').hidden=!showPayload;
   root.querySelectorAll('[data-match-instruction]').forEach((n,i)=>n.textContent=m.payload[i]);
   root.querySelectorAll('[data-wish-part]').forEach(n=>n.classList.toggle('is-matched',highlight&&n.dataset.wishPart===m.part));
  }
  function showTool(key){
   root.querySelectorAll('[data-skillfed-tool]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.skillfedTool===key)));
   root.querySelector('[data-skillfed-method]').textContent='find_'+key;root.querySelector('[data-skillfed-description]').textContent=descriptions[key];
  }
  root.querySelectorAll('[data-skillfed-match]').forEach(button=>button.addEventListener('click',()=>{pause();selectedMatch=button.dataset.skillfedMatch;manualMatch=true;step=3;render();}));
  root.querySelectorAll('[data-skillfed-tool]').forEach(button=>button.addEventListener('click',()=>{pause();showTool(button.dataset.skillfedTool);}));
  if(kind==='telegrapher'){
   if(root.querySelector('[data-telegram-omit]').checked)step=3;
   updateTelegram();
  }else showTool('skills');
  render();pause();
  releasePendingControls(root);
  root.dataset.initiativeReady='true';
}

export function initializeInitiatives(scope=document){
 const roots=[...scope.querySelectorAll('[data-initiative-demo]')];
 if(scope.matches?.('[data-initiative-demo]'))roots.unshift(scope);
 return Promise.all(roots.map(root=>initializeDemoOnce(root,{readyKey:'initiativeReady',initialize:()=>initializeInitiative(root)})));
}
