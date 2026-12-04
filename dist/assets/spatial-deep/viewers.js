// Original, on-demand viewers. Research geometry/images are fetched from the
// credited official hosts; only the MIT Three.js library is distributed here.
import * as THREE from './vendor/three.module.js?v=eb71e70fe642069d41de';
import { OrbitControls } from './vendor/OrbitControls.js?v=eb71e70fe642069d41de';
import { withResourceDeadline,readRemoteResource } from './resources.js?v=eb71e70fe642069d41de';
import { REVIEWED_ASSETS } from './reviewed-assets.js?v=eb71e70fe642069d41de';
import {verifyOmniCAD,verifyOmniCADMeshOrder,verifyViewManifest,verifyViewBuffers,viewSceneCounts,ReviewedContentError} from './reviewed-content.js?v=eb71e70fe642069d41de';

const palette=[0x3276a3,0xeaab50,0x4e9d85,0xeaab50,0x9378b5,0xd47c67,0xeaab50,0x70a7b5,0x728b4d,0xd47c67];
const cadBase='https://www.omnieda.com/omnicad/public/media/qualitative_3d/';
const viewsBase='https://phai-lab.github.io/ViewNext/mv/';
const disposeObject=object=>object.traverse(o=>{o.geometry?.dispose();if(o.material)(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>m.dispose());});
function engine(host,up=[0,1,0]){
  const renderer=new THREE.WebGLRenderer({antialias:true,alpha:false});
  let controls,observer;const scene=new THREE.Scene();
  const dispose=()=>{observer?.disconnect();controls?.dispose();disposeObject(scene);renderer.dispose();renderer.domElement.remove();};
  try{
  renderer.setPixelRatio(Math.min(2,window.devicePixelRatio||1));
  renderer.setClearColor(0xe9f0f2);renderer.outputColorSpace=THREE.SRGBColorSpace;
  const camera=new THREE.PerspectiveCamera(38,1,.01,1000);
  camera.up.set(...up);camera.position.set(3,2,4);
  const canvas=renderer.domElement;canvas.tabIndex=0;canvas.setAttribute('role','img');
  canvas.setAttribute('aria-label','Interactive 3D view. Drag to orbit, scroll to zoom; use the named camera buttons for keyboard control.');
  controls=new OrbitControls(camera,canvas);controls.enableDamping=false;controls.enablePan=false;
  const render=()=>renderer.render(scene,camera);
  controls.addEventListener('change',render);
  host.append(canvas);
  const resize=()=>{const box=host.getBoundingClientRect();if(box.width>0){renderer.setSize(box.width,Math.max(300,box.height),false);camera.aspect=box.width/Math.max(300,box.height);camera.updateProjectionMatrix();render();}};
  observer=new ResizeObserver(resize);observer.observe(host);
  const preset=(name)=>{const radius=camera.position.distanceTo(controls.target);const directions={front:[0,0,1],side:[1,0,0],top:[.001,1,.001],iso:[1.2,.8,1.5]};camera.position.copy(controls.target).add(new THREE.Vector3(...(directions[name]||directions.iso)).normalize().multiplyScalar(radius));controls.update();render();};
  canvas.addEventListener('keydown',e=>{if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','+','-'].includes(e.key))return;e.preventDefault();const offset=camera.position.clone().sub(controls.target),s=new THREE.Spherical().setFromVector3(offset);if(e.key==='ArrowLeft')s.theta-=.12;if(e.key==='ArrowRight')s.theta+=.12;if(e.key==='ArrowUp')s.phi-=.12;if(e.key==='ArrowDown')s.phi+=.12;if(e.key==='+')s.radius*=.9;if(e.key==='-')s.radius*=1.1;s.makeSafe();camera.position.copy(controls.target).add(new THREE.Vector3().setFromSpherical(s));controls.update();render();});
  resize();return{scene,camera,controls,render,preset,renderer,canvas,dispose};
  }catch(error){try{dispose();}catch{}throw error;}
}
export async function loadModelWorkbench(host,{kind='omnicad',onPick=()=>{},signal:parentSignal}={}){
 return withResourceDeadline(async signal=>{
  const {GLTFLoader}=await import('./vendor/GLTFLoader.js?v=eb71e70fe642069d41de');
  const url=kind==='omnicad'?REVIEWED_ASSETS.omnicad.url:'https://omnimech.dev/models/case-01-gt.glb';
  // Fetch and parse first, so a failed fetch leaves the static poster intact.
  const buffer=await readRemoteResource(url,'arrayBuffer',signal);
  if(kind==='omnicad')await verifyOmniCAD(buffer,signal);
  const gltf=await new Promise((resolve,reject)=>new GLTFLoader().parse(buffer,new URL('.',url).href,resolve,reject));
  let e;
  try{signal.throwIfAborted();e=engine(host);}catch(error){disposeObject(gltf.scene);throw error;}
  try{const group=gltf.scene;e.scene.add(group);
  e.scene.add(new THREE.HemisphereLight(0xffffff,0x718c96,2.2));
  const light=new THREE.DirectionalLight(0xffffff,3);light.position.set(3,6,5);e.scene.add(light);
  const rim=new THREE.DirectionalLight(0xd6e8ff,2);rim.position.set(-4,2,-3);e.scene.add(rim);
  const box=new THREE.Box3().setFromObject(group),size=box.getSize(new THREE.Vector3()),center=box.getCenter(new THREE.Vector3()),extent=Math.max(size.x,size.y,size.z);
  group.position.sub(center);group.scale.setScalar(2.5/extent);group.position.multiplyScalar(2.5/extent);
  const meshes=[];group.traverse(o=>{if(o.isMesh){
    // The released GLBs contain positions and vertex colors but no NORMAL
    // accessor. GLTFLoader's original material accommodates this; replacing
    // it requires supplying normals explicitly for our lit material.
    if(!o.geometry.getAttribute('normal'))o.geometry.computeVertexNormals();
    const previous=o.material;(Array.isArray(previous)?previous:[previous]).forEach(m=>m.dispose());
    o.material=new THREE.MeshStandardMaterial({color:kind==='omnicad'?palette[meshes.length%palette.length]:0x8ba4ad,metalness:.25,roughness:.42,flatShading:true,side:THREE.DoubleSide});const b=new THREE.Box3().setFromObject(o);meshes.push({mesh:o,position:o.position.clone(),direction:b.getCenter(new THREE.Vector3()).sub(new THREE.Box3().setFromObject(group).getCenter(new THREE.Vector3())),color:o.material.color.clone()});}});
  if(kind==='omnicad')verifyOmniCADMeshOrder(meshes.map(m=>m.mesh.name));
  meshes.forEach((m,i)=>{if(m.direction.length()<.03)m.direction.set((i%3)-1,1,0);m.direction.normalize();});
  e.camera.position.set(3.2,2.1,3.8);e.controls.target.set(0,0,0);e.controls.minDistance=1;e.controls.maxDistance=12;e.controls.update();
  let selected=-1,exploded=0;
  const update=()=>{meshes.forEach((m,i)=>{m.mesh.position.copy(m.position).addScaledVector(m.direction,exploded*extent*.32);m.mesh.material.transparent=selected>=0&&i!==selected;m.mesh.material.opacity=selected<0||i===selected?1:.15;m.mesh.material.depthWrite=selected<0||i===selected;m.mesh.material.color.copy(m.color);m.mesh.material.emissive.setHex(i===selected?0x17364a:0);});e.render();};
  const choose=index=>{selected=index;update();onPick(index,meshes[index]?.mesh.name||'All components');};
  let pointerStart=null;const ray=new THREE.Raycaster(),point=new THREE.Vector2();
  e.canvas.addEventListener('pointerdown',ev=>{pointerStart=[ev.clientX,ev.clientY];});
  e.canvas.addEventListener('pointerup',ev=>{if(kind!=='omnicad'||!pointerStart||Math.hypot(ev.clientX-pointerStart[0],ev.clientY-pointerStart[1])>5)return;const r=e.canvas.getBoundingClientRect();point.set((ev.clientX-r.left)/r.width*2-1,-(ev.clientY-r.top)/r.height*2+1);ray.setFromCamera(point,e.camera);const hit=ray.intersectObjects(meshes.map(m=>m.mesh),false)[0];if(hit)choose(meshes.findIndex(m=>m.mesh===hit.object));});
  update();return{...e,choose,explode(value){exploded=value;update();},parts:meshes.map(m=>m.mesh.name),source:url};
  }catch(error){e.dispose();throw error;}
 },{signal:parentSignal});
}

export async function loadCameraScene(host,{key='cow',onSelect=()=>{},signal:parentSignal}={}){
 return withResourceDeadline(async signal=>{
  const spec=REVIEWED_ASSETS.viewnext;
  if(key!==spec.key)throw new ReviewedContentError('ViewNeXt scene','This scene has no reviewed annotation record.');
  const base=viewsBase+key+'/',raw=await readRemoteResource(spec.manifest.url,'text',signal),data=await verifyViewManifest(raw,signal);
  const buffers=await Promise.all([spec.positions,spec.colors].map(asset=>readRemoteResource(asset.url,'arrayBuffer',signal)));
  await verifyViewBuffers(data,buffers[0],buffers[1],signal);
  signal.throwIfAborted();
  const e=engine(host,data.up);try{const raw=new Int16Array(buffers[0]),pos=new Float32Array(raw.length);for(let i=0;i<raw.length;i++)pos[i]=raw[i]/32767*data.lim;
  const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.BufferAttribute(pos,3));geometry.setAttribute('color',new THREE.BufferAttribute(new Uint8Array(buffers[1]),3,true));
  const cloud=new THREE.Points(geometry,new THREE.PointsMaterial({size:.009,vertexColors:true,sizeAttenuation:true}));e.scene.add(cloud);
  let selected=0;const cameras=[];
  data.cams.forEach((c,i)=>{const depth=.10,height=depth*Math.tan(data.fovy*Math.PI/360),width=height*c.aspect;
    const world=(x,y,z)=>new THREE.Vector3(c.pos[0]+c.rot[0][0]*x+c.rot[0][1]*y+c.rot[0][2]*z,c.pos[1]+c.rot[1][0]*x+c.rot[1][1]*y+c.rot[1][2]*z,c.pos[2]+c.rot[2][0]*x+c.rot[2][1]*y+c.rot[2][2]*z);
    const o=world(0,0,0),corners=[world(-width,-height,depth),world(width,-height,depth),world(width,height,depth),world(-width,height,depth)],segs=[];
    for(let j=0;j<4;j++){segs.push(o,corners[j],corners[j],corners[(j+1)%4]);}
    const line=new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(segs),new THREE.LineBasicMaterial({color:c.role==='input'?0xc7771b:0x7f929d,transparent:true,opacity:.8}));e.scene.add(line);cameras.push({line,o,c});
  });
  const input=data.cams.findIndex(c=>c.role==='input'),initial=data.cams[Math.max(0,input)];e.camera.position.set(...initial.pos).multiplyScalar(2.7).addScaledVector(new THREE.Vector3(...data.up),.7);e.controls.target.set(0,0,0);e.controls.minDistance=.4;e.controls.maxDistance=8;e.controls.update();
  const marker=new THREE.Mesh(new THREE.SphereGeometry(.024,12,8),new THREE.MeshBasicMaterial({color:0x1e5d9c}));e.scene.add(marker);
  const choose=i=>{selected=Math.max(0,Math.min(data.cams.length-1,i));cameras.forEach((v,j)=>{v.line.material.color.setHex(j===selected?0x2455a5:v.c.role==='input'?0xc7771b:0x7f929d);v.line.material.opacity=j===selected||v.c.role==='input'?1:.5;});marker.position.copy(cameras[selected].o);onSelect(selected,data.cams[selected],base+data.cams[selected].file);e.render();};
  let down;const p=new THREE.Vector3();e.canvas.addEventListener('pointerdown',ev=>{down=[ev.clientX,ev.clientY];});e.canvas.addEventListener('pointerup',ev=>{if(!down||Math.hypot(ev.clientX-down[0],ev.clientY-down[1])>5)return;const r=e.canvas.getBoundingClientRect();let best=-1,distance=23;cameras.forEach((c,i)=>{p.copy(c.o).project(e.camera);if(p.z>1)return;const d=Math.hypot((p.x+1)*r.width/2-(ev.clientX-r.left),(1-p.y)*r.height/2-(ev.clientY-r.top));if(d<distance){distance=d;best=i;}});if(best>=0)choose(best);});
  choose(Math.max(0,input));return{...e,choose,data,reviewedCounts:viewSceneCounts(data),showCameras(visible){cameras.forEach(c=>c.line.visible=visible);marker.visible=visible;e.render();},showCloud(visible){cloud.visible=visible;e.render();}};
  }catch(error){e.dispose();throw error;}
 },{signal:parentSignal});
}
