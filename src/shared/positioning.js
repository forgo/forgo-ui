/**
 * Floating element positioning engine.
 *
 * Computes position:fixed coordinates for dropdowns, popovers, tooltips, menus.
 * Supports 12 placements (logical sides and RTL included), flips to the roomier
 * side, and says how tall a panel may be so it never covers its anchor.
 */
import { flatAncestors } from './flat-tree.js';

const SIDE_OPP = { top: 'bottom', bottom: 'top', left: 'right', right: 'left' };

/** Collect scrollable ancestors of an element */
export function scrollParents(el) {
  /* flat-tree ancestors (shared/flat-tree): slotted content sees the shadow
     scroller that renders it, shadow content its host's scroll containers */
  return flatAncestors(el).filter(n => {
    const s = getComputedStyle(n);
    return /(auto|scroll|overlay)/.test(s.overflow + s.overflowX + s.overflowY);
  });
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

/** Below this much room a panel may overlap its anchor rather than shrink to nothing. */
const MIN_ROOM = 96;

/**
 * Where a position:fixed panel goes: beside its anchor, on the side asked for
 * or the opposite one if that has more room, never over the anchor while
 * there's room to shrink instead.
 *
 * @param {Element|{getBoundingClientRect: Function}} anchor
 * @param {HTMLElement} floating
 * @param {{ placement?: string, offset?: number, padding?: number, height?: number }} opts
 *   placement: side or side-align — top bottom left right start end × start center end.
 *     `start` / `end` follow the reading direction, as a side and as an alignment.
 *   height: the panel's natural height, when it's currently held shorter
 * @returns {{ x: number, y: number, placement: string, side: string, room: number }}
 *   room: the most height the panel can take on that side
 */
export function position(anchor, floating, opts = {}) {
  const offset = opts.offset ?? 4, padding = opts.padding ?? 8;
  const ctx = anchorElement(anchor);
  const rtl = !!ctx && getComputedStyle(ctx).direction === 'rtl';
  let [side, align = 'center'] = (opts.placement || 'bottom').split('-');
  if (side === 'start' || side === 'end') side = (side === 'start') !== rtl ? 'left' : 'right';

  const a = anchor.getBoundingClientRect();
  const f = floating.getBoundingClientRect();
  const w = f.width, h = opts.height ?? f.height;
  const vw = window.innerWidth, vh = window.innerHeight;
  const vertical = side === 'top' || side === 'bottom';
  const size = vertical ? h : w;
  const roomOn = s => (s === 'top' ? a.top : s === 'bottom' ? vh - a.bottom : s === 'left' ? a.left : vw - a.right) - offset;

  /* flip: only when it doesn't fit here and there's more room opposite */
  if (roomOn(side) < size && roomOn(SIDE_OPP[side]) > roomOn(side)) side = SIDE_OPP[side];

  const room = vertical ? Math.max(roomOn(side) - padding, MIN_ROOM) : vh - 2 * padding;
  const shown = Math.min(h, room);
  let x, y;
  if (vertical) {
    y = side === 'top' ? a.top - offset - shown : a.bottom + offset;
    const start = rtl ? 'end' : 'start';                 // the alignment that means "left edges level"
    x = align === 'center' ? a.left + (a.width - w) / 2 : align === start ? a.left : a.right - w;
  } else {
    x = side === 'left' ? a.left - w - offset : a.right + offset;
    y = align === 'center' ? a.top + (a.height - shown) / 2 : align === 'start' ? a.top : a.bottom - shown;
  }
  /* keep it on screen: along the anchor's edge always, away from it only when there was no room at all */
  x = Math.max(padding, Math.min(x, vw - w - padding));
  if (!vertical || roomOn(side) - padding < shown) y = Math.max(padding, Math.min(y, vh - shown - padding));

  /* whole device pixels, so text stays sharp */
  const dpr = window.devicePixelRatio || 1, snap = v => Math.round(v * dpr) / dpr;
  return { x: snap(x), y: snap(y), side, room: Math.floor(room), placement: align === 'center' ? side : `${side}-${align}` };
}

/**
 * A virtual anchor is any { getBoundingClientRect() } — e.g. a point at the
 * pointer for context menus — optionally with `contextElement`, the element
 * whose scroll containers should be tracked.
 */
export function virtualAnchor(x, y, contextElement) {
  return { getBoundingClientRect: () => new DOMRect(x, y, 0, 0), contextElement };
}
const anchorElement = a => (a instanceof Element ? a : a && a.contextElement instanceof Element ? a.contextElement : null);

/**
 * Follow the anchor: update() at most once per frame while its scroll
 * containers scroll, the window resizes, or the anchor or the panel changes
 * size; onHide() when the anchor scrolls out of view. → stop()
 */
export function autoUpdate(anchor, floating, update, { onHide } = {}) {
  const el = anchorElement(anchor);
  const parents = el ? scrollParents(el) : [];
  let frame = 0;
  const run = () => {
    frame = 0;
    if (onHide && !anchorVisible(anchor, parents)) onHide();
    else update();
  };
  /* scroll events come before animation frames, so this still lands in the same frame */
  const schedule = () => { frame ||= requestAnimationFrame(run); };
  const targets = [...parents, window];
  for (const t of targets) t.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule);
  const ro = new ResizeObserver(schedule);
  if (el) ro.observe(el);
  if (floating instanceof Element) ro.observe(floating);
  return () => {
    cancelAnimationFrame(frame);
    for (const t of targets) t.removeEventListener('scroll', schedule);
    window.removeEventListener('resize', schedule);
    ro.disconnect();
  };
}
