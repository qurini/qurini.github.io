import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { isDeepStrictEqual } from 'node:util';
import { createHash } from 'node:crypto';
import { projectHref, hasLocalProject } from './modules/project-destinations.mjs';
import { createAssetVersioning, moduleSpecifiers } from './modules/asset-versioning.mjs';

// Validate the exported site, independently of the generator. No network calls.
// These counts describe the reviewed catalogue; update them when adding work.
const expected = { publications: 26, publishedOrAccepted: 3, localPapers: 5, localProjects: 7, forwardedProjects: 21, initiatives: 2 };
const root = path.dirname(fileURLToPath(import.meta.url));
const dist = path.join(root, 'dist');
const errors = [];
let checks = 0;
const check = (condition, message) => { checks++; if (!condition) errors.push(message); };
const label = file => path.relative(dist, file).replaceAll('\\', '/');
const decode = s => String(s).replace(/&(#x[0-9a-f]+|#\d+|amp|quot|apos|lt|gt);/gi, (_, value) => {
  if (value[0] === '#') return String.fromCodePoint(value[1].toLowerCase() === 'x' ? parseInt(value.slice(2), 16) : Number(value.slice(1)));
  return ({ amp: '&', quot: '"', apos: "'", lt: '<', gt: '>' })[value.toLowerCase()];
});
const readJSON = name => JSON.parse(fs.readFileSync(path.join(root, name), 'utf8'));
const walk = dir => fs.readdirSync(dir, { withFileTypes: true }).flatMap(entry => entry.isDirectory() ? walk(path.join(dir, entry.name)) : [path.join(dir, entry.name)]);
const nonempty = value => typeof value === 'string' && value.trim().length > 0;
const unique = (values, message) => check(new Set(values).size === values.length, message);

