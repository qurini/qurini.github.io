const storyCopy={
 telegrapher:[['Read the source','Three pieces of information determine who qualifies. Keep their colors in view as the wording changes.'],['Identify the claims','The action, deadline, and qualifying condition each carry part of the meaning.'],['Change the representation','The words become a compact fact line. The relation between the facts stays explicit.'],['Check against the source','A shorter representation is useful when the relevant distinctions still survive. Try dropping the condition below.']],
 skillfed:[['Start with the capability','The request says what the agent needs to accomplish, rather than guessing a repository name.'],['Match the request','SkillFed searches the selected catalogue for relevant capabilities. Its public example names these three matches.'],['Compare the capabilities','Caching, bundling, and workspace setup serve different parts of the task. SkillFed builds a deduplicated index so copies of one capability do not crowd out distinct sources.'],['Inspect before adopting','Open the originating entry and check its publisher, purpose, license, and instructions. The source remains the decision point.']]
};
const relationCopy=[['Read the two links','The source describes two parent relationships. Together, they answer a question about a grandparent.'],['Identify what must survive','The identities and the direction of each relationship both matter. A list of names alone would lose that structure.'],['Change the representation','Each sentence becomes a short relation. The endpoints stay attached to their roles.'],['Ask the same question','Follow the two links in both representations. Then drop the endpoint and see which answer is no longer recoverable.']];
const telegramExamples={
 refund:{source:['Refunds are available',' within 30 days',', only for unopened items.'],target:['Refund:',' ≤30 days;',' unopened only.'],labels:['Action','Deadline','Condition'],question:'Does an opened item qualify after 20 days?',answer:'No',toggle:'Try dropping the condition',kept:'Compact answer: No. The unopened-item condition remains explicit.',lost:'Compact answer: Not specified. Without the condition, the deadline alone cannot answer the question.'},
 relation:{source:['Orion’s parent is Vega.',' Vega’s parent',' is Lyra.'],target:['parent(Orion, Vega);',' parent(Vega,',' Lyra).'],labels:['First relation','Second relation','Its endpoint'],question:'Who is Orion’s grandparent?',answer:'Lyra',toggle:'Try dropping the endpoint',kept:'Compact answer: Lyra. Both parent links remain explicit.',lost:'Compact answer: Not specified. The second parent link has lost its endpoint.'}
};
export function storyDelayMs(caption){
 const words=String(caption).trim().split(/\s+/).filter(Boolean).length;
 return Math.min(10000,Math.max(6500,1200+words*220));
}
export function telegramAnswerState(example='refund',omit=false){
 const e=telegramExamples[example];
 return {source:e.answer,compact:omit?'Not specified':e.answer,announcement:omit?e.lost:e.kept};
}
export function storyRevealTarget(rect,viewportHeight,scrollTop=0){
 const top=96,bottom=viewportHeight-24,available=bottom-top;
 if(rect.width<=0||rect.height<=0||available<=0)return null;
 const visible=Math.max(0,Math.min(rect.bottom,bottom)-Math.max(rect.top,top));
 const needsReveal=rect.height<=available?rect.top<top||rect.bottom>bottom:visible<available*.15;
 return needsReveal?Math.max(0,scrollTop+rect.top-top):null;
}

