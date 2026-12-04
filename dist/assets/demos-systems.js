// Shared deterministic calculations keep the rendered starting state and controls aligned.
export const escapeHTML = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const number = (value, digits = 0) => new Intl.NumberFormat('en-US', {minimumFractionDigits:digits,maximumFractionDigits:digits}).format(value);
const compact = value => Math.abs(value)>=10000 ? new Intl.NumberFormat('en-US',{notation:'compact',maximumFractionDigits:1}).format(value) : number(value);
const signed = value => `${value >= 0 ? '+' : '−'}${Math.abs(value).toFixed(2)}`;
const clamp = (x, min, max) => Math.min(max, Math.max(min, x));
const link = (url, label) => `<a href="${escapeHTML(url)}" target="_blank" rel="noopener noreferrer">${escapeHTML(label)}</a>`;
export const SHOP_SOURCE = 'https://aclanthology.org/2026.acl-long.2034.pdf#page=5';

// All 23 Table 1 rows, with model labels retained as printed (including Qwen2.5-70B).
export const SHOP_ROWS = [
  ['DeepSeek-R1','Prompted',11.86,20.01],
  ['Llama 3.1 8B','Prompted',5.05,10.87],
  ['Llama 3.1 70B','Prompted',8.19,12.69],
  ['Mixtral 8x7B','Prompted',5.41,13.16],
  ['Qwen2.5-70B','Prompted',6.46,11.96],
  ['Qwen2.5-7B','Prompted',4.25,11.94],
  ['Qwen2.5-3B','Prompted',3.91,10.87],
  ['Qwen2.5-1.5B','Prompted',3.27,7.94],
  ['Mistral-7B-v0.3','Prompted',4.25,11.27],
  ['Llama 3.2 3B','Prompted',2.93,8.60],
  ['Llama 3.2 1B','Prompted',3.71,3.09],
  ['Claude 3.5 Haiku','Prompted',9.18,14.77],
  ['Claude 3 Opus','Prompted',6.78,15.08],
  ['Claude 3 Sonnet','Prompted',8.42,17.40],
  ['Claude 3.5 Sonnet','Prompted',9.72,15.91],
  ['Claude 3.5 Sonnet v2','Prompted',11.69,18.54],
  ['Claude 3.7 Sonnet','Prompted',9.34,12.81],
  ['Qwen2.5-7B','Fine-tuned',16.67,26.92],
  ['Qwen2.5-7B','Fine-tuned + reasoning',17.26,33.86],
  ['Mistral-7B-v0.3','Fine-tuned',14.17,17.99],
  ['Mistral-7B-v0.3','Fine-tuned + reasoning',15.84,30.12],
  ['Llama-3.2-3B','Fine-tuned',9.31,4.73],
  ['Llama-3.2-3B','Fine-tuned + reasoning',15.77,33.99]
].map(([model,setting,accuracy,f1]) => ({model,setting,accuracy,f1}));

export const SHOP_STEPS = [
  {name:'Search results',history:['Typed “daypack under $80” into search.'],page:'Three packs, three plausible choices',scene:'catalog',
    choices:[{label:'Open Trail Mini',type:'click',target:'product-trail',attribute:'—'}, {label:'Open City Pack',type:'click',target:'product-city',attribute:'—'}, {label:'End the session',type:'terminate',target:'—',attribute:'—'}],answer:1,
    explanation:'“The lightest pack will be easiest to carry” sounds sensible, but it would predict Trail Mini. The fixed example instead opens City Pack.'},
  {name:'Product details',history:['Typed “daypack under $80”.','Opened City Pack.'],page:'City Pack · $72 · choose a color',scene:'product',
    choices:[{label:'Choose slate',type:'click',target:'color-slate',attribute:'—'}, {label:'Choose moss',type:'click',target:'color-moss',attribute:'—'}, {label:'Buy now',type:'click',target:'buy-now',attribute:'—'}],answer:0,
    explanation:'All three predictions use the same action type. Only the exact target distinguishes a matching color choice from a different click.'},
  {name:'Final decision',history:['Typed “daypack under $80”.','Opened City Pack.','Selected slate.'],page:'City Pack · slate · ready to buy',scene:'checkout',
    choices:[{label:'Buy now',type:'click',target:'buy-now',attribute:'—'}, {label:'Open delivery details',type:'click',target:'delivery-details',attribute:'—'}, {label:'End the session',type:'terminate',target:'—',attribute:'—'}],answer:2,
    explanation:'Viewing a product and choosing a color do not guarantee a purchase. This authored session ends without buying.'}
];

