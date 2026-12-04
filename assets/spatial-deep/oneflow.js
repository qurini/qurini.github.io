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
  <div class="sd-oneflow-task" id="oneflow-task-context"><span class="sd-real-label">Authored task <span>One model, changing roles</span></span><h4>Reply to a customer asking for a refund.</h4><p><b>Policy:</b> refunds within 30 days, for unopened items only.<br><b>Customer:</b> “I bought it 20 days ago and opened it. Can I get a refund?”</p><div class="sd-check-label sd-oneflow-highlight"><input id="oneflow-highlight-context" type="checkbox" data-highlight-context checked><label for="oneflow-highlight-context">Highlight the reusable task context</label></div><p class="sd-note">The initial prefix contains this task, its policy and the first planning instruction.</p></div>
  <div class="sd-role-strip sd-oneflow-roles" role="group" aria-label="Inspect a workflow role" data-roles>${ONEFLOW_ROLES.map((r,i)=>`<button type="button" data-oneflow-role="${i+1}" aria-pressed="${i===0}" class="${i===0?'sd-current':''}"><span>${i+1}</span> ${r.name}</button>`).join('')}</div>
  <div class="sd-oneflow-scene" role="group" aria-label="Current instruction and input processing">
    <div class="sd-playback" data-playback="oneflow" role="group" aria-label="Workflow playback"><button type="button" data-play aria-pressed="false">Play roles</button><button type="button" data-step>Next</button><button type="button" data-reset>Reset</button><span class="sd-playback-meta"><span data-play-status>Ready</span><span data-play-pace></span></span></div>
    <div class="sd-oneflow-current"><div class="sd-oneflow-scene-heading"><div><span data-count-role>Step 1 of 4</span><h4 data-role-input-title>Plan input</h4></div><a href="#oneflow-task-context">Refund task</a></div><span class="sd-input-kind" data-role-input-kind>${ONEFLOW_ROLES[0].kind}</span><p data-role-input>${ONEFLOW_ROLES[0].input}</p></div>
    <table class="sd-oneflow-matrix"><caption>Illustrative input tokens</caption><thead><tr><td></td><th scope="col">Separate<br>calls</th><th scope="col">Continuing<br>conversation</th></tr></thead><tbody><tr><th scope="row">This step</th><td data-step-separate>200</td><td data-step-shared>200</td></tr><tr><th scope="row">Total so far</th><td data-total-separate>200</td><td data-total-shared>200</td></tr></tbody></table>
    <p class="sd-oneflow-announcement" data-role-caption aria-live="polite">Plan: both paths process the 200-token initial prefix.</p>
  </div>
  <div class="sd-workbench sd-oneflow-workbench"><div class="sd-oneflow-ledger"><div class="sd-prefix-row"><h4>Separate calls</h4><p>Reprocess all visible input at each role.</p><div data-separate class="sd-blocks">${rows.separate}</div></div><div class="sd-prefix-row"><h4>One continuing conversation</h4><p>Keep the prefix cached; append the new input.</p><div data-shared class="sd-blocks">${rows.shared}</div></div><p class="sd-context-reuse" data-context-reuse>Task context processed 1 time in each path.</p></div><div class="sd-controls"><h4>Choose illustrative token sizes</h4><label for="oneflow-prefix">Initial prefix <output data-prefix-value>200 tokens</output><input id="oneflow-prefix" data-prefix type="range" min="100" max="600" step="50" value="200"></label><label for="oneflow-add">New input at each later role <output data-add-value>50 tokens</output><input id="oneflow-add" data-add type="range" min="20" max="120" step="10" value="50"></label></div></div>
  </div>`;
}
