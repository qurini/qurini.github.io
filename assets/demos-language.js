const esc = s => String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const card = (title, text, cls='') => `<div class="ld-card ${cls}"><strong>${esc(title)}</strong><p>${esc(text)}</p></div>`;
const code = text => `<pre class="ld-code">${esc(text)}</pre>`;
const badge = (text, good=true) => `<span class="ld-badge ${good?'is-good':'is-alert'}">${esc(text)}</span>`;
const table = (headers, rows) => `<div class="ld-table-wrap"><table><thead><tr>${headers.map(x=>`<th scope="col">${esc(x)}</th>`).join('')}</tr></thead><tbody>${rows.map(row=>`<tr>${row.map((x,i)=>i?`<td>${esc(x)}</td>`:`<th scope="row">${esc(x)}</th>`).join('')}</tr>`).join('')}</tbody></table></div>`;
const select = (key,label,options,value) => ({key,label,type:'select',options,value:value??options[0][0]});
const range = (key,label,min,max,value,step=1) => ({key,label,type:'range',min,max,value,step});
const toggle = (key,label,value=true) => ({key,label,type:'checkbox',value});
const number = (key,label,min,max,value) => ({key,label,type:'number',min,max,value,step:1});
const words = text => text.trim().split(/\s+/).length;
const block = items => `<div class="ld-grid">${items.join('')}</div>`;
const bar = (label,value,max=100) => `<div class="ld-bar"><span>${esc(label)}</span><div><i style="width:${Math.max(0,Math.min(100,value/max*100))}%"></i></div><b>${esc(value.toFixed(1))}%</b></div>`;

