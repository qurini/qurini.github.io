function pressed(root,value){root.querySelectorAll('[data-choice]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.choice===value)));}
const q=(root,s)=>root.querySelector(s);
function initSpatial(root){
if(root.dataset.spatialReady)return;
root.dataset.spatialReady='true';
const type=root.dataset.spatialDemo;
if(type==='omnicad'){
 const lenses={
 identity:['Identity: count instances, not just shapes.','Repeated copies share geometry but need separate positions and relationships. The official ColorView results report 95.1% average identification for non-repeated components, versus 26.4% for repeated instances.'],
 pose:['Pose: an identified part can still be misplaced.','Inspect position and orientation, not just appearance. The official one-shot results report best Pos@10 of 27.9%; this is a placement metric, separate from part identification.'],
 mates:['Relations: inspect what connects to what.','A mate graph specifies component relationships such as concentric or coincident constraints. The official project reports best one-shot graph similarity of 23.3%.']
 };
 root.querySelectorAll('[data-choice]').forEach(b=>b.addEventListener('click',()=>{pressed(root,b.dataset.choice);const [h,t]=lenses[b.dataset.choice];q(root,'[data-lens]').innerHTML='<strong>'+h+'</strong><p>'+t+'</p>';}));
 q(root,'[data-load-viewer]').addEventListener('click',()=>{const box=q(root,'[data-viewer]');box.innerHTML='<iframe title="Official OmniCAD interactive assembly examples" src="https://www.omnieda.com/omnicad/public/media/qualitative_3d/index.html?v=viewer-v6" loading="lazy" allow="fullscreen" referrerpolicy="strict-origin-when-cross-origin"></iframe>';});
}
if(type==='viewnext'){
 const base='https://phai-lab.github.io/ViewNext/v/';
 const scenes={dl3dv:{stem:'n_dl3dv_o_165f5af8',n:3,name:'DL3DV',text:'Three posed source images condition this DL3DV trajectory. The generated video can reveal surfaces absent from an individual input.'},robot:{stem:'d_guptalab',n:2,name:'Robot lab',text:'Two source views condition a trajectory through the robot-lab scene. Inspect whether spatial structure remains coherent as the camera moves.'},painting:{stem:'t_bedroom',n:1,name:'Van Gogh’s Bedroom',text:'A single painting supplies the input. Newly revealed geometry is a generated interpretation, not a recovered photographic ground truth.'}};
 const video=q(root,'[data-video]'),slider=q(root,'[data-scrub]');let pending=null,metadataRequested=false;
 const applyPendingSeek=()=>{if(pending===null||video.readyState<1||!Number.isFinite(video.duration)||video.duration<=0)return false;const percent=pending;try{video.currentTime=video.duration*percent/100;}catch{return false;}pending=null;q(root,'[data-frame]').textContent=percent+'%';return true;};
 q(root,'[data-scene]').addEventListener('change',e=>{const s=scenes[e.target.value];pending=null;metadataRequested=false;video.pause();video.preload='none';video.poster=base+s.stem+'_in0.jpg';video.src=base+s.stem+'.mp4';video.load();q(root,'[data-inputs]').innerHTML=Array.from({length:s.n},(_,i)=>'<img src="'+base+s.stem+'_in'+i+'.jpg" alt="'+s.name+' source view '+(i+1)+'" loading="lazy">').join('');q(root,'[data-scene-note]').textContent=s.text;slider.value=0;q(root,'[data-frame]').textContent='0%';});
 slider.addEventListener('input',()=>{pending=Number(slider.value);video.pause();if(applyPendingSeek())return;q(root,'[data-frame]').textContent=pending+'% · loading clip';video.preload='metadata';if(!metadataRequested){metadataRequested=true;video.load();}});
 ['loadedmetadata','durationchange','canplay'].forEach(name=>video.addEventListener(name,()=>{applyPendingSeek();}));
 video.addEventListener('timeupdate',()=>{if(pending!==null)return;if(Number.isFinite(video.duration)&&video.duration>0){const p=Math.round(video.currentTime/video.duration*100);slider.value=p;q(root,'[data-frame]').textContent=p+'%';}});
 video.addEventListener('error',()=>{pending=null;metadataRequested=false;q(root,'[data-frame]').textContent='Clip unavailable';q(root,'[data-scene-note]').innerHTML='This clip could not load. <a href="https://phai-lab.github.io/ViewNext/">Open the official project to view it.</a>';});
}
if(type==='ccpo'){
 let context='first';const names=['Early visit; little exploration','Revisit after several detours','Return after collecting an item'];
 const update=()=>{const bandwidth=Number(q(root,'[data-bandwidth]').value),d=context==='first'?[.15,.85,1.25]:[1.25,.85,.15];const a=d.map(x=>Math.exp(-x/bandwidth)),sum=a.reduce((a,b)=>a+b,0),w=a.map(x=>x/sum);q(root,'[data-band]').textContent=bandwidth.toFixed(2);
 q(root,'[data-peers]').innerHTML=w.map((x,i)=>'<div class="sd-peer"><span>'+names[i]+'<small>Distance '+d[i].toFixed(2)+' · illustrative return '+(i===0?1:0)+'</small></span><div class="sd-bar"><i style="width:'+(x*100).toFixed(2)+'%"></i></div><output>'+(x*100).toFixed(1)+'%</output></div>').join('');
 q(root,'[data-baseline]').textContent=w[0].toFixed(3);q(root,'[data-credit]').textContent='+'+(1-w[0]).toFixed(3);q(root,'[data-query]').textContent=context==='first'?'Query: first visit, little exploration so far.':'Query: returning after collecting the target; same observation, different preceding progress.';};
 root.querySelectorAll('[data-choice]').forEach(b=>b.addEventListener('click',()=>{context=b.dataset.choice;pressed(root,context);update();}));q(root,'[data-bandwidth]').addEventListener('input',update);
 q(root,'[data-future]').addEventListener('change',e=>{q(root,'[data-future-result]').textContent=e.target.value==='progress'?'Illustrative value change: 0.75 − 0.55 = +0.20.':'Illustrative value change: 0.55 − 0.55 = 0.00. The eventual success alone does not make this detour local progress.';});update();
}
if(type==='omnimech'){
 const update=()=>{const x=Number(q(root,'[data-hole-x]').value),d=Number(q(root,'[data-hole-d]').value);q(root,'[data-x-value]').textContent=x+' mm';q(root,'[data-d-value]').textContent=d+' mm';q(root,'[data-hole]').setAttribute('cx',85+x*6);q(root,'[data-hole]').setAttribute('r',d*3);q(root,'[data-dimension]').textContent='Hole centre x = '+x+' mm · diameter = '+d+' mm';const cx=Math.abs(x-40)<=1,dd=Math.abs(d-12)<=.5;q(root,'[data-mech-check]').innerHTML='<strong>'+((cx&&dd)?'Both dimensions agree.':'Recognizable plate. Different engineering result.')+'</strong><p>Centre: '+(cx?'within':'outside')+' ±1 mm. Diameter: '+(dd?'within':'outside')+' ±0.5 mm.</p>';};
 ['[data-hole-x]','[data-hole-d]'].forEach(s=>q(root,s).addEventListener('input',update));q(root,'[data-reset-mech]').addEventListener('click',()=>{q(root,'[data-hole-x]').value=40;q(root,'[data-hole-d]').value=12;update();});update();
}
if(type==='omnirouting'){
 let route='straight';const routes={straight:{d:'M75 160H585',gap:-12,connected:true,short:true,text:'The straight path connects A to B but intersects the green net.'},near:{d:'M75 160H160V83H460V160H585',gap:5,connected:true,short:false,text:'The close detour avoids contact, but its nearest edge-to-edge clearance is only 5 drawing units.'},wide:{d:'M75 160H160V65H460V160H585',gap:23,connected:true,short:false,text:'The wide detour provides 23 units of edge-to-edge clearance. Raise the requirement above 23 to see it fail.'},open:{d:'M75 160H240',gap:48,connected:false,short:false,text:'The unfinished path avoids the other net but never reaches B. Clearance alone is not connectivity.'}};
 const update=()=>{const r=routes[route],min=Number(q(root,'[data-clearance]').value),clear=r.gap>=min;q(root,'[data-clear-value]').textContent=min+' units';q(root,'[data-route]').setAttribute('d',r.d);q(root,'[data-route-checks]').innerHTML=[[r.connected,'Connected'],[!r.short,'No short'],[clear,'Clearance']].map(([ok,label])=>'<span class="'+(ok?'sd-pass':'sd-fail')+'">'+label+' '+(ok?'✓':'✕')+'</span>').join('');q(root,'[data-route-explain]').textContent=r.text;};
 root.querySelectorAll('[data-choice]').forEach(b=>b.addEventListener('click',()=>{route=b.dataset.choice;pressed(root,route);update();}));q(root,'[data-clearance]').addEventListener('input',update);update();
}
if(type==='rac'){
 let direction='decode';const slider=q(root,'[data-flow-time-slider]');
 const update=()=>{const t=Number(slider.value)/100,u=1-t,x=u*u*u*80+3*u*u*t*220+3*u*t*t*440+t*t*t*580,y=u*u*u*155+3*u*u*t*50+3*u*t*t*250+t*t*t*145;q(root,'[data-flow-dot]').setAttribute('cx',x);q(root,'[data-flow-dot]').setAttribute('cy',y);q(root,'[data-flow-time]').textContent='t = '+t.toFixed(2);q(root,'[data-flow-caption]').textContent=direction==='decode'?(t===0?'Decode: start from a latent-derived state and integrate toward the image.':t===1?'Decode: the conceptual trajectory has reached the image endpoint.':'Decode: the field updates the intermediate state; the illustration does not show actual activations.'):(t===1?'Encode: start from the image and traverse the same field backward.':t===0?'Encode: the conceptual reverse trajectory has reached the latent endpoint.':'Encode: reverse-time integration reuses the learned field.');};
 root.querySelectorAll('[data-choice]').forEach(b=>b.addEventListener('click',()=>{direction=b.dataset.choice;pressed(root,direction);slider.value=direction==='decode'?0:100;update();}));slider.addEventListener('input',update);
 q(root,'[data-rac-scale]').addEventListener('change',e=>{const vals={B:[49.5,32.1],L:[24.1,14.7],XL:[19.4,11.2]}[e.target.value];q(root,'[data-rac-bars]').innerHTML=vals.map((v,i)=>'<div class="sd-peer"><span>'+(i?'+ RAC':'Baseline')+' gFID</span><div class="sd-bar '+(i?'sd-green':'')+'"><i style="width:'+(v/55*100)+'%"></i></div><output>'+v.toFixed(1)+'</output></div>').join('');});update();
}
if(type==='oneflow'){
 let step=1;const roles=['Plan','Draft','Critique','Revise'];
 const update=()=>{const p=Number(q(root,'[data-prefix]').value),a=Number(q(root,'[data-add]').value),separate=step*p+a*step*(step-1)/2,shared=p+(step-1)*a;q(root,'[data-prefix-value]').textContent=p+' tokens';q(root,'[data-add-value]').textContent=a+' tokens';q(root,'[data-total-separate]').textContent=separate.toLocaleString();q(root,'[data-total-shared]').textContent=shared.toLocaleString();
 q(root,'[data-roles]').innerHTML=roles.map((r,i)=>'<span class="'+(i===step-1?'sd-current':i<step-1?'sd-done':'')+'">'+r+'</span>').join('');
 q(root,'[data-separate]').innerHTML=Array.from({length:step},(_,i)=>'<div class="sd-token-line"><span>'+roles[i]+': '+p+' context</span>'+Array.from({length:i},(_,j)=>'<span>'+a+' '+roles[j+1].toLowerCase()+' inputs</span>').join('')+'</div>').join('');
 q(root,'[data-shared]').innerHTML='<div class="sd-token-line"><span class="'+(step>1?'sd-cached':'')+'">'+p+' context</span>'+Array.from({length:step-1},(_,j)=>'<span class="'+(j<step-2?'sd-cached':'')+'">'+a+' '+roles[j+1].toLowerCase()+' inputs</span>').join('')+'</div>'+(step>1?'<small>Muted input blocks are reused; only the newest instructions/tool input needs new prefill.</small>':'');
 q(root,'[data-role-caption]').textContent=roles[step-1]+': '+(step===1?'both executions process the initial task context.':'the separate call rebuilds '+shared+' input-prefix tokens; the shared conversation prefills '+a+' newly appended instruction/tool-input tokens.');
 q(root,'[data-prev]').disabled=step===1;q(root,'[data-next]').disabled=step===4;};
 q(root,'[data-next]').addEventListener('click',()=>{step=Math.min(4,step+1);update();});q(root,'[data-prev]').addEventListener('click',()=>{step=Math.max(1,step-1);update();});q(root,'[data-restart]').addEventListener('click',()=>{step=1;update();});['[data-prefix]','[data-add]'].forEach(s=>q(root,s).addEventListener('input',update));update();
}
}
export function initializeSpatialDemos(scope=document){scope.querySelectorAll('[data-spatial-demo]').forEach(initSpatial);}
if(typeof document!=='undefined'){if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>initializeSpatialDemos());else initializeSpatialDemos();}

