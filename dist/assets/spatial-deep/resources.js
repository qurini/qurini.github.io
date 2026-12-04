// Bound the whole operation, including response bodies, not only the headers.
export async function withResourceDeadline(work,{timeoutMs=30000,signal:parentSignal}={}){
 const controller=new AbortController();
 const timeout=new Error('The resource did not finish loading within 30 seconds.');timeout.name='TimeoutError';
 const relay=()=>controller.abort(parentSignal.reason);
 if(parentSignal?.aborted)relay();else parentSignal?.addEventListener('abort',relay,{once:true});
 let abortListener;
 const aborted=new Promise((_,reject)=>{
  abortListener=()=>reject(controller.signal.reason||new DOMException('Loading cancelled','AbortError'));
  if(controller.signal.aborted)abortListener();else controller.signal.addEventListener('abort',abortListener,{once:true});
 });
 const timer=setTimeout(()=>controller.abort(timeout),timeoutMs);
 try{
  return await Promise.race([Promise.resolve().then(()=>{controller.signal.throwIfAborted();return work(controller.signal);}),aborted]);
 }finally{
  clearTimeout(timer);parentSignal?.removeEventListener('abort',relay);
  controller.signal.removeEventListener('abort',abortListener);
  // A failed sibling request must not keep consuming the other resources.
  if(!controller.signal.aborted)controller.abort();
 }
}

export async function readRemoteResource(url,kind,signal){
 signal.throwIfAborted();
 const response=await fetch(url,{signal});
 if(!response.ok)throw new Error('The official resource is unavailable.');
 return await response[kind]();
}