export const languageDemos = {
  'context-compression-is-not-one-thing': {
    title:'Follow the relation through a rewrite',
    intro:'Compare three hand-written representations of the same tiny source. Then ask a question that needs its connections.',
    controls:[select('format','Representation',[['relations','Relation lines'],['summary','Topic summary'],['cut','Truncated text']]),select('question','Question',[['work','Where does Orin’s adviser work?'],['adviser','Who advises Orin?']])],
    render:s=>{const texts={relations:'Orin → adviser: Sana.\nSana → workplace: North Lab.',summary:'Orin is advised by an experienced researcher working at a laboratory.',cut:'Orin’s adviser is Sana. Sana works at'};const answer=s.format==='relations'?(s.question==='work'?'North Lab':'Sana'):s.format==='cut'&&s.question==='adviser'?'Sana':'Not recoverable from this representation';return block([card('Source','Orin’s adviser is Sana. Sana works at North Lab.'),`<div class="ld-card"><strong>Representation</strong>${code(texts[s.format])}<small>${words(texts[s.format])} whitespace-separated words; not model tokens.</small></div>`])+`<div class="ld-answer"><span>Available answer</span><strong>${esc(answer)}</strong></div><p class="ld-note">These selected rewrites illustrate evidence loss. They do not rank real compression algorithms.</p>`;}
  },
  'telegraph-english': {
    title:'Choose which details survive',intro:'A compact line can keep timing, attribution, and negation independently. Toggle details and inspect the questions that remain answerable.',
    controls:[toggle('owner','Keep attribution'),toggle('time','Keep timing'),toggle('negation','Keep the negative fact')],
    render:s=>{const text=`${s.owner?'Mira: ':''}opened East clinic${s.time?' in 2024':''}.${s.negation?'\nEast clinic ≠ open Sundays.':''}`;return block([card('Source','Mira opened the East clinic in 2024. The clinic is not open on Sundays.'),`<div class="ld-card"><strong>Selected compact form</strong>${code(text)}</div>`])+`<div class="ld-detail-list">${[['Who opened it?',s.owner?'Mira':'Attribution omitted',s.owner],['When?',s.time?'2024':'Timing omitted',s.time],['Open on Sundays?',s.negation?'No':'Negative fact omitted',s.negation]].map(([q,a,ok])=>`<div><span>${q}</span>${badge(a,ok)}</div>`).join('')}</div>`;}
  },
  'architecture-of-errors': {
    title:'Cover a local failure catalogue',intro:'Activate interventions for a toy deployment. Expanding its scope introduces a failure outside the original catalogue.',
    controls:[toggle('schema','Validate output schema'),toggle('facts','Retrieve source facts'),toggle('tool','Validate tool arguments'),toggle('expand','Expand to a new task family',false)],
    render:s=>{const tasks=[['Malformed output','schema'],['Missing required field','schema'],['Stale reference','facts'],['Unsupported factual answer','facts'],['Missing tool parameter','tool'],['Wrong argument type','tool'],...(s.expand?[['New task: diagram interpretation','uncovered']]:[])];const covered=tasks.filter(x=>s[x[1]]).length;return `<div class="ld-stat"><strong>${covered} / ${tasks.length}</strong><span>illustrative failure types with a matching intervention</span></div><div class="ld-catalogue">${tasks.map(([name,key])=>card(name,s[key]?'Matching intervention active':'No matching intervention',s[key]?'is-covered':'is-open')).join('')}</div><p class="ld-note">Coverage here is a rule lookup, not evidence that an intervention eliminates the error. The paper’s positive result requires explicit assumptions.</p>`;}
  },
  'beyond-exponential-decay': {
    title:'Change the unit of risk',intro:'Compare two mathematical assumptions using the same hypothetical 1% failure probability per exposed decision.',
    controls:[range('length','Sequence length',100,1000,400,20),range('fraction','Consequential decisions per 100 tokens',1,20,5)],
    render:s=>{const k=Math.max(1,Math.round(s.length*s.fraction/100));const all=100*.99**s.length, sparse=100*.99**k;return `<div class="ld-formula">Uniform model: 0.99<sup>${s.length}</sup><br>Decision model: 0.99<sup>${k}</sup></div>${bar('Every token exposes risk',all)}${bar('Only selected decisions expose risk',sparse)}<p class="ld-note">Computed toy probabilities, not measured model reliability. Both curves assume independent equal-risk events; changing dependence would change the calculation again.</p>`;}
  },
  'clarify-then-focus': {
    title:'Reuse statements across questions',intro:'Switch the analytics question. Speaker attribution and source turns stay attached to each selected statement.',
    controls:[select('focus','Evidence to select',[['all','All statements'],['offer','Offer eligibility'],['billing','Billing issue'],['availability','Contact availability']])],
    render:s=>{const rows=[['Customer · turn 1','Customer reports an unexpected bill increase.','billing'],['Agent · turn 2','Agent offers a premium-plan upgrade.','offer'],['Customer · turn 3','Customer declines any upgrade.','offer'],['Customer · turn 4','Customer requests a callback after work.','availability']];return card('Illustrative dialogue','Customer: “My bill went up.” Agent: “Would you like premium?” Customer: “No upgrades. Call me after work.”')+`<div class="ld-statement-list">${rows.map(([who,text,tag])=>`<div class="ld-statement ${s.focus==='all'||s.focus===tag?'is-selected':'is-muted'}"><small>${who} · ${tag}</small><p>${text}</p><span>${s.focus==='all'||s.focus===tag?'Selected':'Outside selected topic'}</span></div>`).join('')}</div><p class="ld-note">A fixed normalization example. No model is interpreting your text; selecting a tag does not itself make a downstream decision.</p>`;}
  },
  'frontier-and-localhost': {
    title:'Edit the scaffold, keep the model fixed',intro:'Choose a failure, activate a corresponding artifact, and decide whether the evidence supports promoting it beyond the original task.',
    controls:[select('issue','Observed failure',[['schema','Wrong output structure'],['fresh','Outdated source value'],['preference','Forgotten user preference']]),select('artifact','Candidate artifact',[['schema','Schema instruction'],['fresh','Source lookup tool'],['preference','Scoped memory']]),select('scope','Evaluation evidence',[['local','Original task only'],['broad','Original and destination tasks']]),toggle('promote','Promote to another context',false)],
    render:s=>{const matched=s.issue===s.artifact,allowed=matched&&(!s.promote||s.scope==='broad');return `<div class="ld-pipeline">${card('Model weights','Fixed throughout this illustration')}${card('Local candidate',matched?'Artifact matches the selected failure':'Artifact addresses a different failure')}${card('Promotion gate',allowed?(s.promote?'Destination evidence supplied':'Keep within original scope'):'Additional matching evidence needed',allowed?'is-covered':'is-open')}</div><p class="ld-note">This is an evidence-scope walkthrough, not an automated test of a real patch. A matching artifact still needs evaluation and rollback.</p>`;}
  },
  'what-survives-learned-symbolic-compression': {
    title:'A consistent code can change a premise',intro:'Change the translated offset while keeping its arithmetic internally consistent. Compare the checker and source-side verdicts.',
    controls:[range('offset','Offset encoded in the compressed representation',2,5,4),toggle('slip','Also inject an internal arithmetic slip',false)],
    render:s=>{const y=2+s.offset,z=2*y+(s.slip?1:0),valid=!s.slip,faithful=s.offset===3&&!s.slip;return block([`<div class="ld-card"><strong>Source</strong>${code('x = 2\ny = x + 3\nz = 2y = 10')}</div>`,`<div class="ld-card"><strong>Compressed code</strong>${code(`x = 2\ny = x + ${s.offset} = ${y}\nz = 2y = ${z}`)}</div>`])+`<div class="ld-verdicts">${card('Internal arithmetic',valid?'Pass: values fit this code':'Fail: declared z does not equal 2y',valid?'is-covered':'is-open')}${card('Agreement with source',faithful?'Preserved in this example':'Changed in this example',faithful?'is-covered':'is-open')}</div><p class="ld-note">A constructed arithmetic example. This simplified check is not the paper’s complete closure-agreement metric.</p>`;}
  },
  'relational-context-compression': {
    title:'Separate the request from the measurement',intro:'Set a token ceiling and the length actually delivered. This example uses the study’s narrow on-target band, at or below the ceiling and no more than 2% short.',
    controls:[range('target','Requested token ceiling',50,500,200,10),number('actual','Delivered token count',1,1000,250)],
    render:s=>{const ratio=s.actual/s.target,on=ratio>=.98&&ratio<=1;const max=Math.max(s.target,s.actual)*1.15;return `<div class="ld-budget"><div><span>Requested</span><i style="width:${s.target/max*100}%"></i><b>${s.target}</b></div><div class="${s.actual>s.target?'is-over':''}"><span>Delivered</span><i style="width:${s.actual/max*100}%"></i><b>${s.actual}</b></div></div>${badge(on?'Inside illustrative target band':s.actual>s.target?'Over the requested ceiling':'Below the narrow target band',on)}<p>Delivered / requested = <strong>${ratio.toFixed(2)}×</strong></p><p class="ld-note">User-selected token counts, not model output. A different delivered length changes resource use even when the request is identical.</p>`;}
  },
  'ripplekb': {
    title:'Edit a fact and follow its consequences',intro:'Change North’s stock. Select the statements your retrieval would return, then see whether the changed set is complete.',
    controls:[range('north','New North stock (original: 6 crates)',0,18,14),toggle('n','Retrieve North stock'),toggle('total','Retrieve combined stock'),toggle('threshold','Retrieve capacity statement'),toggle('south','Retrieve South stock',false),toggle('hours','Retrieve opening hours',false)],
    render:s=>{const old=6+8,next=s.north+8;const baseUnder=old<20,newUnder=next<20;const items=[['n','North inventory',`North holds ${s.north} crates.`,s.north!==6],['total','Regional summary',`Combined stock is ${next} crates.`,next!==old],['threshold','Capacity report',`Combined stock is ${newUnder?'below':'at or above'} 20 crates.`,newUnder!==baseUnder],['south','South inventory','South holds 8 crates.',false],['hours','Operations note','North opens at dawn.',false]];const affected=items.filter(x=>x[3]),found=affected.filter(x=>s[x[0]]).length;return `<div class="ld-ripple-map">${items.map(([key,title,text,changed])=>`<div class="ld-card ${changed?'is-changed':''} ${s[key]?'is-retrieved':''}"><small>${changed?'Changed text':'Unchanged text'} · ${s[key]?'Retrieved':'Not retrieved'}</small><strong>${title}</strong><p>${text}</p></div>`).join('')}</div><div class="ld-verdicts">${card('Changed statements recovered',affected.length?`${found} of ${affected.length}`:'No text changed')}${card('Complete changed-set recovery',affected.length?(found===affected.length?'Yes':'No — at least one changed statement is missing'):'Not applicable',affected.length&&found!==affected.length?'is-open':'is-covered')}</div><p class="ld-note">Toy documents and deterministic recomputation, not benchmark retrieval. Dependencies are North → combined stock → capacity; South and opening hours provide distractors. The capacity sentence changes only when its threshold is crossed.</p>`;}
  },
  'telegraph-reasoning': {
    title:'Recompute a declared check',intro:'Introduce an arithmetic, unit, or symbol error into a small structured trace. The browser evaluates three explicit rules.',
    controls:[number('claim','Declared remaining items',0,20,9),select('unit','Declared unit',[['items','items'],['dollars','dollars']]),toggle('declared','Declare the variable “baked”')],
    render:s=>{const checks=[['Symbol rule',s.declared,'baked must be declared before use'],['Arithmetic rule',s.declared&&s.claim===9,'16 − 3 − 4 must equal the declared count'],['Unit rule',s.unit==='items','Subtracting item counts yields items']];return code(`GIVEN: total = 16 items; eaten = 3 items${s.declared?'; baked = 4 items':''}\nEQ: remaining = total − eaten − baked\nCHECK: remaining = ${s.claim} ${s.unit}`)+`<div class="ld-rule-list">${checks.map(([name,ok,why])=>`<div>${badge(ok?'Pass':'Fail',ok)}<div><strong>${name}</strong><p>${why}</p></div></div>`).join('')}</div><p class="ld-note">Three-rule browser illustration; it does not run the published linter or a symbolic proof assistant.</p>`;}
  },
  'answer-accuracy-and-trace-verifiability': {
    title:'Move through the four outcome combinations',intro:'For this toy task, the correct answer is 9. The demonstration checker tests only the declared arithmetic check; it does not validate the final-answer field.',
    controls:[number('answer','Final answer submitted',0,20,8),number('check','Declared value for 16 − 3 − 4',0,20,9)],
    render:s=>{const correct=s.answer===9,accepted=s.check===9;return code(`Task: 16 items − 3 eaten − 4 baked = ?\nDeclared check: 16 − 3 − 4 = ${s.check}\nFinal answer: ${s.answer}`)+`<div class="ld-matrix">${[[true,true,'Correct + accepted'],[false,true,'Wrong + accepted'],[true,false,'Correct + rejected'],[false,false,'Wrong + rejected']].map(([c,a,t])=>`<div class="${c===correct&&a===accepted?'is-active':''}">${t}${c===correct&&a===accepted?'<strong>Current example</strong>':''}</div>`).join('')}</div><p class="ld-note">Illustrates two independent contracts. These cells contain no paper frequencies and this intentionally narrow checker is not the study’s implementation.</p>`;}
  },
  'additive-process-rewards': {
    title:'Watch normalization remove a shift and rescale a signal',intro:'Four toy trajectories have process scores 0.1, 0.2, 0.3, 0.4. Change their outcome pattern, the process weight, and a shared reward offset.',
    controls:[select('outcome','Outcome pattern',[['uniform','All outcomes equal (all zero)'],['mixed','Mixed outcomes (0, 0, 1, 1)']]),range('gamma','Process weight γ',0,2,.5,.1),range('shift','Shared reward offset',-2,2,0,.1)],
    render:s=>{const proc=[.1,.2,.3,.4],out=s.outcome==='uniform'?[0,0,0,0]:[0,0,1,1],r=proc.map((v,i)=>out[i]+s.gamma*v+s.shift),mean=r.reduce((a,b)=>a+b,0)/4,sd=Math.sqrt(r.reduce((a,b)=>a+(b-mean)**2,0)/4),a=r.map(v=>sd?((v-mean)/sd):0);return `<div class="ld-formula">Rᵢ = outcomeᵢ + γ · processᵢ + offset<br>Aᵢ = (Rᵢ − mean(R)) / std(R)</div>${table(['Trajectory','Outcome','Process','Reward','Advantage'],r.map((v,i)=>[i+1,out[i],proc[i].toFixed(1),v.toFixed(2),a[i].toFixed(3)]))}<p class="ld-answer">${sd===0?'Zero spread: this illustration returns zero advantages.':s.outcome==='uniform'?'For every positive γ here, the normalized advantages are identical.':'With mixed outcomes, γ changes the relative contributions. The shared offset still cancels.'}</p><p class="ld-note">Exact population-standard-deviation calculation on toy scores, with no epsilon. Real implementations may add an epsilon; this is not a training run.</p>`;}
  },
  'same-family-halo': {
    title:'Change the key, not the predictions',intro:'A synthetic labeler predicts the same five labels throughout. Swap the reference source and watch its apparent agreement change.',
    controls:[select('key','Reference key',[['sibling','Illustrative sibling key'],['cross','Illustrative other-family key']])],
    render:s=>{const pred=['Billing','Cancellation','Technical','Upgrade','Billing'],refs={sibling:['Billing','Cancellation','Technical','Upgrade','Refund'],cross:['Refund','Cancellation','Billing','Upgrade','Refund']},ref=refs[s.key],n=pred.filter((x,i)=>x===ref[i]).length;return `<div class="ld-stat"><strong>${n} / 5</strong><span>agreements with the selected synthetic key</span></div>${table(['Item','Fixed prediction','Selected reference','Agreement'],pred.map((v,i)=>[i+1,v,ref[i],v===ref[i]?'Match':'Different']))}<p class="ld-note">Invented labels chosen to illustrate reference dependence, not observed study data. No gold labels are supplied, so neither key establishes correctness.</p>`;}
  },
  'high-load-call-categorization': {
    title:'Route by the gap between candidates',intro:'A fixed set of five toy calls has different top-two score margins. Raise the gate and see which calls require the LLM picker.',
    controls:[range('threshold','Minimum margin to accept the encoder',0,.5,.2,.05)],
    render:s=>{const rows=[['Unexpected charge','Billing','Refund',.46],['End my contract','Cancellation','Plan change',.32],['Phone will not connect','Network','Device issue',.16],['Change my package','Upgrade','Downgrade',.08],['Payment not reflected','Payment','Billing',.03]],escalated=rows.filter(r=>r[3]<s.threshold).length;return `<div class="ld-pipeline">${card('Encoder accepted',`${rows.length-escalated} illustrative calls`)}${card('LLM picker',`${escalated} illustrative calls`)}</div>${table(['Call','Top candidate','Runner-up','Margin','Route'],rows.map(([call,a,b,g])=>[call,a,b,g.toFixed(2),g>=s.threshold?'Encoder':'Shortlist → LLM']))}<p class="ld-note">Scores are illustrative and not calibrated probabilities. Routing alone provides no accuracy guarantee; the shortlist must still contain the correct label.</p>`;}
  },
  'clusters-are-proposals': {
    title:'From candidate clusters to written categories',intro:'Inspect successive stages in a small billing taxonomy. Duplicate wording can be merged without merging distinct customer intents.',
    controls:[select('stage','Pipeline stage',[['coarse','1 · Coarse category'],['split','2 · Candidate clusters'],['merge','3 · Confirmed merge'],['assign','4 · Definition-based assignment']]),toggle('merge','Stages 3–4: confirm “bill copy” and “invoice copy” as duplicates'),select('call','Stage 4: call to assign',[['copy','Please send a copy of my invoice.'],['late','Why was I charged a late fee?'],['refund','When will my refund arrive?'],['new','I need to change my shipping address.']])],
    render:s=>{const definitions=[['Bill copy','Requests a copy of an existing bill.'],['Invoice copy','Requests a copy of an existing invoice.'],['Late fee','Questions a charge for late payment.'],['Refund status','Asks when an approved refund will arrive.']];if(s.stage==='coarse')return card('Billing','All these call reasons initially share one parent category.');const shown=(s.stage==='merge'||s.stage==='assign')&&s.merge?[["Document copy","Requests a copy of an existing bill or invoice."],...definitions.slice(2)]:definitions;const assignment={copy:s.merge?'Document copy':'Bill copy / invoice copy: duplicate definitions remain',late:'Late fee',refund:'Refund status',new:'Unassigned: no definition fits'}[s.call];return `<div class="ld-catalogue">${shown.map(([title,text])=>card(title,text)).join('')}</div>${s.stage==='assign'?`<div class="ld-answer"><span>Rule-based assignment</span><strong>${esc(assignment)}</strong></div>`:''}<p class="ld-note">Hand-written candidate clusters and assignment rules, not live embeddings or LLM output. The “unassigned” option preserves the boundary of the definitions.</p>`;}
  }
};

