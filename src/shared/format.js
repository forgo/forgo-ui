/**
 * Value formatting for aria-valuetext / visible values. Pure; no DOM.
 *
 *   valueText('{value}%', 42)            → '42%'
 *   valueText('{value} of {max}', 3, { max: 10 }) → '3 of 10'
 *   units.hz(1500) → '1.5 kHz'   units.ohm(4700) → '4.7 kΩ'   units.db(0.5) → '-6.0 dB'
 *   units.bytes(2_500_000) → '2.5 MB'
 */

/** Fill `{value}` (and any `{key}` from vars) in a template. Missing keys stay as-is. */
export function valueText(template, value, vars = {}) {
  const all = { value, ...vars };
  return String(template).replace(/\{(\w+)\}/g, (m, k) => (k in all ? String(all[k]) : m));
}

/** Format with an SI prefix: si(1500, 'Hz') → '1.5 kHz', si(0.0047, 'F') → '4.7 mF'. */
export function si(value, unit = '', digits = 3) {
  if (!Number.isFinite(value) || value === 0) return `${value} ${unit}`.trim();
  const PREFIX = [[1e12, 'T'], [1e9, 'G'], [1e6, 'M'], [1e3, 'k'], [1, ''], [1e-3, 'm'], [1e-6, 'µ'], [1e-9, 'n'], [1e-12, 'p']];
  const abs = Math.abs(value);
  const [scale, p] = PREFIX.find(([s]) => abs >= s) || PREFIX[PREFIX.length - 1];
  return `${+(value / scale).toPrecision(digits)} ${p}${unit}`.trim();
}

/** Opt-in unit formatters (handy for demos and apps; import only what you use). */
export const units = {
  hz: v => si(v, 'Hz'),
  ohm: v => si(v, 'Ω'),
  /** linear gain → decibels (20·log10) */
  db: v => `${(20 * Math.log10(v)).toFixed(1)} dB`,
  percent: v => `${Math.round(v)}%`,
  gain: v => `${+v.toPrecision(3)}×`,
  /** file sizes, decimal (as Finder / Explorer's "kB"): 1536 → '1.54 kB', 999 → '999 B' */
  bytes: v => (Math.abs(v) < 1000 ? `${v} B` : si(v, 'B')),
};
