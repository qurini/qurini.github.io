import {escapeHTML as esc, calculateFunnel, FUNNEL_DEFAULTS} from '../demos-systems.js?v=6e0c735630a4423aca8d';

const number = (value, digits = 0) => value.toLocaleString('en-US', {minimumFractionDigits:digits, maximumFractionDigits:digits});
const link = (url, text) => `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(text)}</a>`;

export const SYSTEMS_STORY_SOURCES = Object.freeze({
  marketUpdate:'https://arxiv.org/html/2605.15472v1#S3.SS8',
  marketImplementation:'https://arxiv.org/html/2605.15472v1#S4.SS2',
  funnelPeers:'https://arxiv.org/html/2611.01076v1#S5',
  funnelAccounting:'https://arxiv.org/html/2611.01076v1#A1',
  reviewVariance:'https://arxiv.org/html/2611.40199v1#Ax4'
});

// Authored arithmetic inputs, not observations from the paper or an agent-model run.
export const MARKET_EPOCH_EXAMPLE = Object.freeze([
  Object.freeze({buyer:'A', ratios:Object.freeze([1.12, 1.07])}),
  Object.freeze({buyer:'B', ratios:Object.freeze([1.18])}),
  Object.freeze({buyer:'C', ratios:Object.freeze([])})
]);

/** Eq. 10: minimum within each participating buyer, then an unweighted buyer mean. */
export function marketEpochUpdate(buyers = MARKET_EPOCH_EXAMPLE, reference = 100) {
  if (!Number.isFinite(reference) || reference <= 0) throw new TypeError('The home-value reference must be positive.');
  const rows = buyers.map(({buyer, ratios}) => {
    if (!Array.isArray(ratios) || ratios.some(ratio => !Number.isFinite(ratio) || ratio <= 0)) throw new TypeError('Winning bid/value ratios must be positive numbers.');
    return {buyer, ratios:[...ratios], minimum:ratios.length ? Math.min(...ratios) : null};
  });
  const participants = rows.filter(row => row.minimum !== null);
  const multiplier = participants.length ? participants.reduce((sum, row) => sum + row.minimum, 0) / participants.length : 1;
  return {rows, participants, multiplier, reference, nextValue:reference * multiplier};
}

export function marketUpdateBridge(empty = false) {
  const r = marketEpochUpdate(empty ? MARKET_EPOCH_EXAMPLE.map(row => ({buyer:row.buyer, ratios:[]})) : MARKET_EPOCH_EXAMPLE);
  const ratio = value => number(value, 2);
  return `<section class="sd-epoch-bridge" aria-labelledby="sd-epoch-heading">
    <div class="sd-block-heading"><div><span class="sd-overline">Speculative-market update · Equation 10</span><h3 class="sd-heading sd-heading-4" id="sd-epoch-heading">From held winning bids to the next value.</h3></div><span class="sd-badge">Authored arithmetic example</span></div>
    <p>The speculative variant updates home values from buyers’ currently leading offers on homes. Follow the buyer groups through one epoch.</p>
    <div class="sd-stage-tabs" role="group" aria-label="Choose the epoch example"><button type="button" id="sd-epoch-held" data-epoch-example="held" aria-pressed="${!empty}">Some buyers hold winners</button><button type="button" id="sd-epoch-empty" data-epoch-example="empty" aria-pressed="${empty}">No buyer holds a winner</button></div>
    <p class="sd-epoch-summary"><b>${r.participants.length} participating buyers</b><span>Multiplier ${number(r.multiplier, 3)}</span><span>Example value: ${number(r.reference)} → <b>${number(r.nextValue, 2)}</b></span></p>
    <ol class="sd-epoch-chain">
      <li><span class="sd-epoch-number" aria-hidden="true">1</span><h4 class="sd-heading sd-heading-5">Group by buyer</h4><p>Each ratio is a held winning bid divided by that home's current value.</p><dl>${r.rows.map(row => `<div><dt>Buyer ${esc(row.buyer)}</dt><dd>${row.ratios.length ? row.ratios.map(ratio).join(' · ') : 'No held winner'}</dd></div>`).join('')}</dl></li>
      <li><span class="sd-epoch-number" aria-hidden="true">2</span><h4 class="sd-heading sd-heading-5">Keep each minimum</h4><p>Only buyers with a held winner enter the average.</p><dl>${r.rows.map(row => `<div><dt>Buyer ${esc(row.buyer)}</dt><dd>${row.minimum === null ? 'Excluded' : ratio(row.minimum)}</dd></div>`).join('')}</dl></li>
      <li><span class="sd-epoch-number" aria-hidden="true">3</span><h4 class="sd-heading sd-heading-5">${empty ? 'Use the empty-epoch rule' : 'Average those buyers'}</h4><p>${empty ? 'The entire participating-buyer set is empty, so the epoch multiplier is one.' : `${r.participants.length} participating buyers give each buyer one term in the mean.`}</p><div class="sd-epoch-calculation">${empty ? 'No participating buyers' : `(${r.participants.map(row => ratio(row.minimum)).join(' + ')}) ÷ ${r.participants.length}`}</div><strong>${number(r.multiplier, 3)}<span>epoch multiplier</span></strong></li>
      <li><span class="sd-epoch-number" aria-hidden="true">4</span><h4 class="sd-heading sd-heading-5">Update every home</h4><p>The same multiplier updates each home's own current value.</p><div class="sd-epoch-calculation">${number(r.reference)} × ${number(r.multiplier, 3)}</div><strong>${number(r.nextValue, 2)}<span>from an example value of ${number(r.reference)}</span></strong></li>
    </ol>
    <p class="sd-source-note">${empty ? 'One buyer with no winner is excluded; only an epoch with no participating buyers uses the multiplier-one fallback.' : 'Buyer C adds neither a zero nor a one to the mean. Two held wins for A still give A one term.'} This update uses held winning bids, rather than completed-sale records. ${link(SYSTEMS_STORY_SOURCES.marketUpdate, 'Read Equation 10')} · ${link(SYSTEMS_STORY_SOURCES.marketImplementation, 'Speculative-model implementation')}</p>
  </section>`;
}

