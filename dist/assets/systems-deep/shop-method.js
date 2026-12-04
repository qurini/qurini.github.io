// A compact, authored illustration of the final ACL paper's §§3.2–3.3.
// Reuses the fictional City Pack decision; it is not a released data record.
export const SHOP_METHOD_SOURCE='https://aclanthology.org/2026.acl-long.2034.pdf#page=4';
export const SHOP_METHOD_STAGES=Object.freeze([
  Object.freeze({key:'record',label:'Click log',announcement:'Click log: the observed page is paired with the shopper’s click.'}),
  Object.freeze({key:'training',label:'Training',announcement:'Training view: create a synthetic explanation from the known click, then learn explanation and action tokens.'}),
  Object.freeze({key:'prediction',label:'Prediction',announcement:'Prediction view: history and the current page are inputs; the next rationale and action must be generated.'})
]);
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
const safeID=value=>String(value).replace(/[^a-zA-Z0-9_-]/g,'-')||'shop-method';
const page='Search results for “daypack under $80”; City Pack is $72 with 20 L capacity.';

export function renderShopMethodState(key='record') {
  if(key==='training')return `<p class="shop-method-explanation">Start with the known click to create a synthetic explanation.</p><dl class="shop-method-training"><div class="is-context"><dt>Page context <span>Read as input</span></dt><dd>${page}</dd></div><div class="is-target"><dt>Illustrative rationale <span>Learning target</span></dt><dd>“City Pack gives me 20 L for less than $80.”</dd></div><div class="is-target"><dt>Observed action <span>Learning target</span></dt><dd>Open City Pack <code>click · product-city</code></dd></div></dl><p class="shop-method-technical">Training loss is computed on rationale and action tokens, excluding context tokens.</p>`;
  if(key==='prediction')return `<p class="shop-method-explanation">Give the model the preceding history and current page. It generates a rationale, then an action.</p><div class="shop-method-predict"><div class="shop-method-input"><span>Given to the model</span><p>Earlier search: “daypack under $80”, with its page and synthetic rationale.</p><p>Current page: three packs; City Pack $72, 20 L.</p></div><div class="shop-method-output"><span>To be generated</span><ol><li>Next rationale</li><li>Next action</li></ol><p>The recorded next action is held back for scoring.</p></div></div>`;
  return `<p class="shop-method-explanation">A click log pairs what the shopper saw with what they did.</p><dl class="shop-method-record"><div><dt>Observed page</dt><dd>${page}</dd></div><div><dt>Recorded action</dt><dd>Open City Pack <code>click · product-city</code></dd></div></dl>`;
}

export function renderShopMethod(idPrefix='shop-method') {
  const id=safeID(idPrefix);
  return `<section class="shop-method project-chapter-target" id="${id}" tabindex="-1" data-shop-method aria-labelledby="${id}-heading"><header><span class="shop-method-kicker">Inside the model</span><h3 class="sd-heading sd-heading-4" id="${id}-heading">From a recorded click to a prediction</h3><p class="shop-method-authored">Authored illustration using the fictional City Pack session.</p></header><div class="shop-method-controls" data-shop-method-controls role="group" aria-label="Choose a view of the learning process" hidden>${SHOP_METHOD_STAGES.map((stage,i)=>`<button type="button" data-shop-method-stage="${stage.key}" aria-pressed="${i===0}" aria-controls="${id}-content">${stage.label}</button>`).join('')}</div><div id="${id}-content" data-shop-method-content>${renderShopMethodState()}</div><nav class="shop-method-source" aria-label="ShopCART method resources"><a href="${SHOP_METHOD_SOURCE}" target="_blank" rel="noopener noreferrer">Method in the paper</a><a href="#shop-reported">Reported examples</a></nav><p class="shop-method-announcement" data-shop-method-announcement role="status" aria-live="polite"></p></section>`;
}

export function initializeShopMethod(scope=document) {
  const roots=[...scope.querySelectorAll('[data-shop-method]')];
  if(scope.matches?.('[data-shop-method]'))roots.unshift(scope);
  const initialized=[];
  for(const root of roots){
    if(root.dataset.shopMethodReady==='true')continue;
    const controls=root.querySelector('[data-shop-method-controls]'),content=root.querySelector('[data-shop-method-content]'),announcement=root.querySelector('[data-shop-method-announcement]');
    const buttons=[...root.querySelectorAll('[data-shop-method-stage]')];
    if(!controls||!content||!announcement||buttons.length!==SHOP_METHOD_STAGES.length)continue;
    let current='record';
    buttons.forEach(button=>button.addEventListener('click',()=>{
      const stage=SHOP_METHOD_STAGES.find(item=>item.key===button.dataset.shopMethodStage);
      if(!stage||stage.key===current)return;
      current=stage.key;
      buttons.forEach(item=>item.setAttribute('aria-pressed',String(item===button)));
      content.innerHTML=renderShopMethodState(current);
      announcement.textContent=stage.announcement;
    }));
    controls.hidden=false;
    root.dataset.shopMethodReady='true';
    initialized.push(root);
  }
  return initialized;
}