export function initialLanguageState(slug) {
  return Object.fromEntries(languageDemos[slug].controls.map(c=>[c.key,c.value]));
}

export function renderLanguageControls(slug) {
  return languageDemos[slug].controls.map(c=>{
    const id=`ld-${slug}-${c.key}`;
    if(c.type==='select')return `<label class="ld-control" for="${id}"><span>${esc(c.label)}</span><select id="${id}" data-key="${c.key}">${c.options.map(([v,text])=>`<option value="${esc(v)}"${v===c.value?' selected':''}>${esc(text)}</option>`).join('')}</select></label>`;
    if(c.type==='checkbox')return `<label class="ld-check" for="${id}"><input id="${id}" type="checkbox" data-key="${c.key}"${c.value?' checked':''}><span>${esc(c.label)}</span></label>`;
    return `<label class="ld-control" for="${id}"><span>${esc(c.label)} <output for="${id}" data-value="${c.key}">${c.value}</output></span><input id="${id}" type="${c.type}" data-key="${c.key}" min="${c.min}" max="${c.max}" step="${c.step}" value="${c.value}"></label>`;
  }).join('');
}

if(typeof document!=='undefined') for(const root of document.querySelectorAll('[data-language-demo]')) {
  const slug=root.dataset.languageDemo,config=languageDemos[slug];
  if(!config)continue;
  const state=initialLanguageState(slug),result=root.querySelector('[data-demo-result]');
  const update=event=>{
    const input=event.target.closest('[data-key]');
    if(!input||!root.contains(input))return;
    const control=config.controls.find(c=>c.key===input.dataset.key);
    if(!control)return;
    let value=input.type==='checkbox'?input.checked:input.value;
    if(control.type==='number'||control.type==='range') {
      if(value===''||!Number.isFinite(Number(value)))return;
      value=Math.max(control.min,Math.min(control.max,Number(value)));
      if(event.type==='change')input.value=String(value);
    }
    state[control.key]=value;
    const output=root.querySelector(`[data-value="${control.key}"]`);
    if(output)output.textContent=String(value);
    result.innerHTML=config.render(state);
  };
  root.addEventListener('input',update);
  root.addEventListener('change',update);
}