function actionFields(action) {
  return `<dl class="sd-action-fields"><div><dt>Type</dt><dd>${escapeHTML(action.type)}</dd></div><div><dt>Target</dt><dd>${escapeHTML(action.target)}</dd></div><div><dt>Attribute</dt><dd>${escapeHTML(action.attribute)}</dd></div></dl>`;
}

export function shopFeedback(stepIndex, choiceIndex) {
  if (choiceIndex === '' || choiceIndex == null) return '<p class="sd-muted">Choose a prediction above to compare its three action fields.</p>';
  const step = SHOP_STEPS[stepIndex], predicted = step.choices[Number(choiceIndex)], observed = step.choices[step.answer];
  if (!predicted) return '';
  const match = ['type','target','attribute'].every(key => predicted[key] === observed[key]);
  return `<p class="sd-verdict ${match?'is-match':'is-miss'}"><strong>${match?'Exact match':'Different next action'}</strong> in this authored example</p><div class="sd-field-checks">${['type','target','attribute'].map(key=>`<div><span>${escapeHTML(key)}</span><b>${predicted[key]===observed[key]?'Match':'Different'}</b><small>${escapeHTML(predicted[key])} / ${escapeHTML(observed[key])}</small></div>`).join('')}</div>`;
}

export function shopStepHTML(index = 0) {
  const step = SHOP_STEPS[index], actual = step.choices[step.answer];
  const scene = step.scene === 'catalog'
    ? `<div class="sd-products">${[['Trail Mini','$48','14 L · 410 g','trail'],['City Pack','$72','20 L · 620 g','city'],['Weekender','$59','24 L · 790 g','weekender']].map(([name,price,detail,kind])=>`<div class="sd-product"><span class="sd-pack ${kind}" aria-hidden="true"></span><b>${name}</b><span>${price}</span><small>${detail}</small></div>`).join('')}</div>`
    : `<div class="sd-product-detail"><span class="sd-pack city large" aria-hidden="true"></span><div><strong>City Pack</strong><p>20 L · laptop sleeve · $72</p><p>${step.scene==='checkout'?'Selected color: slate':'Colors: slate / moss'}</p><div class="sd-swatches" aria-hidden="true"><i></i><i></i></div><span class="sd-mock-button">Buy now</span></div></div>`;
  return `<div class="sd-session-grid"><aside class="sd-history"><span class="sd-label">Fixed example history</span><ol>${step.history.map(x=>`<li>${escapeHTML(x)}</li>`).join('')}</ol><p class="sd-micro">Your prediction does not change the next page. Each step follows the same authored history.</p></aside><div class="sd-store"><div class="sd-store-bar"><span aria-hidden="true">◌</span> Example outdoor store <span class="sd-store-tag">Illustration</span></div><h4>${escapeHTML(step.page)}</h4>${scene}</div></div><div class="sd-prediction"><label for="sd-shopcart-choice">Your prediction of the next action</label><select id="sd-shopcart-choice" data-shop-choice><option value="">Choose an action</option>${step.choices.map((x,i)=>`<option value="${i}">${escapeHTML(x.label)}</option>`).join('')}</select><details class="sd-reveal"><summary>Reveal the authored next action</summary><p><strong>${escapeHTML(actual.label)}</strong></p>${actionFields(actual)}<div data-shop-feedback>${shopFeedback(index,null)}</div><p>${escapeHTML(step.explanation)}</p></details></div>`;
}

