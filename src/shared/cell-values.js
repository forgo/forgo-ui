/**
 * Cell values — what a column of a table holds, read from what its cells say, and how to put
 * them in order. Pure; no DOM.
 *
 *   readColumn(['€1,204.50', '€21'], { locale }) → { type: 'number', values: [1204.5, 21], decimal: '.' }
 *       type 'number' when every cell that isn't empty is one, with the same unit if they have any
 *       ("12 kg" and "3 kg" yes; "1 kB" and "2 MB" no: they'd sort wrong). 'date' for ISO dates
 *       (2026-03-10, with or without a time). Else 'text'.
 *       "1.204" is read the way its column is written; where that doesn't tell, the locale's way.
 *   readColumn(texts, { type })          when it's known already: what can't be read is null
 *   compareValues(type, { locale, descending })   for sort(); empty ones come last either way
 *   passes(value, text, filter), hasWords(foldText(text), query)      filtering and searching, see below
 *   missingDecimals(['1.5', '20', '3.25']) → ['0', '.00', '']      what each lacks to line up with the
 *       longest, or null when they already do or something follows the number
 */
const EMPTY = /^[\s–—-]*$/;
const NUMBER = /^([^\d(+\-−.,]*)([(+\-−]?)([^\d(.,]{0,3}?)([\d.,'’\s\u00a0\u202f]*\d[\d.,'’]*)\)?(.*)$/u;
const ISO = /^[+-]?\d{4,6}-\d\d(-\d\d([T ]\d\d:\d\d(:\d\d(\.\d+)?)?(Z|[+-]\d\d:?\d\d)?)?)?$/;
const DAY = /^\d{4}-\d\d-\d\d$/;
const tidy = s => s.replace(/[\s\u00a0\u202f]+/g, ' ').trim();

function split(text) {
  const m = NUMBER.exec(tidy(text));
  if (!m) return null;
  const [, before, sign, inner, digits, after] = m, unit = tidy(before + inner), end = tidy(after);
  /* a sign of money, a code or a unit; not a sentence with a number in it */
  if (!/^(\p{Sc}|\p{Lu}{3}|[~≈<>≤≥]|\p{Lu}{0,2}\p{Sc})?$/u.test(unit) || !/^([%‰°]|\p{Sc}|[\p{L}°/²³µ]{1,5})?$/u.test(end)) return null;
  return { digits: digits.replace(/['’\s\u00a0\u202f]/g, ''), negative: /[-−(]/.test(sign), unit, end };
}

/** Which of "." and "," starts the decimals, from the numbers themselves; null when they don't tell. */
function decimalOf(all) {
  for (const { digits: d } of all) {
    const dot = d.lastIndexOf('.'), comma = d.lastIndexOf(',');
    if (dot >= 0 && comma >= 0) return dot > comma ? '.' : ',';
    const mark = dot >= 0 ? '.' : comma >= 0 ? ',' : null;
    if (!mark) continue;
    if (d.indexOf(mark) !== d.lastIndexOf(mark)) return mark === '.' ? ',' : '.';
    if (d.length - 1 - d.indexOf(mark) !== 3 || /^0?[.,]/.test(d)) return mark;
  }
  return null;
}
function localeDecimal(locale) {
  try { return new Intl.NumberFormat(locale).formatToParts(1.5).find(p => p.type === 'decimal').value === ',' ? ',' : '.'; } catch { return '.'; }
}
const toNumber = ({ digits, negative }, decimal) => {
  const [whole, ...rest] = digits.split(decimal), groups = whole.split(decimal === '.' ? ',' : '.');
  if (rest.length > 1 || /[.,]/.test(rest[0] ?? '') || (groups.length > 1 && !groups.every((g, i) => (i ? /^\d{2,3}$/ : /^\d{1,3}$/).test(g)))) return null;      // 192.168.1.1
  const n = Number(digits.replaceAll(decimal === '.' ? ',' : '.', '').replace(decimal, '.'));
  return Number.isFinite(n) ? (negative ? -n : n) : null;
};

export function readColumn(texts, { type, locale } = {}) {
  const said = texts.map(t => String(t ?? '')), full = said.map(t => !EMPTY.test(t));
  const as = { type: 'text', values: said.map((t, i) => (full[i] ? tidy(t) : null)), decimal: null };
  if (type === 'text' || (!type && !full.includes(true))) return as;
  if (type !== 'number' && said.every((t, i) => !full[i] || ISO.test(t.trim()))) type = 'date';
  if (type === 'date') return { type, values: said.map((t, i) => { const when = full[i] ? Date.parse(DAY.test(t.trim()) ? `${t.trim()}T00:00` : t.trim().replace(' ', 'T')) : NaN; return Number.isNaN(when) ? null : when; }), decimal: null };
  const parts = said.map((t, i) => (full[i] ? split(t) : null));
  if (!type) {
    const real = parts.filter((p, i) => full[i]);
    if (real.some(p => !p) || new Set(real.map(p => p.end)).size > 1 || new Set(real.map(p => p.unit)).size > 1) return as;
  }
  const decimal = decimalOf(parts.filter(Boolean)) ?? localeDecimal(locale);
  const values = parts.map(p => (p ? toNumber(p, decimal) : null));
  return !type && values.some((v, i) => full[i] && v === null) ? as : { type: 'number', values, decimal };
}

export function compareValues(type, { locale, descending = false } = {}) {
  const words = type === 'text' ? new Intl.Collator(locale, { numeric: true, sensitivity: 'base' }).compare : (a, b) => (a < b ? -1 : a > b ? 1 : 0);
  return (a, b) => {
    const none = v => v === null || v === undefined || v === '' || Number.isNaN(v);
    if (none(a) || none(b)) return none(a) - none(b);
    return descending ? words(b, a) : words(a, b);
  };
}

/** How many decimals a number is written with: 0 without any, null for nothing there, undefined when something follows it. */
export function decimalsIn(text, decimal = '.') {
  const s = String(text ?? '').trim();
  if (EMPTY.test(s)) return null;
  if (!/\d$/.test(s)) return undefined;
  const at = s.lastIndexOf(decimal);
  return at < 0 ? 0 : s.length - at - 1;
}
export const lacks = (n, most, decimal = '.') => (n == null || n >= most ? '' : (n ? '' : decimal) + '0'.repeat(most - n));
export function missingDecimals(texts, decimal = '.') {
  const all = texts.map(t => decimalsIn(t, decimal));
  if (all.includes(undefined)) return null;
  const counts = all.filter(n => n !== null), most = Math.max(0, ...counts);
  return !most || counts.every(n => n === most) ? null : all.map(n => lacks(n, most, decimal));
}

/**
 * Does a cell pass a filter? `value` is what readColumn gave (or a row's own), `text` what it shows.
 *   { values: ['Ada', 'Grace'] }   it shows one of these
 *   { from: 10, to: 20 }           within, ends included; either may be left out. Dates: ISO text, a day is all of it
 *   { contains: 'lace' }           its text has that in it, whatever the case or accents
 */
const at = (end, late) => { if (end == null || end === '') return null; if (typeof end === 'string' && DAY.test(end)) { const [y, m, d] = end.split('-').map(Number); return late ? new Date(y, m - 1, d + 1).getTime() - 1 : new Date(y, m - 1, d).getTime(); } return Number(end); };
const plain = s => { const t = String(s ?? ''); return /^[\x00-\x7f]*$/.test(t) ? t.toLowerCase() : t.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase(); };       // plain letters have nothing to fold
export function passes(value, text, filter) {
  if (!filter) return true;
  if (filter.values) return filter.values.includes(tidy(String(text ?? '')));
  if (filter.contains) return plain(text).includes(plain(filter.contains).trim());
  const from = at(filter.from, false), to = at(filter.to, true);
  if (from === null && to === null) return true;
  const v = value instanceof Date ? value.getTime() : value;
  return typeof v === 'number' && !Number.isNaN(v) && (from === null || v >= from) && (to === null || v <= to);
}
/** Every word of the search somewhere in the text? */
export function hasWords(folded, query) { return plain(query).split(/\s+/).filter(Boolean).every(w => folded.includes(w)); }
export { plain as foldText, tidy as tidyText };
