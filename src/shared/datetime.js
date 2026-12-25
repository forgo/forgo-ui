/**
 * Dates and times as plain numbers — no Date objects to shift a day by
 * accident, and fractions to the nanosecond.
 *
 *   A moment on the calendar / clock ("civil") is { y, mo, d, h, mi, s, ns }:
 *   month 1–12, ns 0–999999999. It says nothing about a time zone.
 *   An instant is { sec, ns }: seconds since 1970 UTC.
 *
 *   parseISO('2026-10-01T14:30:00.123456789+02:00') → { …civil, offset: 120 } | null
 *     also '2026', '2026-10', '2026-10-01', '14:30', '14:30:15.5'; offset is minutes,
 *     0 for Z, null when there is none
 *   formatISO(civil, kind, granularity)   kind: 'date' | 'time' | 'datetime'
 *   addDays(c, n)  addMonths(c, n)  daysInMonth(y, mo)  weekday(c)  compare(a, b)
 *   step(c, unit, n)          one field up or down, carrying over (a minute past :59 moves the hour)
 *   truncate(c, granularity)  drop what's finer
 *
 *   toInstant(civil, zone)    toCivil(instant, zone)   zone: 'UTC' | 'local' | 'Europe/Paris' | '+02:00' | 'UTC+2'
 *     a time skipped when clocks go forward moves on by the gap; one that
 *     happens twice when they go back is the first of the two
 *   offsetAt(sec, zone) → minutes   zoneLabel(instant, zone, locale) → 'UTC', 'GMT+2'
 *   nowIn(zone) → civil       validZone(name) → boolean
 */
export const GRANULARITIES = ['year', 'month', 'day', 'hour', 'minute', 'second', 'millisecond', 'nanosecond'];
/** Is `a` at least as fine as `b`? atLeast('second', 'minute') → true */
export const atLeast = (a, b) => GRANULARITIES.indexOf(a) >= GRANULARITIES.indexOf(b);

const EMPTY = { y: 1970, mo: 1, d: 1, h: 0, mi: 0, s: 0, ns: 0 };
export const civil = parts => ({ ...EMPTY, ...parts });
const pad = (n, w = 2) => String(n).padStart(w, '0');

/* ── calendar arithmetic, in UTC so no clock change can interfere ─────── */
const DAY = 86400;
const utcSec = c => { const d = new Date(0); d.setUTCFullYear(c.y, c.mo - 1, c.d); return d.getTime() / 1000 + c.h * 3600 + c.mi * 60 + c.s; };
function fromUtcSec(sec, ns = 0) {
  const d = new Date(sec * 1000);
  return { y: d.getUTCFullYear(), mo: d.getUTCMonth() + 1, d: d.getUTCDate(), h: d.getUTCHours(), mi: d.getUTCMinutes(), s: d.getUTCSeconds(), ns };
}

export const daysInMonth = (y, mo) => { const d = new Date(0); d.setUTCFullYear(y, mo, 0); return d.getUTCDate(); };
export const weekday = c => new Date(utcSec({ ...c, h: 0, mi: 0, s: 0 }) * 1000).getUTCDay();      // 0 = Sunday
export const addSeconds = (c, n) => fromUtcSec(utcSec(c) + n, c.ns);
export const addDays = (c, n) => addSeconds(c, n * DAY);
export function addMonths(c, n) {
  const m = c.y * 12 + (c.mo - 1) + n, y = Math.floor(m / 12), mo = m - y * 12 + 1;
  return { ...c, y, mo, d: Math.min(c.d, daysInMonth(y, mo)) };
}
export const compare = (a, b) => utcSec(a) - utcSec(b) || a.ns - b.ns;
export const sameDay = (a, b) => !!a && !!b && a.y === b.y && a.mo === b.mo && a.d === b.d;

export function step(c, unit, n) {
  switch (unit) {
    case 'year': return addMonths(c, 12 * n);
    case 'month': return addMonths(c, n);
    case 'week': return addDays(c, 7 * n);
    case 'day': return addDays(c, n);
    case 'hour': return addSeconds(c, 3600 * n);
    case 'minute': return addSeconds(c, 60 * n);
    case 'second': return addSeconds(c, n);
    default: {
      const ns = c.ns + n * (unit === 'millisecond' ? 1e6 : 1), carry = Math.floor(ns / 1e9);
      return { ...addSeconds(c, carry), ns: ns - carry * 1e9 };
    }
  }
}

export function truncate(c, granularity) {
  const keep = g => atLeast(granularity, g);
  return {
    y: c.y, mo: keep('month') ? c.mo : 1, d: keep('day') ? c.d : 1, h: keep('hour') ? c.h : 0, mi: keep('minute') ? c.mi : 0,
    s: keep('second') ? c.s : 0, ns: keep('nanosecond') ? c.ns : keep('millisecond') ? Math.floor(c.ns / 1e6) * 1e6 : 0,
  };
}

/* ── ISO 8601 ────────────────────────────────────────────────────────── */
const DATE = /^(\d{4})(?:-(\d{2})(?:-(\d{2}))?)?$/;
const TIME = /^(\d{2}):(\d{2})(?::(\d{2})(?:[.,](\d{1,9}))?)?$/;