export function shopMetricsHTML(model = 'Qwen2.5-7B', metric = 'accuracy', benchmark = true) {
  const family = model === 'Llama-3.2-3B' ? ['Llama 3.2 3B','Llama-3.2-3B'] : [model];
  const rows = SHOP_ROWS.filter(row=>family.includes(row.model));
  const shown = benchmark ? [...rows,SHOP_ROWS[0]] : rows;
  const title = metric === 'accuracy' ? 'Next-action accuracy' : 'Purchase-prediction F1';
  const definition = metric === 'accuracy' ? 'Exact type, target and attribute match; averaged per session.' : 'Buy-versus-termination prediction at the final observed step.';
  const bars = shown.map((row,i)=>`<div class="sd-bar-row ${i===3?'is-benchmark':''}"><div class="sd-bar-name"><b>${escapeHTML(row.model)}</b><span>${escapeHTML(row.setting)}</span></div><div class="sd-bar-track" aria-hidden="true"><span style="width:${row[metric]/40*100}%"></span></div><strong class="sd-bar-number">${row[metric].toFixed(2)}%</strong></div>`).join('');
  return `<div class="sd-chart-heading"><div><h4>${title}</h4><p>${definition}</p></div><span class="sd-micro">0–40% scale · higher is better</span></div><div class="sd-bars" role="img" aria-label="${escapeHTML(title+': '+shown.map(r=>r.model+' '+r.setting+' '+r[metric].toFixed(2)+' percent').join('; '))}">${bars}</div><div class="sd-deltas"><p><strong>${signed(rows[1][metric]-rows[0][metric])} pp</strong><span>Fine-tuning vs. prompted</span></p><p><strong>${signed(rows[2][metric]-rows[1][metric])} pp</strong><span>Added reasoning vs. fine-tuned</span></p></div><p class="sd-micro">Percentage-point differences are calculated from Table 1. The optional DeepSeek-R1 reference changes both model and training setting.</p>`;
}

export function shopTableHTML() {
  return `<div class="sd-table-scroll"><table><caption>Published Table 1: action accuracy and session-outcome F1</caption><thead><tr><th scope="col">Model</th><th scope="col">Setting</th><th scope="col">Action accuracy</th><th scope="col">Purchase F1</th></tr></thead><tbody>${SHOP_ROWS.map(r=>`<tr><th scope="row">${escapeHTML(r.model)}</th><td>${escapeHTML(r.setting)}</td><td>${r.accuracy.toFixed(2)}%</td><td>${r.f1.toFixed(2)}%</td></tr>`).join('')}</tbody></table></div>`;
}

export function randomGenerator(seed) {
  let state = seed >>> 0;
  return () => { state += 0x6D2B79F5; let t=state; t=Math.imul(t^(t>>>15),t|1); t^=t+Math.imul(t^(t>>>7),t|61); return ((t^(t>>>14))>>>0)/4294967296; };
}

export const MARKET_DEFAULTS = {bidders:5,noise:15,feedback:50,epochs:20,rule:'max',seed:12};
export function calculateMarket(input = MARKET_DEFAULTS) {
  const p={...MARKET_DEFAULTS,...input}, n=clamp(Math.round(p.bidders),1,20), sigma=clamp(p.noise,0,40)/100;
  const feedback=clamp(p.feedback,0,100)/100, epochs=clamp(Math.round(p.epochs),1,30), rng=randomGenerator(p.seed);
  const bids=Array.from({length:n},()=>100*(1+sigma*(2*rng()-1)));
  const premium=p.rule==='mean'?0:sigma*(n-1)/(n+1);
  const selected=p.rule==='mean'?bids.reduce((a,b)=>a+b,0)/n:Math.max(...bids);
  const factor=1+feedback*premium;
  return {n,sigma,feedback,epochs,bids,premium,selected,factor,path:Array.from({length:epochs+1},(_,i)=>100*factor**i),rule:p.rule};
}

function lineChart(values, baseline=100) {
  const w=660,h=245,left=58,right=20,top=22,bottom=41,max=Math.max(110,...values)*1.08,min=90;
  const X=i=>left+(w-left-right)*i/(values.length-1),Y=v=>top+(h-top-bottom)*(1-(v-min)/(max-min));
  const ticks=[min,(min+max)/2,max];
  return `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="Illustrative mean-field value starts at 100 and ends at ${values.at(-1).toFixed(1)} after ${values.length-1} rounds.">${ticks.map(t=>`<path d="M${left} ${Y(t)}H${w-right}" class="sd-grid-line"/><text x="${left-9}" y="${Y(t)+4}" text-anchor="end">${compact(t)}</text>`).join('')}<path d="M${left} ${Y(baseline)}H${w-right}" class="sd-baseline"/><path d="${values.map((v,i)=>(i?'L':'M')+X(i).toFixed(2)+' '+Y(v).toFixed(2)).join(' ')}" class="sd-curve"/><circle cx="${X(values.length-1)}" cy="${Y(values.at(-1))}" r="5" class="sd-endpoint"/><text x="${left}" y="${h-13}">0</text><text x="${w-right}" y="${h-13}" text-anchor="end">${values.length-1} rounds</text><text x="${left}" y="14">Reference-value index</text></svg>`;
}

