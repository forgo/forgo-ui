/**
 * Scales — map a value domain onto a normalized position in [0, 1].
 * Pure; no DOM. Shared by slider (and future meters, axes, charts).
 *
 *   const s = linearScale(0, 100);      s.toPos(25) → 0.25   s.fromPos(0.5) → 50
 *   const l = logScale(1, 1e4);         l.toPos(100) → 0.5   l.fromPos(0.25) → 10
 *   s.step  — suggested position granularity for continuous input:
 *             linear → step / span; log → adaptive (~150 positions per decade,
 *             clamped to 100–2000 total)
 */
import { clamp } from './numeric.js';

export function linearScale(min, max, step = 0) {
  const span = max - min;
  return {
    kind: 'linear', min, max,
    toPos: v => (span ? (clamp(v, min, max) - min) / span : 0),
    fromPos: p => min + clamp(p, 0, 1) * span,
    step: step > 0 && span ? step / span : 0,
  };
}

export function logScale(min, max, base = 10) {
  const log = x => Math.log(x) / Math.log(base);
  const lo = log(min), span = log(max) - lo;
  const decades = span;
  const positions = Math.min(2000, Math.max(100, Math.round(decades * 150)));
  return {
    kind: 'log', min, max, base,
    toPos: v => (span ? (log(clamp(v, min, max)) - lo) / span : 0),
    fromPos: p => Math.pow(base, lo + clamp(p, 0, 1) * span),
    step: 1 / positions,
  };
}

/**
 * Validate a range for a scale; returns an error string or '' when valid.
 *   validateRange(10, 0) → 'max must be greater than min'
 *   validateRange(0, 10, 'log') → 'log scale needs min > 0'
 */
export function validateRange(min, max, kind = 'linear', base = 10) {
  if (!Number.isFinite(min) || !Number.isFinite(max)) return 'min and max must be finite numbers';
  if (max <= min) return 'max must be greater than min';
  if (kind === 'log') {
    if (min <= 0) return 'log scale needs min > 0';
    if (!(base > 1)) return 'log base must be > 1';
  }
  return '';
}