/** Average duties under one contributed peer role per submission; not distinct-author counts. */
export function peerContribution(input = {}) {
  const p = {...FUNNEL_DEFAULTS, ...input}, r = calculateFunnel(p);
  const summaryReads = (r.passed + r.audited) * p.judgments;
  const readsPerContribution = summaryReads / r.N;
  const sortsPerContribution = readsPerContribution / 10;
  const fullReviewsPerContribution = r.finalists * p.reviews / r.N;
  return {contributions:r.N, summaryReads, readsPerContribution, sortsPerContribution, fullReviewsPerContribution,
    auditReadsPerContribution:r.audited * p.judgments / r.N, sortCapacity:2, overCapacity:sortsPerContribution > 2 + 1e-10};
}

export function renderPeerContribution(input = {}) {
  const r = peerContribution(input), axisMax = Math.max(3, r.sortsPerContribution);
  return `<section class="sd-peer-contribution" aria-labelledby="sd-peer-heading">
    <div class="sd-peer-heading"><div><span class="sd-overline">Reading capacity grows with submissions</span><h4 class="sd-heading sd-heading-5" id="sd-peer-heading">One submission, one peer contribution.</h4></div><p><b>${number(r.contributions)}</b> contribution duties</p></div>
    <div class="sd-peer-duties"><div><strong>${number(r.readsPerContribution, 2)}</strong><span>summary reads per contribution</span><small>Includes ${number(r.auditReadsPerContribution, 2)} for the audit</small></div><div><strong>${number(r.fullReviewsPerContribution, 2)}</strong><span>full reviews per contribution</span><small>A separate duty from summary sorting</small></div></div>
    <div class="sd-peer-capacity ${r.overCapacity ? 'is-over-capacity' : ''}"><div class="sd-capacity-label"><b>${number(r.sortsPerContribution, 2)} sets of ten</b><span>Paper's assumption: up to 2 sets</span></div><div class="sd-capacity-track" aria-hidden="true"><i style="width:${r.sortsPerContribution / axisMax * 100}%"></i><span style="left:${2 / axisMax * 100}%"></span></div><div class="sd-capacity-axis" aria-hidden="true"><span>0</span><span>${number(axisMax)} sets</span></div><p>${r.overCapacity ? 'This average exceeds the assumed two-set summary capacity.' : 'This average is within the assumed two-set summary capacity.'} The cap applies to summary work; full reviews are counted separately.</p></div>
    <p class="sd-source-note">Average duties under one peer contribution per submission; a contribution is not a count of distinct people. Increasing the pool scales total work and contributions together. ${link(SYSTEMS_STORY_SOURCES.funnelPeers, 'Peer contributions and the reading cap')} · ${link(SYSTEMS_STORY_SOURCES.funnelAccounting, 'Audit accounting')}</p>
  </section>`;
}

// Appendix D, Table 8. W is within-paper sample variance; B is the corrected
// estimate of between-paper variance. Both use squared points on one rating scale.
export const REVIEW_VARIANCE_REPORTED = Object.freeze([
  Object.freeze({year:2023, within:2.27, between:.73}),
  Object.freeze({year:2024, within:2.18, between:.57}),
  Object.freeze({year:2025, within:2.05, between:.49})
]);

export function reviewVarianceEvidence() {
  const panels = [{key:'within', title:'Within one paper’s reviews', type:'Observed within-paper variance'}, {key:'between', title:'Between papers', type:'Corrected variance estimate'}];
  return `<section class="sd-variance-evidence sd-demo-block project-chapter-target" id="review-ratings" tabindex="-1" aria-labelledby="sd-variance-heading">
    <span class="sd-overline">01 / Same-scale rating evidence · Appendix D, Table 8</span><h3 class="sd-heading sd-heading-4" id="sd-variance-heading">Papers drew closer on the rating scale.</h3>
    <p>These three cycles used the same rating scale. Review spread within a paper changed modestly; estimated differences between papers narrowed more sharply.</p>
    <div class="sd-variance-panels">${panels.map(panel => `<div class="sd-variance-panel"><span>${panel.type}</span><h4 class="sd-heading sd-heading-5">${panel.title}</h4><ol>${REVIEW_VARIANCE_REPORTED.map(row => `<li><span>${row.year}</span><div aria-hidden="true"><i style="width:${row[panel.key] / 2.5 * 100}%"></i></div><b>${row[panel.key].toFixed(2)}</b></li>`).join('')}</ol><p>Variance · squared rating points</p></div>`).join('')}</div>
    <p class="sd-variance-takeaway">A given amount of disagreement matters more when papers sit closer together. The separation presets isolate that mechanism by holding review noise fixed.</p>
    <p class="sd-source-note">Both panels use the same zero-based scale. Papers with at least two ratings receive equal weight. The between-paper estimate subtracts the variance contributed by finite review counts from the spread of paper means. These are the paper's same-scale statistics, separate from its five-cycle latent fit. ${link(SYSTEMS_STORY_SOURCES.reviewVariance, 'Read Appendix D and Table 8')}</p>
  </section>`;
}