export function marketResultsHTML(input=MARKET_DEFAULTS) {
  const r=calculateMarket(input), w=660,left=48,right=24,min=55,max=145,X=v=>left+(w-left-right)*(v-min)/(max-min);
  const selectedIndex=r.bids.indexOf(Math.max(...r.bids));
  const bidPlot=`<svg viewBox="0 0 660 130" role="img" aria-label="${r.n} generated bids. Selected ${r.rule==='mean'?'mean':'maximum'} ${r.selected.toFixed(2)}."><path d="M${left} 75H${w-right}" class="sd-grid-line"/><path d="M${X(100)} 24V89" class="sd-baseline"/>${[60,80,100,120,140].map(v=>`<text x="${X(v)}" y="107" text-anchor="middle">${v}</text>`).join('')}${r.bids.map((v,i)=>`<circle cx="${X(v)}" cy="${49+(i%3)*10}" r="6" class="${r.rule==='max'&&i===selectedIndex?'sd-selected-dot':'sd-bid-dot'}"/>`).join('')}<path d="M${X(r.selected)} 15v15" class="sd-selector"/><text x="${X(r.selected)}" y="12" text-anchor="middle" class="sd-selected-label">${r.selected.toFixed(1)}</text><text x="330" y="127" text-anchor="middle">Generated bid values · reference = 100</text></svg>`;
  return `<div class="sd-stat-row"><div><strong>${(r.premium*100).toFixed(2)}%</strong><span>Expected selection premium</span></div><div><strong>${r.selected.toFixed(2)}</strong><span>This generated auction</span></div><div><strong>${r.path.at(-1).toFixed(1)}</strong><span>Illustrative value at round ${r.epochs}</span></div></div><div class="sd-two-panels"><div class="sd-mini-panel"><h4>One generated auction</h4><p class="sd-micro">Individual estimates can fall on either side of 100.</p>${bidPlot}</div><div class="sd-mini-panel"><h4>Repeated expected-factor feedback</h4><p class="sd-micro">Each round multiplies the index by ${r.factor.toFixed(4)}.</p>${lineChart(r.path)}</div></div><p class="sd-insight">${r.rule==='mean'?'Averaging all bids removes the expected selection premium in this symmetric toy case. A single generated auction can still average above or below 100.':r.n===1?'With one bid, no maximum-selection premium appears in expectation.':r.sigma===0?'With identical bids, choosing the maximum adds no premium.':`Selecting the maximum shifts the expected recorded value upward by ${(r.premium*100).toFixed(2)}%, even though each bidder's error has mean zero.`} ${r.feedback===0?'With feedback off, the illustrative value stays at 100.':'The curve is a deterministic mean-field illustration, not a typical market trajectory.'}</p>`;
}

export const FUNNEL_DEFAULTS={submissions:10000,gate:80,judgments:20,minutes:6,finalists:30,reviews:3,fullMinutes:120,audit:5,miss:8};
export function calculateFunnel(input=FUNNEL_DEFAULTS) {
  const p={...FUNNEL_DEFAULTS,...input},N=Math.max(1,Math.round(p.submissions)),g=clamp(p.gate,0,100)/100,f=clamp(p.finalists,0,p.gate)/100,a=clamp(p.audit,0,100)/100;
  const summary=N*g*p.judgments*p.minutes/60,full=N*f*p.reviews*p.fullMinutes/60,audit=N*(1-g)*a*p.judgments*p.minutes/60;
  const conventional=N*p.reviews*p.fullMinutes/60,total=summary+full+audit;
  return {N,g,f,passed:N*g,finalists:N*f,audited:N*(1-g)*a,summary,full,audit,total,conventional,perPaper:total/N,saving:conventional?100*(1-total/conventional):0,strongSurvive:100-clamp(p.miss,0,100)};
}