function isoDate(text) {
  const m = DATE.exec(text);
  if (!m) return null;
  const c = { y: +m[1], mo: +(m[2] ?? 1), d: +(m[3] ?? 1) };
  return c.mo >= 1 && c.mo <= 12 && c.d >= 1 && c.d <= daysInMonth(c.y, c.mo) ? c : null;
}
function isoTime(text) {
  const m = TIME.exec(text);
  if (!m || +m[1] > 23 || +m[2] > 59 || +(m[3] ?? 0) > 59) return null;
  return { h: +m[1], mi: +m[2], s: +(m[3] ?? 0), ns: +(m[4] ?? '').padEnd(9, '0') };
}

export function parseISO(text) {
  const t = String(text ?? '').trim();
  const alone = isoDate(t) || isoTime(t);
  if (alone) return { ...civil(alone), offset: null };
  const m = /^(\d{4}-\d{2}-\d{2})[T ](\d{2}:\d{2}(?::\d{2}(?:[.,]\d{1,9})?)?)\s*(Z|[+-]\d{2}:?\d{2})?$/i.exec(t);
  const date = m && isoDate(m[1]), time = m && isoTime(m[2]);
  if (!date || !time) return null;
  const z = m[3];
  const offset = !z ? null : /^z$/i.test(z) ? 0 : (z[0] === '-' ? -1 : 1) * (+z.slice(1, 3) * 60 + +z.slice(-2));
  return { ...civil({ ...date, ...time }), offset };
}

export function formatISO(c, kind, granularity = kind === 'date' ? 'day' : 'minute') {
  const g = b => atLeast(granularity, b);
  const date = pad(c.y, 4) + (g('month') ? `-${pad(c.mo)}` : '') + (g('day') ? `-${pad(c.d)}` : '');
  if (kind === 'date') return date;
  const frac = g('nanosecond') ? `.${pad(c.ns, 9)}` : g('millisecond') ? `.${pad(Math.floor(c.ns / 1e6), 3)}` : '';
  const time = `${pad(c.h)}:${pad(c.mi)}${g('second') || kind === 'datetime' ? `:${pad(c.s)}${frac}` : ''}`;
  return kind === 'time' ? time : `${date}T${time}`;
}

/* ── time zones ──────────────────────────────────────────────────────── */
const formats = new Map();
const zoneName = zone => (!zone || zone === 'local' ? Intl.DateTimeFormat().resolvedOptions().timeZone : zone);
/* '+02:00', '-0530', 'UTC+2', 'GMT-3' → minutes; 'Z', 'UTC', 'GMT' → 0; null for a named zone */
function fixedOffset(zone) {
  if (/^(z|utc|gmt)$/i.test(zone)) return 0;
  const m = /^(?:utc|gmt)?([+-])(\d{1,2})(?::?([0-5]\d))?$/i.exec(zone);
  return m && +m[2] <= 23 ? (m[1] === '-' ? -1 : 1) * (+m[2] * 60 + +(m[3] ?? 0)) : null;
}
function partsFormat(zone) {
  if (!formats.has(zone)) formats.set(zone, new Intl.DateTimeFormat('en-US', { timeZone: zone, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric', era: 'short' }));
  return formats.get(zone);
}

export function validZone(zone) {
  if (fixedOffset(zone) != null) return true;
  try { partsFormat(zoneName(zone)); return true; } catch { return false; }
}

export function offsetAt(sec, zone) {
  const name = zoneName(zone);
  const fixed = fixedOffset(name);
  if (fixed != null) return fixed;
  const p = Object.fromEntries(partsFormat(name).formatToParts(new Date(sec * 1000)).map(x => [x.type, x.value]));
  const y = p.era === 'BC' ? 1 - p.year : +p.year;
  return Math.round((utcSec({ y, mo: +p.month, d: +p.day, h: +p.hour, mi: +p.minute, s: +p.second }) - sec) / 60);
}

export const toCivil = ({ sec, ns = 0 }, zone) => fromUtcSec(sec + offsetAt(sec, zone) * 60, ns);

export function toInstant(c, zone) {
  const wall = utcSec(c);
  /* the offset a day before and a day after bracket any clock change */
  const before = offsetAt(wall - DAY, zone), after = offsetAt(wall + DAY, zone);
  for (const off of [before, after]) {
    const sec = wall - off * 60;
    if (offsetAt(sec, zone) === off) return { sec, ns: c.ns };
  }
  return { sec: wall - before * 60, ns: c.ns };        // skipped: moved on by the gap
}

export const nowIn = zone => { const ms = Date.now(); return toCivil({ sec: Math.floor(ms / 1000), ns: (ms % 1000) * 1e6 }, zone); };

export function zoneLabel({ sec }, zone, locale = 'en') {
  const name = zoneName(zone);
  const fixed = fixedOffset(name);
  if (fixed === 0) return 'UTC';
  if (fixed != null) { const n = Math.abs(fixed); return `GMT${fixed < 0 ? '-' : '+'}${Math.floor(n / 60)}${n % 60 ? `:${pad(n % 60)}` : ''}`; }
  return new Intl.DateTimeFormat(locale, { timeZone: name, timeZoneName: 'short' }).formatToParts(new Date(sec * 1000)).find(p => p.type === 'timeZoneName')?.value ?? name;
}