export function initializeInitiatives(scope=document){
 for(const root of scope.querySelectorAll('[data-initiative-demo]')){
  if(root.dataset.initiativeReady)continue;
  const kind=root.dataset.initiativeDemo,copy=storyCopy[kind];if(!copy)continue;
  root.dataset.initiativeReady='true';
  let step=0,timer=null,pendingTimer=null,pendingPlay=false,example='refund';
  const play=root.querySelector('[data-story-play]'),progress=root.querySelector('[data-story-progress]');
  const visual=root.querySelector('[data-story-visual]')||root.querySelector(kind==='telegrapher'?'.telegram-workbench':'.skillfed-pipeline');
  const playText=kind==='telegrapher'?'Play the rewrite':'Play the search path';
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
  const activeCopy=()=>kind==='telegrapher'&&example==='relation'?relationCopy:copy;
  function pause(){
   clearTimeout(timer);clearTimeout(pendingTimer);timer=null;pendingTimer=null;pendingPlay=false;
   play.textContent=reduced.matches?'Advance one step':playText;
   play.setAttribute('aria-label',reduced.matches?'Advance one step; automatic playback is disabled for reduced motion':playText+', with time to read each caption');
   play.setAttribute('aria-pressed','false');root.classList.remove('is-playing');
  }
  function render(){
   const current=activeCopy()[step];root.dataset.storyStep=step;
   root.querySelector('[data-story-label]').textContent=current[0];root.querySelector('[data-story-caption]').textContent=current[1];
   progress.textContent=`Step ${step+1} of ${copy.length}`;
   root.querySelectorAll('[data-pipeline-node]').forEach((node,i)=>{node.classList.toggle('is-current',i===step);node.classList.toggle('is-done',i<step);});
  }
  function restart(){
   step=0;
   if(kind==='telegrapher'&&root.querySelector('[data-telegram-omit]').checked){root.querySelector('[data-telegram-omit]').checked=false;updateTelegram();}
  }
  function next(){if(step===copy.length-1)restart();else step++;render();}
  function sceneVisible(){
   if(!visual||document.hidden)return false;
   const rect=visual.getBoundingClientRect(),bottom=window.innerHeight-24;
   const visible=Math.max(0,Math.min(rect.bottom,bottom)-Math.max(rect.top,96));
   return rect.width>0&&rect.height>0&&rect.right>0&&rect.left<window.innerWidth&&visible>=Math.min(rect.height,bottom-96)*.15;
  }
  function revealScene(){
   if(!visual)return;
   const top=storyRevealTarget(visual.getBoundingClientRect(),window.innerHeight,window.scrollY);
   if(top!==null)window.scrollTo({top,behavior:reduced.matches?'instant':'smooth'});
  }
  function schedule(){
   timer=setTimeout(()=>{
    timer=null;if(!sceneVisible()){pause();return;}
    next();if(step===copy.length-1)pause();else schedule();
   },storyDelayMs(activeCopy()[step][1]));
  }
  function beginVisiblePlayback(){
   if(!pendingPlay||!sceneVisible())return;
   clearTimeout(pendingTimer);pendingTimer=null;pendingPlay=false;schedule();
  }
  function start(){
   if(timer!==null||pendingPlay){pause();return;}
   if(document.hidden){pause();return;}
   if(reduced.matches){pause();revealScene();next();return;}
   if(step===copy.length-1)restart();render();
   pendingPlay=true;play.textContent='Pause';play.setAttribute('aria-label','Pause the walkthrough');play.setAttribute('aria-pressed','true');root.classList.add('is-playing');
   revealScene();beginVisiblePlayback();
   if(pendingPlay)pendingTimer=setTimeout(()=>{if(sceneVisible())beginVisiblePlayback();else pause();},1200);
  }
  play.addEventListener('click',start);
  root.querySelector('[data-story-next]').addEventListener('click',()=>{pause();revealScene();next();});
  root.querySelector('[data-story-reset]').addEventListener('click',()=>{
   pause();step=0;
   if(kind==='telegrapher'){root.querySelector('[data-telegram-omit]').checked=false;updateTelegram();}
   else{showMatch('turbo');showTool('skills');root.querySelectorAll('[data-wish-part]').forEach(n=>n.classList.remove('is-matched'));}
   render();
  });
  document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();});
  window.addEventListener('pagehide',pause);
  if(visual&&'IntersectionObserver'in window){
   const observer=new IntersectionObserver(entries=>{
    const entry=entries.find(e=>e.target===visual);if(!entry)return;
    if(pendingPlay){if(entry.isIntersecting&&sceneVisible())beginVisiblePlayback();}
    else if(!entry.isIntersecting||!sceneVisible())pause();
   },{rootMargin:'-96px 0px -24px 0px',threshold:[0,.15]});
   observer.observe(visual);
  }else{
   window.addEventListener('scroll',()=>{if(pendingPlay)beginVisiblePlayback();else if(timer!==null&&!sceneVisible())pause();},{passive:true});
  }
  reduced.addEventListener('change',()=>{pause();root.classList.toggle('reduce-motion',reduced.matches);});
  root.classList.toggle('reduce-motion',reduced.matches);
  root.addEventListener('click',event=>{if(event.target.closest('a'))pause();});
  function updateTelegram(){
   const e=telegramExamples[example],omit=root.querySelector('[data-telegram-omit]').checked,result=telegramAnswerState(example,omit);
   root.classList.toggle('condition-omitted',omit);
   root.querySelectorAll('[data-fact]').forEach((n,i)=>n.textContent=e.source[i]);
   root.querySelectorAll('[data-target-fact]').forEach((n,i)=>{n.textContent=i===2&&omit?(example==='refund'?'':' …)'):e.target[i];});
   root.querySelectorAll('.fact-legend span').forEach((n,i)=>n.textContent=e.labels[i]);
   root.querySelectorAll('.telegram-facts span').forEach((n,i)=>n.textContent=i===2&&omit?'Missing':e.labels[i]);
   root.querySelector('[data-telegram-question]').textContent=e.question;
   root.querySelector('[data-telegram-source-answer]').textContent=result.source;
   root.querySelector('[data-telegram-target-answer]').textContent=result.compact;
   root.querySelector('[data-telegram-toggle-label]').textContent=e.toggle;
   const announcement=root.querySelector('[data-telegram-result]');
   if(announcement.textContent!==result.announcement)announcement.textContent=result.announcement;
  }
  root.querySelector('[data-telegram-omit]')?.addEventListener('change',()=>{pause();step=3;render();updateTelegram();});
  root.querySelectorAll('[data-telegram-example]').forEach(button=>button.addEventListener('click',()=>{pause();example=button.dataset.telegramExample;step=0;root.querySelector('[data-telegram-omit]').checked=false;root.querySelectorAll('[data-telegram-example]').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));updateTelegram();render();}));
  const descriptions={skills:'Find reusable instructions for a task, then inspect the originating repository.',packages:'Find software packages for a capability, then inspect their documentation and releases.',research:'Find research relevant to the task, then read the paper and its evidence.'};
  const matches={turbo:{name:'turborepo',publisher:'vercel',repo:'vercel/turborepo',path:'vercel/turborepo/turborepo',why:'The request asks for Turbo remote caching. This entry points to Turborepo’s own repository.',part:'caching'},tsdown:{name:'tsdown',publisher:'rolldown',repo:'rolldown/tsdown',path:'rolldown/tsdown/tsdown',why:'The request asks for a fast bundler. This entry points to tsdown’s package-bundling project.',part:'bundler'},pnpm:{name:'Pnpm Workspace',publisher:'oakoss',repo:'oakoss/agent-skills',path:'oakoss/agent-skills/pnpm-workspace',why:'The request asks for pnpm workspace organization. This entry points to a published agent skill for that task.',part:'workspace'}};
  function showMatch(key){
   const m=matches[key];root.querySelectorAll('[data-skillfed-match]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.skillfedMatch===key)));
   root.querySelector('[data-match-name]').textContent=m.name;root.querySelector('[data-match-why]').textContent=m.why;root.querySelector('[data-match-publisher]').textContent=m.publisher;
   const source=root.querySelector('[data-match-source]');source.textContent=m.repo;source.href='https://github.com/'+m.repo;root.querySelector('[data-match-entry]').href='https://skillfed.io/'+m.path;
   root.querySelectorAll('[data-wish-part]').forEach(n=>n.classList.toggle('is-matched',n.dataset.wishPart===m.part));
  }
  function showTool(key){
   root.querySelectorAll('[data-skillfed-tool]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.skillfedTool===key)));
   root.querySelector('[data-skillfed-method]').textContent='find_'+key;root.querySelector('[data-skillfed-description]').textContent=descriptions[key];
  }
  root.querySelectorAll('[data-skillfed-match]').forEach(button=>button.addEventListener('click',()=>{pause();step=3;render();showMatch(button.dataset.skillfedMatch);}));
  root.querySelectorAll('[data-skillfed-tool]').forEach(button=>button.addEventListener('click',()=>{pause();showTool(button.dataset.skillfedTool);}));
  render();if(kind==='telegrapher')updateTelegram();pause();
 }
}
if(typeof document!=='undefined')initializeInitiatives();
