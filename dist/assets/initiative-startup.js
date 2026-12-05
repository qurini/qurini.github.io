import {failDemoInitialization} from './demo-readiness.js?v=8bb06d343a7db5a3cb3f';

// The readable examples stay available if the interactive module cannot load.
const starts=new WeakMap();
export function initializeInitiativeDemos(scope=document,{loadModule=()=>import('./initiatives.js?v=8bb06d343a7db5a3cb3f')}={}){
 if(starts.has(scope))return starts.get(scope);
 const roots=[...scope.querySelectorAll('[data-initiative-demo]')];
 if(scope.matches?.('[data-initiative-demo]'))roots.unshift(scope);
 if(!roots.length)return Promise.resolve([]);
 for(const root of roots){
  if(root.dataset.initiativeReady==='true')continue;
  const status=root.querySelector('[data-demo-load-status]');
  if(status?.hidden){status.textContent='Loading interactive controls…';status.hidden=false;}
 }
 const work=Promise.resolve().then(loadModule).then(module=>module.initializeInitiatives(scope)).catch(()=>{
  for(const root of roots)failDemoInitialization(root,{readyKey:'initiativeReady'});
  return roots.map(()=>false);
 });
 starts.set(scope,work);
 return work;
}

if(typeof document!=='undefined'){
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>initializeInitiativeDemos(),{once:true});
 else initializeInitiativeDemos();
}
