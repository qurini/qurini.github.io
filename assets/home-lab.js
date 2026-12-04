const lab=document.querySelector('[data-home-lab]');
if(lab){
  const tabs=[...lab.querySelectorAll('[data-lab-tab]')],explode=lab.querySelector('#assembly-explode'),preserve=lab.querySelector('[data-preserve-detail]'),bonus=lab.querySelector('#process-weight');
  const labels={spatial:'Animate assembly',language:'Show the difference',agents:'Animate the weight'};
  const scenes={spatial:lab.querySelector('.assembly-stage'),language:lab.querySelector('.compression-example'),agents:lab.querySelector('.reward-mini')};
  const motion=matchMedia('(prefers-reduced-motion: reduce)');let timer=null,frame=null,playing=null;
  function sceneVisible(kind){const r=scenes[kind].getBoundingClientRect();const available=Math.min(r.bottom,innerHeight)-Math.max(r.top,90);return available>=Math.min(r.height*.35,100);}
  function revealScene(kind){if(!sceneVisible(kind))scenes[kind].scrollIntoView({block:'center',behavior:'instant'});}
  function stop(){const previous=playing;clearTimeout(timer);cancelAnimationFrame(frame);timer=null;frame=null;playing=null;lab.querySelectorAll('[data-home-play]').forEach(b=>{b.textContent=labels[b.dataset.homePlay];b.setAttribute('aria-pressed','false');});if(previous)updates[previous]();}
  function status(kind,text){const node=lab.querySelector(`[data-home-stage="${kind}"]`);if(node.textContent!==text)node.textContent=text;}
  function spatial(announce=true){lab.style.setProperty('--explode',Number(explode.value)/100);if(announce)status('spatial',Number(explode.value)>60?'The parts separate, but their alignment still matters.':Number(explode.value)<20?'Assembled: the housing sits between the base and cover.':'Separate the parts to inspect their relationships.');}
  function language(){const retain=preserve.checked;lab.querySelector('[data-compressed-text]').textContent=retain?'Refund: ≤30 days; unopened only.':'Refund: ≤30 days.';lab.querySelector('[data-compression-feedback]').textContent=retain?'The deadline and eligibility condition survive.':'The shorter text no longer excludes opened items.';lab.querySelector('.compression-example').classList.toggle('detail-lost',!retain);lab.querySelector('[data-home-stage="language"]').textContent=retain?'Both facts remain explicit.':'The condition is gone. The meaning changed.';}
  function agents(announce=true){const value=Number(bonus.value);lab.querySelector('[data-bonus-output]').textContent=value;lab.querySelectorAll('[data-mini-rewards] b').forEach((b,i)=>b.textContent=1+[1,2,4][i]*value);if(announce)status('agents',`Process weight ${value}: the rewards spread out, but their standardized values stay the same.`);}
  const updates={spatial,language,agents};
  tabs.forEach(button=>button.addEventListener('click',()=>{stop();const choice=button.dataset.labTab;tabs.forEach(tab=>tab.setAttribute('aria-pressed',String(tab===button)));lab.querySelectorAll('[data-lab-panel]').forEach(panel=>panel.hidden=panel.dataset.labPanel!==choice);lab.dataset.scene=choice;}));
  for(const [input,key,event] of [[explode,'spatial','input'],[preserve,'language','change'],[bonus,'agents','input']])input.addEventListener(event,()=>{stop();updates[key]();});
  lab.querySelectorAll('[data-home-play]').forEach(button=>button.addEventListener('click',()=>{
    const kind=button.dataset.homePlay;if(playing===kind){stop();return;}stop();revealScene(kind);
    if(motion.matches){if(kind==='language')preserve.checked=!preserve.checked;else if(kind==='spatial')explode.value=Number(explode.value)>50?0:100;else bonus.value=Number(bonus.value)>=10?1:10;updates[kind]();return;}
    playing=kind;button.textContent='Pause';button.setAttribute('aria-pressed','true');
    if(kind==='language'){preserve.checked=true;language();timer=setTimeout(()=>{preserve.checked=false;language();timer=setTimeout(()=>{preserve.checked=true;language();stop();},4500);},3500);return;}
    const input=kind==='spatial'?explode:bonus,max=kind==='spatial'?100:9,min=kind==='spatial'?0:1;
    const start=performance.now();const tick=now=>{if(playing!==kind)return;const t=Math.min(1,(now-start)/5600);const progress=kind==='spatial'?(1-Math.cos(t*2*Math.PI))/2:t;input.value=min+Math.round(progress*max);updates[kind](false);if(t<1)frame=requestAnimationFrame(tick);else stop();};frame=requestAnimationFrame(tick);
  }));
  lab.querySelectorAll('[data-home-reset]').forEach(button=>button.addEventListener('click',()=>{stop();const kind=button.dataset.homeReset;if(kind==='spatial')explode.value=30;if(kind==='language')preserve.checked=true;if(kind==='agents')bonus.value=1;updates[kind]();}));
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});motion.addEventListener('change',stop);
  window.addEventListener('pagehide',stop);
  if('IntersectionObserver'in window){const observer=new IntersectionObserver(()=>{if(playing&&!sceneVisible(playing))stop();},{rootMargin:'-90px 0px 0px 0px',threshold:[0,.35]});Object.values(scenes).forEach(scene=>observer.observe(scene));}
  spatial();language();agents();
}
document.querySelectorAll('[data-jump-topic]').forEach(link=>link.addEventListener('click',()=>document.querySelector(`[data-filter="${link.dataset.jumpTopic}"]`)?.click()));