export function funnelResultsHTML(input=FUNNEL_DEFAULTS) {
  const r=calculateFunnel(input),scale=Math.max(r.total,r.conventional)||1;
  const stages=[['Submitted',r.N],['Pass to summaries',r.passed],['Receive full reads',r.finalists]];
  return `<div class="sd-pipeline">${stages.map(([label,n])=>`<div><span>${label}</span><strong>${number(n)}</strong></div>`).join('')}</div><div class="sd-stat-row"><div><strong>${r.perPaper.toFixed(2)} h</strong><span>Per submission, including audit</span></div><div><strong>${number(r.total)} h</strong><span>Total modeled expert effort</span></div><div><strong>${Math.abs(r.saving).toFixed(1)}%</strong><span>${r.saving>=0?'Less effort':'More effort'} than full review for all</span></div></div><div class="sd-budget-chart"><div class="sd-budget-row"><b>Full review for all</b><div class="sd-budget-track"><span class="sd-budget-full" style="width:${r.conventional/scale*100}%"></span></div><strong>${number(r.conventional)} h</strong></div><div class="sd-budget-row"><b>Staged design</b><div class="sd-budget-track"><span class="sd-budget-summary" style="width:${r.summary/scale*100}%"></span><span class="sd-budget-full" style="width:${r.full/scale*100}%"></span><span class="sd-budget-audit" style="width:${r.audit/scale*100}%"></span></div><strong>${number(r.total)} h</strong></div><div class="sd-legend"><span><i class="sd-budget-summary"></i>Summary ranking: ${number(r.summary)} h</span><span><i class="sd-budget-full"></i>Finalist full reads: ${number(r.full)} h</span><span><i class="sd-budget-audit"></i>Audit: ${number(r.audit)} h</span></div></div><p class="sd-micro">${number(r.audited)} screened-out submissions enter the modeled audit. Effort is calculated from the displayed inputs; it excludes chair time, automated processing and authors' preparation.</p>`;
}

export function gateRiskHTML(miss=8) {
  const m=clamp(Math.round(miss),0,30);
  return `<div class="sd-gate-risk"><div class="sd-hundred" aria-hidden="true">${Array.from({length:100},(_,i)=>`<i class="${i>=100-m?'is-lost':''}"></i>`).join('')}</div><div><strong>${100-m} / 100</strong><p>Illustrative strong candidates reach ranking.</p><p class="sd-micro">If the gate misses ${m} of 100 strong candidates, later ranking alone can recover at most ${100-m}. Audits or appeals need a separate recovery mechanism. These dots are authored examples, not submission data.</p></div></div>`;
}

export const REVIEW_DEFAULTS={spread:100,noise:100,reviewers:3,acceptance:30,rank:24,seed:7};
function gaussian(rng) { return Math.sqrt(-2*Math.log(Math.max(1e-10,rng())))*Math.cos(2*Math.PI*rng()); }
export function calculateReview(input=REVIEW_DEFAULTS) {
  const p={...REVIEW_DEFAULTS,...input},N=80,s=clamp(p.spread,20,150)/100,noise=clamp(p.noise,0,200)/100,m=clamp(Math.round(p.reviewers),1,6),k=Math.round(N*clamp(p.acceptance,10,60)/100);
  const latentRng=randomGenerator(409),reviewRng=randomGenerator(p.seed);
  const signals=Array.from({length:N},()=>gaussian(latentRng)).sort((a,b)=>b-a);
  const papers=signals.map((q,i)=>{ let a=0,b=0;for(let j=0;j<m;j++){a+=noise*gaussian(reviewRng);b+=noise*gaussian(reviewRng);}return {rank:i+1,q:q*s,a:q*s+a/m,b:q*s+b/m}; });
  const orderA=[...papers].sort((a,b)=>b.a-a.a||a.rank-b.rank),orderB=[...papers].sort((a,b)=>b.b-a.b||a.rank-b.rank);
  const setA=new Set(orderA.slice(0,k).map(p=>p.rank)),setB=new Set(orderB.slice(0,k).map(p=>p.rank));
  const overlap=[...setA].filter(rank=>setB.has(rank)).length;
  papers.forEach(p=>{p.acceptA=setA.has(p.rank);p.acceptB=setB.has(p.rank);});
  return {N,m,k,papers,overlap,overlapPct:100*overlap/k,signalMatch:100*papers.filter(p=>p.acceptA&&p.rank<=k).length/k,rho:s*s/(s*s+noise*noise/m),cutA:(orderA[k-1].a+orderA[k].a)/2,cutB:(orderB[k-1].b+orderB[k].b)/2,selected:papers[clamp(Math.round(p.rank),1,N)-1]};
}

