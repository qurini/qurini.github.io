// Node-only checks. --live verifies current official bytes in memory; no media is saved.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {REVIEWED_ASSETS as spec} from '../assets/spatial-deep/reviewed-assets.js';
import {ReviewedContentError,reviewedDigest,reviewedFailureMessage,verifyCCPOCase,verifyOmniCAD,verifyOmniCADMeshOrder,verifyViewManifest,verifyViewBuffers,viewSceneCounts,viewSceneSummary} from '../assets/spatial-deep/reviewed-content.js';
import {withResourceDeadline,readRemoteResource} from '../assets/spatial-deep/resources.js';

let checks=0;
const changed=error=>error?.name==='ReviewedContentError';
async function rejects(work,predicate=changed){await assert.rejects(work,predicate);checks++;}
function equal(actual,expected){assert.deepEqual(actual,expected);checks++;}
const wrapper=data=>'window.CCPO_FIGURES = '+JSON.stringify(data)+';';
equal(await reviewedDigest('abc'),'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
equal(reviewedFailureMessage(new Error('network')),null);
equal(reviewedFailureMessage(new ReviewedContentError('Test','Changed')).includes('official source'),true);
await rejects(()=>verifyCCPOCase('window.UNRELATED = {};'));
await rejects(()=>verifyCCPOCase(wrapper({trajectories:{game42:{}}})));
await rejects(()=>verifyCCPOCase('window.CCPO_FIGURES = {broken};'));
await rejects(()=>verifyOmniCAD(new Uint8Array(20)));
equal(verifyOmniCADMeshOrder(spec.omnicad.instances.map(x=>x.node)),undefined);
assert.throws(()=>verifyOmniCADMeshOrder(spec.omnicad.instances.map(x=>x.node).reverse()),changed);checks++;
await rejects(()=>verifyViewManifest('{}'));
await rejects(()=>verifyViewBuffers({n:spec.viewnext.points},new Uint8Array(1),new Uint8Array(1)));
await rejects(()=>reviewedDigest('abc',AbortSignal.abort(new DOMException('Aborted test','AbortError'))),error=>error.name==='AbortError');
await rejects(()=>withResourceDeadline(()=>new Promise(()=>{}),{timeoutMs:20}),error=>error.name==='TimeoutError');

const definitions=[
  ['ccpo.js',spec.ccpo.url,'text'],['omnicad.glb',spec.omnicad.url,'arrayBuffer'],
  ['viewnext-scene.json',spec.viewnext.manifest.url,'text'],
  ['viewnext-pts.bin',spec.viewnext.positions.url,'arrayBuffer'],['viewnext-col.bin',spec.viewnext.colors.url,'arrayBuffer']
];
let fixtures=null;
const localArg=process.argv.find(x=>x.startsWith('--fixtures='));
if(localArg){
  const dir=localArg.slice('--fixtures='.length);fixtures=Object.fromEntries(definitions.map(([name,,kind])=>{const b=fs.readFileSync(path.join(dir,name));return[name,kind==='text'?b.toString('utf8'):b];}));
}else if(process.argv.includes('--live')){
  fixtures={};let next=0;
  async function worker(){while(next<definitions.length){const [name,url,kind]=definitions[next++];fixtures[name]=await withResourceDeadline(signal=>readRemoteResource(url,kind,signal));}}
  await Promise.all([worker(),worker(),worker()]);
}
if(fixtures){
  const raw=fixtures['ccpo.js'],data=await verifyCCPOCase(raw);checks++;
  equal(Object.fromEntries(spec.ccpo.models.map(m=>[m,data[m].length])),spec.ccpo.rowCounts);
  const original=JSON.parse(raw.slice(raw.indexOf('{'),raw.lastIndexOf('}')+1));
  const unrelated=structuredClone(original);unrelated.timing={unrelatedUpdate:true};
  equal(await verifyCCPOCase(wrapper(unrelated)),data);
  const reordered={trajectories:{game42:Object.fromEntries([...spec.ccpo.models].reverse().map(m=>[m,data[m]]))}};
  equal(await verifyCCPOCase(wrapper(reordered)),data);
  const unknown=structuredClone(original);unknown.trajectories.game42.CCPO[0][0]='unknown-event';
  await rejects(()=>verifyCCPOCase(wrapper(unknown)));
  const changedCase=structuredClone(original);changedCase.trajectories.game42.CCPO[0][1]='ca1';
  await rejects(()=>verifyCCPOCase(wrapper(changedCase)));
  const shortCase=structuredClone(original);shortCase.trajectories.game42.CCPO.pop();
  await rejects(()=>verifyCCPOCase(wrapper(shortCase)));
  const glb=fixtures['omnicad.glb'];await verifyOmniCAD(glb);checks++;
  const glbBytes=ArrayBuffer.isView(glb)?new Uint8Array(glb.buffer,glb.byteOffset,glb.byteLength):new Uint8Array(glb);
  const tamperedGLB=glbBytes.slice();tamperedGLB[tamperedGLB.length-1]^=1;
  await rejects(()=>verifyOmniCAD(tamperedGLB));
  const {GLTFLoader}=await import('../assets/spatial-deep/vendor/GLTFLoader.js');
  const parsed=await new Promise((resolve,reject)=>new GLTFLoader().parse(glbBytes.slice().buffer,'',resolve,reject));
  try{const names=[];parsed.scene.traverse(o=>{if(o.isMesh)names.push(o.name);});verifyOmniCADMeshOrder(names);checks++;}
  finally{parsed.scene.traverse(o=>{o.geometry?.dispose();if(o.material)(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>m.dispose());});}
  const scene=await verifyViewManifest(fixtures['viewnext-scene.json']);checks++;
  await verifyViewBuffers(scene,fixtures['viewnext-pts.bin'],fixtures['viewnext-col.bin']);checks++;
  equal(viewSceneCounts(scene),{inputs:1,displayedOutputs:32,totalOutputs:96});
  equal(viewSceneSummary(viewSceneCounts(scene)),'Reviewed scene: 1 input view and 32 displayed generated views, sampled from 96 outputs.');
  const changedRole=structuredClone(scene);changedRole.cams[0].role='output';
  await rejects(()=>verifyViewManifest(JSON.stringify(changedRole)));
  const invalidPose=structuredClone(scene);invalidPose.cams[0].pos[0]=null;
  await rejects(()=>verifyViewManifest(JSON.stringify(invalidPose)));
  const tamperedText=fixtures['viewnext-scene.json']+' ';
  await rejects(()=>verifyViewManifest(tamperedText));
  const positions=fixtures['viewnext-pts.bin'],colors=fixtures['viewnext-col.bin'];
  const colorBytes=ArrayBuffer.isView(colors)?new Uint8Array(colors.buffer,colors.byteOffset,colors.byteLength):new Uint8Array(colors);
  const tamperedColors=colorBytes.slice();tamperedColors[0]^=1;
  await rejects(()=>verifyViewBuffers(scene,positions,tamperedColors));
  await rejects(()=>verifyViewBuffers(scene,positions,colorBytes.slice(1)));
  const aborted=AbortSignal.abort(new DOMException('Aborted test','AbortError'));
  await rejects(()=>verifyCCPOCase(raw,aborted),error=>error.name==='AbortError');
  await rejects(()=>verifyViewManifest(fixtures['viewnext-scene.json'],aborted),error=>error.name==='AbortError');
  // Actual loaders must reject drift before creating a WebGL engine or touching a host.
  const {loadModelWorkbench,loadCameraScene}=await import('../assets/spatial-deep/viewers.js');
  const originalFetch=globalThis.fetch;
  try{
    globalThis.fetch=async()=>new Response(tamperedGLB);
    await rejects(()=>loadModelWorkbench(null,{kind:'omnicad'}));
    const responses=new Map([[spec.viewnext.manifest.url,fixtures['viewnext-scene.json']],[spec.viewnext.positions.url,positions],[spec.viewnext.colors.url,tamperedColors]]);
    globalThis.fetch=async url=>new Response(responses.get(String(url)));
    await rejects(()=>loadCameraScene(null));
    // A parser may finish after cancellation. Dispose its unattached scene too.
    const originalParse=GLTFLoader.prototype.parse,controller=new AbortController();
    let geometryDisposals=0,materialDisposals=0;
    try{
      globalThis.fetch=async()=>new Response(glbBytes);
      GLTFLoader.prototype.parse=function(buffer,base,onLoad){
        controller.abort(new DOMException('Cancelled after parsing','AbortError'));
        onLoad({scene:{traverse(visit){visit({geometry:{dispose(){geometryDisposals++;}},material:{dispose(){materialDisposals++;}}});}}});
      };
      await rejects(()=>loadModelWorkbench(null,{signal:controller.signal}),error=>error.name==='AbortError');
      await new Promise(resolve=>setImmediate(resolve));
      equal([geometryDisposals,materialDisposals],[1,1]);
    }finally{GLTFLoader.prototype.parse=originalParse;}
  }finally{globalThis.fetch=originalFetch;}
}
console.log(`${checks} reviewed-content checks passed.${fixtures?' Reviewed bytes, parser order, unrelated-update tolerance and tamper rejection verified.':' Add --live to check current official assets and tamper cases without saving media.'}`);
