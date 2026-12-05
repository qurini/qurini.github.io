const menu=document.querySelector('.menu-toggle'),nav=document.querySelector('.nav');
if(menu&&nav){
 const closeMenu=()=>{menu.setAttribute('aria-expanded','false');nav.classList.remove('is-open');};
 menu.addEventListener('click',()=>{const open=menu.getAttribute('aria-expanded')!=='true';menu.setAttribute('aria-expanded',String(open));nav.classList.toggle('is-open',open);});
 nav.querySelectorAll('a').forEach(a=>a.addEventListener('click',()=>{const wasOpen=menu.getAttribute('aria-expanded')==='true';closeMenu();if(wasOpen){const destination=new URL(a.href,location.href);if(destination.pathname===location.pathname&&destination.hash){const target=document.getElementById(destination.hash.slice(1));if(target){target.tabIndex=-1;requestAnimationFrame(()=>target.focus({preventScroll:true}));}}}}));
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&menu.getAttribute('aria-expanded')==='true'){const returnFocus=nav.contains(document.activeElement);closeMenu();if(returnFocus)menu.focus();}});
 menu.closest('.header')?.classList.add('is-enhanced');
 menu.hidden=false;
}
const filterButtons=[...document.querySelectorAll('[data-filter]')],papers=[...document.querySelectorAll('[data-paper]')],search=document.querySelector('#paper-search'),count=document.querySelector('#result-count'),empty=document.querySelector('#empty-papers'),clearSearchButtons=[...document.querySelectorAll('[data-clear-search]')];
let selected='all';
function normalizePaperSearch(value){
 return String(value||'').normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().replace(/['’]/gu,'').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
}
const paperSearchText=new Map(papers.map(p=>[p,normalizePaperSearch(p.dataset.search)]));
function filterPapers(){
 const words=normalizePaperSearch(search?.value).split(' ').filter(Boolean);
 let shown=0;
 for(const p of papers){
  const match=(selected==='all'||p.dataset.topic===selected)&&words.every(word=>paperSearchText.get(p).includes(word));
  p.hidden=!match;if(match)shown++;
 }
 const area=selected==='all'?'':filterButtons.find(b=>b.dataset.filter===selected)?.textContent.trim();
 const resultText=`${shown} of ${papers.length} records${area?' · '+area:''}`;
 if(count&&count.textContent!==resultText)count.textContent=resultText;
 if(empty)empty.hidden=shown>0;
 const hasFilters=selected!=='all'||Boolean(search?.value.trim());
 clearSearchButtons.forEach(button=>{button.hidden=!hasFilters;});
}
function selectPaperTopic(topic){
 selected=filterButtons.some(button=>button.dataset.filter===topic)?topic:'all';
 filterButtons.forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.filter===selected)));
}
function savePaperSearch(){
 const url=new URL(window.location.href);
 if(search?.value.trim())url.searchParams.set('q',search.value);else url.searchParams.delete('q');
 if(selected!=='all')url.searchParams.set('topic',selected);else url.searchParams.delete('topic');
 if(url.href!==window.location.href)window.history.replaceState(window.history.state,'',url.href);
}
function restorePaperSearch(){
 const params=new URL(window.location.href).searchParams;
 if(search)search.value=params.get('q')||'';
 selectPaperTopic(params.get('topic')||'all');
 filterPapers();
}
filterButtons.forEach(button=>button.addEventListener('click',()=>{selectPaperTopic(button.dataset.filter);filterPapers();savePaperSearch()}));
search?.addEventListener('input',()=>{filterPapers();savePaperSearch()});
clearSearchButtons.forEach(button=>button.addEventListener('click',()=>{if(search)search.value='';selectPaperTopic('all');filterPapers();savePaperSearch();search?.focus()}));
if(papers.length){
 restorePaperSearch();
 window.addEventListener('popstate',restorePaperSearch);
 window.addEventListener('pageshow',restorePaperSearch);
 const toolbar=document.querySelector('.toolbar');
 if(toolbar)toolbar.hidden=false;
}
// Keep the patent reading point only for the return from an archive source.
const patentArchive=document.querySelector('.patent-archive');
if(patentArchive){
 const historyKey='patentReadingReturn';
 const patentGroups=[...patentArchive.querySelectorAll('[data-patent-id]')];
 const cancelEvents=['pointerdown','touchstart','wheel','keydown','click','focusin'];
 const neutralFocus=event=>event?.type==='focusin'&&(event.target===document.body||event.target===document.documentElement);
 const usableState=state=>state===null||(typeof state==='object'&&!Array.isArray(state)&&Object.prototype.toString.call(state)==='[object Object]');
 function takePatentSnapshot(){
  const state=window.history.state;
  if(!usableState(state)||!state||!Object.hasOwn(state,historyKey))return null;
  const snapshot=state[historyKey],remaining={...state};
  delete remaining[historyKey];
  try{window.history.replaceState(snapshot?.stateWasNull&&Object.keys(remaining).length===0?null:remaining,'');}catch{return null;}
  return snapshot;
 }
 let returnInterrupted=false,freshDeparture=false,firstPageShow=true;
 function stopEarlyGuard(){
  cancelEvents.forEach(type=>document.removeEventListener(type,interruptEarlyReturn,true));
  window.removeEventListener('pagehide',interruptEarlyReturn);
 }
 function interruptEarlyReturn(event){
  if(neutralFocus(event))return;
  returnInterrupted=true;
  stopEarlyGuard();
 }
 const initialState=window.history.state;
 if(window.performance.getEntriesByType('navigation')[0]?.type==='back_forward'&&usableState(initialState)&&initialState&&Object.hasOwn(initialState,historyKey)){
  cancelEvents.forEach(type=>document.addEventListener(type,interruptEarlyReturn,{capture:true,passive:true}));
  window.addEventListener('pagehide',interruptEarlyReturn);
 }
 document.addEventListener('click',event=>{
  const link=event.target?.closest?.('a[href]');
  if(!link)return;
  // A canceled departure must not survive a later, unrelated link activation.
  freshDeparture=false;
  takePatentSnapshot();
  const group=link.closest('[data-patent-id]');
  if(!group||!patentArchive.contains(group)||!link.closest('.patent-docs')||event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey||link.hasAttribute('download')||(link.target&&link.target.toLowerCase()!=='_self'))return;
  const destination=new URL(link.href,window.location.href);
  if(!/^https?:$/.test(destination.protocol)||destination.origin===window.location.origin)return;
  const state=window.history.state;
  if(!usableState(state))return;
  const snapshot={version:1,stateWasNull:state===null,keyboard:event.detail===0,archiveOpen:patentArchive.open,openIds:patentGroups.filter(group=>group.open).map(group=>group.dataset.patentId),groupId:group.dataset.patentId,href:link.href,viewportTop:link.getBoundingClientRect().top,scrollY:window.scrollY};
  try{window.history.replaceState({...state,[historyKey]:snapshot},'');freshDeparture=true;}catch{}
 });
 window.addEventListener('pageshow',event=>{
  // Consume even skipped returns; bfcache already retains its native layout.
  stopEarlyGuard();
  const keepDeparture=firstPageShow&&!event.persisted&&freshDeparture;
  firstPageShow=false;
  if(keepDeparture)return; // A source was followed before this document finished loading.
  freshDeparture=false;
  const snapshot=takePatentSnapshot();
  if(returnInterrupted||event.persisted||window.performance.getEntriesByType('navigation')[0]?.type!=='back_forward'||!snapshot||snapshot.version!==1||typeof snapshot.archiveOpen!=='boolean'||!Array.isArray(snapshot.openIds)||!snapshot.openIds.every(id=>typeof id==='string')||typeof snapshot.groupId!=='string'||typeof snapshot.href!=='string'||!Number.isFinite(snapshot.viewportTop)||!Number.isFinite(snapshot.scrollY)||snapshot.scrollY<0)return;
  patentArchive.open=snapshot.archiveOpen;
  const openIds=new Set(snapshot.openIds);
  patentGroups.forEach(group=>{group.open=openIds.has(group.dataset.patentId);});
  const group=patentGroups.find(group=>group.dataset.patentId===snapshot.groupId);
  const link=group&&[...group.querySelectorAll('a[href]')].find(link=>link.href===snapshot.href);
  let frame;
  function cancelRestore(event){
   if(neutralFocus(event))return;
   window.cancelAnimationFrame(frame);
   cancelEvents.forEach(type=>document.removeEventListener(type,cancelRestore,true));
   window.removeEventListener('pagehide',cancelRestore);
  }
  cancelEvents.forEach(type=>document.addEventListener(type,cancelRestore,{capture:true,passive:true}));
  window.addEventListener('pagehide',cancelRestore);
  frame=window.requestAnimationFrame(()=>{
   frame=window.requestAnimationFrame(()=>{
    cancelRestore();
    const bounds=link?.getBoundingClientRect();
    const sourceVisible=patentArchive.open&&group?.open&&bounds?.height>0;
    const top=sourceVisible?window.scrollY+bounds.top-snapshot.viewportTop:snapshot.scrollY;
    window.scrollTo({top:Math.max(0,top),left:window.scrollX,behavior:'instant'});
    if(snapshot.keyboard===true&&sourceVisible&&(!document.activeElement||document.activeElement===document.body||document.activeElement===document.documentElement))link.focus({preventScroll:true});
   });
  });
 });
}
const modal=document.querySelector('#citation-dialog');
document.querySelectorAll('[data-cite]').forEach(b=>{
 const source=document.getElementById(b.dataset.cite);if(!source||!modal||typeof modal.showModal!=='function')return;
 b.addEventListener('click',()=>{
 modal.querySelector('pre').textContent=(source.content?.textContent||source.textContent);
 const title=modal.querySelector('#citation-paper-title');
 if(title)title.textContent=b.dataset.citeTitle||b.closest('article')?.querySelector('h3')?.textContent.trim()||'';
 modal.querySelector('[data-copy-status]').textContent='';
 modal.showModal();
 });
 b.hidden=false;
});
modal?.querySelector('.close-dialog')?.addEventListener('click',()=>modal.close());modal?.addEventListener('click',e=>{if(e.target===modal){const r=modal.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)modal.close()}});
document.querySelectorAll('[data-copy]').forEach(b=>{
 const container=b.closest('dialog')||b.closest('section');
 const citation=container?.querySelector('pre'),status=container?.querySelector('[data-copy-status]');
 if(!citation||!status)return;
 b.addEventListener('click',async()=>{const text=citation.textContent;try{await navigator.clipboard.writeText(text);status.textContent='Citation copied.'}catch{const range=document.createRange();range.selectNodeContents(citation);window.getSelection().removeAllRanges();window.getSelection().addRange(range);status.textContent='Citation selected. Copy with your keyboard.'}});
 b.hidden=false;
});

