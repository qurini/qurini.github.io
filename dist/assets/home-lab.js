const lab=document.querySelector('[data-home-lab]');
if(lab){
  const tabs=[...lab.querySelectorAll('[data-lab-tab]')];
  tabs.forEach(button=>button.addEventListener('click',()=>{
    const choice=button.dataset.labTab;
    tabs.forEach(tab=>tab.setAttribute('aria-pressed',String(tab===button)));
    lab.querySelectorAll('[data-lab-panel]').forEach(panel=>panel.hidden=panel.dataset.labPanel!==choice);
    lab.dataset.scene=choice;
  }));
  const explode=lab.querySelector('#assembly-explode');
  const separate=()=>lab.style.setProperty('--explode',Number(explode.value)/100);
  explode.addEventListener('input',separate);separate();
  lab.querySelector('[data-preserve-detail]').addEventListener('change',event=>{
    const retain=event.target.checked;
    lab.querySelector('[data-compressed-text]').textContent=retain?'Refund: ≤30 days; unopened only.':'Refund: ≤30 days.';
    lab.querySelector('[data-compression-feedback]').textContent=retain?'The deadline and eligibility condition survive.':'The shorter text now permits refunds for opened items.';
    lab.querySelector('.compression-example').classList.toggle('detail-lost',!retain);
  });
  lab.querySelector('#reward-bonus').addEventListener('input',event=>{
    const bonus=Number(event.target.value);
    lab.querySelector('[data-bonus-output]').textContent=bonus;
    lab.querySelectorAll('[data-mini-rewards] b').forEach((b,i)=>b.textContent=[1,2,4][i]+bonus);
  });
}
document.querySelectorAll('[data-jump-topic]').forEach(link=>link.addEventListener('click',()=>{
  document.querySelector(`[data-filter="${link.dataset.jumpTopic}"]`)?.click();
}));
