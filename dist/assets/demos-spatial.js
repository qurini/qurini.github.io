import {REVIEWED_ASSETS} from './spatial-deep/reviewed-assets.js?v=eb71e70fe642069d41de';
import {verifyCCPOCase,reviewedFailureMessage,viewSceneSummary} from './spatial-deep/reviewed-content.js?v=eb71e70fe642069d41de';
import { ONEFLOW_ROLES, prefillAccounting, oneflowState, oneflowTokenRows,renderOneflowSearchDetail,renderOneflowResultsTable } from './spatial-deep/oneflow.js?v=eb71e70fe642069d41de';
export { prefillAccounting };
import {withResourceDeadline,readRemoteResource} from './spatial-deep/resources.js?v=eb71e70fe642069d41de';
import {initializeDemoOnce,releasePendingControls} from './demo-readiness.js?v=eb71e70fe642069d41de';
function pressed(root,value){root.querySelectorAll('[data-choice]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.choice===value)));}
const q=(root,s)=>root.querySelector(s);
export function setContentIfChanged(node,value,property='textContent'){
 if(node[property]===value)return false;
 node[property]=value;return true;
}
export function contextWeights(context,bandwidth,uniform=false){
 const query=context==='first'?0:1.4,distances=[.15,.85,1.25].map(p=>Math.abs(p-query));
 const a=distances.map(d=>Math.exp(-d/Math.max(.01,bandwidth))),sum=a.reduce((x,y)=>x+y,0);
 const weights=uniform?[1/3,1/3,1/3]:a.map(v=>v/sum);return{query,distances,weights,baseline:weights[0],credit:1-weights[0]};
}
export function routeCheck(route,clearance,layer='same'){
 const r={straight:{gap:-12,connected:true},near:{gap:5,connected:true},wide:{gap:23,connected:true},open:{gap:48,connected:false}}[route];
 return{connected:r.connected,noShort:layer==='other'||r.gap>=0,clear:layer==='other'||r.gap>=clearance,gap:r.gap};
}
function playback(box,{get,set,max,interval=1100,ready=()=>true,visibilityTarget=box,fullScene=false,retainStepFocus=false}){
 if(!box)return{pause(){},update(){}};
 const play=q(box,'[data-play]'),step=q(box,'[data-step]'),reset=q(box,'[data-reset]'),status=q(box,'[data-play-status]'),label=play.textContent,reduced=window.matchMedia('(prefers-reduced-motion: reduce)');let timer=null;
 const observed=visibilityTarget||box,bottomClearance=24;
 // Paper pages have two sticky bars; 140px clears both at desktop and phone widths.
 const topClearance=()=>document.querySelector('.project-nav')?140:Math.max(0,document.querySelector('.header')?.getBoundingClientRect().bottom||0);
 const isVisible=()=>{const r=observed.getBoundingClientRect(),available=window.innerHeight-bottomClearance-topClearance(),visibleHeight=Math.min(r.bottom,window.innerHeight-bottomClearance)-Math.max(r.top,topClearance()),required=fullScene?Math.min(r.height,Math.max(40,available-12)):Math.min(40,r.height);return observed.getClientRects().length>0&&r.width>0&&r.height>0&&visibleHeight>=required&&r.right>0&&r.left<window.innerWidth;};
 const reveal=()=>{if(isVisible())return true;const r=observed.getBoundingClientRect();window.scrollBy({top:r.top-topClearance()-12,behavior:'instant'});return isVisible();};
 const limit=()=>typeof max==='function'?max():max;
 const update=()=>{const atEnd=get()>=limit();step.disabled=!ready()||(!retainStepFocus&&atEnd);if(retainStepFocus)step.setAttribute('aria-disabled',String(!ready()||atEnd));play.disabled=!ready();reset.disabled=!ready();if(!timer)play.textContent=reduced.matches?'Advance one step':label;const pace=q(box,'[data-play-pace]');if(pace)setContentIfChanged(pace,reduced.matches?'Manual steps · reduced motion':(interval/1000)+' seconds per step');};
 const pause=(message)=>{clearInterval(timer);timer=null;play.textContent=reduced.matches?'Advance one step':label;play.setAttribute('aria-pressed','false');if(message)status.textContent=message;update();};
 const forward=()=>{if(!ready())return;set(Math.min(limit(),get()+1));status.textContent='Step '+(get()+1)+' of '+(limit()+1);if(get()>=limit())pause('Complete · replay or reset');update();};
 play.addEventListener('click',()=>{if(timer){pause('Paused');return;}if(!ready())return;if(!reveal()){status.textContent='Open the visualization to start the tour';return;}if(reduced.matches){if(get()>=limit()){set(0);status.textContent='Step 1 of '+(limit()+1);update();}else forward();return;}if(get()>=limit())set(0);play.textContent='Pause';play.setAttribute('aria-pressed','true');status.textContent='Playing';timer=setInterval(()=>{if(document.hidden||!isVisible()){pause('Paused outside the visible page');return;}forward();},interval);update();});
 step.addEventListener('click',()=>{if(!ready()||get()>=limit())return;pause();forward();if(fullScene)reveal();});reset.addEventListener('click',()=>{pause('Reset');set(0);update();if(fullScene)reveal();});
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&timer)pause('Paused while the page is hidden');});
 window.addEventListener('pagehide',()=>pause());reduced.addEventListener('change',()=>pause('Motion preference changed'));
 if(typeof IntersectionObserver!=='undefined')new IntersectionObserver(()=>{if(!isVisible()&&timer)pause('Paused outside the visible page');},{threshold:0,rootMargin:`-${topClearance()}px 0px -${bottomClearance}px 0px`}).observe(observed);
 let details=box.closest('details');while(details){const enclosing=details;enclosing.addEventListener('toggle',()=>{if(!enclosing.open)pause('Paused while the trace is closed');});details=enclosing.parentElement?.closest('details');}
 update();return{pause,update,reveal};
}
function manualViewWins(root,controller){
 root.addEventListener('click',event=>{if(event.target.closest('[data-camera]'))controller.pause('Manual camera selected');});
 root.addEventListener('pointerdown',event=>{if(event.target.closest('canvas,[data-camera]'))controller.pause('Manual view selected');});
 root.addEventListener('keydown',event=>{if(event.target.matches('canvas')&&['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','+','-'].includes(event.key))controller.pause('Manual view selected');});
}
function focusLoadedViewer(viewer,button,hadFocus){
 if(hadFocus&&(document.activeElement===button||document.activeElement===document.body))viewer.canvas.focus({preventScroll:true});
}
const TRACE_LOCATIONS={ct1:'countertop 1',to1:'toilet 1',tph1:'toilet-paper hanger',ca1:'cabinet 1',ca2:'cabinet 2',th1:'towel holder',bb1:'bathtub basin',sb1:'sink basin'};
export function releasedTraceStep(rows,at){
 const index=Math.max(0,Math.min(rows.length-1,Math.floor(at))),[kind,loc]=rows[index];
 const label=TRACE_LOCATIONS[loc]||(kind==='invalid'?'Invalid action':kind==='action'?'Local action':'Unspecified location');
 return{index,label,kind,ended:at>=rows.length-1,qualifier:kind==='target'?'Target location':kind==='goal'?'Goal location':kind==='action'?'The source records a local action without its text':kind==='invalid'?'The source marks this action invalid':'Recorded location'};
}
function modelWorkbench(root,kind){
 let viewer=null,pending=false;const load=q(root,'[data-load-3d]'),host=q(root,'[data-gl-host]'),status=q(root,'[data-load-status]');
 const buttonStates=()=>root.querySelectorAll('[data-camera]').forEach(b=>b.disabled=!viewer);buttonStates();
 const start=async()=>{if(viewer||pending)return viewer;const hadFocus=document.activeElement===load;pending=true;load.disabled=true;status.textContent='Loading the official 3D model…';try{
  viewer=await withResourceDeadline(async signal=>{const module=await import('./spatial-deep/viewers.js?v=eb71e70fe642069d41de');signal.throwIfAborted();return module.loadModelWorkbench(host,{kind,signal,onPick(index){const select=q(root,'[data-part]');if(select)select.value=String(index);const text=q(root,'[data-part-caption]');if(text)text.textContent=index<0?'All ten component instances are shown.':`Instance ${index+1} selected. ${[1,3,6].includes(index)?'This library shape appears three times in the assembly.':[5,9].includes(index)?'This library shape appears twice in the assembly.':'This shape appears once in this assembly.'}`;}})});
  host.classList.add('sd-loaded');focusLoadedViewer(viewer,load,hadFocus);q(root,'[data-load-cover]').hidden=true;root.querySelectorAll('[data-part],[data-explode]').forEach(e=>e.disabled=false);buttonStates();root.dispatchEvent(new CustomEvent('spatial-model-ready'));return viewer;
 }catch(error){viewer?.dispose();viewer=null;host.classList.remove('sd-loaded');q(root,'[data-load-cover]').hidden=false;root.querySelectorAll('[data-part],[data-explode]').forEach(e=>e.disabled=true);buttonStates();status.textContent=reviewedFailureMessage(error)||(error.name==='TimeoutError'?'Loading took longer than 30 seconds. Retry or open the official project.':'The model could not load here. Retry or use the official project link.');load.disabled=false;load.textContent='Try the 3D model again';}finally{pending=false;}};
 load.addEventListener('click',start);root.querySelectorAll('[data-camera]').forEach(b=>b.addEventListener('click',()=>viewer?.preset(b.dataset.camera)));
 return{start,get viewer(){return viewer;}};
}
function initSpatial(root){
if(root.dataset.spatialReady)return;
const type=root.dataset.spatialDemo;
if(type!=='oneflow')root.dataset.spatialReady='true';
let oneflowPlayback;
// These visible readouts accompany native controls; animation must not turn them into live announcements.
root.querySelectorAll('[data-flow-time],[data-frame],[data-explode-value]').forEach(node=>node.setAttribute('aria-live','off'));
if(type==='omnicad'){
 const model=modelWorkbench(root,'omnicad');let tour=0;
 const lenses={
 identity:['Count instances, not just shapes.','The orange components share one library shape. Their identities must remain separate when recovering the assembly.','ColorView · average identification',[['Non-repeated',95.1],['Repeated',26.4]]],
 pose:['Placement is its own prediction.','After selecting a library part, the model must recover a position and orientation for each copy. Exploding the reference makes the distinct placements easier to see.','One-shot · best Pos@10',[['Position metric',27.9]]],
 mates:['Geometry also has relationships.','Mate constraints specify how component pairs fit, such as concentric or coincident relationships. The workbench shows the reference geometry; the paper separately measures the predicted mate graph.','One-shot · best graph similarity',[['Graph similarity',23.3]]]
 };
 root.querySelectorAll('[data-choice]').forEach(b=>b.addEventListener('click',()=>{pressed(root,b.dataset.choice);const [h,t,label,rows]=lenses[b.dataset.choice];q(root,'[data-lens]').innerHTML='<strong>'+h+'</strong><p>'+t+'</p>';q(root,'[data-cad-evidence]').innerHTML='<span>'+label+'</span>'+rows.map(([n,v])=>`<div class="sd-result-row"><span>${n}</span><b>${v.toFixed(1)}%</b><i style="--bar:${v}%"></i></div>`).join('');}));
 q(root,'[data-part]').addEventListener('change',e=>{tourControl.pause('Component selected');model.viewer?.choose(Number(e.target.value));});
 const explode=value=>{q(root,'[data-explode]').value=value;q(root,'[data-explode-value]').textContent=value===0?'Assembled':value+'%';model.viewer?.explode(value/100);};q(root,'[data-explode]').addEventListener('input',e=>{tourControl.pause('Separation adjusted');explode(Number(e.target.value));});
 const tourControl=playback(q(root,'[data-playback]'),{get:()=>tour,set:n=>{tour=n;const steps=[[-1,0],[-1,65],[1,65],[3,65],[6,65],[-1,0]];model.viewer?.choose(steps[n][0]);explode(steps[n][1]);},max:5,interval:1800,ready:()=>Boolean(model.viewer),visibilityTarget:q(root,'[data-gl-host]')});manualViewWins(root,tourControl);root.addEventListener('spatial-model-ready',()=>tourControl.update());
}
if(type==='viewnext'){
 let viewer=null,frame=0;const load=q(root,'[data-load-3d]');const cameraControl=playback(q(root,'[data-playback]'),{get:()=>frame,set:n=>viewer?.choose(n),max:()=>viewer?viewer.data.cams.length-1:0,interval:1300,ready:()=>Boolean(viewer),visibilityTarget:q(root,'.sd-camera-layout')});manualViewWins(root,cameraControl);
 root.querySelectorAll('[data-camera]').forEach(b=>{b.disabled=true;b.addEventListener('click',()=>viewer?.preset(b.dataset.camera));});
 load.addEventListener('click',async()=>{const hadFocus=document.activeElement===load;load.disabled=true;q(root,'[data-load-status]').textContent='Loading released cameras and reconstructed points…';try{viewer=await withResourceDeadline(async signal=>{const module=await import('./spatial-deep/viewers.js?v=eb71e70fe642069d41de');signal.throwIfAborted();return module.loadCameraScene(q(root,'[data-gl-host]'),{signal,onSelect(i,c,url){frame=i;q(root,'[data-camera-select]').value=String(i);q(root,'[data-camera-image]').src=url;q(root,'[data-camera-image]').alt=(c.role==='input'?'Reference input':'Generated view '+i)+': Cow in pasture';q(root,'[data-camera-caption]').innerHTML='<b>'+(c.role==='input'?'Input evidence':'Generated viewpoint '+i)+'</b><span>'+(c.role==='input'?'The reference image supplied to the model.':'A released output at the selected camera position. The blue frustum marks its location.')+'</span>';cameraControl.update();}});});q(root,'[data-gl-host]').classList.add('sd-loaded');q(root,'[data-scene-provenance]').textContent=viewSceneSummary(viewer.reviewedCounts);focusLoadedViewer(viewer,load,hadFocus);q(root,'[data-load-cover]').hidden=true;q(root,'[data-camera-select]').innerHTML=viewer.data.cams.map((c,i)=>`<option value="${i}">${c.role==='input'?'Reference input':'Generated view '+i}</option>`).join('');q(root,'[data-camera-select]').value=String(frame);root.querySelectorAll('[data-camera-select],[data-cloud],[data-cameras],[data-camera]').forEach(e=>e.disabled=false);cameraControl.update();}catch(error){viewer?.dispose();viewer=null;q(root,'[data-gl-host]').classList.remove('sd-loaded');q(root,'[data-load-cover]').hidden=false;root.querySelectorAll('[data-camera-select],[data-cloud],[data-cameras],[data-camera]').forEach(e=>e.disabled=true);cameraControl.update();q(root,'[data-load-status]').textContent=reviewedFailureMessage(error)||(error.name==='TimeoutError'?'Loading took longer than 30 seconds. Retry or open the official viewer.':'The 3D view could not load. Retry or use the official viewer link.');load.disabled=false;load.textContent='Try the scene again';}});
 q(root,'[data-camera-select]').addEventListener('change',e=>{cameraControl.pause('View selected');viewer?.choose(Number(e.target.value));});q(root,'[data-cloud]').addEventListener('change',e=>viewer?.showCloud(e.target.checked));q(root,'[data-cameras]').addEventListener('change',e=>viewer?.showCameras(e.target.checked));
 root.querySelectorAll('[data-choice]').forEach(b=>b.addEventListener('click',()=>{pressed(root,b.dataset.choice);q(root,'[data-view-stage]').dataset.viewStage=b.dataset.choice;q(root,'[data-view-method-caption]').textContent=['Source images and camera poses supply the scene evidence.','The model generates sparse anchor views along the target path.','The same model generates dense clips between the anchors.'][Number(b.dataset.choice)];}));
 const base='https://phai-lab.github.io/ViewNext/v/';
 const scenes={dl3dv:{stem:'n_dl3dv_o_165f5af8',n:3,name:'DL3DV',text:'Three posed source images condition this DL3DV trajectory. The generated video can reveal surfaces absent from an individual input.'},robot:{stem:'d_guptalab',n:2,name:'Robot lab',text:'Two source views condition a trajectory through the robot-lab scene. Inspect whether spatial structure remains coherent as the camera moves.'},painting:{stem:'t_bedroom',n:1,name:'Van Gogh’s Bedroom',text:'A single painting supplies the input. Newly revealed geometry is a generated interpretation, not a recovered photographic ground truth.'}};
 const video=q(root,'[data-video]'),slider=q(root,'[data-scrub]');let pending=null,metadataRequested=false;
 const applyPendingSeek=()=>{if(pending===null||video.readyState<1||!Number.isFinite(video.duration)||video.duration<=0)return false;const percent=pending;try{video.currentTime=video.duration*percent/100;}catch{return false;}pending=null;q(root,'[data-frame]').textContent=percent+'%';return true;};
 q(root,'[data-scene]').addEventListener('change',e=>{const s=scenes[e.target.value];pending=null;metadataRequested=false;video.pause();video.preload='none';video.poster=base+s.stem+'_in0.jpg';video.src=base+s.stem+'.mp4';video.load();q(root,'[data-inputs]').innerHTML=Array.from({length:s.n},(_,i)=>'<img data-zoomable src="'+base+s.stem+'_in'+i+'.jpg" alt="'+s.name+' source view '+(i+1)+'" loading="lazy">').join('');q(root,'[data-scene-note]').textContent=s.text;slider.value=0;q(root,'[data-frame]').textContent='0%';});
 slider.addEventListener('input',()=>{pending=Number(slider.value);video.pause();if(applyPendingSeek())return;q(root,'[data-frame]').textContent=pending+'% · loading clip';video.preload='metadata';if(!metadataRequested){metadataRequested=true;video.load();}});
 ['loadedmetadata','durationchange','canplay'].forEach(name=>video.addEventListener(name,()=>{applyPendingSeek();}));
 video.addEventListener('timeupdate',()=>{if(pending!==null)return;if(Number.isFinite(video.duration)&&video.duration>0){const p=Math.round(video.currentTime/video.duration*100);slider.value=p;q(root,'[data-frame]').textContent=p+'%';}});
 video.addEventListener('error',()=>{pending=null;metadataRequested=false;q(root,'[data-frame]').textContent='Clip unavailable';q(root,'[data-scene-note]').innerHTML='This clip could not load. <a href="https://phai-lab.github.io/ViewNext/">Open the official project to view it.</a>';});
}
if(type==='ccpo'){
 let context='first';const names=['Early visit; little exploration','Revisit after several detours','Return after collecting an item'];
 const update=()=>{const bandwidth=Number(q(root,'[data-bandwidth]').value),result=contextWeights(context,bandwidth,q(root,'[data-uniform]').checked),d=result.distances,w=result.weights;q(root,'[data-band]').textContent=bandwidth.toFixed(2);
 q(root,'[data-peers]').innerHTML=w.map((x,i)=>'<div class="sd-peer"><span>'+names[i]+'<small>Distance '+d[i].toFixed(2)+' · illustrative return '+(i===0?1:0)+'</small></span><div class="sd-bar"><i style="width:'+(x*100).toFixed(2)+'%"></i></div><output>'+(x*100).toFixed(1)+'%</output></div>').join('');
 root.querySelectorAll('[data-context-plot]').forEach(plot=>{const compact=plot.dataset.contextPlot==='compact',x=(compact?30:100)+result.query*(compact?170:320),peers=compact?[55.5,174.5,242.5]:[148,372,500];q(plot,'[data-query-marker]').setAttribute('transform',`translate(${x} 75)`);q(plot,'[data-context-links]').innerHTML=peers.map((p,i)=>`<path d="M${x} 98Q${(x+p)/2} 110 ${p} 147" fill="none" stroke="#2455a5" stroke-opacity="${.15+.85*w[i]}" stroke-width="${1+10*w[i]}"/>`).join('');});
 q(root,'[data-baseline]').textContent=w[0].toFixed(3);q(root,'[data-credit]').textContent='+'+(1-w[0]).toFixed(3);q(root,'[data-query]').textContent=context==='first'?'Query: first visit, little exploration so far.':'Query: returning after collecting the target; same observation, different preceding progress.';};
 root.querySelectorAll('[data-choice]').forEach(b=>b.addEventListener('click',()=>{context=b.dataset.choice;pressed(root,context);update();}));q(root,'[data-bandwidth]').addEventListener('input',update);
 q(root,'[data-uniform]').addEventListener('change',update);
 q(root,'[data-future]').addEventListener('change',e=>{q(root,'[data-future-result]').textContent=e.target.value==='progress'?'Illustrative value change: 0.75 − 0.55 = +0.20.':'Illustrative value change: 0.55 − 0.55 = 0.00. The eventual success alone does not make this detour local progress.';});update();
 q(root,'[data-load-traces]').addEventListener('click',async e=>{const b=e.currentTarget,hadFocus=document.activeElement===b;b.disabled=true;b.textContent='Loading released traces…';try{const data=await withResourceDeadline(async signal=>verifyCCPOCase(await readRemoteResource(REVIEWED_ASSETS.ccpo.url,'text',signal),signal));const models=REVIEWED_ASSETS.ccpo.models;const labels={ct1:'countertop',to1:'toilet',tph1:'toilet-paper hanger',ca1:'cabinet 1',ca2:'cabinet 2',th1:'towel holder',bb1:'bathtub basin',sb1:'sink basin'};const target=q(root,'[data-real-traces]');
 const maxStep=Math.max(...models.map(name=>data[name].length))-1;
 target.innerHTML='<div class="sd-playback" data-playback="ccpo-traces" role="group" aria-label="CCPO trace playback"><button type="button" data-play aria-pressed="false">Play recorded steps</button><button type="button" data-step>Step forward</button><button type="button" data-reset>Reset</button><span class="sd-playback-meta"><span data-play-status>First recorded step</span><span data-play-pace></span></span></div><label class="sd-control" for="ccpo-trace-position">Inspect a recorded step <output data-trace-position-value aria-live="off">1</output><input id="ccpo-trace-position" data-trace-position type="range" min="1" max="'+(maxStep+1)+'" value="1"></label><div data-trace-rows></div><p class="sd-caption" data-trace-description></p>';
 let at=0;
 const draw=()=>{
  q(target,'[data-trace-position]').value=at+1;q(target,'[data-trace-position-value]').textContent=at+1;
  q(target,'[data-trace-rows]').innerHTML=models.map(name=>{
   const rows=data[name],current=releasedTraceStep(rows,at);
   const dots=rows.map(([kind,loc],i)=>'<i class="sd-trace-dot '+(i<=at?'sd-trace-seen ':'')+(i===current.index?'sd-trace-current-dot ':'')+(kind==='goal'?'sd-trace-goal':kind==='target'?'sd-trace-target':kind==='action'?'sd-trace-action':'')+'" title="Step '+(i+1)+': '+(TRACE_LOCATIONS[loc]||(kind==='invalid'?'Invalid action':'Local action'))+'">'+(i+1)+'</i>').join('');
   return '<div class="sd-real-trace"><strong>'+name+' <small>'+(current.index+1)+' / '+rows.length+' recorded steps</small></strong><p class="sd-trace-current"><b>'+current.label+'</b><span>'+current.qualifier+(current.ended?' · End of released trace':'')+'</span></p><div aria-hidden="true">'+dots+'</div></div>';
  }).join('');
  q(target,'[data-trace-description]').textContent='Recorded step '+(at+1)+'. Green marks the target cabinet; gold marks the goal location; outlined dots are local actions. Each model’s current record is named above. Spatial distances are not represented.';
 };
 const traceControl=playback(q(target,'[data-playback]'),{get:()=>at,set:n=>{at=n;draw();},max:maxStep,interval:4000,visibilityTarget:q(target,'[data-trace-rows]')});
 q(target,'[data-trace-position]').addEventListener('input',event=>{traceControl.pause('Recorded step selected');at=Number(event.target.value)-1;draw();traceControl.update();});
 draw();if(hadFocus&&(document.activeElement===b||document.activeElement===document.body))q(target,'[data-play]').focus({preventScroll:true});b.hidden=true;
 }catch(error){b.textContent='Retry released trace';b.disabled=false;q(root,'[data-real-traces]').textContent=reviewedFailureMessage(error)||(error.name==='TimeoutError'?'Loading took longer than 30 seconds. Retry or open the official project.':'The trace data could not load. The official project link remains available.');}});
}
if(type==='omnimech'){
 modelWorkbench(root,'omnimech');const lenses={outline:['Different views constrain the same object.','The released drawing gives an overall 64 mm height and 43 mm width. Its isometric view helps relate those orthographic projections.'],holes:['Hole callouts encode manufacturing intent.','The drawing distinguishes four Ø5.50 through holes from four Ø2.50 holes with M3–6H thread and depth callouts. Their diameters, locations and operation types carry different information.'],section:['The section exposes hidden structure.','Section B–B reveals the internal profile, with distinct hole and slot dimensions. A recognizable outer outline does not determine this interior.']};root.querySelectorAll('[data-choice]').forEach(b=>b.addEventListener('click',()=>{pressed(root,b.dataset.choice);const [title,text]=lenses[b.dataset.choice];q(root,'[data-drawing-lens]').innerHTML='<strong>'+title+'</strong><p>'+text+'</p>';}));
 const update=()=>{const x=Number(q(root,'[data-hole-x]').value),d=Number(q(root,'[data-hole-d]').value),center=85+x*6,left=center-d*3,right=center+d*3;q(root,'[data-x-value]').textContent=x+' mm';q(root,'[data-d-value]').textContent=d+' mm';q(root,'[data-hole]').setAttribute('cx',center);q(root,'[data-hole]').setAttribute('r',d*3);q(root,'[data-hole-section]').setAttribute('x',left);q(root,'[data-hole-section]').setAttribute('width',d*6);q(root,'[data-projection]').setAttribute('d',`M${left} 155V350M${right} 155V350`);q(root,'[data-dimension]').textContent='Hole centre x = '+x+' mm · diameter = '+d+' mm';const cx=Math.abs(x-40)<=1,dd=Math.abs(d-12)<=.5;setContentIfChanged(q(root,'[data-mech-check]'),'<strong>'+((cx&&dd)?'Both dimensions agree.':'Recognizable plate. Different engineering result.')+'</strong><p>Centre: '+(cx?'within':'outside')+' ±1 mm. Diameter: '+(dd?'within':'outside')+' ±0.5 mm.</p>','innerHTML');const residuals=q(root,'[data-residuals]');if(residuals)residuals.innerHTML='<span>Centre error <b>'+Math.abs(x-40)+' mm</b></span><span>Diameter error <b>'+Math.abs(d-12)+' mm</b></span>';};
 ['[data-hole-x]','[data-hole-d]'].forEach(s=>q(root,s).addEventListener('input',update));q(root,'[data-reset-mech]').addEventListener('click',()=>{q(root,'[data-hole-x]').value=40;q(root,'[data-hole-d]').value=12;update();});update();
}
if(type==='omnirouting'){
 let route='straight';const routes={straight:{d:'M75 160H585',gap:-12,connected:true,short:true,text:'The straight path connects A to B but intersects the green net.'},near:{d:'M75 160H160V83H460V160H585',gap:5,connected:true,short:false,text:'The close detour avoids contact, but its nearest edge-to-edge clearance is only 5 drawing units.'},wide:{d:'M75 160H160V65H460V160H585',gap:23,connected:true,short:false,text:'The wide detour provides 23 units of edge-to-edge clearance. Raise the requirement above 23 to see it fail.'},open:{d:'M75 160H240',gap:48,connected:false,short:false,text:'The unfinished path avoids the other net but never reaches B. Clearance alone is not connectivity.'}};
 const update=()=>{const r=routes[route],min=Number(q(root,'[data-clearance]').value),other=q(root,'[data-route-layer]').value==='other',check=routeCheck(route,min,other?'other':'same');q(root,'[data-clear-value]').textContent=min+' units';q(root,'[data-route]').setAttribute('d',r.d);q(root,'[data-route]').setAttribute('stroke',other?'#efb96c':'#8abaff');q(root,'[data-route]').setAttribute('stroke-dasharray',other?'12 6':'none');q(root,'[data-route-vias]').style.display=other&&r.connected?'':'none';q(root,'[data-route-vias]').removeAttribute('hidden');q(root,'[data-clearance-envelope]').setAttribute('stroke-width',12+2*min);setContentIfChanged(q(root,'[data-route-checks]'),[[check.connected,'Connected'],[check.noShort,'No short'],[check.clear,'Clearance']].map(([ok,label])=>'<span class="'+(ok?'sd-pass':'sd-fail')+'">'+label+' '+(ok?'✓':'✕')+'</span>').join(''),'innerHTML');q(root,'[data-route-explain]').textContent=other?(r.connected?'The candidate is on separate copper, connected through the two assumed vias. Its projected crossing with the top-layer net does not create contact.':'A separate layer does not complete a missing connection: the path still stops before B.'):r.text;};
 root.querySelectorAll('[data-choice]').forEach(b=>b.addEventListener('click',()=>{route=b.dataset.choice;pressed(root,route);update();}));q(root,'[data-clearance]').addEventListener('input',update);q(root,'[data-route-layer]').addEventListener('change',update);update();
}
if(type==='rac'){
 let direction='decode';const slider=q(root,'[data-flow-time-slider]');
 const update=()=>{const t=Number(slider.value)/100;q(root,'[data-flow-dot]').setAttribute('cx',280+t*160);q(root,'[data-flow-dot]').setAttribute('cy',184);q(root,'[data-flow-time]').textContent='t = '+t.toFixed(2);q(root,'[data-rac-direction]').setAttribute('d',direction==='decode'?'M205 274H515L501 265M515 274L501 283':'M515 274H205L219 265M205 274L219 283');q(root,'[data-rac-direction-label]').textContent=direction==='decode'?'Forward-time decoding':'Reverse-time encoding';q(root,'[data-flow-mobile-dot]').style.left=(t*100)+'%';q(root,'[data-rac-mobile-direction]').textContent=direction==='decode'?'Forward-time decoding':'Reverse-time encoding';root.querySelectorAll('[data-rac-mobile-arrow]').forEach(arrow=>arrow.textContent=direction==='decode'?'↓':'↑');setContentIfChanged(q(root,'[data-flow-caption]'),direction==='decode'?(t===0?'Decode: start from a latent-derived state and integrate toward the image.':t===1?'Decode: the conceptual trajectory has reached the image endpoint.':'Decode: the same field supplies another state update at time t.'):(t===1?'Encode: start from the image and traverse the same field backward.':t===0?'Encode: the conceptual reverse trajectory has reached the latent endpoint.':'Encode: reverse-time integration reuses the learned field.'));};
 const controller=playback(q(root,'[data-playback]'),{get:()=>Math.round((direction==='decode'?Number(slider.value):100-Number(slider.value))/10),set:n=>{slider.value=direction==='decode'?n*10:100-n*10;update();},max:10,interval:400,visibilityTarget:q(root,'.sd-rac-architecture')});
 root.querySelectorAll('[data-choice]').forEach(b=>b.addEventListener('click',()=>{controller.pause('Direction changed');direction=b.dataset.choice;pressed(root,direction);slider.value=direction==='decode'?0:100;update();controller.update();}));slider.addEventListener('input',()=>{controller.pause('Position selected');update();controller.update();});
 const evidence=()=>{const vals={B:[49.5,34.8,32.1],L:[24.1,16.3,14.7],XL:[19.4,12.8,11.2]}[q(root,'[data-rac-scale]').value];q(root,'[data-rac-bars]').innerHTML=vals.map((v,i)=>'<div class="sd-peer"><span>'+['Baseline','+ REPA-E','+ RAC'][i]+' gFID</span><div class="sd-bar '+(i===2?'sd-green':'')+'"><i style="width:'+(v/55*100)+'%"></i></div><output>'+v.toFixed(1)+'</output></div>').join('');};q(root,'[data-rac-scale]').addEventListener('change',evidence);update();evidence();
}
if(type==='oneflow'){
 let step=1;
 const update=()=>{
  const p=Number(q(root,'[data-prefix]').value),a=Number(q(root,'[data-add]').value),state=oneflowState(p,a,step),rows=oneflowTokenRows(p,a,step),role=ONEFLOW_ROLES[step-1];
  q(root,'[data-prefix-value]').textContent=p+' tokens';q(root,'[data-add-value]').textContent=a+' tokens';
  for(const [hook,value] of [['step-separate',state.separateNow],['step-shared',state.sharedNow],['total-separate',state.separate],['total-shared',state.shared]])q(root,'[data-'+hook+']').textContent=value.toLocaleString();
  root.querySelectorAll('[data-oneflow-role]').forEach(button=>{const i=Number(button.dataset.oneflowRole);button.setAttribute('aria-pressed',String(i===step));button.classList.toggle('sd-current',i===step);button.classList.toggle('sd-done',i<step);});
  q(root,'[data-role-input-kind]').textContent=role.kind;q(root,'[data-role-input-title]').textContent=role.name+' input';q(root,'[data-role-input]').textContent=role.input;
  q(root,'[data-separate]').innerHTML=rows.separate;q(root,'[data-shared]').innerHTML=rows.shared;
  q(root,'[data-context-reuse]').textContent=step===1?'Task context processed 1 time in each path.':'The same task context has been processed '+step+' times by separate calls, and once by the continuing conversation.';
  q(root,'[data-count-role]').textContent='Step '+step+' of 4';
  q(root,'[data-role-caption]').textContent=step===1?'Plan: both paths process the '+p+'-token initial prefix.':role.name+': '+state.separateNow+' input tokens processed now by the separate call; '+state.sharedNow+' by the continuing conversation.';
 };
 const controller=playback(q(root,'[data-playback]'),{get:()=>step-1,set:n=>{step=n+1;update();},max:3,interval:6500,ready:()=>root.dataset.spatialReady==='true',visibilityTarget:q(root,'.sd-oneflow-scene'),fullScene:true,retainStepFocus:true});oneflowPlayback=controller;
 root.querySelectorAll('[data-oneflow-role]').forEach(button=>button.addEventListener('click',()=>{controller.pause('Role selected');step=Number(button.dataset.oneflowRole);update();controller.update();controller.reveal();}));
 q(root,'.sd-oneflow-scene-heading a').addEventListener('click',()=>controller.pause('Task context selected'));
 ['[data-prefix]','[data-add]'].forEach(selector=>q(root,selector).addEventListener('input',()=>{controller.pause('Token sizes adjusted');update();}));
 const contextToggle=q(root,'[data-highlight-context]');
 const applyHighlight=()=>{q(root,'.sd-oneflow-example').dataset.contextHighlight=String(contextToggle.checked);};
 contextToggle.addEventListener('input',()=>{applyHighlight();controller.pause('Context highlighting '+(contextToggle.checked?'enabled':'disabled'));});applyHighlight();update();
 root.querySelectorAll('[data-oneflow-search]').forEach(button=>button.addEventListener('click',()=>{controller.pause('Design stage selected');root.querySelectorAll('[data-oneflow-search]').forEach(other=>other.setAttribute('aria-pressed',String(other===button)));q(root,'[data-oneflow-search-detail]').innerHTML=renderOneflowSearchDetail(button.dataset.oneflowSearch);}));
 const benchmark=q(root,'[data-oneflow-benchmark]'),renderBenchmark=()=>{q(root,'[data-oneflow-results]').innerHTML=renderOneflowResultsTable(benchmark.value);};
 benchmark.addEventListener('change',()=>{controller.pause('Benchmark selected');renderBenchmark();});renderBenchmark();
}
 root.querySelectorAll('video').forEach(video=>{document.addEventListener('visibilitychange',()=>{if(document.hidden)video.pause();});if(typeof IntersectionObserver!=='undefined')new IntersectionObserver(entries=>{if(!entries[0].isIntersecting)video.pause();}).observe(video);});
 if(type==='oneflow'){root.dataset.spatialReady='true';oneflowPlayback.update();}
}
export function initializeSpatialDemos(scope=document){return Promise.all([...scope.querySelectorAll('[data-spatial-demo]')].map(root=>root.dataset.spatialDemo==='oneflow'?initializeDemoOnce(root,{readyKey:'spatialReady',initialize:()=>{releasePendingControls(root);initSpatial(root);}}):initSpatial(root)));}
if(typeof document!=='undefined'){if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>initializeSpatialDemos());else initializeSpatialDemos();}

