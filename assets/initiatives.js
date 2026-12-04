const storyCopy={
 telegrapher:[['Read the source','Three pieces of information determine who qualifies. Keep their colors in view as the wording changes.'],['Identify the claims','The action, deadline, and qualifying condition each carry part of the meaning.'],['Change the representation','The words become a compact fact line. The relation between the facts stays explicit.'],['Check against the source','A shorter representation is useful when the relevant distinctions still survive. Try dropping the condition below.']],
 skillfed:[['Start with the capability','The request says what the agent needs to accomplish, rather than guessing a repository name.'],['Match the request','SkillFed searches the selected catalogue for relevant capabilities. Its public example names these three matches.'],['Compare the capabilities','Caching, bundling, and workspace setup serve different parts of the task. SkillFed builds a deduplicated index so copies of one capability do not crowd out distinct sources.'],['Inspect before adopting','Open the originating entry and check its publisher, purpose, license, and instructions. The source remains the decision point.']]
};
const telegramExamples={
 refund:{source:['Refunds are available',' within 30 days',', only for unopened items.'],target:['Refund:',' ≤30 days;',' unopened only.'],labels:['Action','Deadline','Condition'],question:'Does an opened item qualify after 20 days?',answer:'No',toggle:'Try dropping the condition',kept:'The condition stays explicit: an opened item does not qualify.',lost:'The compact text no longer says whether opened items qualify. The deadline alone cannot answer the question.'},
 relation:{source:['Orion’s parent is Vega.',' Vega’s parent',' is Lyra.'],target:['parent(Orion, Vega);',' parent(Vega,',' Lyra).'],labels:['First relation','Second relation','Its endpoint'],question:'Who is Orion’s grandparent?',answer:'Lyra',toggle:'Try dropping the endpoint',kept:'Both links remain explicit: following Orion → Vega → Lyra identifies the grandparent.',lost:'Orion still points to Vega, but the second link has no endpoint. The compact text cannot identify the grandparent.'}
};
for(const root of document.querySelectorAll('[data-initiative-demo]')){
 const kind=root.dataset.initiativeDemo,copy=storyCopy[kind];let step=0,timer=null,example='refund';
 const play=root.querySelector('[data-story-play]'),progress=root.querySelector('[data-story-progress]');
 const playText=kind==='telegrapher'?'Play the rewrite':'Play the search path';
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 function pause(){clearTimeout(timer);timer=null;play.textContent=playText;play.setAttribute('aria-pressed','false');root.classList.remove('is-playing');}
 function render(){const activeCopy=kind==='telegrapher'&&example==='relation'?[['Read the two links','The source describes two parent relationships. Together, they answer a question about a grandparent.'],['Identify what must survive','The identities and the direction of each relationship both matter. A list of names alone would lose that structure.'],['Change the representation','Each sentence becomes a short relation. The endpoints stay attached to their roles.'],['Ask the same question','Follow the two links in both representations. Then drop the endpoint and see which answer is no longer recoverable.']]:copy;root.dataset.storyStep=step;root.querySelector('[data-story-label]').textContent=activeCopy[step][0];root.querySelector('[data-story-caption]').textContent=activeCopy[step][1];progress.textContent=`Step ${step+1} of ${copy.length}`;root.querySelectorAll('[data-pipeline-node]').forEach((node,i)=>{node.classList.toggle('is-current',i===step);node.classList.toggle('is-done',i<step);});}
 function next(){step=Math.min(step+1,copy.length-1);render();}
 function schedule(){timer=setTimeout(()=>{next();if(step===copy.length-1)pause();else schedule();},2800);}
 play.addEventListener('click',()=>{if(timer){pause();return;}if(step===copy.length-1)step=0;render();play.textContent='Pause';play.setAttribute('aria-pressed','true');root.classList.add('is-playing');schedule();});
 root.querySelector('[data-story-next]').addEventListener('click',()=>{pause();if(step===copy.length-1)step=-1;next();});
 root.querySelector('[data-story-reset]').addEventListener('click',()=>{pause();step=0;if(kind==='telegrapher'){root.querySelector('[data-telegram-omit]').checked=false;updateTelegram();}else{showMatch('turbo');root.querySelectorAll('[data-wish-part]').forEach(n=>n.classList.remove('is-matched'));}render();});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();});
 if('IntersectionObserver'in window)new IntersectionObserver(entries=>{if(!entries[0].isIntersecting)pause();},{threshold:0}).observe(root);
 reduced.addEventListener('change',()=>pause());
 // Playback is opt-in. Reduced motion presents discrete states without tweening.
 root.classList.toggle('reduce-motion',reduced.matches);reduced.addEventListener('change',()=>root.classList.toggle('reduce-motion',reduced.matches));
 function updateTelegram(){
  const e=telegramExamples[example],omit=root.querySelector('[data-telegram-omit]').checked;
  root.classList.toggle('condition-omitted',omit);
  root.querySelectorAll('[data-fact]').forEach((n,i)=>n.textContent=e.source[i]);
  root.querySelectorAll('[data-target-fact]').forEach((n,i)=>{n.textContent=i===2&&omit?(example==='refund'?'':' …)'):e.target[i];});
  root.querySelectorAll('.fact-legend span').forEach((n,i)=>n.textContent=e.labels[i]);
  root.querySelectorAll('.telegram-facts span').forEach((n,i)=>n.textContent=i===2&&omit?'Missing':e.labels[i]);
  root.querySelector('[data-telegram-question]').textContent=e.question;
  root.querySelector('[data-telegram-source-answer]').textContent=e.answer;
  root.querySelector('[data-telegram-target-answer]').textContent=omit?'Not specified':e.answer;
  root.querySelector('[data-telegram-toggle-label]').textContent=e.toggle;
  root.querySelector('[data-telegram-result]').textContent=omit?e.lost:e.kept;
 }
 root.querySelector('[data-telegram-omit]')?.addEventListener('change',()=>{pause();step=3;render();updateTelegram();});
 root.querySelectorAll('[data-telegram-example]').forEach(button=>button.addEventListener('click',()=>{pause();example=button.dataset.telegramExample;step=0;root.querySelector('[data-telegram-omit]').checked=false;root.querySelectorAll('[data-telegram-example]').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));updateTelegram();render();}));
 const descriptions={skills:'Find reusable instructions for a task, then inspect the originating repository.',packages:'Find software packages for a capability, then inspect their documentation and releases.',research:'Find research relevant to the task, then read the paper and its evidence.'};
 const matches={turbo:{name:'turborepo',publisher:'vercel',repo:'vercel/turborepo',path:'vercel/turborepo/turborepo',why:'The request asks for Turbo remote caching. This entry points to Turborepo’s own repository.',part:'caching'},tsdown:{name:'tsdown',publisher:'rolldown',repo:'rolldown/tsdown',path:'rolldown/tsdown/tsdown',why:'The request asks for a fast bundler. This entry points to tsdown’s package-bundling project.',part:'bundler'},pnpm:{name:'Pnpm Workspace',publisher:'oakoss',repo:'oakoss/agent-skills',path:'oakoss/agent-skills/pnpm-workspace',why:'The request asks for pnpm workspace organization. This entry points to a published agent skill for that task.',part:'workspace'}};
 function showMatch(key){const m=matches[key];root.querySelectorAll('[data-skillfed-match]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.skillfedMatch===key)));root.querySelector('[data-match-name]').textContent=m.name;root.querySelector('[data-match-why]').textContent=m.why;root.querySelector('[data-match-publisher]').textContent=m.publisher;const source=root.querySelector('[data-match-source]');source.textContent=m.repo;source.href='https://github.com/'+m.repo;root.querySelector('[data-match-entry]').href='https://skillfed.io/'+m.path;root.querySelectorAll('[data-wish-part]').forEach(n=>n.classList.toggle('is-matched',n.dataset.wishPart===m.part));}
 root.querySelectorAll('[data-skillfed-match]').forEach(button=>button.addEventListener('click',()=>{pause();step=3;render();showMatch(button.dataset.skillfedMatch);}));
 root.querySelectorAll('[data-skillfed-tool]').forEach(button=>button.addEventListener('click',()=>{root.querySelectorAll('[data-skillfed-tool]').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));const key=button.dataset.skillfedTool;root.querySelector('[data-skillfed-method]').textContent='find_'+key;root.querySelector('[data-skillfed-description]').textContent=descriptions[key];}));
 render();if(kind==='telegrapher')updateTelegram();
}

