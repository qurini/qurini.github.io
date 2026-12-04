import {failDemoInitialization} from './demo-readiness.js?v=eb71e70fe642069d41de';

// Keep the static example usable if the larger controller dependency graph fails.
const starts = new WeakMap();
export function initializeOneflowDemo(scope=document,{loadModule=()=>import('./demos-spatial.js?v=eb71e70fe642069d41de')}={}) {
  if(starts.has(scope))return starts.get(scope);
  const roots=[...scope.querySelectorAll('[data-spatial-demo="oneflow"]')];
  if(!roots.length)return Promise.resolve([]);
  for(const root of roots){
    const status=root.querySelector('[data-demo-load-status]');
    if(status){status.textContent='Loading interactive controls…';status.hidden=false;}
  }
  const work=Promise.resolve().then(loadModule).then(module=>module.initializeSpatialDemos(scope)).catch(()=>{
    for(const root of roots)failDemoInitialization(root,{readyKey:'spatialReady'});
    return roots.map(()=>false);
  });
  starts.set(scope,work);
  return work;
}

if(typeof document!=='undefined'){
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>initializeOneflowDemo(),{once:true});
  else initializeOneflowDemo();
}
