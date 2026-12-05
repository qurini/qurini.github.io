import {initializeShopMethod} from './shop-method.js?v=40c8fd55e5384434ee7a';

// Public Table 3 examples, separate from the authored shopping walkthrough.
// Source: ACL 2026 paper, PDF page 8, printed page 43968.
export const SHOP_REPORTED_SOURCE = 'https://aclanthology.org/2026.acl-long.2034.pdf#page=8';
export const SHOP_DATASET_URL = 'https://huggingface.co/datasets/NEU-HAI/ShopCART';
export const SHOP_TEST_FILE_URL = 'https://huggingface.co/datasets/NEU-HAI/ShopCART/blob/main/data/test-00000-of-00001.parquet';

export const SHOP_REPORTED_CASES = Object.freeze([
  Object.freeze({
    label: 'Example 1',
    previous: 'disney gift',
    human: 'disney gift card',
    qwen: 'disney gift card',
    claude: 'disney_gift_card_...',
    takeaway: 'The human and Qwen add a word to the search query. Claude opens a product instead.'
  }),
  Object.freeze({
    label: 'Example 2',
    previous: 'tee conector',
    human: 'tee connector',
    qwen: 'tee connector',
    claude: 'spalolen_30_pack_...',
    takeaway: 'The human and Qwen correct the query’s spelling. Claude opens a product instead.'
  })
]);

