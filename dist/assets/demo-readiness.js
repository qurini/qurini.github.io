// Static examples remain readable while their optional controls initialize.
// Only controls enabled in the authored markup receive the pending marker.
const initialization = new WeakMap();
const nativeControls = 'button,input,select,textarea';

export function pendingDemoHTML(html) {
  if (!html) return html;
  const locked = html.replace(/<(button|input|select|textarea)\b((?:[^"'<>]|"[^"]*"|'[^']*')*)>/gi, (tag, name, attributes) =>
    /\sdisabled(?:\s|=|$)/i.test(attributes.replace(/"[^"]*"|'[^']*'/g, '')) ? tag : `<${name}${attributes} disabled data-demo-pending>`);
  return locked.replace(/^(\s*<[^>]+>)/, '$1<p class="demo-load-status" data-demo-load-status role="status" hidden></p>');
}

export function releasePendingControls(root) {
  for (const control of root.querySelectorAll('[data-demo-pending]')) {
    control.disabled = false;
    control.removeAttribute('data-demo-pending');
  }
}

export function failDemoInitialization(root, {readyKey}) {
  delete root.dataset[readyKey];
  // A partial setup must not expose controls with incomplete listeners.
  // Reload starts a fresh attempt rather than attaching handlers twice.
  for (const control of root.querySelectorAll(nativeControls)) control.disabled = true;
  const status = root.querySelector('[data-demo-load-status]');
  if (status) {
    status.innerHTML = 'Interactive controls could not load. <a href="">Reload this page</a> to try again; the starting example remains readable.';
    status.hidden = false;
  }
  return false;
}

export function initializeDemoOnce(root, {readyKey, initialize}) {
  if (root.dataset[readyKey] === 'true') return Promise.resolve(true);
  if (initialization.has(root)) return initialization.get(root);
  const status = root.querySelector('[data-demo-load-status]');
  if (status) { status.textContent = 'Loading interactive controls…'; status.hidden = false; }
  const work = Promise.resolve().then(initialize).then(() => {
    if (root.dataset[readyKey] !== 'true') throw new Error('Demo initialization did not complete.');
    if (status) status.hidden = true;
    return true;
  }).catch(() => failDemoInitialization(root, {readyKey}));
  initialization.set(root, work);
  return work;
}
