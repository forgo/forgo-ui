/**
 * List keys — arrow / Home / End navigation over n items (toolbar, tabs,
 * accordion headers, radio groups, palettes…).
 *
 *   nextIndex(key, n, current, {
 *     orientation: 'horizontal' | 'vertical' | 'both',   // default 'both'
 *     rtl: false,          // horizontal arrows mirror
 *     wrap: true,          // past the ends → the other end
 *     isDisabled: i => false,
 *   }) → the index to move to, or -1 when `key` isn't a navigation key
 *        (or nothing is enabled)
 *
 * Disabled items are skipped; Home/End go to the first/last enabled item.
 * A current index of -1 (nothing active) starts before the first item.
 */
const FWD = { horizontal: ['ArrowRight'], vertical: ['ArrowDown'], both: ['ArrowRight', 'ArrowDown'] };
const BACK = { horizontal: ['ArrowLeft'], vertical: ['ArrowUp'], both: ['ArrowLeft', 'ArrowUp'] };
const mirror = k => (k === 'ArrowLeft' ? 'ArrowRight' : k === 'ArrowRight' ? 'ArrowLeft' : k);

export function nextIndex(key, n, current, { orientation = 'both', rtl = false, wrap = true, isDisabled = () => false } = {}) {
  const k = rtl ? mirror(key) : key;
  const enabled = [];
  for (let i = 0; i < n; i++) if (!isDisabled(i)) enabled.push(i);
  if (!enabled.length) return -1;
  if (k === 'Home') return enabled[0];
  if (k === 'End') return enabled[enabled.length - 1];
  const dir = FWD[orientation].includes(k) ? 1 : BACK[orientation].includes(k) ? -1 : 0;
  if (!dir) return -1;
  for (let step = 1, i = current < 0 ? (dir > 0 ? -1 : n) : current; step <= n; step++) {
    i += dir;
    if (i < 0 || i >= n) {
      if (!wrap) return current >= 0 && !isDisabled(current) ? current : (dir > 0 ? enabled[enabled.length - 1] : enabled[0]);
      i = (i + n) % n;
    }
    if (!isDisabled(i)) return i;
  }
  return -1;
}
