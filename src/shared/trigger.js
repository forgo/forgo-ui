/**
 * Trigger helpers for components that open a floating panel from an
 * author-supplied trigger element (popover, menu).
 *
 * controlOf(el)  — the element that actually carries the trigger's semantics:
 *   a forgo element's inner control (`.button`, or a button in its open shadow
 *   root), a light-DOM descendant button, or the element itself. ARIA such as
 *   aria-expanded / aria-haspopup must go here — set on a custom-element host
 *   with no role, it's invisible to assistive tech.
 *
 * focusControl(el, opts) — move focus to el's control: a custom element's own
 *   focus() when it overrides it (forgo components delegate to their inner
 *   control), else controlOf(el). controlOf alone would pick e.g. a pill's
 *   remove button inside a multiselect.
 *
 * whenUpgraded(el) — resolves once `el` (if it's a custom element) is defined
 *   and upgraded. A parent's connectedCallback can run before its child
 *   element's definition loads; controlOf() only sees the inner control after.
 *
 * onFocusLeave(host, fn) — call fn when focus moves somewhere outside host
 *   (composed: slotted and shadow content count as inside). For popups that
 *   close once focus leaves trigger + panel.
 *
 * focusIsWithin(...els) — is the deep active element inside any of `els` in the
 *   composed tree (crossing shadow roots and slots)? Used to restore focus to the trigger only when
 *   focus was actually in the panel, never after an outside click.
 */
import { pressing } from './commands.js';

export function controlOf(el) {
  if (!el) return null;
  return el.button
    || el.shadowRoot?.querySelector('button, [role="button"]')
    || el.querySelector?.('button, [role="button"]')
    || el;
}

export function focusIsWithin(...els) {
  let a = document.activeElement;
  while (a?.shadowRoot?.activeElement) a = a.shadowRoot.activeElement;
  return !!a && els.some(el => el && composedContains(el, a));
}

/* Containment in the composed (flattened) tree: follows slot assignment and
   shadow hosts — slotted content rendered inside `ancestor` counts as inside. */
export function composedContains(ancestor, node) {
  for (let n = node; n; n = n.assignedSlot || n.parentNode || (n instanceof ShadowRoot ? n.host : null)) {
    if (n === ancestor) return true;
  }
  return false;
}

export function whenUpgraded(el) {
  if (!el || !el.localName.includes('-')) return Promise.resolve(el);
  return customElements.whenDefined(el.localName).then(() => el);
}

export function focusControl(el, opts) {
  if (!el) return;
  const own = el.localName.includes('-') && el.focus !== HTMLElement.prototype.focus;
  (own ? el : controlOf(el)).focus(opts);
}

export function onFocusLeave(host, fn) {
  host.addEventListener('focusout', e => {
    if (pressing(host)) return;                    // to a button that's for this very popup: it decides
    if (!(e.relatedTarget && composedContains(host, e.relatedTarget))) fn(e);
  });
}
