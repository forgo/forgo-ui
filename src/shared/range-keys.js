/**
 * Range keys — the keyboard half of any slider-like control (slider thumbs,
 * splitters, color channels, a 2D color area's axes).
 *
 *   rangeKey(e, value, { min, max, step, big, inc, dec }) → next value | null
 *     inc / dec   keys that step up / down (see sliderKeys, axisKeys)
 *     Shift+key and PageUp/PageDown step by `big` (default step × 10);
 *     Home/End go to min/max. Stepped values land on the step grid.
 *
 *   sliderKeys(rtl)          APG slider: → ↑ increase, ← ↓ decrease (← → mirrored in RTL)
 *   axisKeys(vertical, rtl)  one axis only, in its direction: → (← in RTL), or ↓ when vertical
 */
import { clamp, quantize } from './numeric.js';

export function sliderKeys(rtl = false) {
  return rtl
    ? { inc: ['ArrowLeft', 'ArrowUp'], dec: ['ArrowRight', 'ArrowDown'] }
    : { inc: ['ArrowRight', 'ArrowUp'], dec: ['ArrowLeft', 'ArrowDown'] };
}

export function axisKeys(vertical = false, rtl = false) {
  if (vertical) return { inc: ['ArrowDown'], dec: ['ArrowUp'] };
  return rtl ? { inc: ['ArrowLeft'], dec: ['ArrowRight'] } : { inc: ['ArrowRight'], dec: ['ArrowLeft'] };
}

export function rangeKey(e, value, { min, max, step = 1, big = step * 10, inc, dec } = {}) {
  const s = e.shiftKey ? big : step;
  let next;
  if (inc.includes(e.key)) next = quantize(value + s, step);
  else if (dec.includes(e.key)) next = quantize(value - s, step);
  else if (e.key === 'PageUp') next = quantize(value + big, step);
  else if (e.key === 'PageDown') next = quantize(value - big, step);
  else if (e.key === 'Home') next = min;
  else if (e.key === 'End') next = max;
  else return null;
  return clamp(next, min, max);
}
