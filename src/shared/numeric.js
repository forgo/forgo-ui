/**
 * Numeric helpers — float-safe stepping, snapping and comparison.
 * Pure functions; no DOM. Shared by slider, number-field and future
 * range-style components (color picker, splitter, progress…).
 */

/** Clamp `v` into [min, max]. */
export const clamp = (v, min, max) => Math.min(max, Math.max(min, v));

/** Decimal places implied by a step (0.25 → 2, 1e-7 → 7, 5 → 0). */
export function decimalsOf(step) {
  if (!Number.isFinite(step)) return 0;
  const s = String(step).toLowerCase();
  if (s.includes('e-')) {
    const [mant, exp] = s.split('e-');
    return Number(exp) + (mant.split('.')[1]?.length || 0);
  }
  return s.split('.')[1]?.length || 0;
}

/** Remove binary float noise: 0.1 + 0.2 → 0.3 (12 significant digits). */
export const clean = x => (Number.isFinite(x) ? +x.toPrecision(12) : x);

/**
 * Quantize `x` to a multiple of `step` measured from `origin` (default 0),
 * without float drift: quantize(0.30000000000000004, 0.1) === 0.3.
 */
export function quantize(x, step, origin = 0) {
  if (!(step > 0)) return x;
  const k = Math.round(+((x - origin) / step).toFixed(12));
  return clean(origin + k * step);
}

/** Is `x` off the step grid anchored at `origin`? (native stepMismatch) */
export function isStepMismatch(x, step, origin = 0) {
  if (!(step > 0) || !Number.isFinite(x)) return false;
  const k = (x - origin) / step;
  return Math.abs(k - Math.round(k)) > 1e-9;
}

/** Equal within absolute and relative tolerance (plus Object.is for ±0/NaN). */
export function nearlyEqual(a, b, eps = 1e-9) {
  if (Object.is(a, b)) return true;
  const d = Math.abs(a - b);
  return d <= eps || d <= eps * Math.max(Math.abs(a), Math.abs(b));
}

/**
 * Snap to the exact ends when within tolerance, so min and max are always
 * reachable despite rounding: snapEnds(99.99999999999999, 0, 100) → 100.
 */
export function snapEnds(v, min, max, eps = 1e-12) {
  const tol = eps * Math.max(1, Math.abs(min), Math.abs(max));
  if (Math.abs(v - min) <= tol) return min;
  if (Math.abs(v - max) <= tol) return max;
  return v;
}

/**
 * Nearest stop in an ascending array (binary search; ties go to the lower
 * stop). Never mutates `stops`. Returns `v` when stops is empty.
 */
export function snapToNearest(v, stops) {
  const i = nearestIndex(v, stops);
  return i < 0 ? v : stops[i];
}

/** Index of the nearest stop in an ascending array (−1 when empty). */
export function nearestIndex(v, stops) {
  const n = stops.length;
  if (!n) return -1;
  let lo = 0, hi = n - 1;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (stops[mid] < v) lo = mid + 1; else hi = mid;
  }
  if (lo > 0 && Math.abs(v - stops[lo - 1]) <= Math.abs(stops[lo] - v)) return lo - 1;
  return lo;
}

/** A sorted, de-duplicated copy of numeric stops (input untouched). */
export const sortedStops = stops => [...new Set(stops.filter(Number.isFinite))].sort((a, b) => a - b);