// Detailed figures remain linked to their sources and can also be inspected here.
const detailedFigures = [...document.querySelectorAll('img[data-zoomable]')];
if (detailedFigures.length) {
  const viewer = document.createElement('dialog');
  viewer.className = 'figure-viewer';
  viewer.setAttribute('aria-labelledby', 'figure-viewer-title');
  viewer.setAttribute('aria-describedby', 'figure-viewer-caption');
  viewer.innerHTML = `<header class="figure-viewer-head"><h2 id="figure-viewer-title">Figure detail</h2><button type="button" data-figure-close aria-label="Close figure">Close</button></header><div class="figure-viewer-tools"><button type="button" data-figure-scale aria-pressed="false">Original size</button><a data-figure-source target="_blank" rel="noopener noreferrer">Open image</a><span data-figure-status role="status"></span></div><div class="figure-viewer-viewport" tabindex="0" aria-label="Figure image; scroll to inspect when enlarged"><img alt=""></div><p id="figure-viewer-caption"></p>`;
  document.body.append(viewer);
  const image = viewer.querySelector('img');
  const viewport = viewer.querySelector('.figure-viewer-viewport');
  const scale = viewer.querySelector('[data-figure-scale]');
  const status = viewer.querySelector('[data-figure-status]');
  let trigger = null;
  let originalSize = false;

  function fit() {
    originalSize = false;
    viewport.classList.remove('is-original-size');
    image.style.width = '';
    scale.textContent = 'Original size';
    scale.setAttribute('aria-pressed', 'false');
    viewport.scrollTop = 0;
    viewport.scrollLeft = 0;
  }

  const figureButtons = new WeakMap();
  function enableFigure(source) {
    if (figureButtons.has(source)) return;
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'figure-enlarge';
    button.textContent = 'Enlarge figure';
    button.setAttribute('aria-label', `Enlarge figure: ${source.alt || 'research illustration'}`);
    const figure = source.closest('figure');
    const anchor = source.closest('a');
    if (source.closest('[data-inputs]')) {
      button.className = 'figure-thumbnail-button';
      button.textContent = '';
      source.before(button);
      button.append(source);
      const hint = document.createElement('span');
      hint.setAttribute('aria-hidden', 'true');
      hint.textContent = 'Enlarge';
      button.append(hint);
    }
    else if (figure) figure.append(button);
    else (anchor || source).after(button);
    figureButtons.set(source, button);
    button.addEventListener('click', () => {
      trigger = button;
      fit();
      image.alt = source.alt;
      image.src = source.currentSrc || source.src;
      const caption = figure?.querySelector('figcaption')?.textContent.trim();
      viewer.querySelector('#figure-viewer-caption').textContent = caption || source.alt;
      viewer.querySelector('[data-figure-source]').href = image.src;
      status.textContent = 'Fit to screen';
      document.body.classList.add('figure-viewer-open');
      viewer.showModal();
      viewer.querySelector('[data-figure-close]').focus();
    });
  }
  detailedFigures.forEach(enableFigure);
  const figureChanges = new MutationObserver(records => {
    for (const record of records) {
      if (record.type === 'attributes') {
        const button = figureButtons.get(record.target);
        if (button) button.setAttribute('aria-label', `Enlarge figure: ${record.target.alt || 'research illustration'}`);
        continue;
      }
      for (const node of record.addedNodes) {
        if (!(node instanceof Element)) continue;
        if (node.matches('img[data-zoomable]')) enableFigure(node);
        node.querySelectorAll('img[data-zoomable]').forEach(enableFigure);
      }
    }
  });
  figureChanges.observe(document.querySelector('main'), {childList: true, subtree: true, attributes: true, attributeFilter: ['alt']});

  scale.addEventListener('click', () => {
    if (originalSize) {
      fit();
      status.textContent = 'Fit to screen';
      return;
    }
    if (!image.naturalWidth) {
      status.textContent = 'The image is still loading.';
      return;
    }
    originalSize = true;
    viewport.classList.add('is-original-size');
    image.style.width = `${image.naturalWidth}px`;
    scale.textContent = 'Fit to screen';
    scale.setAttribute('aria-pressed', 'true');
    status.textContent = 'Original size · scroll to inspect';
    viewport.focus();
  });
  image.addEventListener('error', () => {
    status.textContent = 'The image could not load. You can open its source or close this view.';
  });
  viewer.querySelector('[data-figure-close]').addEventListener('click', () => viewer.close());
  viewer.addEventListener('close', () => {
    document.body.classList.remove('figure-viewer-open');
    trigger?.focus({preventScroll: true});
  });
  viewer.addEventListener('click', event => {
    if (event.target !== viewer) return;
    const box = viewer.getBoundingClientRect();
    if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) viewer.close();
  });
}
