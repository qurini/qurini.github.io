import {REVIEWED_ASSETS} from './reviewed-assets.js?v=3a675b589a3bbc424470';

export class ReviewedContentError extends Error {
  constructor(resource,reason,code='CONTENT_CHANGED'){
    super(`${resource}: ${reason}`);this.name='ReviewedContentError';this.resource=resource;this.code=code;
  }
}
const ensure=(condition,resource,reason)=>{if(!condition)throw new ReviewedContentError(resource,reason);};
const finite=n=>typeof n==='number'&&Number.isFinite(n);
const vector=(v,n)=>Array.isArray(v)&&v.length===n&&v.every(finite);
const bytesOf=value=>value instanceof ArrayBuffer?new Uint8Array(value):ArrayBuffer.isView(value)?new Uint8Array(value.buffer,value.byteOffset,value.byteLength):new TextEncoder().encode(value);

export async function reviewedDigest(value,signal){
  signal?.throwIfAborted();
  if(!globalThis.crypto?.subtle)throw new ReviewedContentError('Research asset','Content verification is unavailable.','VERIFICATION_UNAVAILABLE');
  const result=await globalThis.crypto.subtle.digest('SHA-256',bytesOf(value));
  signal?.throwIfAborted();
  return Array.from(new Uint8Array(result),b=>b.toString(16).padStart(2,'0')).join('');
}
async function verifyBytes(value,identity,resource,signal){
  const bytes=bytesOf(value);
  ensure(bytes.byteLength===identity.bytes,resource,'The byte count differs from the reviewed asset.');
  ensure(await reviewedDigest(bytes,signal)===identity.sha256,resource,'The content differs from the reviewed asset.');
  return bytes;
}
export function reviewedFailureMessage(error){
  if(error?.name!=='ReviewedContentError')return null;
  return error.code==='VERIFICATION_UNAVAILABLE'
    ?'This browser could not verify the reviewed research asset. Open the official source to inspect it.'
    :'This research asset does not match the version reviewed for this page. Its annotated view is unavailable; you can retry or open the official source.';
}

export async function verifyCCPOCase(raw,signal){
  const spec=REVIEWED_ASSETS.ccpo,resource='CCPO trace';
  ensure(typeof raw==='string'&&raw.length<1000000,resource,'The figure-data wrapper is unexpected.');
  const match=raw.match(/(?:^|\n)\s*window\.CCPO_FIGURES\s*=\s*(\{[\s\S]*\})\s*;\s*$/);
  ensure(match,resource,'The figure-data assignment is unexpected.');
  let data;try{data=JSON.parse(match[1])?.trajectories?.[spec.caseKey];}catch{throw new ReviewedContentError(resource,'The figure data is not valid JSON.');}
  ensure(data&&typeof data==='object'&&!Array.isArray(data),resource,'The reviewed task record is missing.');
  ensure(Object.keys(data).length===spec.models.length&&spec.models.every(name=>Object.hasOwn(data,name)),resource,'The model records differ.');
  for(const model of spec.models){
    const rows=data[model];
    ensure(Array.isArray(rows)&&rows.length===spec.rowCounts[model],resource,'A trajectory has a different number of steps.');
    ensure(rows.every(row=>Array.isArray(row)&&row.length===2&&spec.kinds.includes(row[0])&&spec.locations.includes(row[1])),resource,'A trajectory has an unknown action or location.');
  }
  const normalized=JSON.stringify(Object.fromEntries(spec.models.map(name=>[name,data[name]])));
  ensure(await reviewedDigest(normalized,signal)===spec.sha256,resource,'The reviewed task trajectories differ.');
  return data;
}

