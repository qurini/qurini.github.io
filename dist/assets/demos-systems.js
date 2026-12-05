import {initializeDemoOnce} from './demo-readiness.js?v=40c8fd55e5384434ee7a';

// Shared deterministic calculations keep the rendered starting state and controls aligned.
export const escapeHTML = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const clamp = (x, min, max) => Math.min(max, Math.max(min, x));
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
    choices:[{label:'Open Trail Mini',type:'click',target:'product-trail',attribute:'—'}, {label:'Open City Pack',type:'click',target:'product-city',attribute:'—'}, {label:'Open Weekender',type:'click',target:'product-weekender',attribute:'—'}, {label:'End the session',type:'terminate',target:'—',attribute:'—'}],answer:1,
    explanation:'“The lightest pack will be easiest to carry” sounds sensible, but it would predict Trail Mini. The fixed example instead opens City Pack.'},
  {name:'Product details',history:['Typed “daypack under $80”.','Opened City Pack.'],page:'City Pack · $72 · choose a color',scene:'product',
    choices:[{label:'Choose slate',type:'click',target:'color-picker.slate',attribute:'—'}, {label:'Choose moss',type:'click',target:'color-picker.moss',attribute:'—'}, {label:'Buy now',type:'click',target:'buy-now',attribute:'—'}],answer:0,
    explanation:'Both color choices are clicks, but they target different controls. Clicking moss does not exactly match clicking slate.'},
  {name:'Final decision',history:['Typed “daypack under $80”.','Opened City Pack.','Selected slate.'],page:'City Pack · slate · ready to buy',scene:'checkout',
    choices:[{label:'Buy now',type:'click',target:'buy-now',attribute:'—'}, {label:'Open delivery details',type:'click',target:'delivery-details',attribute:'—'}, {label:'End the session',type:'terminate',target:'—',attribute:'—'}],answer:2,
    explanation:'Viewing a product and choosing a color do not guarantee a purchase. This authored session ends without buying.'}
];

