/**
 * Tabbable elements in *composed* (flattened-tree) order: shadow roots are
 * entered at their host, <slot>s expand to their assigned nodes. Plain
 * querySelectorAll can't do this — it misses slotted content's position and
 * everything inside shadow roots.
 *
 *   tabbables(root)            → [el, …] in sequential focus order
 *   wrapTab(event, root)       → keep Tab / Shift+Tab cycling inside `root`
 *                                (call from a keydown handler); returns true
 *                                if it moved focus
 *   neighborTabbable(el, root) → the tabbable after `el` (else before it),
 *                                skipping anything inside `el` — where focus
 *                                should go when `el` is about to disappear
 *
 * Used by surfaces that must keep focus inside (drawer, date-picker dialog):
 * without wrapping, Tab from the last element leaves the page for the
 * browser UI.
 */

const FOCUSABLE = 'a[href],area[href],button,input:not([type=hidden]),select,textarea,iframe,summary,[tabindex],[contenteditable=""],[contenteditable="true"]';

function isTabbable(el) {
  if (!el.matches(FOCUSABLE) || el.tabIndex < 0 || el.matches(':disabled') || el.closest('[inert]')) return false;
  if (el.shadowRoot?.delegatesFocus) return false;
  return el.checkVisibility ? el.checkVisibility() : el.getClientRects().length > 0;
}

export function tabbables(root) {
  const out = [];
  const walk = node => {
    const kids = node instanceof HTMLSlotElement
      ? node.assignedElements({ flatten: true }).length ? node.assignedElements({ flatten: true }) : [...node.children]
      : [...(node.shadowRoot ? node.shadowRoot.children : node.children)];
    for (const k of kids) {
      if (k.localName === 'template' || k.localName === 'script' || k.localName === 'style') continue;
      if (isTabbable(k)) out.push(k);
      walk(k);
    }
  };
  walk(root);
  const positive = out.filter(e => e.tabIndex > 0).sort((a, b) => a.tabIndex - b.tabIndex);
  return [...positive, ...out.filter(e => e.tabIndex === 0)];
}

/** The deepest focused element (through open shadow roots). */
export function deepActive(doc = document) {
  let a = doc.activeElement;
  while (a?.shadowRoot?.activeElement) a = a.shadowRoot.activeElement;
  return a;
}

export function wrapTab(e, root) {
  if (e.key !== 'Tab') return false;
  const items = tabbables(root);
  if (!items.length) { e.preventDefault(); return true; }
  const active = deepActive();
  const first = items[0], last = items[items.length - 1];
  if (e.shiftKey && (active === first || !items.includes(active))) {
    e.preventDefault(); last.focus(); return true;
  }
  if (!e.shiftKey && (active === last || !items.includes(active))) {
    e.preventDefault(); first.focus(); return true;
  }
  return false;
}

/** Where focus should go when `el` (or something inside it) is about to be removed. */
export function neighborTabbable(el, root = document.body) {
  const inside = n => { for (let x = n; x; x = x.assignedSlot || x.parentNode || x.host) if (x === el) return true; return false; };
  const all = tabbables(root);
  const own = all.filter(inside);
  const outside = all.filter(n => !inside(n));
  if (!outside.length) return null;
  /* position of el in composed order: first tabbable inside it, else compare document position */
  const anchor = own[0];
  const idx = anchor ? all.indexOf(anchor) : all.findIndex(n => el.compareDocumentPosition(n) & Node.DOCUMENT_POSITION_FOLLOWING);
  const after = all.slice(idx < 0 ? all.length : idx).find(n => !inside(n));
  return after || [...all.slice(0, idx < 0 ? all.length : idx)].reverse().find(n => !inside(n)) || null;
}
