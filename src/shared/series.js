/**
 * Series — preferred-number stops, tick presets and power labels.
 * Pure; no DOM. Shared by slider (and future axes / meter ticks).
 *
 *   seriesStops(1, 1000, '1-2-5')  → [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000]
 *   seriesStops(1, 100, 'e3')      → [1, 2.2, 4.7, 10, 22, 47, 100]
 *   logTicks(1, 1e4, 'powers')     → [{ value: 1, label: '1' }, … { value: 1e4, label: '10⁴' }]
 *   parseStops('0,50:Half,100')    → [{ value: 0 }, { value: 50, label: 'Half' }, { value: 100 }]
 */
import { clean } from './numeric.js';

export const MANTISSAS = {
  '1-2-5': [1, 2, 5],
  e3: [1, 2.2, 4.7],
  e6: [1, 1.5, 2.2, 3.3, 4.7, 6.8],
  e12: [1, 1.2, 1.5, 1.8, 2.2, 2.7, 3.3, 3.9, 4.7, 5.6, 6.8, 8.2],
};
const FINE = [1, 2, 3, 5, 7];

const logb = (x, base) => Math.log(x) / Math.log(base);

/* every mantissa × base^exp inside [min, max], ascending, float-cleaned */
function perDecade(min, max, mantissas, base) {
  if (!(min > 0) || !(max > min)) return [];
  const out = [];
  for (let exp = Math.floor(logb(min, base)); exp <= Math.ceil(logb(max, base)); exp++) {
    for (const m of mantissas) {
      const v = clean(m * Math.pow(base, exp));
      if (v >= min - 1e-12 && v <= max + 1e-12) out.push({ v, m });
    }
  }
  return out;
}

/** Preferred-number stops ('1-2-5' | 'e3' | 'e6' | 'e12') within [min, max]. */
export function seriesStops(min, max, preset, base = 10) {
  const m = MANTISSAS[preset];
  return m ? perDecade(min, max, m, base).map(x => x.v) : [];
}

/** Log-scale ticks: 'powers' (labelled powers), 'decades' (1-2-5), 'fine' (1-2-3-5-7), 'none'. */
export function logTicks(min, max, preset = 'powers', base = 10) {
  if (preset === 'none') return [];
  const mantissas = preset === 'decades' ? MANTISSAS['1-2-5'] : preset === 'fine' ? FINE : [1];
  return perDecade(min, max, mantissas, base).map(({ v, m }) => (m === 1 ? { value: v, label: powerLabel(v, base) } : { value: v }));
}

const SUP = { '-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };
/** 3 → '³', -12 → '⁻¹²' */
export const superscript = n => String(n).split('').map(c => SUP[c] ?? c).join('');

/** Label for a power of `base`: 1000 → '1000', 1e6 → '10⁶', 0.001 → '10⁻³', 32 (base 2) → '2⁵'. */
export function powerLabel(value, base = 10) {
  if (base === 10) {
    if (value >= 1e4 || value < 0.01) return `10${superscript(Math.round(Math.log10(value)))}`;
    return Number.isInteger(value) ? String(value) : String(clean(value));
  }
  const exp = Math.round(logb(value, base));
  return Math.abs(value - Math.pow(base, exp)) < 1e-9 ? `${base}${superscript(exp)}` : String(+value.toPrecision(3));
}

/** Parse 'value[:label],…' into ascending [{ value, label? }] (labels may contain spaces). */
export function parseStops(text) {
  if (!text) return [];
  return text.split(',').map(part => {
    const i = part.indexOf(':');
    const value = Number((i < 0 ? part : part.slice(0, i)).trim());
    const label = i < 0 ? undefined : part.slice(i + 1).trim();
    return label ? { value, label } : { value };
  }).filter(s => Number.isFinite(s.value)).sort((a, b) => a.value - b.value);
}
