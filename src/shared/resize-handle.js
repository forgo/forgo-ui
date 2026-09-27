/**
 * Resize handle — one keyboard- and pointer-operable WAI-ARIA window-splitter
 * separator, for anything that sizes a pane (forgo-splitter's divider,
 * forgo-layout's side handles). The caller owns the value and its units
 * (% of a split, px of a column); the handle owns the interaction.
 *
 *   const handle = resizeHandle(el, {
 *     get(),                      // current value
 *     set(v, { commit }),         // apply (commit: false while dragging)
 *     min(), max(), step(),       // live bounds (functions, read on use)
 *     perPixel(),                 // value units per dragged px (1 for px, 100 / span for %)
 *     vertical,                   // panes stacked: ↑/↓ and a horizontal separator line (bool or fn)
 *     reverse,                    // the sized pane is after the handle (a right/bottom pane):
 *                                 // ←/↑ and dragging toward the start grow it
 *     label,                      // accessible name ("Resize sidebar")
 *     disabled(),                 // live
 *     begin(),                    // a change starts (key or drag) — note the committed value
 *     cancel(before),             // Escape mid-drag restored `before`
 *     toggle(),                   // Enter / double-click (collapse ↔ restore); return false
 *                                 // to decline (the key then does nothing)
 *     dragging(on),               // drag state (for a :state(dragging))
 *   }) → { sync(), destroy() }
 *
 * - role=separator with aria-valuenow/min/max/orientation, tabindex 0 (−1 and
 *   aria-disabled while disabled); sync() refreshes them
 * - keys (shared/range-keys): the axis arrows move the handle (mirrored in RTL),
 *   Shift / PageUp / PageDown ×10, Home / End → min / max
 * - drag (shared/pointer-drag): relative to the press point, so a click
 *   without movement changes nothing; Escape restores the value
 */
import { rangeKey, axisKeys } from './range-keys.js';
import { startDrag } from './pointer-drag.js';
import { isRtl } from './dir.js';

export function resizeHandle(el, opts) {
  const {
    get, set, min = () => 0, max = () => 100, step = () => 1, perPixel = () => 1,
    reverse = false, label, disabled = () => false,
    begin = () => {}, cancel = () => {}, toggle = () => false, dragging = () => {},
  } = opts;
  const isVertical = () => (typeof opts.vertical === 'function' ? opts.vertical() : !!opts.vertical);
  /* +1 when moving toward the end (→ / ↓) grows the value */
  const sign = () => ((!isVertical() && isRtl(el)) !== reverse ? -1 : 1);

  const sync = () => {
    el.setAttribute('role', 'separator');
    /* the line runs across the split: panes side by side → a vertical separator */
    el.setAttribute('aria-orientation', isVertical() ? 'horizontal' : 'vertical');
    el.setAttribute('aria-valuenow', String(Math.round(get() * 1000) / 1000));
    el.setAttribute('aria-valuemin', String(min()));
    el.setAttribute('aria-valuemax', String(max()));
    if (label != null && !el.hasAttribute('aria-labelledby')) el.setAttribute('aria-label', typeof label === 'function' ? label() : label);
    const off = disabled();
    el.tabIndex = off ? -1 : 0;
    if (off) el.setAttribute('aria-disabled', 'true'); else el.removeAttribute('aria-disabled');
  };

  const onKey = e => {
    if (disabled()) return;
    if (e.key === 'Enter') { if (toggle() !== false) e.preventDefault(); return; }
    const vertical = isVertical();
    /* the arrow toward which the handle grows the value */
    let { inc, dec } = axisKeys(vertical, !vertical && sign() < 0);
    if (vertical && reverse) [inc, dec] = [dec, inc];
    const v = get();
    const next = rangeKey(e, v, { min: min(), max: max(), step: step(), inc, dec });
    if (next == null) return;
    e.preventDefault();
    begin();
    set(next, { commit: true });
  };

  const onDown = e => {
    if (disabled() || e.button !== 0) return;
    e.preventDefault();
    el.focus();
    const x0 = e.clientX, y0 = e.clientY, before = get(), s = sign(), vertical = isVertical();
    begin();
    dragging(true);
    startDrag(null, {
      surface: el,
      onMove: ({ x, y }) => {
        const delta = vertical ? y - y0 : x - x0;
        set(before + s * delta * perPixel(), { commit: false });
      },
      onEnd: ({ cancelled }) => {
        dragging(false);
        if (cancelled) { set(before, { commit: false }); cancel(before); }
        else set(get(), { commit: true });
      },
    });
  };

  const onDbl = () => { if (!disabled()) toggle(); };

  el.addEventListener('keydown', onKey);
  el.addEventListener('pointerdown', onDown);
  el.addEventListener('dblclick', onDbl);
  sync();
  return {
    sync,
    destroy() {
      el.removeEventListener('keydown', onKey);
      el.removeEventListener('pointerdown', onDown);
      el.removeEventListener('dblclick', onDbl);
    },
  };
}
