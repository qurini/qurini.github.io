import { languageDemos, languageTourState, renderLanguageControls, renderLanguageTour } from '../assets/demos-language.js';
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');

export function renderLanguageDemo(slug) {
  const demo=languageDemos[slug];
  if(!demo)return '';
  return `<section class="language-demo" data-language-demo="${esc(slug)}" aria-labelledby="ld-${esc(slug)}-heading"><div class="ld-heading"><h3 id="ld-${esc(slug)}-heading">${esc(demo.title)}</h3><p>${esc(demo.intro)}</p><p class="ld-example-label">Illustrations + sourced findings · no model calls</p></div>${renderLanguageTour(slug)}<div class="ld-workbench"><details class="ld-adjustments"><summary>Explore the parameters <span>Change the current example</span></summary><div class="ld-controls" aria-label="Adjust the example">${renderLanguageControls(slug)}</div></details><div class="ld-results" data-demo-result>${demo.render(languageTourState(slug,0))}</div></div><noscript><p class="ld-note">The opening example is available without JavaScript. Enable JavaScript to follow the guided steps or change the controls.</p></noscript></section>`;
}
