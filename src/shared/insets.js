/**
 * Insets — a box's distance from each viewport edge, as CSS custom
 * properties, so fixed / top-layer overlays (a drawer, a toast) can be
 * confined to a region of the page without importing whatever owns it.
 *
 *   insetsOf(rect, viewport?) → { top, right, bottom, left }   px, ≥ 0, rounded
 *   insetProps(prefix, insets) → { '<prefix>-top': '56px', … }  (for a :host rule or style)
 *
 *   viewport defaults to the layout viewport ({ width, height }, no scrollbars).
 */
const px = n => Math.max(0, Math.round(n));

export function insetsOf(rect, viewport = { width: document.documentElement.clientWidth, height: document.documentElement.clientHeight }) {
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
