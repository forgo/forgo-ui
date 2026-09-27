/**
 * Floating element positioning engine.
 *
 * Computes position:fixed coordinates for dropdowns, popovers, tooltips, menus.
 * All floating elements are appended to document.body to escape stacking contexts.
 * Supports 12 placements with auto-flip and viewport clamping.
 */

const _SIDE_OPP = { top: 'bottom', bottom: 'top', left: 'right', right: 'left' };

/** Collect scrollable ancestors of an element */
export function scrollParents(el) {
  /* flat-tree ancestors: slotted content goes up through its slot (so a
     component's shadow scroller that renders it counts), shadow content up
     through its host */
  const up = n => n.assignedSlot || n.parentElement || (n.parentNode instanceof ShadowRoot ? n.parentNode.host : null);
  const out = [];
  let n = up(el);
  while (n) {
    const s = getComputedStyle(n);
    if (/(auto|scroll|overlay)/.test(s.overflow + s.overflowX + s.overflowY))
      out.push(n);
    n = up(n);
  }
  return out;
}

/** Check if anchor rect is visible within scroll ancestors + viewport */
export function anchorVisible(anchor, parents) {
  const r = anchor.getBoundingClientRect();
  if (r.bottom <= 0 || r.top >= window.innerHeight ||
      r.right <= 0 || r.left >= window.innerWidth) return false;
  for (const p of parents) {
    const pr = p.getBoundingClientRect();
    if (r.bottom <= pr.top || r.top >= pr.bottom ||
        r.right <= pr.left || r.left >= pr.right) return false;
  }
  return true;
}

/** Returns document.body — floating elements always escape stacking contexts */
export function floatingParent() {
  return document.body;
}

/**
 * Compute coords for a position:fixed floating element.
 * @param {HTMLElement} anchor
 * @param {HTMLElement} floating
 * @param {{ placement?: string, offset?: number, padding?: number }} opts
 * @returns {{ x: number, y: number, placement: string }}
 */
export function position(anchor, floating, opts) {
  opts = opts || {};
  const offset = opts.offset != null ? opts.offset : 4;
  const padding = opts.padding != null ? opts.padding : 8;
  let placement = opts.placement || 'bottom';

  const ar = anchor.getBoundingClientRect();
  const fw = floating.offsetWidth;
  const fh = floating.offsetHeight;
  const vw = window.innerWidth;
  const vh = window.innerHeight;

  function coords(side, align) {
    let x, y;
    if (side === 'top')         y = ar.top - fh - offset;
    else if (side === 'bottom') y = ar.bottom + offset;
    else if (side === 'left')   x = ar.left - fw - offset;
    else /* right */            x = ar.right + offset;
    if (side === 'top' || side === 'bottom') {
      x = align === 'start' ? ar.left
        : align === 'end'   ? ar.right - fw
        : ar.left + (ar.width - fw) / 2;
    } else {
      y = align === 'start' ? ar.top
        : align === 'end'   ? ar.bottom - fh
        : ar.top + (ar.height - fh) / 2;
    }
    return { x, y };
  }

  const parts = placement.split('-');
  let side = parts[0], align = parts[1] || '';
  let { x, y } = coords(side, align);

  /* Flip: if overflowing on the main axis, try the opposite side */
  const mainOver = side === 'top' ? -y
    : side === 'bottom' ? y + fh - vh
    : side === 'left' ? -x : x + fw - vw;
  if (mainOver > 0) {
    const opp = _SIDE_OPP[side];
    const oc = coords(opp, align);
    const oppOver = opp === 'top' ? -oc.y
      : opp === 'bottom' ? oc.y + fh - vh
      : opp === 'left' ? -oc.x : oc.x + fw - vw;
    if (oppOver < mainOver) {
      side = opp; x = oc.x; y = oc.y;
      placement = align ? side + '-' + align : side;
    }
  }

  /* Shift: clamp to viewport on both axes */
  x = Math.max(padding, Math.min(x, vw - fw - padding));
  y = Math.max(padding, Math.min(y, vh - fh - padding));

  return { x: Math.round(x), y: Math.round(y), placement };
}

/**
 * Listen for scroll/resize and call update(). Calls onHide when anchor
 * scrolls out of view. Returns cleanup function.
 */
/**
 * A virtual anchor is any { getBoundingClientRect() } — e.g. a point at the
 * pointer for context menus — optionally with `contextElement`, the element
 * whose scroll containers should be tracked.
 */
export function virtualAnchor(x, y, contextElement) {
  return { getBoundingClientRect: () => new DOMRect(x, y, 0, 0), contextElement };
}
const anchorElement = a => (a instanceof Element ? a : a && a.contextElement instanceof Element ? a.contextElement : null);

export function autoUpdate(anchor, floating, update, opts) {
  const el = anchorElement(anchor);
  const parents = el ? scrollParents(el) : [];
  const onHide = opts && opts.onHide;
  function run() {
    if (onHide && !anchorVisible(anchor, parents)) { onHide(); return; }
    update();
  }
  parents.forEach(p => p.addEventListener('scroll', run, { passive: true }));
  window.addEventListener('scroll', run, { passive: true });
  window.addEventListener('resize', run);
  let ro = null;
  if (typeof ResizeObserver !== 'undefined') {
    ro = new ResizeObserver(run);
    if (el) ro.observe(el);
  }
  return function cleanup() {
    parents.forEach(p => p.removeEventListener('scroll', run));
    window.removeEventListener('scroll', run);
    window.removeEventListener('resize', run);
    if (ro) ro.disconnect();
  };
}