export async function verifyOmniCAD(buffer,signal){
  const spec=REVIEWED_ASSETS.omnicad,resource='OmniCAD assembly',bytes=bytesOf(buffer);
  ensure(bytes.byteLength>=20,resource,'The GLB header is missing.');
  const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength),length=view.getUint32(12,true);
  ensure(view.getUint32(0,true)===0x46546c67&&view.getUint32(4,true)===2&&view.getUint32(8,true)===bytes.byteLength&&view.getUint32(16,true)===0x4e4f534a&&length>0&&length<=bytes.byteLength-20,resource,'The GLB structure differs.');
  let data;try{data=JSON.parse(new TextDecoder().decode(bytes.subarray(20,20+length)).trim());}catch{throw new ReviewedContentError(resource,'The GLB metadata is invalid.');}
  ensure(data&&Array.isArray(data.nodes)&&Array.isArray(data.meshes)&&Array.isArray(data.scenes)&&data.meshes.length===spec.instances.length,resource,'The assembly structure differs.');
  const scene=data.scenes[data.scene??0],order=[],visited=new Set();
  ensure(scene&&Array.isArray(scene.nodes),resource,'The assembly scene is missing.');
  function visit(index){
    ensure(Number.isInteger(index)&&index>=0&&index<data.nodes.length&&!visited.has(index),resource,'The assembly hierarchy differs.');visited.add(index);
    const node=data.nodes[index];ensure(node&&typeof node==='object',resource,'A component node is missing.');
    if(node.mesh!==undefined){
      const mesh=data.meshes[node.mesh];
      ensure(Number.isInteger(node.mesh)&&mesh&&Array.isArray(mesh.primitives),resource,'A component mesh is missing.');
      order.push({node:node.name,mesh:mesh.name,primitives:mesh.primitives.length});
    }
    ensure(node.children===undefined||Array.isArray(node.children),resource,'A component hierarchy is invalid.');
    for(const child of node.children||[])visit(child);
  }
  for(const index of scene.nodes)visit(index);
  ensure(JSON.stringify(order)===JSON.stringify(spec.instances),resource,'The component order or identities differ.');
  await verifyBytes(bytes,spec,resource,signal);
  return spec.instances;
}
export function verifyOmniCADMeshOrder(names){
  ensure(JSON.stringify(names)===JSON.stringify(REVIEWED_ASSETS.omnicad.instances.map(x=>x.node)),'OmniCAD assembly','The loaded component order differs.');
}

export async function verifyViewManifest(raw,signal){
  const spec=REVIEWED_ASSETS.viewnext,resource='ViewNeXt scene';let data;
  try{data=JSON.parse(raw);}catch{throw new ReviewedContentError(resource,'The scene manifest is invalid.');}
  ensure(data&&data.key===spec.key&&data.name===spec.name&&data.n===spec.points&&data.n_out===spec.totalOutputs,resource,'The scene identity or counts differ.');
  ensure(finite(data.lim)&&data.lim>0&&finite(data.fovy)&&data.fovy>0&&data.fovy<180&&vector(data.up,3),resource,'The reconstruction parameters are invalid.');
  ensure(Array.isArray(data.cams)&&data.cams.length===spec.inputs+spec.displayedOutputs,resource,'The camera count differs.');
  ensure(data.cams.every(c=>c&&['input','output'].includes(c.role)&&typeof c.file==='string'&&/^\d{3}\.jpg$/.test(c.file)&&finite(c.aspect)&&c.aspect>0&&vector(c.pos,3)&&Array.isArray(c.rot)&&c.rot.length===3&&c.rot.every(r=>vector(r,3))),resource,'A camera record is invalid.');
  const inputs=data.cams.filter(c=>c.role==='input').length,outputs=data.cams.length-inputs;
  ensure(inputs===spec.inputs&&outputs===spec.displayedOutputs&&new Set(data.cams.map(c=>c.file)).size===data.cams.length,resource,'The image roles or filenames differ.');
  await verifyBytes(raw,spec.manifest,resource,signal);
  return data;
}
export async function verifyViewBuffers(data,positions,colors,signal){
  const resource='ViewNeXt reconstruction',spec=REVIEWED_ASSETS.viewnext;
  ensure(bytesOf(positions).byteLength===data.n*3*2&&bytesOf(colors).byteLength===data.n*3,resource,'The point and color counts disagree with the manifest.');
  await Promise.all([verifyBytes(positions,spec.positions,resource,signal),verifyBytes(colors,spec.colors,resource,signal)]);
}
export function viewSceneCounts(data){
  const inputs=data.cams.filter(c=>c.role==='input').length;
  return {inputs,displayedOutputs:data.cams.length-inputs,totalOutputs:data.n_out};
}
export function viewSceneSummary(counts){
  return `Reviewed scene: ${counts.inputs} input ${counts.inputs===1?'view':'views'} and ${counts.displayedOutputs} displayed generated views, sampled from ${counts.totalOutputs} outputs.`;
}
