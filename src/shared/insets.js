/**
 * Insets and regions — where a box is on screen, as distances from each
 * viewport edge, so a fixed / top-layer overlay (a drawer, a toast) can be
 * confined to a region of the page without knowing what owns that region.
 *
 *   insetsOf(rect, viewport?) → { top, right, bottom, left }   px, ≥ 0, rounded
 *   insetProps(prefix, insets) → { '<prefix>-top': '56px', … }  (for a :host rule or style)
 *   clientRect(el)      → the box content can show in: padding box minus scrollbars (viewport coords)
 *   clips(el)           → does it clip its content (overflow other than visible)?
 *   regionOf(el)        → the nearest clipping ancestor it's rendered in (flat tree), or null
 *   visibleRect(el)     → the part of el's client box actually on screen: clipped by every
 *                         clipping ancestor and by the viewport (empty → zero size)
 *
 *   viewport defaults to the layout viewport ({ width, height }, no scrollbars).
 */
import { flatAncestors } from './flat-tree.js';

const px = n => Math.max(0, Math.round(n));
const viewportSize = () => ({ width: document.documentElement.clientWidth, height: document.documentElement.clientHeight });

export function insetsOf(rect, viewport = viewportSize()) {
  return {
    top: px(rect.top),
    right: px(viewport.width - rect.right),
    bottom: px(viewport.height - rect.bottom),
    left: px(rect.left),
  };
}

export function insetProps(prefix, insets) {
  const out = {};
  for (const side of ['top', 'right', 'bottom', 'left']) out[`${prefix}-${side}`] = `${insets[side]}px`;
  return out;
}

export function clientRect(el) {
  const r = el.getBoundingClientRect();
  if (!el.clientWidth && !el.clientHeight) return { top: r.top, right: r.right, bottom: r.bottom, left: r.left };
  const left = r.left + el.clientLeft, top = r.top + el.clientTop;
  return { top, left, right: left + el.clientWidth, bottom: top + el.clientHeight };
}

export function clips(el) {
  const s = getComputedStyle(el);
  return s.overflowX !== 'visible' || s.overflowY !== 'visible';
}

export function regionOf(el) {
  return flatAncestors(el).find(n => n !== document.documentElement && n !== document.body && clips(n)) || null;
}

export function visibleRect(el) {
  const vp = viewportSize();
  let { top, right, bottom, left } = clientRect(el);
  for (const a of flatAncestors(el)) {
    if (a === document.documentElement || !clips(a)) continue;
    const c = clientRect(a);
    top = Math.max(top, c.top); left = Math.max(left, c.left);
    right = Math.min(right, c.right); bottom = Math.min(bottom, c.bottom);
  }
  top = Math.max(top, 0); left = Math.max(left, 0);
  right = Math.min(right, vp.width); bottom = Math.min(bottom, vp.height);
  return { top, left, right: Math.max(left, right), bottom: Math.max(top, bottom) };
}