export function shopTableHTML() {
  return `<p class="sd-table-hint" id="shop-table-hint">On narrow screens, scroll sideways to compare all columns.</p><div class="sd-table-scroll" tabindex="0" role="region" aria-label="Full published model comparison" aria-describedby="shop-table-hint"><table><caption>Published Table 1: action accuracy and session-outcome F1</caption><thead><tr><th scope="col">Model</th><th scope="col">Setting</th><th scope="col">Action accuracy</th><th scope="col">Purchase F1</th></tr></thead><tbody>${SHOP_ROWS.map(r=>`<tr><th scope="row">${escapeHTML(r.model)}</th><td>${escapeHTML(r.setting)}</td><td>${r.accuracy.toFixed(2)}%</td><td>${r.f1.toFixed(2)}%</td></tr>`).join('')}</tbody></table></div>`;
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

export const FUNNEL_DEFAULTS={submissions:10000,gate:80,judgments:20,minutes:6,finalists:30,reviews:3,fullMinutes:120,audit:5,miss:8};
export function calculateFunnel(input=FUNNEL_DEFAULTS) {
  const p={...FUNNEL_DEFAULTS,...input},N=Math.max(1,Math.round(p.submissions)),g=clamp(p.gate,0,100)/100,f=clamp(p.finalists,0,p.gate)/100,a=clamp(p.audit,0,100)/100;
  const summary=N*g*p.judgments*p.minutes/60,full=N*f*p.reviews*p.fullMinutes/60,audit=N*(1-g)*a*p.judgments*p.minutes/60;
  const conventional=N*p.reviews*p.fullMinutes/60,total=summary+full+audit;
  return {N,g,f,passed:N*g,finalists:N*f,audited:N*(1-g)*a,summary,full,audit,total,conventional,perPaper:total/N,saving:conventional?100*(1-total/conventional):0,strongSurvive:100-clamp(p.miss,0,100)};
}

export const REVIEW_DEFAULTS={spread:100,noise:100,reviewers:3,acceptance:30,rank:24,seed:7};

// Public evidence is kept separate from the generated examples below.
export const REVIEW_REPORTED = [
  {year:2023,papers:4833,correlation:.27,belongs:67.5,overlap:56.4,topTenthRejected:13},
  {year:2024,papers:6954,correlation:.23,belongs:65.7,overlap:54.3,topTenthRejected:15},
  {year:2025,papers:11423,correlation:.22,belongs:64.8,overlap:53.6,topTenthRejected:16},
  {year:2026,papers:18791,correlation:.20,belongs:63.9,overlap:52.4,topTenthRejected:17},
  {year:2027,papers:40458,correlation:.19,belongs:58.5,overlap:47.0,topTenthRejected:25}
];
export const MARKET_REPORTED = [
  {label:'No balancer',regime:'Run 6',mean:1.0429,positive:83.5,log:.0411,median:1.044},
  {label:'Positive balancer',regime:'Run 7 · Cᵦ = +1',mean:1.0104,positive:19.7,log:.0098,median:1.000},
  {label:'Negative balancer',regime:'Run 7 · Cᵦ = −1',mean:1.0153,positive:25.4,log:.0144,median:1.000},
  {label:'Rising estimation error',regime:'Run 8',mean:1.0287,positive:24.9,log:.0236,median:1.000}
];

export function calculateMarketDistribution(input={}) {
  const p={...MARKET_DEFAULTS,draws:64,...input},r=calculateMarket(p),draws=clamp(Math.round(p.draws),1,2048),bins=16,rng=randomGenerator(p.seed);
  const all=new Array(bins).fill(0),selected=new Array(bins).fill(0),samples=[];
  let allSum=0,selectedSum=0;
  const bin=value=>r.sigma===0?Math.floor(bins/2):clamp(Math.floor(((value/100-1)/r.sigma+1)*bins/2),0,bins-1);
  for(let d=0;d<draws;d++){
    const bids=Array.from({length:r.n},()=>100*(1+r.sigma*(2*rng()-1)));
    const winner=p.rule==='mean'?bids.reduce((a,b)=>a+b,0)/r.n:Math.max(...bids);
    bids.forEach(value=>{all[bin(value)]++;allSum+=value;});
    selected[bin(winner)]++;selectedSum+=winner;
    samples.push({bids,winner});
  }
  const expectedBins=Array.from({length:bins},(_,j)=>r.sigma===0?(j===Math.floor(bins/2)?1:0):p.rule==='max'?((j+1)/bins)**r.n-(j/bins)**r.n:null);
  return {...r,draws,bins,all,selected,allProbability:all.map(x=>x/(draws*r.n)),selectedProbability:selected.map(x=>x/draws),expectedBins,
    allMean:allSum/(draws*r.n),selectedMean:selectedSum/draws,expectedSelected:100*(1+r.premium),samples,last:samples.at(-1)};
}

export function reviewRankings(input={}) {
  const r=calculateReview(input),a=[...r.papers].sort((x,y)=>y.a-x.a||x.rank-y.rank),b=[...r.papers].sort((x,y)=>y.b-x.b||x.rank-y.rank);
  const rankA=new Map(a.map((p,i)=>[p.rank,i+1])),rankB=new Map(b.map((p,i)=>[p.rank,i+1]));
  return {...r,a,b,rankA,rankB,changed:r.papers.filter(p=>p.acceptA!==p.acceptB),selectedRankA:rankA.get(r.selected.rank),selectedRankB:rankB.get(r.selected.rank)};
}

export function calculateGateCoverage(input={}) {
  const p={...FUNNEL_DEFAULTS,...input},r=calculateFunnel(p),miss=r.g===1?0:clamp(p.miss,0,100);
  return {miss,survive:100-miss,auditShare:clamp(p.audit,0,100)/100,expectedInspected:miss*clamp(p.audit,0,100)/100};
}

function gaussian(rng) { return Math.sqrt(-2*Math.log(Math.max(1e-10,rng())))*Math.cos(2*Math.PI*rng()); }
export function calculateReview(input=REVIEW_DEFAULTS) {
  const p={...REVIEW_DEFAULTS,...input},N=80,s=clamp(p.spread,20,150)/100,noise=clamp(p.noise,0,200)/100,m=clamp(Math.round(p.reviewers),1,6),k=Math.round(N*clamp(p.acceptance,10,60)/100);
  const latentRng=randomGenerator(409),reviewRng=randomGenerator(p.seed);
  const signals=Array.from({length:N},()=>gaussian(latentRng)).sort((a,b)=>b-a);
  const papers=signals.map((q,i)=>{
    const reviewErrorsA=[],reviewErrorsB=[];
    for(let j=0;j<6;j++){reviewErrorsA.push(gaussian(reviewRng));reviewErrorsB.push(gaussian(reviewRng));}
    const a=noise*reviewErrorsA.slice(0,m).reduce((sum,v)=>sum+v,0),b=noise*reviewErrorsB.slice(0,m).reduce((sum,v)=>sum+v,0);
    return {rank:i+1,q:q*s,a:q*s+a/m,b:q*s+b/m,reviewErrorsA,reviewErrorsB};
  });
  const orderA=[...papers].sort((a,b)=>b.a-a.a||a.rank-b.rank),orderB=[...papers].sort((a,b)=>b.b-a.b||a.rank-b.rank);
  const setA=new Set(orderA.slice(0,k).map(p=>p.rank)),setB=new Set(orderB.slice(0,k).map(p=>p.rank));
  const overlap=[...setA].filter(rank=>setB.has(rank)).length;
  papers.forEach(p=>{p.acceptA=setA.has(p.rank);p.acceptB=setB.has(p.rank);});
  return {N,m,k,signalScale:s,noiseScale:noise,papers,overlap,overlapPct:100*overlap/k,signalMatch:100*papers.filter(p=>p.acceptA&&p.rank<=k).length/k,rho:s*s/(s*s+noise*noise/m),cutA:(orderA[k-1].a+orderA[k].a)/2,cutB:(orderB[k-1].b+orderB[k].b)/2,selected:papers[clamp(Math.round(p.rank),1,N)-1]};
}

export async function initializeSystemsDemos(scope=document) {
  const roots=[...scope.querySelectorAll('[data-systems-demo]')];
  return Promise.all(roots.map(root=>initializeDemoOnce(root,{readyKey:'systemsReady',initialize:async()=>{
    const {initializeDeepSystems}=await import('./systems-deep/controller.js?v=40c8fd55e5384434ee7a');
    initializeDeepSystems({querySelectorAll:()=>[root]});
  }})));
}

if(typeof document!=='undefined') {
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>initializeSystemsDemos(),{once:true});
  else initializeSystemsDemos();
}
