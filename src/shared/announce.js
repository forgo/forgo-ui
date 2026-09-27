/**
 * Screen-reader announcements through a live region.
 *
 *   const live = liveRegion(shadowRoot, 'polite');   // visually hidden, appended
 *   announce(live, 'Copied');                        // re-announces even the same text
 *   announce(live, 'Saved', { clearAfter: 1500 });
 *
 * The text is cleared first and set on the next frame: assistive tech only
 * announces *changes*, so repeating a message ("Copied", "Copied") would
 * otherwise stay silent.
 */
const HIDDEN = 'position:absolute;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;border:0';

export function liveRegion(parent, politeness = 'polite') {
  const el = document.createElement('div');
  el.setAttribute('aria-live', politeness);
  el.setAttribute('aria-atomic', 'true');
  if (politeness === 'assertive') el.setAttribute('role', 'alert');
  el.style.cssText = HIDDEN;
  parent.appendChild(el);
  return el;
}

const timers = new WeakMap();

export function announce(el, text, { clearAfter } = {}) {
  if (!el) return;
  clearTimeout(timers.get(el));
  el.textContent = '';
  if (!text) return;
  requestAnimationFrame(() => {
    el.textContent = text;
    if (clearAfter) timers.set(el, setTimeout(() => { el.textContent = ''; }, clearAfter));
  });
}
