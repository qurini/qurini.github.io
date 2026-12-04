import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { isDeepStrictEqual } from 'node:util';

// Validate the exported site, independently of the generator. No network calls.
// These counts describe the reviewed catalogue; update them when adding work.
const expected = { publications: 26, publishedOrAccepted: 3, localProjects: 28, initiatives: 2 };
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
    result.push({ name, attrs });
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

function run() {
  const profile = readJSON('content/profile.json');
  const papers = readJSON('content/publications.json');
  const initiatives = readJSON('content/initiatives.json');
  const patents = readJSON('content/patents.json');
  check(Array.isArray(papers) && papers.length === expected.publications, `Catalogue: expected ${expected.publications} publications`);
  unique(papers.map(p => p.slug), 'Catalogue: duplicate publication slug');
  check(papers.filter(p => ['Published', 'Accepted'].includes(p.status)).length === expected.publishedOrAccepted, `Catalogue: expected ${expected.publishedOrAccepted} published/accepted works`);
  const localPapers = papers;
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
    check(nonempty(p.paper) || nonempty(p.project), `${context}: missing public paper or project destination`);
    check(Array.isArray(p.sources) && p.sources.length > 0, `${context}: missing public provenance`);
    for (const url of p.sources || []) publicURL(url, `${context} source`);
    if (['Published', 'Accepted'].includes(p.status)) check(nonempty(p.venue), `${context}: published/accepted without venue`);
  }
  check(nonempty(profile.name) && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(profile.email), 'Profile: name or email missing/invalid');
  publicURL(profile.linkedin, 'Profile LinkedIn'); publicURL(profile.scholar, 'Profile Scholar');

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
    for (const img of parsed.filter(t => t.name === 'img')) check('alt' in img.attrs, `${label(file)}: image missing alt attribute`);
    documents.set(path.resolve(file), { file, text, tags: parsed, ids: new Set(ids), canonical: url });
  }
  const home = documents.get(path.join(dist, 'index.html'));
  check(Boolean(home), 'Output: missing homepage');
  if (!home?.canonical) throw new Error('Cannot resolve links without a valid homepage canonical URL');
  const origin = home.canonical.origin;

  function resolveLink(value, from, source) {
    if (value.startsWith('mailto:')) { check(/^mailto:[^\s@]+@[^\s@]+\.[^\s@]+/.test(value), `${source}: invalid email link`); return; }
    if (value.startsWith('data:')) return;
    let url;
    try { url = new URL(value, origin + '/' + label(from)); } catch { check(false, `${source}: invalid URL ${value}`); return; }
    if (!['http:', 'https:'].includes(url.protocol)) { check(false, `${source}: unsupported or private URL protocol`); return; }
    if (url.origin !== origin) { publicURL(url.href, source); return; }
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
    for (const tag of doc.tags) {
      for (const attr of ['href', 'src', 'poster', 'action', 'xlink:href']) if (tag.attrs[attr] !== undefined) resolveLink(tag.attrs[attr], doc.file, `${label(doc.file)} ${tag.name}[${attr}]`);
      if (tag.attrs.srcset) for (const candidate of tag.attrs.srcset.split(',')) resolveLink(candidate.trim().split(/\s+/)[0], doc.file, `${label(doc.file)} srcset`);
      for (const attr of ['aria-controls', 'aria-labelledby', 'aria-describedby', 'for', 'data-cite']) if (tag.attrs[attr]) for (const id of tag.attrs[attr].split(/\s+/)) check(doc.ids.has(id), `${label(doc.file)}: ${attr} target ${id} missing`);
    }
    for (const match of doc.text.matchAll(/<script\b[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi)) {
      try {
        const data = JSON.parse(match[1]);
        check(data['@context'] === 'https://schema.org' && nonempty(data['@type']), `${label(doc.file)}: malformed structured data`);
        if (data['@type'] === 'Person') check(data.name === profile.name && data.email === profile.email && data.url === origin, `${label(doc.file)}: Person metadata disagrees with profile`);
      } catch { check(false, `${label(doc.file)}: invalid JSON-LD`); }
    }
  }
  const outputProjects = htmlFiles.filter(f => label(f).startsWith('projects/'));
  check(outputProjects.length === expected.localProjects, `Output: expected ${expected.localProjects} project pages, found ${outputProjects.length}`);
  for (const p of localPapers) {
    const doc = documents.get(path.join(dist, 'projects', p.slug, 'index.html'));
    check(Boolean(doc), `Output: missing project ${p.slug}`);
    if (!doc) continue;
    check(doc.tags.some(t => ["data-language-demo", "data-spatial-demo", "data-systems-demo"].some(k => k in t.attrs)), `${p.slug}: missing interactive explainer`);
    check(doc.canonical?.pathname === `/projects/${p.slug}/`, `${p.slug}: canonical path does not match project`);
    const citations = name => doc.tags.filter(t => t.name === 'meta' && t.attrs.name === name).map(t => t.attrs.content);
    check(isDeepStrictEqual(citations('citation_author'), p.authors), `${p.slug}: scholarly author metadata differs from catalogue`);
    check(citations('citation_title')[0] === p.title, `${p.slug}: scholarly title metadata differs from catalogue`);
    check(citations('citation_publication_date')[0] === String(p.year), `${p.slug}: scholarly year metadata differs from catalogue`);
    if (p.pdf) check(citations('citation_pdf_url')[0] === p.pdf, `${p.slug}: scholarly PDF metadata differs from catalogue`);
  }
  for (const item of initiatives) {
    const doc = documents.get(path.join(dist, 'projects', item.slug, 'index.html'));
    check(Boolean(doc), `Output: missing initiative ${item.slug}`);
    if (!doc) continue;
    check(doc.canonical?.pathname === `/projects/${item.slug}/`, `${item.slug}: initiative canonical path mismatch`);
    check(doc.tags.some(t => t.attrs['data-initiative-demo'] === item.slug), `${item.slug}: missing initiative explanation`);
    for (const control of ['data-story-play', 'data-story-next', 'data-story-reset']) check(doc.tags.some(t => t.name === 'button' && control in t.attrs), `${item.slug}: missing ${control} control`);
    check(doc.text.includes(item.roleSource), `${item.slug}: missing contribution source`);
  }
  for (const file of files.filter(f => f.endsWith('.css'))) {
    for (const match of fs.readFileSync(file, 'utf8').matchAll(/url\(\s*['"]?([^)'"\s]+)['"]?\s*\)/gi)) resolveLink(match[1], file, `${label(file)} url()`);
  }
  const sitemap = fs.readFileSync(path.join(dist, 'sitemap.xml'), 'utf8');
  const locations = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => decode(m[1]));
  unique(locations, 'Sitemap: duplicate URL');
  for (const url of locations) resolveLink(url, home.file, 'Sitemap');
  check(locations.length === localPapers.length + initiatives.length + 1, 'Sitemap: page count disagrees with home plus local projects');
  for (const doc of [home, ...outputProjects.map(f => documents.get(f))]) check(locations.includes(doc.canonical?.href), `Sitemap: missing ${label(doc.file)}`);
  check(fs.readFileSync(path.join(dist, 'robots.txt'), 'utf8').includes(origin + '/sitemap.xml'), 'robots.txt: sitemap URL disagrees with canonical origin');

  const exportedPapers = readJSON('dist/data/publications.json');
  check(exportedPapers.length === papers.length, 'Public catalogue export: record count mismatch');
  for (const p of papers) {
    const exported = exportedPapers.find(x => x.slug === p.slug);
    check(Boolean(exported), `Public catalogue export: missing ${p.slug}`);
    if (exported) for (const key of ['title', 'authors', 'status', 'venue', 'year', 'paper', 'project', 'bibtex']) check(isDeepStrictEqual(exported[key], p[key]), `Public catalogue export: ${p.slug} ${key} is stale`);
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
  return { htmlPages: htmlFiles.length, localProjects: outputProjects.length, publications: papers.length, publishedOrAccepted: papers.filter(p => ['Published', 'Accepted'].includes(p.status)).length, patentGroups: groups.length, grantedPatents: grants.length, publishedApplications: applications.length };
}

try {
  const summary = run();
  console.log(JSON.stringify({ ok: errors.length === 0, checks, ...summary, errors }, null, 2));
  process.exitCode = errors.length ? 1 : 0;
} catch (error) {
  console.error(JSON.stringify({ ok: false, checks, errors: [...errors, error.message] }, null, 2));
  process.exitCode = 1;
}
