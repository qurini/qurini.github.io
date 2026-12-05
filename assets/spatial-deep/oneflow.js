export const ONEFLOW_ROLES = [
  {name:'Plan', kind:'Initial prefix', input:'Plan the reply. Check both the purchase age and the item’s condition before deciding eligibility.'},
  {name:'Draft', kind:'New instruction', input:'Write two sentences: give the eligibility decision, then explain the policy condition that determines it.'},
  {name:'Critique', kind:'Tool input + instruction', input:'Policy check: purchase age = 20 days; package opened = true. Check the draft against both conditions.'},
  {name:'Revise', kind:'New instruction', input:'Revise for clarity. Keep the decision tied to the item’s condition and avoid promising a refund.'}
];

export function prefillAccounting(prefix,increment,roles){
  return {separate:roles*prefix+increment*roles*(roles-1)/2,shared:prefix+(roles-1)*increment};
}

export function oneflowState(prefix,increment,step){
  const totals=prefillAccounting(prefix,increment,step);
  return {...totals,step,separateNow:prefix+(step-1)*increment,sharedNow:step===1?prefix:increment,contextReprocessed:step};
}

function tokenBlock(label,tokens,context,cached=false){
  return `<span class="sd-input-block ${context?'sd-task-block':''} ${cached?'sd-cached':''}"><b>${label}</b><small>${tokens} tokens${cached?' · cached':''}</small></span>`;
}

export function oneflowTokenRows(prefix,increment,step){
  const separate=Array.from({length:step},(_,i)=>`<div class="sd-oneflow-call ${i===step-1?'sd-call-current':''}"><span class="sd-call-label">${i+1}. ${ONEFLOW_ROLES[i].name}</span><div class="sd-token-line">${tokenBlock('Task + plan',prefix,true)}${Array.from({length:i},(_,j)=>tokenBlock(ONEFLOW_ROLES[j+1].name+' input',increment,false)).join('')}</div></div>`).join('');
  const shared=`<div class="sd-token-line">${tokenBlock('Task + plan',prefix,true,step>1)}${Array.from({length:step-1},(_,j)=>tokenBlock(ONEFLOW_ROLES[j+1].name+' input',increment,false,j<step-2)).join('')}</div><p class="sd-cache-key">${step>1?'Hatched blocks stay cached. Only the newest input is processed now.':'The first call processes the task and planning instruction in both paths.'}</p>`;
  return {separate,shared};
}

export function renderOneflowExample(){
  const rows=oneflowTokenRows(200,50,1);
  return `<div class="sd-oneflow-example" data-context-highlight="true">
  <div class="sd-oneflow-task" id="oneflow-task-context"><span class="sd-real-label">Authored task <span>One model, changing roles</span></span><h3 class="sd-heading sd-heading-4">Reply to a customer asking for a refund.</h3><p><b>Policy:</b> refunds within 30 days, for unopened items only.<br><b>Customer:</b> “I bought it 20 days ago and opened it. Can I get a refund?”</p><div class="sd-check-label sd-oneflow-highlight"><input id="oneflow-highlight-context" type="checkbox" data-highlight-context checked><label for="oneflow-highlight-context">Highlight the reusable task context</label></div><p class="sd-note">The initial prefix contains this task, its policy and the first planning instruction.</p></div>
  <div class="sd-role-strip sd-oneflow-roles" role="group" aria-label="Inspect a workflow role" data-roles>${ONEFLOW_ROLES.map((r,i)=>`<button type="button" data-oneflow-role="${i+1}" aria-pressed="${i===0}" class="${i===0?'sd-current':''}"><span>${i+1}</span> ${r.name}</button>`).join('')}</div>
  <div class="sd-oneflow-scene" role="group" aria-label="Current instruction and input processing">
    <div class="sd-playback" data-playback="oneflow" role="group" aria-label="Workflow playback"><button type="button" data-play aria-pressed="false">Play roles</button><button type="button" data-step>Next</button><button type="button" data-reset>Reset</button><span class="sd-playback-meta"><span data-play-status>Ready</span><span data-play-pace></span></span></div>
    <div class="sd-oneflow-current"><div class="sd-oneflow-scene-heading"><div><span data-count-role>Step 1 of 4</span><h3 class="sd-heading sd-heading-4" data-role-input-title>Plan input</h3></div><a href="#oneflow-task-context">Refund task</a></div><span class="sd-input-kind" data-role-input-kind>${ONEFLOW_ROLES[0].kind}</span><p data-role-input>${ONEFLOW_ROLES[0].input}</p></div>
    <table class="sd-oneflow-matrix"><caption>Illustrative input tokens</caption><thead><tr><td></td><th scope="col">Separate<br>calls</th><th scope="col">Continuing<br>conversation</th></tr></thead><tbody><tr><th scope="row">This step</th><td data-step-separate>200</td><td data-step-shared>200</td></tr><tr><th scope="row">Total so far</th><td data-total-separate>200</td><td data-total-shared>200</td></tr></tbody></table>
    <p class="sd-oneflow-announcement" data-role-caption aria-live="polite">Plan: both paths process the 200-token initial prefix.</p>
  </div>
  <div class="sd-workbench sd-oneflow-workbench"><div class="sd-oneflow-ledger"><div class="sd-prefix-row"><h3 class="sd-heading sd-heading-4">Separate calls</h3><p>Reprocess all visible input at each role.</p><div data-separate class="sd-blocks">${rows.separate}</div></div><div class="sd-prefix-row"><h3 class="sd-heading sd-heading-4">One continuing conversation</h3><p>Keep the prefix cached; append the new input.</p><div data-shared class="sd-blocks">${rows.shared}</div></div><p class="sd-context-reuse" data-context-reuse>Task context processed 1 time in each path.</p></div><div class="sd-controls"><h3 class="sd-heading sd-heading-4">Choose illustrative token sizes</h3><label for="oneflow-prefix">Initial prefix <output data-prefix-value>200 tokens</output><input id="oneflow-prefix" data-prefix type="range" min="100" max="600" step="50" value="200"></label><label for="oneflow-add">New input at each later role <output data-add-value>50 tokens</output><input id="oneflow-add" data-add type="range" min="20" max="120" step="10" value="50"></label></div></div>
  </div>`;
}

