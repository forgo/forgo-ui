/**
 * Scrolling a child into view *within* one container — unlike
 * Element.scrollIntoView, which also scrolls every ancestor (the page).
 *
 *   nearestDelta(viewStart, viewEnd, itemStart, itemEnd, pad) → px to scroll
 *     (0 when the item is already inside the padded view; an item larger
 *     than the view aligns its start)
 *   revealIn(container, el, { axis: 'y' | 'x', pad, behavior }) → the delta applied
 */
export function nearestDelta(vs, ve, is, ie, pad = 0) {
  const lo = vs + pad, hi = ve - pad;
  if (is < lo) return is - lo;
  if (ie > hi) return Math.min(ie - hi, is - lo);
  return 0;
}

export function revealIn(container, el, { axis = 'y', pad = 0, behavior = 'auto' } = {}) {
  const c = container.getBoundingClientRect(), r = el.getBoundingClientRect();
  const d = axis === 'x'
    ? nearestDelta(c.left + container.clientLeft, c.left + container.clientLeft + container.clientWidth, r.left, r.right, pad)
    : nearestDelta(c.top + container.clientTop, c.top + container.clientTop + container.clientHeight, r.top, r.bottom, pad);
  if (d) container.scrollBy({ [axis === 'x' ? 'left' : 'top']: d, behavior });
  return d;
}
