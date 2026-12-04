// Share a named moment in the guided explanation; custom controls remain local.
export function readWalkthroughStep(search, count) {
  const value = new URLSearchParams(search).get('step');
  if (!value || !/^[1-9]\d*$/.test(value)) return null;
  const step = Number(value);
  return Number.isSafeInteger(step) && step <= count ? step - 1 : null;
}

export function walkthroughUrl(canonical, index, count) {
  if (!Number.isInteger(index) || index < 0 || index >= count) throw new RangeError('Choose a guided step.');
  const url = new URL(canonical);
  url.search = '';
  url.searchParams.set('step', String(index + 1));
  url.hash = 'demo';
  return url.href;
}

export function initializeWalkthroughLinks(scope = document) {
  for (const root of scope.querySelectorAll('[data-language-demo]')) {
    if (root.dataset.walkthroughLinksReady) continue;
    const selector = root.querySelector('[data-tour-select]');
    const tour = root.querySelector('.ld-tour');
    const cue = root.querySelector('[data-tour-status]');
    if (!selector || !tour || !cue) continue;
    root.dataset.walkthroughLinksReady = 'true';
    const count = [...selector.options].filter(option => !option.disabled).length;
    const canonical = document.querySelector('link[rel="canonical"]')?.href || location.href;
    const bar = document.createElement('div');
    bar.className = 'walkthrough-links';
    bar.innerHTML = '<button type="button" data-copy-step>Copy step link</button><span data-step-hint></span><span data-step-copy-status role="status"></span><label class="walkthrough-link-fallback" hidden>Copy this link<input type="text" readonly aria-label="Link to this walkthrough step"></label>';
    const secondary = document.createElement('div');
    secondary.className = 'ld-tour-secondary';
    const outline = tour.querySelector('.ld-tour-outline');
    if (outline) secondary.append(outline);
    secondary.append(bar);
    tour.append(secondary);
    const button = bar.querySelector('[data-copy-step]');
    const hint = bar.querySelector('[data-step-hint]');
    const status = bar.querySelector('[data-step-copy-status]');
    const fallback = bar.querySelector('.walkthrough-link-fallback');
    let copyRequest = 0;

    function sync() {
      copyRequest++;
      const custom = selector.value === 'custom';
      button.disabled = custom;
      hint.textContent = custom ? 'Choose a guided step to share it.' : '';
      status.textContent = '';
      fallback.hidden = true;
    }

    button.addEventListener('click', async () => {
      if (selector.value === 'custom') return;
      const index = Number(selector.value);
      const url = walkthroughUrl(canonical, index, count);
      const request = ++copyRequest;
      const label = selector.selectedOptions[0]?.textContent.split(' · ').slice(1).join(' · ') || `Step ${index + 1}`;
      try {
        await navigator.clipboard.writeText(url);
        if (request === copyRequest) status.textContent = `Link copied: ${label}.`;
      } catch {
        if (request !== copyRequest) return;
        fallback.hidden = false;
        const input = fallback.querySelector('input');
        input.value = url;
        input.focus();
        input.select();
        status.textContent = 'Link selected. Copy it with your keyboard.';
      }
    });

    // Guided buttons update the selector without emitting a native change event.
    // The short cue is the one shared signal for all guided and manual changes.
    new MutationObserver(sync).observe(cue, {childList: true, subtree: true, characterData: true});
    const initialStep = readWalkthroughStep(location.search, count);
    if (initialStep !== null) {
      selector.value = String(initialStep);
      selector.dispatchEvent(new Event('change', {bubbles: true}));
    }
    sync();
  }
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => initializeWalkthroughLinks(), {once: true});
  else initializeWalkthroughLinks();
}
