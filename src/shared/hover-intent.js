/**
 * Hover intent — a popup that opens on hover stays open while the pointer
 * travels to it, however large the gap, and closes once it goes elsewhere.
 *
 *   const hover = hoverIntent(host, { anchor, panel, show, hide, openDelay, closeDelay });
 *   hover.stop()      forget any pending open / close (call it when the popup closes)
 *
 *   betweenRects(x, y, a, b)   is the point in the corridor joining two boxes?
 *     pure: the straight-sided region between the edges that face each other
 *
 * `anchor`, `panel` and `closeDelay` may be functions; `when()` (optional) says
 * whether hovering opens it at all just now. Touch is ignored: it has no hover.
 */
export function betweenRects(x, y, a, b, slack = 2) {
  const vertical = b.top >= a.bottom - 1 || b.bottom <= a.top + 1;
  /* work along one axis: from edge p of a to edge q of b */
  const [p, q, v, u] = vertical
    ? (b.top >= a.bottom - 1 ? [a.bottom, b.top, y, x] : [a.top, b.bottom, y, x])
    : (b.left >= a.right - 1 ? [a.right, b.left, x, y] : [a.left, b.right, x, y]);
  if (v < Math.min(p, q) - slack || v > Math.max(p, q) + slack) return false;
  const t = p === q ? 0.5 : Math.min(1, Math.max(0, (v - p) / (q - p)));
  const [a0, a1, b0, b1] = vertical ? [a.left, a.right, b.left, b.right] : [a.top, a.bottom, b.top, b.bottom];
  return u >= a0 + (b0 - a0) * t - slack && u <= a1 + (b1 - a1) * t + slack;
}

const inside = (x, y, r) => x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
const call = v => (typeof v === 'function' ? v() : v);

export function hoverIntent(host, { anchor, panel, isOpen, show, hide, when, openDelay = 0, closeDelay = 150 }) {
  let timer = 0, following = false;
  const later = (fn, ms) => { clearTimeout(timer); timer = ms ? setTimeout(fn, ms) : (fn(), 0); };
  const onMove = e => {
    const a = call(anchor).getBoundingClientRect(), b = call(panel).getBoundingClientRect();
    const { clientX: x, clientY: y } = e;
    if (inside(x, y, a) || inside(x, y, b) || betweenRects(x, y, a, b)) { clearTimeout(timer); timer = 0; } else if (!timer) later(hide, call(closeDelay));
  };
  const follow = on => {
    if (on === following) return;
    following = on;
    document[on ? 'addEventListener' : 'removeEventListener']('pointermove', onMove, { passive: true });
  };
  host.addEventListener('pointerenter', e => {
    if (e.pointerType === 'touch' || (when && !when())) return;
    later(() => { timer = 0; show(); if (isOpen()) follow(true); }, isOpen() ? 0 : openDelay);
  });
  host.addEventListener('pointerleave', () => { if (!isOpen()) { clearTimeout(timer); timer = 0; } });
  return { stop() { clearTimeout(timer); timer = 0; follow(false); } };
}
