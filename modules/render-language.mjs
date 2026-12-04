import { languageDemos, languageTourState, renderLanguageControls, renderLanguageTour, languagePlaybackSelectors, languagePlaybackContext } from '../assets/demos-language.js';
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');

export function renderLanguageDemo(slug) {
  const demo=languageDemos[slug];
  if(!demo)return '';
  const focused=languagePlaybackSelectors(slug,languageTourState(slug,0)).length>0;
  const context=languagePlaybackContext(slug,languageTourState(slug,0));
  const contextMarkup=context.length?`<div class="ld-focused-phone-context">${context.map(line=>`<span data-focused-phone-context>${esc(line)}</span>`).join('')}</div>`:'';
  const phoneBar=focused?`<div class="ld-focused-phone-bar" data-focused-phone-bar hidden><div><span data-focused-phone-progress>Step 1 of ${demo.tour.length}</span><strong data-focused-phone-title>${esc(demo.tour[0].label)}</strong></div>${contextMarkup}<div class="ld-focused-phone-actions"><button type="button" data-focused-phone-prev aria-label="Previous step" disabled>← Back</button><button type="button" data-focused-phone-play aria-pressed="false" aria-label="Resume the walkthrough">Resume</button><button type="button" data-focused-phone-next>Next →</button></div></div>`:'';
  return `<section class="language-demo${focused?' has-focused-targets':''}" data-language-demo="${esc(slug)}" aria-labelledby="ld-${esc(slug)}-heading"><div class="ld-heading"><h3 id="ld-${esc(slug)}-heading">${esc(demo.title)}</h3><p>${esc(demo.intro)}</p></div>${renderLanguageTour(slug)}<div class="ld-workbench"><details class="ld-adjustments"><summary>Explore the parameters <span>Change the current example</span></summary><div class="ld-controls" aria-label="Adjust the example">${renderLanguageControls(slug)}</div></details>${phoneBar}<div class="ld-results" data-demo-result>${demo.render(languageTourState(slug,0))}</div></div><noscript><p class="ld-note">The opening example is available without JavaScript. Enable JavaScript to follow the guided steps or change the controls.</p></noscript></section>`;
}
