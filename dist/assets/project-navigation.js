// Native links handle every later visit. This only settles an initial chapter
// arrival after the existing demo startup and first layout have completed.
async function finishDemoStartup(doc) {
  if (doc.querySelector('[data-systems-demo]')) {
    const demo = await import('./demos-systems.js?v=6e0c735630a4423aca8d');
    await demo.initializeSystemsDemos(doc);
  } else if (doc.querySelector('[data-spatial-demo="oneflow"]')) {
    const demo = await import('./oneflow-startup.js?v=6e0c735630a4423aca8d');
    await demo.initializeOneflowDemo(doc);
  }
}

export async function settleInitialChapter({win=window, doc=document, startup=finishDemoStartup}={}) {
  if (!doc.querySelector('[data-project-chapters]')) return 'not-project';
  if (win.performance?.getEntriesByType('navigation')[0]?.type === 'back_forward') return 'history-restoration';
  const initialHash = win.location.hash;
  let id;
  try { id = decodeURIComponent(initialHash.slice(1)); } catch { return 'not-chapter'; }
  const target = id && doc.getElementById(id);
  if (!target || !(target.classList.contains('project-chapter-target') || id === 'demo' || id === 'resources')) return 'not-chapter';
  // Native fragment focus on the chapter is expected. Focus on another element
  // means the reader has already moved on, including assistive-technology use.
  const focusIsElsewhere = () => doc.activeElement && ![doc.body, doc.documentElement, target].includes(doc.activeElement);
  if (focusIsElsewhere()) return 'cancelled';

  const events = [];
  let cancelled = false;
  let releaseCancellation;
  const cancellation = new Promise(resolve => { releaseCancellation = resolve; });
  const listen = (host, type, fn, options) => {
    host.addEventListener(type, fn, options);
    events.push(() => host.removeEventListener(type, fn, options));
  };
  const cancel = () => { cancelled = true; releaseCancellation(); };
  for (const type of ['pointerdown', 'touchstart', 'wheel', 'keydown', 'click', 'input', 'change']) listen(win, type, cancel, {capture:true, passive:true});
  listen(win, 'focusin', () => { if (focusIsElsewhere()) cancel(); }, {capture:true});
  listen(win, 'hashchange', cancel);
  listen(win, 'pagehide', cancel);

  try {
    const loaded = doc.readyState === 'complete' ? Promise.resolve() : new Promise(resolve => listen(win, 'load', resolve, {once:true}));
    const ready = Promise.allSettled([loaded, doc.fonts?.ready, Promise.resolve().then(() => startup(doc))]);
    await Promise.race([ready, cancellation]);
    if (cancelled || win.location.hash !== initialHash || focusIsElsewhere()) return 'cancelled';
    // Two rendering opportunities let startup DOM changes and native fragment
    // handling settle; there is no elapsed-time delay or persistent scroll hook.
    for (let frame = 0; frame < 2; frame++) {
      let frameID;
      const painted = new Promise(resolve => { frameID = win.requestAnimationFrame(resolve); });
      await Promise.race([painted, cancellation]);
      if (cancelled) { win.cancelAnimationFrame(frameID); return 'cancelled'; }
    }
    if (win.location.hash !== initialHash || doc.getElementById(id) !== target || focusIsElsewhere()) return 'cancelled';
    target.scrollIntoView({block:'start', inline:'nearest', behavior:'instant'});
    target.focus({preventScroll:true});
    return 'aligned';
  } finally {
    events.forEach(remove => remove());
  }
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => settleInitialChapter(), {once:true});
  else settleInitialChapter();
}