const escapeHTML = value => String(value).replace(/[&<>"']/g, character => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[character]));
const external = (url, label) => `<a href="${escapeHTML(url)}" target="_blank" rel="noopener noreferrer">${escapeHTML(label)}</a>`;
const prefixID = value => {
  if (!/^[a-zA-Z][a-zA-Z0-9_-]*$/.test(value)) throw new TypeError('Supply a unique, valid HTML ID prefix.');
  return value;
};

function reportedCase(record, index, prefix) {
  return `<section class="shop-reported-case" data-shop-reported-case="${index}" aria-labelledby="${prefix}-case-${index}">
    <h4 class="sd-heading sd-heading-5" id="${prefix}-case-${index}">${escapeHTML(record.label)}</h4>
    <div class="shop-reported-previous"><span>Previous action</span><p>search for <code>“${escapeHTML(record.previous)}”</code></p></div>
    <details class="shop-reported-reveal" data-shop-reported-reveal>
      <summary><span>Human and model actions</span><span class="shop-reported-reveal-label" aria-hidden="true"><span class="when-closed">Reveal</span><span class="when-open">Hide</span></span></summary>
      <div class="shop-reported-comparison">
        <dl class="shop-reported-actions">
          <div class="shop-reported-human"><dt>Human next action</dt><dd>search for <code>“${escapeHTML(record.human)}”</code></dd></div>
          <div><dt>Qwen-2.5-7B <span>Same search query</span></dt><dd>search for <code>“${escapeHTML(record.qwen)}”</code></dd></div>
          <div><dt>Claude <span>Different action</span></dt><dd>click on <code>${escapeHTML(record.claude)}</code></dd></div>
        </dl>
        <p class="shop-reported-takeaway">${escapeHTML(record.takeaway)}</p>
      </div>
    </details>
  </section>`;
}

/** Include inside the ShopCART .systems-demo, before its aggregate evidence. */
export function renderShopReportedCases(idPrefix = 'shop-reported') {
  const prefix = prefixID(idPrefix);
  return `<section class="shop-reported project-chapter-target" id="${prefix}" tabindex="-1" data-shop-reported aria-labelledby="${prefix}-heading">
    <header class="shop-reported-heading"><span class="shop-reported-kicker">Reported examples · Table 3</span><h3 class="sd-heading sd-heading-4" id="${prefix}-heading">What happened after the search?</h3><p>Compare the person’s next action with fine-tuned Qwen and prompted Claude in the paper’s two examples.</p></header>
    <div class="shop-reported-selector" data-shop-reported-selector hidden><label for="${prefix}-select">Choose a reported case</label><select id="${prefix}-select" data-shop-reported-select aria-controls="${prefix}-cases">${SHOP_REPORTED_CASES.map((record, index) => `<option value="${index}">${escapeHTML(record.label)} · ${escapeHTML(record.previous)}</option>`).join('')}</select></div>
    <div id="${prefix}-cases">${SHOP_REPORTED_CASES.map((record, index) => reportedCase(record, index, prefix)).join('')}</div>
    <p class="shop-reported-source">${external(SHOP_REPORTED_SOURCE, 'Read Table 3 in the published paper')}<span>Model labels and shortened product targets follow the table.</span></p>
  </section>`;
}

/** Include after the published results. The guide describes public fields; it embeds no released rows. */
export function renderShopDatasetGuide(idPrefix = 'shop-dataset-guide') {
  const prefix = prefixID(idPrefix);
  return `<details class="shop-dataset-guide project-chapter-target" id="${prefix}" tabindex="-1" aria-labelledby="${prefix}-summary">
    <summary id="${prefix}-summary"><span>Inside the public dataset</span><small>Records, action fields, and where to start</small></summary>
    <div class="shop-dataset-body">
      <p>The public viewer exposes a session’s order, structured actions, simplified page HTML, and synthesized rationales.</p>
      <dl class="shop-dataset-fields">
        <div><dt><code>session-uuid</code> + <code>action_id</code></dt><dd>Group records by session and follow their action order.</dd></div>
        <div><dt><code>parsed_context</code></dt><dd>The page content stored as simplified HTML text.</dd></div>
        <div><dt><code>parsed_action</code></dt><dd>A structured action with <code>type</code>, <code>name</code>, and <code>text</code> fields. The name identifies a page element; text holds a submitted query when applicable.</dd></div>
        <div><dt><code>rationale</code></dt><dd>A synthesized explanation associated with the action.</dd></div>
        <div><dt><code>uuid</code> + <code>split</code></dt><dd>The record identifier and its train/test split label.</dd></div>
      </dl>
      <p class="shop-dataset-contract">The action vocabulary is <code>click</code>, <code>type_and_submit</code>, and <code>terminate</code>. Fields unused by an action can be <code>null</code>.</p>
      <nav class="shop-dataset-links" aria-label="ShopCART dataset resources">${external(SHOP_DATASET_URL, 'Inspect the official dataset')}${external(SHOP_TEST_FILE_URL, 'Open the test Parquet file')}</nav>
      <p class="shop-dataset-source">Field names follow the public dataset viewer. ${external('https://aclanthology.org/2026.acl-long.2034.pdf#page=4', 'Read the action definition and data construction in the paper')}.</p>
    </div>
  </details>`;
}

/** Progressive enhancement only: native disclosures work before initialization and without JavaScript. */
export function initializeShopReported(scope = document) {
  initializeShopMethod(scope);
  const roots = [...scope.querySelectorAll('[data-shop-reported]')];
  if (scope.matches?.('[data-shop-reported]')) roots.unshift(scope);
  const initialized = [];
  for (const root of roots) {
    if (root.dataset.shopReportedReady === 'true') continue;
    const selector = root.querySelector('[data-shop-reported-selector]');
    const select = root.querySelector('[data-shop-reported-select]');
    const panels = [...root.querySelectorAll('[data-shop-reported-case]')];
    if (!selector || !select || panels.length !== SHOP_REPORTED_CASES.length) continue;
    const choose = () => {
      const requested = Number(select.value);
      const index = Number.isInteger(requested) && requested >= 0 && requested < panels.length ? requested : 0;
      select.value = String(index);
      panels.forEach((panel, panelIndex) => {
        panel.hidden = panelIndex !== index;
        panel.querySelectorAll('[data-shop-reported-reveal]').forEach(disclosure => { disclosure.open = false; });
      });
    };
    select.addEventListener('change', choose);
    choose();
    selector.hidden = false;
    root.dataset.shopReportedReady = 'true';
    initialized.push(root);
  }
  return initialized;
}