// Public paper v1: Table 1 scores and Table 10 reported benchmark cost estimates.
// Single-agent costs use the ideal KV-cache assumption in Section 4.1.
export const ONEFLOW_BENCHMARKS={
  HumanEval:{metric:'pass@1 (%)',context:'Code generation. pass@1 measures how often one final program passes the tests.',score:[91.6,.8,92.1,.4],cost:[.026,.000,.020,.000]},
  MBPP:{metric:'pass@1 (%)',context:'Code generation. pass@1 measures how often one final program passes the tests.',score:[81.1,.4,81.4,.6],cost:[.070,.005,.063,.004]},
  GSM8K:{metric:'Solve rate (%)',context:'Mathematical reasoning. Solve rate is the share of problems answered correctly.',score:[93,.4,93.3,.1],cost:[.623,.001,.387,.000]},
  MATH:{metric:'Solve rate (%)',context:'Mathematical reasoning. Solve rate is the share of problems answered correctly.',score:[53.4,1.4,54.1,.7],cost:[.819,.007,.677,.002]},
  HotpotQA:{metric:'F1 (%)',context:'Question answering. F1 measures overlap between the predicted and reference answers, balancing precision and recall.',score:[73.5,.5,73.5,.5],cost:[.278,.000,.278,.000]},
  DROP:{metric:'F1 (%)',context:'Question answering. F1 measures overlap between the predicted and reference answers, balancing precision and recall.',score:[81.1,.8,81.7,.7],cost:[.322,.000,.284,.001]}
};

export const ONEFLOW_SEARCH_STAGES=[
  {key:'select',label:'Select',actor:'Search rule',title:'Choose a workflow to expand.',
   text:'Keep the initial workflow in the candidate pool alongside up to three leading workflows. Selection mixes exploration with score-based preference.',
   input:['Initial input–output workflow','Leading explored workflows'],output:['One workflow to expand'],handoff:'Its validation errors guide the next proposal.'},
  {key:'design',label:'Design',actor:'Designer meta-model',title:'Propose a code change.',
   text:'The designer uses the selected workflow and its failed validation cases to propose a new arrangement of prompts, tools and routing.',
   input:['Selected workflow code','Validation failure cases'],output:['Proposed workflow code'],handoff:'The proposal passes to a separate critic.'},
  {key:'critique',label:'Critique',actor:'Critic meta-model',title:'Refine the proposed code.',
   text:'The critic inspects the proposal and compares it with candidate workflows, then revises the code and records the reasoning behind its changes.',
   input:['Designer’s proposal','Candidate comparisons'],output:['Runnable workflow.py','Comments explaining revisions'],handoff:'The revised workflow is ready for validation.'},
  {key:'evaluate',label:'Evaluate and record',actor:'Validation runner',title:'Validate and record.',
   text:'Run validation cases and record performance, cost and failures. Attach the new workflow to the tree and record its comparison with its parent.',
   input:['Runnable workflow','Validation cases'],output:['Performance and cost','Failure cases and parent comparison'],handoff:'The next selection uses the updated record. The final choice balances performance and cost.'}
];

