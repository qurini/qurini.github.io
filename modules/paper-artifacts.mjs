const escapeHTML = value => String(value ?? '').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#39;');

export function paperArtifacts(paper) {
  const candidates = [
    ...(paper.code ? [{ label: paper.codeLabel || 'Code', url: paper.code, description: paper.codeDescription }] : []),
    ...(paper.dataset ? [{ label: paper.datasetLabel || 'Dataset', url: paper.dataset, description: paper.datasetDescription }] : []),
    ...(paper.artifacts || [])
  ];
  const seen = new Set();
  return candidates.filter(item => item.url && !seen.has(item.url) && seen.add(item.url));
}

export function renderPaperResources(paper, sources) {
  const artifacts = paperArtifacts(paper);
  const artifactURLs = new Set(artifacts.map(item => item.url));
  const reading = sources.filter(item => !artifactURLs.has(item.url));
  const cards = artifacts.map(item => `<a class="artifact-card" href="${escapeHTML(item.url)}"><h3>${escapeHTML(item.label)}</h3>${item.description ? `<p>${escapeHTML(item.description)}</p>` : ''}</a>`).join('');
  const links = reading.map(item => `<a class="pill-link" href="${escapeHTML(item.url)}">${escapeHTML(item.label)}</a>`).join('');
  return `${artifacts.length ? `<h2>${paper.code ? 'Code &amp; experimental artifacts.' : 'Experimental resources.'}</h2><div class="artifact-grid">${cards}</div><h3 class="resource-reading-title">Paper &amp; supporting references</h3>` : '<h2>Paper &amp; supporting references.</h2>'}<div class="resource-list">${links}</div>`;
}
