/**
 * How a date or time is shown: a pattern, or the locale's own style.
 *
 *   segments(civil, format, { locale, kind, granularity }) → [{ unit, text }, …]
 *     unit: 'year' | 'month' | … | 'dayPeriod' | 'weekday', or null for what's between
 *   formatDate(civil, format, opts) → the texts joined
 *   segmentAt(segments, caret) → the segment the caret is in (or beside), with { start, end }
 *   knownLocale(tag) → the tag, or undefined when it isn't one
 *   dateOrder(format, locale) → 'ymd' | 'mdy' | 'dmy' …   how bare numbers are read
 *   widestDates(format, opts) → a few of the longest texts it can produce, to size a field
 *
 *   format:
 *     ''                         ISO 8601 (2026-10-01, 14:30, 2026-10-01 14:30)
 *     'short' 'medium' 'long' 'full'   the locale's
 *     a pattern                  yyyy yy  MMMM MMM MM M  dd d  EEEE EEE  HH H hh h  mm m  ss s  SSS…  a  'text'
 */
import { atLeast, civil, daysInMonth } from './datetime.js';

const TOKEN = /'([^']*)'|y+|M+|d+|E+|H+|h+|m+|s+|S+|a+|[^yMdEHhmsSa']+/g;
const UNIT = { y: 'year', M: 'month', d: 'day', E: 'weekday', H: 'hour', h: 'hour', m: 'minute', s: 'second', S: 'fraction', a: 'dayPeriod' };
const STYLES = new Set(['short', 'medium', 'long', 'full']);
const pad = (n, w) => String(n).padStart(w, '0');

/** A language tag that can be used, else undefined (while one is being typed, say). */
export function knownLocale(tag) {
  try { return Intl.getCanonicalLocales(tag || [])[0]; } catch { return undefined; }
}

const cache = new Map();
function intl(locale, opts) {
  const key = `${locale}|${JSON.stringify(opts)}`;
  if (!cache.has(key)) cache.set(key, new Intl.DateTimeFormat(locale || undefined, { ...opts, timeZone: 'UTC' }));
  return cache.get(key);
}
const asDate = c => { const d = new Date(0); d.setUTCFullYear(c.y, c.mo - 1, c.d); d.setUTCHours(c.h, c.mi, c.s, Math.floor(c.ns / 1e6)); return d; };
const name = (c, locale, opts, type) => intl(locale, opts).formatToParts(asDate(c)).find(p => p.type === type)?.value ?? '';

/** The pattern ISO text follows, to a granularity. */
export function isoPattern(kind, granularity) {
  const g = b => atLeast(granularity, b);
  const date = `yyyy${g('month') ? '-MM' : ''}${g('day') ? '-dd' : ''}`;
  const time = `HH:mm${g('second') ? ':ss' : ''}${g('nanosecond') ? '.SSSSSSSSS' : g('millisecond') ? '.SSS' : ''}`;
  return kind === 'date' ? date : kind === 'time' ? time : `${date} ${time}`;
}

function token(t, c, locale) {
  const n = t.length;
  switch (t[0]) {
    case 'y': return n === 2 ? pad(c.y % 100, 2) : pad(c.y, n);
    case 'M': return n > 2 ? name(c, locale, { month: n === 3 ? 'short' : 'long', day: 'numeric' }, 'month') : pad(c.mo, n);
    case 'd': return pad(c.d, n);
    case 'E': return name(c, locale, { weekday: n > 3 ? 'long' : 'short' }, 'weekday');
    case 'H': return pad(c.h, n);
    case 'h': return pad(c.h % 12 || 12, n);
    case 'm': return pad(c.mi, n);
    case 's': return pad(c.s, n);
    case 'S': return pad(c.ns, 9).padEnd(n, '0').slice(0, n);
    default: return name(c, locale, { hour: 'numeric', hour12: true }, 'dayPeriod') || (c.h < 12 ? 'AM' : 'PM');
  }
}

export function segments(value, format, { locale, kind = 'date', granularity = 'day' } = {}) {
  const c = civil(value);
  if (STYLES.has(format)) {
    const opts = {};
    if (kind !== 'time') {
      if (atLeast(granularity, 'day')) opts.dateStyle = format;
      else return segments(c, granularity === 'year' ? 'yyyy' : format === 'short' ? 'MM/yyyy' : format === 'medium' ? 'MMM yyyy' : 'MMMM yyyy', { locale });
    }
    if (kind !== 'date') opts.timeStyle = atLeast(granularity, 'second') ? 'medium' : 'short';
    return intl(locale, opts).formatToParts(asDate(c)).map(p => ({ unit: p.type === 'literal' ? null : p.type, text: p.value }));
  }
  const pattern = format || isoPattern(kind, granularity);
  return [...pattern.matchAll(TOKEN)].map(([t, quoted]) => (quoted != null || !UNIT[t[0]]
    ? { unit: null, text: quoted ?? t }
    : { unit: UNIT[t[0]] === 'fraction' ? (t.length > 3 ? 'nanosecond' : 'millisecond') : UNIT[t[0]], text: token(t, c, locale) }));
}

export const formatDate = (c, format, opts) => segments(c, format, opts).map(s => s.text).join('');

export function segmentAt(list, caret) {
  let start = 0, best = null;
  for (const s of list) {
    const end = start + s.text.length;
    if (s.unit && caret >= start && caret <= end) best = { ...s, start, end };
    if (best && caret < end) break;
    start = end;
  }
  return best;
}

export function dateOrder(format, locale) {
  const probe = segments({ y: 2026, mo: 10, d: 23 }, format && !STYLES.has(format) ? format : 'short', { locale });
  const order = probe.map(s => ({ year: 'y', month: 'm', day: 'd' })[s.unit]).filter(Boolean).join('');
  return order.length === 3 ? order : 'ymd';
}

export function widestDates(format, opts = {}, keep = 6) {
  const texts = new Set();
  for (let mo = 1; mo <= 12; mo++) {
    /* a two-digit day on each weekday would be 84 texts: the longest weekday name is enough */
    const days = [20, 21, 22, 23, 24, 25, 26].filter(d => d <= daysInMonth(2028, mo));
    const name = d => formatDate({ y: 2028, mo, d }, 'EEEE', opts).length;
    const d = days.reduce((a, b) => (name(b) > name(a) ? b : a));
    texts.add(formatDate({ y: 2028, mo, d, h: 22, mi: 58, s: 58, ns: 888888888 }, format, opts));
  }
  return [...texts].sort((a, b) => b.length - a.length).slice(0, keep);
}