function committeePlot(result,committee) {
  const w=440,h=280,left=44,right=17,top=19,bottom=42,selected=result.selected.rank;
  const qs=result.papers.map(p=>p.q),scores=result.papers.flatMap(p=>[p.a,p.b]);
  const xmin=Math.min(...qs)-.2,xmax=Math.max(...qs)+.2,ymin=Math.min(...scores)-.3,ymax=Math.max(...scores)+.3;
  const X=x=>left+(w-left-right)*(x-xmin)/(xmax-xmin),Y=y=>top+(h-top-bottom)*(1-(y-ymin)/(ymax-ymin));
  const cutoff=committee==='a'?result.cutA:result.cutB,key=committee==='a'?'acceptA':'acceptB';
  const pts=[...result.papers.filter(p=>p.rank!==selected),result.selected];
  return `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="Committee ${committee.toUpperCase()} ratings for 80 generated papers. Dashed line marks the selection threshold."><path d="M${left} ${top}V${h-bottom}H${w-right}" class="sd-axis"/><path d="M${left} ${Y(cutoff)}H${w-right}" class="sd-baseline"/><text x="${w-right-2}" y="${Y(cutoff)-7}" text-anchor="end">Selection line</text>${pts.map(p=>`<circle cx="${X(p.q)}" cy="${Y(p[committee])}" r="${p.rank===selected?7:3.7}" class="${p.rank===selected?'sd-inspected-dot':p[key]?'sd-accepted-dot':'sd-rejected-dot'}"/>`).join('')}<text x="${left}" y="${h-17}">Lower</text><text x="${w-right}" y="${h-17}" text-anchor="end">Higher shared signal</text><text x="${left}" y="12">Mean review score</text></svg>`;
}

export function reviewResultsHTML(input=REVIEW_DEFAULTS) {
  const r=calculateReview(input),p=r.selected;
  return `<div class="sd-stat-row"><div><strong>${r.overlap} / ${r.k}</strong><span>Committee A picks selected again by B</span></div><div><strong>${r.overlapPct.toFixed(1)}%</strong><span>Accepted-list overlap in this draw</span></div><div><strong>${r.rho.toFixed(2)}</strong><span>Idealized correlation of panel means</span></div></div><div class="sd-committee-charts"><div><h4>Committee A</h4>${committeePlot(r,'a')}</div><div><h4>Committee B</h4>${committeePlot(r,'b')}</div></div><div class="sd-inspected-paper"><div><span class="sd-label">Inspected synthetic paper</span><strong>Shared-signal rank ${p.rank} of ${r.N}</strong><span>Signal ${p.q.toFixed(2)} · ${p.rank<=r.k?'inside':'outside'} the top ${r.k} by shared signal</span></div><div><span>Committee A</span><b class="${p.acceptA?'sd-decision-yes':'sd-decision-no'}">${p.acceptA?'Selected':'Not selected'}</b><span>Mean score ${p.a.toFixed(2)}</span></div><div><span>Committee B</span><b class="${p.acceptB?'sd-decision-yes':'sd-decision-no'}">${p.acceptB?'Selected':'Not selected'}</b><span>Mean score ${p.b.toFixed(2)}</span></div></div><p class="sd-insight">${p.acceptA!==p.acceptB?'This paper crosses the boundary when only the reviewers change.':'This paper stays on the same side of the boundary in these two draws.'} Narrowing the shared-signal spread makes the same review variation larger relative to differences between papers.</p><details class="sd-data-details"><summary>Inspect all 80 generated scores</summary><div class="sd-table-scroll"><table><caption>Illustrative scores; not ICLR submission records</caption><thead><tr><th scope="col">Signal rank</th><th scope="col">Shared signal</th><th scope="col">A score</th><th scope="col">A decision</th><th scope="col">B score</th><th scope="col">B decision</th></tr></thead><tbody>${r.papers.map(p=>`<tr><th scope="row">${p.rank}</th><td>${p.q.toFixed(3)}</td><td>${p.a.toFixed(3)}</td><td>${p.acceptA?'Selected':'—'}</td><td>${p.b.toFixed(3)}</td><td>${p.acceptB?'Selected':'—'}</td></tr>`).join('')}</tbody></table></div></details>`;
}