export function renderOneflowSearchDetail(key='select'){
  const stage=ONEFLOW_SEARCH_STAGES.find(x=>x.key===key)||ONEFLOW_SEARCH_STAGES[0];
  const list=items=>items.map(item=>`<li>${item}</li>`).join('');
  return `<span class="sd-oneflow-search-actor">${stage.actor}</span><h4 class="sd-heading sd-heading-5">${stage.title}</h4><div class="sd-oneflow-search-transfer"><section><h5 class="sd-heading sd-heading-6">Takes in</h5><ul>${list(stage.input)}</ul></section><section><h5 class="sd-heading sd-heading-6">Produces</h5><ul>${list(stage.output)}</ul></section></div><p class="sd-oneflow-search-handoff">${stage.handoff}</p><details><summary>How this stage works</summary><p>${stage.text}</p></details>`;
}

export function renderOneflowSearch(){
  return `<section class="sd-oneflow-search project-chapter-target" id="oneflow-design" tabindex="-1" aria-labelledby="oneflow-search-title"><div class="sd-subhead"><span>Design the workflow</span><h3 class="sd-heading sd-heading-4" id="oneflow-search-title">The roles are designed before they are executed.</h3></div><p>A designer and a critic revise workflow code during search. A single base model can then execute the chosen workflow’s task roles.</p><div class="sd-oneflow-search-phases" role="group" aria-label="Inspect a workflow-design stage">${ONEFLOW_SEARCH_STAGES.map((stage,i)=>`<button type="button" data-oneflow-search="${stage.key}" aria-pressed="${i===0}" aria-controls="oneflow-search-detail"><span>${i+1}</span>${stage.label}</button>`).join('')}</div><div class="sd-oneflow-search-detail" id="oneflow-search-detail" data-oneflow-search-detail aria-live="polite">${renderOneflowSearchDetail()}</div><p class="sd-note">Original method diagram based on Algorithm 1 and Appendix A.2–A.3; the controls inspect stages, not a recorded search run. <a href="https://arxiv.org/html/2601.12307v1#S3.F2" target="_blank" rel="noopener noreferrer">Published Figure 2</a> · <a href="https://arxiv.org/html/2601.12307v1#A1.SS2" target="_blank" rel="noopener noreferrer">Search procedure</a></p></section>`;
}

export function renderOneflowResultsTable(key='HumanEval'){
  if(!Object.hasOwn(ONEFLOW_BENCHMARKS,key))key='HumanEval';
  const item=ONEFLOW_BENCHMARKS[key];
  const value=(mean,std,digits,money=false)=>`<span class="sd-oneflow-result-mean">${money?'$':''}${mean.toFixed(digits)}</span><span class="sd-oneflow-result-sd">± ${std.toFixed(digits)}</span>`;
  return `<p class="sd-oneflow-benchmark-context">${item.context}</p><table class="sd-oneflow-results-table" aria-describedby="oneflow-cost-assumption"><caption>${key} · GPT-4o mini</caption><thead><tr><th scope="col">Measure</th><th scope="col">Separate calls</th><th scope="col">Continuing execution</th></tr></thead><tbody><tr><th scope="row">${item.metric}</th><td>${value(item.score[0],item.score[1],1)}</td><td>${value(item.score[2],item.score[3],1)}</td></tr><tr><th scope="row">Cost estimate <span>(USD)</span></th><td>${value(item.cost[0],item.cost[1],3,true)}</td><td>${value(item.cost[2],item.cost[3],3,true)}</td></tr></tbody></table>`;
}

export function renderOneflowEvidence(){
  return `<section class="sd-evidence sd-oneflow-evidence project-chapter-target" id="oneflow-results" tabindex="-1" aria-labelledby="oneflow-evidence-title"><h3 class="sd-heading sd-heading-4" id="oneflow-evidence-title">Performance and estimated cost, together.</h3><p>The same OneFlow-designed workflow is evaluated as separate calls and as one continuing conversation.</p><label for="oneflow-benchmark">Benchmark<select id="oneflow-benchmark" data-oneflow-benchmark>${Object.keys(ONEFLOW_BENCHMARKS).map(key=>`<option>${key}</option>`).join('')}</select></label><div data-oneflow-results aria-live="polite">${renderOneflowResultsTable()}</div><p class="sd-oneflow-cost-assumption" id="oneflow-cost-assumption">Reported benchmark values are means ± standard deviations over three runs. For closed-model single-agent execution, the paper estimates costs from final conversations under ideal KV-cache reuse, counting prompts as input and responses as output.</p><p class="sd-note"><a href="https://arxiv.org/html/2601.12307v1#S4.T1" target="_blank" rel="noopener noreferrer">Table 1: performance</a> · <a href="https://arxiv.org/html/2601.12307v1#A1.T10" target="_blank" rel="noopener noreferrer">Table 10: reported cost estimates</a> · <a href="https://arxiv.org/html/2601.12307v1#S4.SS1" target="_blank" rel="noopener noreferrer">Cost-estimation assumption</a>. The simulation argument additionally holds model behavior, visible history, routing and tool conditions fixed.</p></section>`;
}
