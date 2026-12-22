/**
 * Flat tree — walk up the tree as it is *rendered*: slotted content goes up
 * through the slot that shows it (so a component's shadow scroller counts as
 * its ancestor), shadow content up through its host.
 *
 *   flatParent(node)     → the next rendered ancestor element, or null
 *   flatAncestors(node)  → all of them, nearest first
 */
export function flatParent(n) {
  return n.assignedSlot || n.parentElement || (n.parentNode instanceof ShadowRoot ? n.parentNode.host : null);
}

export function flatAncestors(n) {
  const out = [];
  for (let p = flatParent(n); p; p = flatParent(p)) out.push(p);
  return out;
}
