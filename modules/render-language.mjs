import { languageDemos, initialLanguageState, renderLanguageControls } from '../assets/demos-language.js';
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');

export function renderLanguageDemo(slug) {
  const demo=languageDemos[slug];
  if(!demo)return '';
  return `<section class="language-demo" data-language-demo="${esc(slug)}" aria-labelledby="ld-${esc(slug)}-heading"><div class="ld-heading"><span class="ld-eyebrow">Interactive explainer · runs in your browser</span><h3 id="ld-${esc(slug)}-heading">${esc(demo.title)}</h3><p>${esc(demo.intro)}</p><p class="ld-example-label">Illustrative example · deterministic calculations in your browser.</p></div><div class="ld-workbench"><div class="ld-controls">${renderLanguageControls(slug)}</div><div class="ld-results" data-demo-result aria-live="polite" aria-atomic="true">${demo.render(initialLanguageState(slug))}</div></div><noscript><p class="ld-note">The initial example is shown. Enable JavaScript to change its controls.</p></noscript></section>`;
}