function readParams(root,defaults) {
  const result={...defaults};root.querySelectorAll('[data-param]').forEach(el=>{result[el.dataset.param]=el.type==='range'||el.type==='number'?Number(el.value):el.value;});return result;
}
function updateLabels(root) {
  root.querySelectorAll('[data-param]').forEach(input=>{const out=root.querySelector(`[data-value="${input.dataset.param}"]`);if(out)out.textContent=`${number(Number(input.value))}${input.dataset.suffix||''}`;});
}

export function initializeSystemsDemos(scope=document) {
  scope.querySelectorAll('[data-systems-demo]').forEach(root=>{
    if(root.dataset.systemsReady)return;root.dataset.systemsReady='true';const slug=root.dataset.systemsDemo;
    const announce=text=>{const el=root.querySelector('[data-systems-announcement]');if(el)el.textContent=text;};
    if(slug==='shopcart') {
      let step=0;
      root.addEventListener('click',event=>{const button=event.target.closest('[data-shop-step]');if(!button)return;step=Number(button.dataset.shopStep);root.querySelectorAll('[data-shop-step]').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));root.querySelector('[data-shop-scene]').innerHTML=shopStepHTML(step);announce(`Example step ${step+1}: ${SHOP_STEPS[step].name}.`);});
      root.addEventListener('change',event=>{
        if(event.target.matches('[data-shop-choice]')) { root.querySelector('[data-shop-feedback]').innerHTML=shopFeedback(step,event.target.value);return; }
        if(event.target.matches('[data-shop-model],[data-shop-metric],[data-shop-benchmark]')) {const metric=root.querySelector('[data-shop-metric]').value;root.querySelector('[data-shop-chart]').innerHTML=shopMetricsHTML(root.querySelector('[data-shop-model]').value,metric,root.querySelector('[data-shop-benchmark]').checked);announce(`Showing published ${metric==='accuracy'?'action accuracy':'purchase F1'} values.`);}
      });
      return;
    }
    let seed=slug==='estimated-dynamic-equilibrium'?MARKET_DEFAULTS.seed:REVIEW_DEFAULTS.seed;
    const update=()=>{
      updateLabels(root);
      if(slug==='estimated-dynamic-equilibrium'){const p={...readParams(root,MARKET_DEFAULTS),seed};root.querySelector('[data-market-results]').innerHTML=marketResultsHTML(p);}
      if(slug==='change-the-funnel'){const p=readParams(root,FUNNEL_DEFAULTS);root.querySelector('[data-funnel-results]').innerHTML=funnelResultsHTML(p);root.querySelector('[data-gate-risk]').innerHTML=gateRiskHTML(p.miss);}
      if(slug==='iclr-acceptance'){const p={...readParams(root,REVIEW_DEFAULTS),seed};root.querySelector('[data-review-results]').innerHTML=reviewResultsHTML(p);}
    };
    root.addEventListener('input',event=>{if(event.target.matches('[data-param]'))update();});
    root.addEventListener('change',event=>{if(event.target.matches('[data-param]')){update();announce('Illustration updated from the displayed inputs.');}});
    root.addEventListener('click',event=>{
      if(event.target.closest('[data-new-draw]')){seed++;update();announce(slug==='estimated-dynamic-equilibrium'?'Generated another auction. The analytic expectation is unchanged.':'Generated fresh reviewers for the same synthetic papers.');}
      if(event.target.closest('[data-reset-systems]')){const defaults=slug==='estimated-dynamic-equilibrium'?MARKET_DEFAULTS:slug==='change-the-funnel'?FUNNEL_DEFAULTS:REVIEW_DEFAULTS;root.querySelectorAll('[data-param]').forEach(el=>{el.value=defaults[el.dataset.param];});seed=defaults.seed??7;update();announce('Restored the initial illustration.');}
    });
  });
}

if(typeof document!=='undefined') {
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>initializeSystemsDemos(),{once:true});
  else initializeSystemsDemos();
}