// Small quote-aware tokenizer for static HTML/SVG. Raw script/style bodies and
// comments are skipped, so escaped citations and JS strings are not HTML tags.
function tags(text) {
  const result = [];
  const token = /<!--[\s\S]*?-->|<![^>]*>|<\/?[A-Za-z][A-Za-z0-9:-]*(?:[^>"']|"[^"]*"|'[^']*')*>/g;
  let match;
  while ((match = token.exec(text))) {
    if (/^<\//.test(match[0]) || /^<!/.test(match[0])) continue;
    const name = /^<([\w:-]+)/.exec(match[0])[1].toLowerCase();
    const attrs = {};
    const body = match[0].slice(name.length + 1, -1);
    const attribute = /([^\s=/>]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g;
    let a;
    while ((a = attribute.exec(body))) attrs[a[1].toLowerCase()] = decode(a[2] ?? a[3] ?? a[4] ?? '');
    result.push({ name, attrs, offset: match.index });
    if (name === 'script' || name === 'style') {
      const end = new RegExp(`</${name}\\s*>`, 'gi');
      end.lastIndex = token.lastIndex;
      const closing = end.exec(text);
      if (closing) token.lastIndex = end.lastIndex;
    }
  }
  return result;
}

function publicURL(value, context) {
  try {
    const url = new URL(value);
    check(url.protocol === 'https:' || url.protocol === 'http:', `${context}: not an HTTP(S) URL`);
    check(!url.username && !url.password, `${context}: URL contains credentials`);
    check(!/^(localhost|127\.|0\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|\[::1\])/.test(url.hostname) && !/\.(local|internal)$/.test(url.hostname), `${context}: private/local URL`);
    return url;
  } catch { check(false, `${context}: malformed URL`); return null; }
}

// Read the actual PNG container, rather than trusting its filename or manifest.
function pngInfo(file, context) {
  check(fs.existsSync(file), `${context}: missing PNG`);
  if (!fs.existsSync(file)) return null;
  const bytes = fs.readFileSync(file);
  const signature = Buffer.from([137,80,78,71,13,10,26,10]);
  check(bytes.length >= 33 && bytes.subarray(0,8).equals(signature), `${context}: invalid PNG signature`);
  if (bytes.length < 33 || !bytes.subarray(0,8).equals(signature)) return null;
  check(bytes.readUInt32BE(8) === 13 && bytes.toString('ascii',12,16) === 'IHDR', `${context}: missing PNG image header`);
  const width=bytes.readUInt32BE(16),height=bytes.readUInt32BE(20);
  let offset=8,headers=0,dataBytes=0,ended=false;
  while(offset+12<=bytes.length){
    const length=bytes.readUInt32BE(offset),type=bytes.toString('ascii',offset+4,offset+8),end=offset+length+12;
    if(end>bytes.length){check(false,`${context}: truncated PNG chunk`);break;}
    if(type==='IHDR')headers++;
    if(type==='IDAT')dataBytes+=length;
    if(type==='IEND'){ended=true;check(length===0&&end===bytes.length,`${context}: invalid PNG ending`);break;}
    offset=end;
  }
  check(headers===1&&dataBytes>0&&ended,`${context}: incomplete PNG image data`);
  return {bytes,width,height,sha256:createHash('sha256').update(bytes).digest('hex')};
}

function checkSocialAssets(profile,papers,initiatives){
  const manifest=readJSON('assets/social/manifest.json');
  const expectedCards=new Map([
    ['home',{title:profile.name,status:''}],
    ...papers.map(p=>[p.slug,{title:p.title,status:p.status+(p.venue?` · ${p.venue}`:'')}]),
    ...initiatives.map(p=>[p.slug,{title:p.name,status:''}])
  ]);
  const cards=manifest.cards||{};
  check(isDeepStrictEqual(Object.keys(cards).sort(),[...expectedCards.keys()].sort()),'Social cards: missing or unrecognized page card');
  check(isDeepStrictEqual(manifest.dimensions,[1200,630]),'Social cards: declared dimensions differ from 1200×630');
  const sourceFiles=fs.readdirSync(path.join(root,'assets/social')).filter(f=>f.endsWith('.png')).sort();
  check(isDeepStrictEqual(sourceFiles,[...expectedCards.keys()].map(k=>k+'.png').sort()),'Social cards: source PNG inventory contains missing or orphan images');
  const exportedFiles=fs.readdirSync(path.join(dist,'assets/social')).filter(f=>f.endsWith('.png')).sort();
  check(isDeepStrictEqual(exportedFiles,sourceFiles),'Social cards: exported PNG inventory is incomplete or contains unlisted images');
  check(isDeepStrictEqual(readJSON('dist/assets/social/manifest.json'),manifest),'Social cards: exported manifest is stale');
  const actual=new Map();let total=0;
  for(const [slug,expectedCard]of expectedCards){
    const card=cards[slug];if(!card)continue;
    const context=`Social card ${slug}`;
    check(card.title===expectedCard.title,`${context}: title differs from public catalogue`);
    check(card.status===expectedCard.status,`${context}: status or venue differs from public catalogue`);
    check(card.file===`assets/social/${slug}.png`,`${context}: destination does not match page identity`);
    check(Array.isArray(card.titleLines)&&card.titleLines.join(' ').replace(/\s+/g,' ').trim()===expectedCard.title.replace(/\s+/g,' ').trim(),`${context}: laid-out title omits or changes words`);
    check(Number.isFinite(card.titleFontSize)&&card.titleFontSize>=40,`${context}: declared title text is too small for sharing`);
    check(nonempty(card.alt)&&card.alt.includes(expectedCard.title),`${context}: missing title in alternative text`);
    const png=pngInfo(path.join(root,'assets/social',slug+'.png'),context);
    if(!png)continue;
    check(png.width===1200&&png.height===630,`${context}: actual PNG must be 1200×630`);
    check(card.width===png.width&&card.height===png.height,`${context}: manifest dimensions do not match image`);
    check(card.bytes===png.bytes.length,`${context}: manifest byte count does not match image`);
    check(card.sha256===png.sha256,`${context}: image checksum differs from approved manifest`);
    check(png.bytes.length<=512*1024,`${context}: image exceeds 512 KiB`);
    const exported=path.join(dist,'assets/social',slug+'.png');
    check(fs.existsSync(exported),`${context}: absent from exported site`);
    if(fs.existsSync(exported))check(png.bytes.equals(fs.readFileSync(exported)),`${context}: exported image is stale`);
    total+=png.bytes.length;actual.set(slug,{...card,...png});
  }
  check(total<4*1024*1024,'Social cards: combined image size exceeds the 4 MiB delivery budget');
  return {cards:actual,total};
}

function checkResearchReleases(papers, origin) {
  const releases=readJSON('research-artifacts/releases.json');
  unique(releases.map(r=>r.slug),'Research releases: duplicate slug');
  const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
  for(const release of releases){
    const context=`Research release ${release.slug}`;
    check(/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(release.slug),`${context}: unsafe slug`);
    const dir=path.join(root,'research-artifacts',release.slug);
    const manifestBytes=fs.readFileSync(path.join(dir,'MANIFEST.json'));
    check(digest(manifestBytes)===release.manifest_sha256,`${context}: manifest differs from release index`);
    const manifest=JSON.parse(manifestBytes);
    const names=manifest.files.map(f=>f.path);
    unique(names,`${context}: duplicate manifest path`);
    check(isDeepStrictEqual(walk(dir).map(f=>path.relative(dir,f).replaceAll('\\','/')).sort(),[...names,'MANIFEST.json'].sort()),`${context}: missing or unlisted source files`);
    let total=manifestBytes.length;
    for(const entry of manifest.files){
      const safe=nonempty(entry.path)&&!entry.path.includes('\\')&&!entry.path.startsWith('/')&&!entry.path.split('/').includes('..');
      check(safe,`${context}: unsafe manifest path`);if(!safe)continue;
      const bytes=fs.readFileSync(path.join(dir,entry.path));total+=bytes.length;
      check(bytes.length===entry.bytes&&digest(bytes)===entry.sha256,`${context}: ${entry.path} differs from manifest`);
    }
    check(names.length+1===release.files&&total===release.source_bytes,`${context}: source inventory differs from release index`);
    check(release.archive===`/assets/artifacts/${release.slug}.zip`,`${context}: archive path differs from paper identity`);
    for(const base of [root,dist]){
      const bytes=fs.readFileSync(path.join(base,release.archive.slice(1)));
      check(bytes.length===release.archive_bytes&&digest(bytes)===release.archive_sha256,`${context}: ZIP differs from verified release`);
    }
    const paper=papers.find(p=>p.slug===release.slug);
    check(paper?.title===release.title,`${context}: paper identity mismatch`);
    check(paper?.code===`https://github.com/qurini/qurini.github.io/tree/main/research-artifacts/${release.slug}`,`${context}: missing source link`);
    check(paper?.artifacts?.some(a=>a.url===origin+release.archive),`${context}: missing download link`);
  }
  return releases.length;
}

function run() {
  const assetVersion=createAssetVersioning(root).version;
  const profile = readJSON('content/profile.json');
  const papers = readJSON('content/publications.json');
  const initiatives = readJSON('content/initiatives.json');
  const patents = readJSON('content/patents.json');
  check(Array.isArray(papers) && papers.length === expected.publications, `Catalogue: expected ${expected.publications} publications`);
  unique(papers.map(p => p.slug), 'Catalogue: duplicate publication slug');
  check(papers.filter(p => ['Published', 'Accepted'].includes(p.status)).length === expected.publishedOrAccepted, `Catalogue: expected ${expected.publishedOrAccepted} published/accepted works`);
  const localPapers = papers.filter(hasLocalProject), officialPapers = papers.filter(p=>!hasLocalProject(p));
  check(localPapers.length === expected.localPapers, `Catalogue: expected ${expected.localPapers} papers without an existing project page`);
  check(officialPapers.length === expected.forwardedProjects, `Catalogue: expected ${expected.forwardedProjects} official project destinations`);
  check(localPapers.length + initiatives.length === expected.localProjects, `Catalogue: expected ${expected.localProjects} local project pages`);
  check(initiatives.length === expected.initiatives, 'Initiatives: catalogue count mismatch');
  unique([...papers,...initiatives].map(p=>p.slug), 'Project routes: duplicate slug');
  for(const item of initiatives){
    for(const field of ['name','kind','question','summary','role'])check(nonempty(item[field]),`Initiative ${item.slug}: missing ${field}`);
    for(const url of [item.url,item.roleSource,...item.sources])publicURL(url,`Initiative ${item.slug}`);
  }
  for (const p of papers) {
    const context = `Publication ${p.slug}`;
    check(/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(p.slug), `${context}: unsafe slug`);
    for (const key of ['title', 'summary', 'bibtex']) check(nonempty(p[key]), `${context}: missing ${key}`);
    check(Number.isInteger(p.year) && p.year >= 1900 && p.year <= new Date().getFullYear() + 1, `${context}: invalid year`);
    check(['Published', 'Accepted', 'Pending review', 'Preprint', 'Workshop poster'].includes(p.status), `${context}: unknown publication status`);
    check(Array.isArray(p.authors) && p.authors.length > 0 && p.authors.every(nonempty), `${context}: missing author list`);
    unique(p.authors, `${context}: duplicate author`);
    check(['language', 'agents', 'spatial', 'systems'].includes(p.topic), `${context}: unknown filter topic`);
    for (const field of ['paper', 'pdf', 'project', 'code', 'dataset']) if (p[field]) publicURL(p[field], `${context} ${field}`);
    if(p.artifacts!==undefined){
      check(Array.isArray(p.artifacts),`${context}: artifact list must be an array`);
      if(Array.isArray(p.artifacts)){
        unique([p.code,p.dataset,...p.artifacts.map(a=>a.url)].filter(Boolean),`${context}: duplicate artifact destination`);
        for(const artifact of p.artifacts){
          check(nonempty(artifact.label)&&nonempty(artifact.description),`${context}: artifact needs a label and a description of its contents`);
          publicURL(artifact.url,`${context} artifact ${artifact.label}`);
        }
      }
    }
    check(nonempty(p.paper) || nonempty(p.project), `${context}: missing public paper or project destination`);
    check(Array.isArray(p.sources) && p.sources.length > 0, `${context}: missing public provenance`);
    for (const url of p.sources || []) publicURL(url, `${context} source`);
    if (['Published', 'Accepted'].includes(p.status)) check(nonempty(p.venue), `${context}: published/accepted without venue`);
  }
  check(nonempty(profile.name) && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(profile.email), 'Profile: name or email missing/invalid');
  publicURL(profile.linkedin, 'Profile LinkedIn'); publicURL(profile.scholar, 'Profile Scholar');
  const site=publicURL(profile.siteUrl,'Profile site URL');
  const social=checkSocialAssets(profile,papers,initiatives);
  const researchReleases=checkResearchReleases(papers,profile.siteUrl);
  const enrichmentSources=['language','spatial','systems'].map(group=>readJSON(`content/enrichments-${group}.json`));
  const enrichments=Object.assign({},...enrichmentSources),paperSlugs=new Set(papers.map(p=>p.slug));
  for(const p of papers){
    const related=enrichments[p.slug]?.related;
    check(Array.isArray(related)&&related.length>0&&related.length<=3,`${p.slug}: expected one to three curated related papers`);
    if(Array.isArray(related)){
      unique(related,`${p.slug}: duplicate related destination`);
      for(const slug of related)check(slug!==p.slug&&paperSlugs.has(slug),`${p.slug}: related destination ${slug} is missing or self-referential`);
    }
    if(p.relatedVersion)check(p.relatedVersion.slug!==p.slug&&paperSlugs.has(p.relatedVersion.slug),`${p.slug}: invalid related-version destination`);
  }

  const groups = patents.groups;
  unique(groups.map(g => g.id), 'Patents: duplicate group ID');
  const grants = groups.flatMap(g => g.grants);
  const applications = groups.flatMap(g => g.applications);
  unique([...grants, ...applications].map(d => d.id), 'Patents: duplicate document ID');
  unique(grants.map(d => d.id.replace(/B\d$/, '')), 'Patents: duplicate grant number under different kind codes');
  check(grants.length === patents.counts.granted_us_patents, 'Patents: grant total disagrees with records');
  check(applications.length === patents.counts.published_us_application_documents, 'Patents: application total disagrees with records');
  check(groups.length === patents.counts.display_title_groups, 'Patents: title-group total disagrees with records');
  for (const g of groups) {
    check(nonempty(g.title) && nonempty(g.summary) && Array.isArray(g.inventors) && g.inventors.length > 0 && g.inventors.every(nonempty), `Patent group ${g.id}: incomplete metadata`);
    for (const kind of ['grants', 'applications']) for (const doc of g[kind]) {
      check((kind === 'grants' ? /^US\d{7,9}(B[12])?$/ : /^US\d{11}A\d$/).test(doc.id), `Patent ${doc.id}: identifier does not match ${kind}`);
      const date = doc[kind === 'grants' ? 'grant_date' : 'publication_date'];
      check(/^\d{4}-\d{2}-\d{2}$/.test(date) && !Number.isNaN(Date.parse(date)), `Patent ${doc.id}: invalid date`);
      publicURL(doc.url, `Patent ${doc.id}`);
      check(doc.url.includes(doc.id.replace(/^US/, '').replace(/[AB]\d$/, '')), `Patent ${doc.id}: destination does not contain document number`);
    }
  }

  const files = walk(dist);
  const htmlFiles = files.filter(f => f.endsWith('.html'));
  const officialRoutes=new Map(officialPapers.map(p=>[`/projects/${p.slug}/`,p]));
  const forwardedFiles=new Map(officialPapers.map(p=>[path.join(dist,'projects',p.slug,'index.html'),p]));
  const documents = new Map();
  for (const file of htmlFiles) {
    const text = fs.readFileSync(file, 'utf8');
    const parsed = tags(text);
    const ids = parsed.filter(t => 'id' in t.attrs).map(t => t.attrs.id);
    unique(ids, `${label(file)}: duplicate HTML ID`);
    check(ids.every(nonempty), `${label(file)}: empty HTML ID`);
    check(parsed.filter(t => t.name === 'main').length === 1, `${label(file)}: expected one main landmark`);
    check(parsed.filter(t => t.name === 'h1').length === 1, `${label(file)}: expected one page heading`);
    check(parsed.find(t => t.name === 'html')?.attrs.lang, `${label(file)}: missing document language`);
    const title = /<title>([\s\S]*?)<\/title>/i.exec(text)?.[1];
    check(nonempty(title), `${label(file)}: missing page title`);
    const meta = key => parsed.find(t => t.name === 'meta' && (t.attrs.name === key || t.attrs.property === key))?.attrs.content;
    check(nonempty(meta('description')), `${label(file)}: missing meta description`);
    check(nonempty(meta('viewport')), `${label(file)}: missing responsive viewport`);
    const canonical = parsed.filter(t => t.name === 'link' && t.attrs.rel === 'canonical');
    check(canonical.length === 1, `${label(file)}: expected one canonical URL`);
    const url = publicURL(canonical[0]?.attrs.href, `${label(file)} canonical`);
    if (url) check(meta('og:url') === url.href, `${label(file)}: Open Graph URL and canonical disagree`);
    for(const key of ['og:type','og:title','og:description','og:url','og:image','og:image:width','og:image:height','og:image:alt','twitter:card','twitter:title','twitter:description','twitter:image','twitter:image:alt']){
      const entries=parsed.filter(t=>t.name==='meta'&&(t.attrs.name===key||t.attrs.property===key));
      check(entries.length===1&&nonempty(entries[0]?.attrs.content),`${label(file)}: expected exactly one nonempty ${key}`);
    }
    check(meta('og:title')===decode(title)&&meta('twitter:title')===decode(title),`${label(file)}: social and browser titles disagree`);
    check(meta('og:description')===meta('description')&&meta('twitter:description')===meta('description'),`${label(file)}: social descriptions disagree with page description`);
    check(meta('twitter:card')==='summary_large_image',`${label(file)}: incorrect Twitter card format`);
    check(meta('og:image')===meta('twitter:image'),`${label(file)}: Open Graph and Twitter point to different previews`);
    const forwardedPaper=forwardedFiles.get(path.resolve(file));
    if(url&&site&&!forwardedPaper)check(url.origin===site.origin,`${label(file)}: canonical origin differs from profile site URL`);
    for (const img of parsed.filter(t => t.name === 'img')) check('alt' in img.attrs, `${label(file)}: image missing alt attribute`);
    documents.set(path.resolve(file), { file, text, tags: parsed, ids: new Set(ids), canonical: url, meta, title:decode(title),structured:[],forwardedPaper });
  }
  const home = documents.get(path.join(dist, 'index.html'));
  check(Boolean(home), 'Output: missing homepage');
  if (!home?.canonical) throw new Error('Cannot resolve links without a valid homepage canonical URL');
  const origin = home.canonical.origin;
  function checkSocialRoute(doc,slug,isPaper,title){
    const card=social.cards.get(slug),context=label(doc.file);
    check(Boolean(card),`${context}: no social asset for route`);if(!card)return;
    const image=publicURL(doc.meta('og:image'),`${context} preview`);
    if(image)check(image.href===new URL('/'+card.file,origin).href,`${context}: preview belongs to a different page`);
    check(Number(doc.meta('og:image:width'))===card.width&&Number(doc.meta('og:image:height'))===card.height,`${context}: advertised preview dimensions differ from PNG`);
    check(doc.meta('og:type')===(isPaper?'article':'website'),`${context}: incorrect social page type`);
    check(doc.title.includes(title),`${context}: page title omits its paper or project name`);
    check(doc.meta('og:image:alt')?.includes(title)&&doc.meta('twitter:image:alt')?.includes(title),`${context}: social image alternatives omit the page identity`);
  }
  checkSocialRoute(home,'home',false,profile.name);
  const featured=home.tags.filter(t=>t.name==='article'&&t.attrs['data-featured-paper']);
  const accepted=papers.filter(p=>['Published','Accepted'].includes(p.status));
  check(isDeepStrictEqual(featured.map(t=>t.attrs['data-featured-paper']).sort(),accepted.map(p=>p.slug).sort()),'Homepage: all three published/accepted papers must remain featured');
  const pendingRows=home.tags.filter(t=>t.name==='article'&&papers.some(p=>!['Published','Accepted'].includes(p.status)&&t.attrs.id==='paper-'+p.slug));
  if(pendingRows.length&&featured.length)check(Math.max(...featured.map(t=>t.offset))<Math.min(...pendingRows.map(t=>t.offset)),'Homepage: published/accepted features must precede the pending-review catalogue');
  const homeAnchors=[...home.text.matchAll(/<a\b[^>]*>([\s\S]*?)<\/a>/gi)].map(m=>({href:tags(m[0])[0]?.attrs.href,text:decode(m[1].replace(/<[^>]*>/g,'')).trim()}));
  for(const p of papers){
    check(homeAnchors.some(a=>a.text===p.title&&a.href===projectHref(p)),`${p.slug}: homepage title does not link directly to its preferred project destination`);
    for(const artifact of p.artifacts||[])check(homeAnchors.some(a=>a.text===artifact.label&&a.href===artifact.url),`${p.slug}: verified artifact missing from homepage catalogue`);
    if(p.relatedVersion){const related=papers.find(x=>x.slug===p.relatedVersion.slug);if(related)check(homeAnchors.some(a=>a.text===p.relatedVersion.label&&a.href===projectHref(related)),`${p.slug}: related-version link does not use the preferred destination`);}
  }
  const citationButtons=home.tags.filter(t=>t.name==='button'&&t.attrs['data-cite']);
  for(const p of papers)check(citationButtons.some(t=>t.attrs['aria-label']==='BibTeX for '+p.title),`${p.slug}: citation control does not identify the full paper title`);
  for(const button of citationButtons){
    const paper=papers.find(p=>p.title===button.attrs['data-cite-title']);
    check(Boolean(paper),`Homepage: citation control has an unknown paper title`);
    if(!paper)continue;
    check(button.attrs['aria-label']==='BibTeX for '+paper.title,`${paper.slug}: citation accessible name and paper title disagree`);
    const template=home.tags.find(t=>t.name==='template'&&t.attrs.id===button.attrs['data-cite']);
    const citation=template&&/^<template\b[^>]*>([\s\S]*?)<\/template>/i.exec(home.text.slice(template.offset))?.[1];
    check(decode(citation||'')===paper.bibtex,`${paper.slug}: citation control title and copied BibTeX disagree`);
  }
  const decorativeArt=home.tags.filter(t=>t.name==='a'&&t.attrs.class?.split(/\s+/).some(name=>['experience-art','initiative-art'].includes(name)));
  for(const art of decorativeArt)check(art.attrs.tabindex==='-1'&&art.attrs['aria-hidden']==='true',`Homepage: decorative artwork duplicates a title in keyboard or accessibility navigation`);

  function resolveLink(value, from, source) {
    if (value.startsWith('mailto:')) { check(/^mailto:[^\s@]+@[^\s@]+\.[^\s@]+/.test(value), `${source}: invalid email link`); return; }
    if (value.startsWith('data:')) return;
    let url;
    try { url = new URL(value, origin + '/' + label(from)); } catch { check(false, `${source}: invalid URL ${value}`); return; }
    if (!['http:', 'https:'].includes(url.protocol)) { check(false, `${source}: unsupported or private URL protocol`); return; }
    if (url.origin !== origin) { publicURL(url.href, source); return; }
    const official=officialRoutes.get(url.pathname.replace(/index\.html$/,'').replace(/\/?$/,'/'));
    if(official)check(false,`${source}: link directly to the official project for ${official.slug}, not its legacy forwarding route`);
    let pathname;
    try { pathname = decodeURIComponent(url.pathname); } catch { check(false, `${source}: malformed path encoding`); return; }
    const target = path.resolve(dist, '.' + pathname);
    check(target === dist || target.startsWith(dist + path.sep), `${source}: path escapes dist`);
    let file = target;
    if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
    check(fs.existsSync(file) && fs.statSync(file).isFile(), `${source}: missing target ${value}`);
    if (url.hash && documents.has(file)) {
      let fragment;
      try { fragment = decodeURIComponent(url.hash.slice(1)); } catch { check(false, `${source}: malformed fragment`); return; }
      check(documents.get(file).ids.has(fragment), `${source}: unresolved fragment ${value}`);
    }
  }
  for (const doc of documents.values()) {
    const citationDialog=doc.tags.find(t=>t.name==='dialog'&&t.attrs.id==='citation-dialog');
    if(citationDialog){
      check(citationDialog.attrs['aria-describedby']==='citation-paper-title',`${label(doc.file)}: citation dialog must identify its selected paper`);
      check(doc.tags.some(t=>t.name==='p'&&t.attrs.id==='citation-paper-title'),`${label(doc.file)}: missing readable citation paper title`);
    }
    for (const tag of doc.tags) {
      const entry=tag.name==='script'?tag.attrs.src:tag.name==='link'&&tag.attrs.rel==='stylesheet'?tag.attrs.href:null;
      if(entry&&/^(?:\.{1,2}\/|\/(?!\/))/.test(entry)) {
        const url=new URL(entry,origin);
        check(url.searchParams.getAll('v').length===1&&url.searchParams.get('v')===assetVersion,`${label(doc.file)}: stale or missing asset version on ${entry}`);
      }
      for (const attr of ['href', 'src', 'poster', 'action', 'xlink:href']) if (tag.attrs[attr] !== undefined) resolveLink(tag.attrs[attr], doc.file, `${label(doc.file)} ${tag.name}[${attr}]`);
      if (tag.attrs.srcset) for (const candidate of tag.attrs.srcset.split(',')) resolveLink(candidate.trim().split(/\s+/)[0], doc.file, `${label(doc.file)} srcset`);
      for (const attr of ['aria-controls', 'aria-labelledby', 'aria-describedby', 'for', 'data-cite']) if (tag.attrs[attr]) for (const id of tag.attrs[attr].split(/\s+/)) check(doc.ids.has(id), `${label(doc.file)}: ${attr} target ${id} missing`);
    }
    for (const match of doc.text.matchAll(/<script\b[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi)) {
      try {
        const data = JSON.parse(match[1]);
        doc.structured.push(data);
        check(data['@context'] === 'https://schema.org' && nonempty(data['@type']), `${label(doc.file)}: malformed structured data`);
        if (data['@type'] === 'Person') check(data.name === profile.name && data.email === profile.email && data.url === origin, `${label(doc.file)}: Person metadata disagrees with profile`);
      } catch { check(false, `${label(doc.file)}: invalid JSON-LD`); }
    }
  }
  const outputProjects = htmlFiles.filter(f => label(f).startsWith('projects/'));
  const realProjects=outputProjects.filter(f=>!documents.get(f)?.forwardedPaper),forwardingProjects=outputProjects.filter(f=>documents.get(f)?.forwardedPaper);
  check(outputProjects.length === expected.localProjects+expected.forwardedProjects, `Output: expected ${expected.localProjects+expected.forwardedProjects} project routes, found ${outputProjects.length}`);
  check(realProjects.length===expected.localProjects,`Output: expected ${expected.localProjects} full local project/initiative pages`);
  check(forwardingProjects.length===expected.forwardedProjects,`Output: expected ${expected.forwardedProjects} official-project forwarding pages`);
  for(const p of officialPapers){
    const doc=documents.get(path.join(dist,'projects',p.slug,'index.html'));
    check(Boolean(doc),`Output: missing legacy forwarding route for ${p.slug}`);if(!doc)continue;
    checkSocialRoute(doc,p.slug,true,p.title);
    const canonical=doc.tags.filter(t=>t.name==='link'&&t.attrs.rel==='canonical');
    check(canonical.length===1&&canonical[0].attrs.href===p.project,`${p.slug}: forwarding canonical must be the exact official destination`);
    check(doc.meta('og:url')===p.project,`${p.slug}: forwarding Open Graph URL must be the exact official destination`);
    const robots=doc.tags.filter(t=>t.name==='meta'&&t.attrs.name==='robots');
    check(robots.length===1&&robots[0].attrs.content.split(/[\s,]+/).includes('noindex'),`${p.slug}: forwarding route must be noindex`);
    const refresh=doc.tags.filter(t=>t.name==='meta'&&t.attrs['http-equiv']?.toLowerCase()==='refresh');
    check(refresh.length===1&&refresh[0].attrs.content==='0; url='+p.project,`${p.slug}: refresh must point immediately to the exact official destination`);
    check(doc.tags.some(t=>t.name==='a'&&t.attrs.href===p.project),`${p.slug}: forwarding page needs a visible official-project fallback link`);
    const heading=/<h1\b[^>]*>([\s\S]*?)<\/h1>/i.exec(doc.text)?.[1];
    check(decode(heading||'')===p.title,`${p.slug}: forwarding page must identify the exact paper`);
    check(!doc.tags.some(t=>t.name==='script'||['data-language-demo','data-spatial-demo','data-systems-demo'].some(k=>k in t.attrs)),`${p.slug}: forwarding route must not contain a duplicate demo or scripts`);
    check(!doc.structured.length&&!doc.tags.some(t=>t.name==='meta'&&t.attrs.name?.startsWith('citation_')),`${p.slug}: forwarding route must not duplicate scholarly metadata`);
    check(Buffer.byteLength(doc.text)<16*1024,`${p.slug}: forwarding page is no longer lightweight`);
  }
  for (const p of localPapers) {
    const doc = documents.get(path.join(dist, 'projects', p.slug, 'index.html'));
    check(Boolean(doc), `Output: missing project ${p.slug}`);
    if (!doc) continue;
    checkSocialRoute(doc,p.slug,true,p.title);
    check(doc.tags.some(t => ["data-language-demo", "data-spatial-demo", "data-systems-demo"].some(k => k in t.attrs)), `${p.slug}: missing interactive explainer`);
    check(doc.canonical?.pathname === `/projects/${p.slug}/`, `${p.slug}: canonical path does not match project`);
    const citations = name => doc.tags.filter(t => t.name === 'meta' && t.attrs.name === name).map(t => t.attrs.content);
    for(const key of ['citation_title','citation_publication_date',...(p.pdf?['citation_pdf_url']:[])])check(citations(key).length===1,`${p.slug}: duplicate or missing ${key}`);
    check(isDeepStrictEqual(citations('citation_author'), p.authors), `${p.slug}: scholarly author metadata differs from catalogue`);
    check(citations('citation_title')[0] === p.title, `${p.slug}: scholarly title metadata differs from catalogue`);
    check(citations('citation_publication_date')[0] === String(p.year), `${p.slug}: scholarly year metadata differs from catalogue`);
    if (p.pdf) check(citations('citation_pdf_url')[0] === p.pdf, `${p.slug}: scholarly PDF metadata differs from catalogue`);
    const articles=doc.structured.filter(s=>s['@type']==='ScholarlyArticle');
    check(articles.length===1,`${p.slug}: expected exactly one ScholarlyArticle`);
    if(articles.length===1){
      const a=articles[0];
      check(a.name===p.title&&a.headline===p.title,`${p.slug}: structured article title differs from catalogue`);
      check(a.description===p.summary,`${p.slug}: structured article description differs from catalogue`);
      check(a.url===doc.canonical?.href,`${p.slug}: structured article URL differs from canonical`);
      check(Array.isArray(a.author)&&a.author.every(x=>x['@type']==='Person')&&isDeepStrictEqual(a.author.map(x=>x.name),p.authors),`${p.slug}: structured authors or author order differ from catalogue`);
      check([p.paper,p.project].filter(Boolean).includes(a.sameAs),`${p.slug}: structured article identity does not resolve to its public source`);
      if(p.pdf)check(a.encoding?.['@type']==='MediaObject'&&a.encoding.contentUrl===p.pdf&&a.encoding.encodingFormat==='application/pdf',`${p.slug}: structured PDF resource differs from catalogue`);
      if(a.datePublished)check(String(a.datePublished).startsWith(String(p.year)),`${p.slug}: structured publication year differs from catalogue`);
    }
    check(doc.tags.some(t=>t.name==='a'&&t.attrs.class?.split(/\s+/).includes('back-link')&&t.attrs.href==='/#preprints'),`${p.slug}: return link does not lead to the research library`);
    const hero=/<section\b[^>]*class="paper-hero"[^>]*>([\s\S]*?)<\/section>/i.exec(doc.text)?.[1]||'';
    const artifactURLs=[p.code,p.dataset,...(p.artifacts||[]).map(a=>a.url)].filter(Boolean);
    for(const resource of [p.code,p.dataset].filter(Boolean))check(tags(hero).some(t=>t.name==='a'&&t.attrs.href===resource),`${p.slug}: available Code/Dataset resource missing from the opening actions`);
    if(p.artifacts?.length)check(tags(hero).some(t=>t.name==='a'&&t.attrs.href==='#resources'),`${p.slug}: experimental artifacts need a direct opening action`);
    const resourceSection=/<section\b[^>]*id="resources"[^>]*>([\s\S]*?)<\/section>/i.exec(doc.text)?.[1]||'';
    const artifactCards=tags(resourceSection).filter(t=>t.name==='a'&&t.attrs.class?.split(/\s+/).includes('artifact-card'));
    check(artifactCards.length===new Set(artifactURLs).size,`${p.slug}: artifact section does not match available resources`);
    for(const resource of artifactURLs)check(artifactCards.some(t=>t.attrs.href===resource),`${p.slug}: research artifact missing from the resources section`);
    const relatedBlock=/<section\b[^>]*class="[^"]*\brelated-section\b[^"]*"[^>]*>([\s\S]*?)<\/section>/i.exec(doc.text)?.[1]||'';
    check(/<h2\b[^>]*>Keep exploring<\/h2>/i.test(relatedBlock),`${p.slug}: related reading section is absent from heading navigation`);
    const relatedCards=[...relatedBlock.matchAll(/<a\b[^>]*>([\s\S]*?)<\/a>/gi)].map(m=>({href:tags(m[0])[0]?.attrs.href,title:decode(/<h3\b[^>]*>([\s\S]*?)<\/h3>/i.exec(m[1])?.[1]||'')}));
    for(const slug of enrichments[p.slug]?.related||[]){
      const related=papers.find(x=>x.slug===slug);
      if(related)check(relatedCards.some(card=>card.href===projectHref(related)&&card.title===related.title),`${p.slug}: related paper ${slug} must expose its full title as a heading and use its preferred destination`);
    }
  }
  for (const item of initiatives) {
    const doc = documents.get(path.join(dist, 'projects', item.slug, 'index.html'));
    check(Boolean(doc), `Output: missing initiative ${item.slug}`);
    if (!doc) continue;
    checkSocialRoute(doc,item.slug,false,item.name);
    check(!doc.structured.some(s=>s['@type']==='ScholarlyArticle')&&!doc.tags.some(t=>t.name==='meta'&&t.attrs.name?.startsWith('citation_')),`${item.slug}: initiative incorrectly marked as a scholarly paper`);
    check(doc.canonical?.pathname === `/projects/${item.slug}/`, `${item.slug}: initiative canonical path mismatch`);
    check(doc.tags.some(t => t.attrs['data-initiative-demo'] === item.slug), `${item.slug}: missing initiative explanation`);
    for (const control of ['data-story-play', 'data-story-next', 'data-story-reset']) check(doc.tags.some(t => t.name === 'button' && control in t.attrs), `${item.slug}: missing ${control} control`);
    check(doc.text.includes(item.roleSource), `${item.slug}: missing contribution source`);
  }
  check(home.structured.filter(s=>s['@type']==='Person').length===1&&!home.structured.some(s=>s['@type']==='ScholarlyArticle'),'Homepage: expected one Person and no ScholarlyArticle');
  const owner=home.structured.find(s=>s['@type']==='Person');
  check(owner?.['@id']===origin+'/#person'&&['Sisong Bei','Bennett Bei'].every(name=>owner.alternateName?.includes(name)),'Homepage: public name variants must resolve to the same person');
  const website=home.structured.find(s=>s['@type']==='WebSite');
  check(website?.url===origin+'/'&&website.name===profile.name&&website.publisher?.['@id']===owner?.['@id'],'Homepage: website identity must match its owner and canonical origin');
  const profilePage=home.structured.find(s=>s['@type']==='ProfilePage');
  check(profilePage?.mainEntity?.['@id']===owner?.['@id'],'Homepage: profile must identify the public researcher');
  const catalogue=home.structured.find(s=>s['@type']==='ItemList');
  check(catalogue?.numberOfItems===papers.length&&catalogue?.itemListElement?.length===papers.length,'Homepage: structured research list must cover the visible catalogue');
  for(const p of papers)check(catalogue?.itemListElement?.some(item=>item.name===p.title&&item.url===new URL(projectHref(p),origin).href),`${p.slug}: search catalogue must preserve full title and primary destination`);
  for(const doc of [home,...realProjects.map(file=>documents.get(file))]){
    check(doc.title.includes(profile.name),`${label(doc.file)}: search title must include the full public name`);
    check(doc.meta('description')?.includes(profile.name),`${label(doc.file)}: search description must identify the owner`);
    check(!/noindex|none/i.test(doc.meta('robots')||''),`${label(doc.file)}: canonical content must remain indexable`);
    check(doc.meta('og:site_name')===profile.name,`${label(doc.file)}: site name must match the profile`);
    if(doc===home)continue;
    const webpage=doc.structured.find(s=>s['@type']==='WebPage');
    check(webpage?.url===doc.canonical?.href&&webpage.author?.['@id']===owner?.['@id']&&webpage.isPartOf?.['@id']===website?.['@id'],`${label(doc.file)}: project metadata must connect its canonical page, site and owner`);
    const breadcrumb=doc.structured.find(s=>s['@type']==='BreadcrumbList');
    check(breadcrumb?.itemListElement?.[0]?.item===origin+'/'&&breadcrumb?.itemListElement?.[1]?.item===doc.canonical?.href,`${label(doc.file)}: breadcrumb URLs must match the visible navigation`);
    const article=doc.structured.find(s=>s['@type']==='ScholarlyArticle');
    if(article){
      check(webpage?.mainEntity?.['@id']===article['@id'],`${label(doc.file)}: project page must identify the described paper`);
      check(article.author.find(a=>a.name==='Sisong Bei')?.['@id']===owner?.['@id'],`${label(doc.file)}: scholarly author identity must connect to the public profile`);
    }
  }
  check(documents.get(path.join(dist,'404.html'))?.meta('robots')?.includes('noindex'),'404 page must stay outside the search index');
  for (const file of files.filter(f => f.endsWith('.css'))) {
    for (const match of fs.readFileSync(file, 'utf8').matchAll(/url\(\s*['"]?([^)'"\s]+)['"]?\s*\)/gi)) resolveLink(match[1], file, `${label(file)} url()`);
  }
  for(const file of files.filter(f=>/\.m?js$/.test(f))) {
    for(const item of moduleSpecifiers(fs.readFileSync(file,'utf8'))) {
      if(!/^(?:\.{1,2}\/|\/(?!\/))/.test(item.value))continue;
      const url=new URL(item.value,new URL('/'+label(file),origin));
      check(url.searchParams.getAll('v').length===1&&url.searchParams.get('v')===assetVersion,`${label(file)}: stale or missing module version on ${item.value}`);
      resolveLink(item.value,file,`${label(file)} module import`);
    }
  }
  const sitemap = fs.readFileSync(path.join(dist, 'sitemap.xml'), 'utf8');
  const locations = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => decode(m[1]));
  unique(locations, 'Sitemap: duplicate URL');
  for (const url of locations) resolveLink(url, home.file, 'Sitemap');
  check(locations.length === localPapers.length + initiatives.length + 1, 'Sitemap: page count disagrees with home plus local projects');
  for (const doc of [home, ...realProjects.map(f => documents.get(f))]) check(locations.includes(doc.canonical?.href), `Sitemap: missing ${label(doc.file)}`);
  for(const p of officialPapers){check(!locations.includes(origin+`/projects/${p.slug}/`),`Sitemap: legacy forwarding route ${p.slug} must be excluded`);check(!locations.includes(p.project),`Sitemap: external official project ${p.slug} must be excluded`);}
  check(fs.readFileSync(path.join(dist, 'robots.txt'), 'utf8').includes(origin + '/sitemap.xml'), 'robots.txt: sitemap URL disagrees with canonical origin');

  const exportedPapers = readJSON('dist/data/publications.json');
  check(exportedPapers.length === papers.length, 'Public catalogue export: record count mismatch');
  for (const p of papers) {
    const exported = exportedPapers.find(x => x.slug === p.slug);
    check(Boolean(exported), `Public catalogue export: missing ${p.slug}`);
    if (exported) for (const key of ['title', 'authors', 'status', 'venue', 'year', 'paper', 'project', 'bibtex', 'code', 'codeLabel', 'codeDescription', 'dataset', 'datasetLabel', 'datasetDescription', 'artifacts']) check(isDeepStrictEqual(exported[key], p[key]), `Public catalogue export: ${p.slug} ${key} is stale`);
  }
  check(isDeepStrictEqual(readJSON('dist/data/patents.json'), patents), 'Public patent export differs from source catalogue');
  check(isDeepStrictEqual(readJSON('dist/data/initiatives.json'), initiatives), 'Public initiative export differs from source catalogue');
  for (const file of files.filter(f => /\.(html|json|js|css|svg|txt|xml)$/.test(f))) {
    const text = fs.readFileSync(file, 'utf8');
    check(!/(?:sk-or-v1-|sk-proj-)[A-Za-z0-9_-]{12,}|-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/.test(text), `${label(file)}: credential/private-key pattern in public output`);
    check(!/[A-Z]:[\\/](?:Users|ICLR2027)[\\/]|file:\/\//i.test(text), `${label(file)}: local filesystem path in public output`);
    const isVendoredLibrary=label(file).startsWith('assets/spatial-deep/vendor/');
    check(!/\[ANON-CONCURRENT\]|OWNER-INSERT/.test(text) && (isVendoredLibrary || !/\bTODO\b|\bTBD\b/.test(text)), `${label(file)}: unresolved draft marker in public output`);
  }
  return { htmlPages: htmlFiles.length, localProjects: realProjects.length, localPaperProjects:localPapers.length, forwardedProjects:forwardingProjects.length, publications: papers.length, researchReleases, publishedOrAccepted: papers.filter(p => ['Published', 'Accepted'].includes(p.status)).length, socialCards:social.cards.size,socialBytes:social.total,patentGroups: groups.length, grantedPatents: grants.length, publishedApplications: applications.length };
}

try {
  const summary = run();
  console.log(JSON.stringify({ ok: errors.length === 0, checks, ...summary, errors }, null, 2));
  process.exitCode = errors.length ? 1 : 0;
} catch (error) {
  console.error(JSON.stringify({ ok: false, checks, errors: [...errors, error.message] }, null, 2));
  process.exitCode = 1;
}
