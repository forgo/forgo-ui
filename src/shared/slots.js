/**
 * Slot helpers.
 *
 *   slotHasText(slot)     does the slot render any visible text? (assigned
 *                         nodes only — fallback content doesn't count)
 *   slotText(slot)        that text, whitespace-collapsed
 *   slotHasContent(slot)  any assigned element, or non-blank text
 *   trackSlots(host, internals)
 *                         keeps :state(slot-<name>) on the host while that
 *                         slot has content (`slot-default` for the unnamed
 *                         one), so CSS can drop empty wrappers and gaps:
 *                           :host(:not(:state(slot-default))) .text { display: none }
 *                         Re-checked on slotchange and on text edits inside
 *                         the host's light DOM.
 */
import { setState } from './states.js';

export function slotText(slot) {
  return slot.assignedNodes({ flatten: true }).map(n => n.textContent).join('').replace(/\s+/g, ' ').trim();
}

export function slotHasText(slot) {
  return slot.assignedNodes({ flatten: true }).some(n => n.textContent.trim());
}

export function slotHasContent(slot) {
  return slot.assignedNodes({ flatten: true }).some(n => n.nodeType === Node.ELEMENT_NODE || n.textContent.trim());
}

export function trackSlots(host, internals) {
  const slots = [...host.shadowRoot.querySelectorAll('slot')];
  const update = () => {
    for (const slot of slots) setState(internals, `slot-${slot.name || 'default'}`, slotHasContent(slot));
  };
  for (const slot of slots) slot.addEventListener('slotchange', update);
  new MutationObserver(update).observe(host, { childList: true, characterData: true, subtree: true });
  update();
  return update;
}
