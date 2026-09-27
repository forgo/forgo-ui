/**
 * Slot helpers.
 *
 *   slotHasText(slot)   does the slot render any visible text? (assigned
 *                       nodes only — fallback content doesn't count)
 *   slotText(slot)      that text, whitespace-collapsed
 */
export function slotText(slot) {
  return slot.assignedNodes({ flatten: true }).map(n => n.textContent).join('').replace(/\s+/g, ' ').trim();
}

export function slotHasText(slot) {
  return slot.assignedNodes({ flatten: true }).some(n => n.textContent.trim());
}
