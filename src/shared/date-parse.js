/**
 * Reading what people type for a date or a time.
 *
 *   parseLoose('tomorrow 2pm', { kind: 'datetime', now, order, locale }) → civil (+ offset) | null
 *     kind   'date' | 'time' | 'datetime'
 *     now    civil "now" in the field's zone, for relative words and missing years
 *     order  'ymd' | 'dmy' | 'mdy' for bare numbers (from the display format)
 *
 *   ISO and pasted timestamps    2026-10-01, 2026-10-01T14:30Z, 1790865000 (s, ms, µs or ns)
 *   words (English)              today, tomorrow, yesterday, now, noon, midnight, fri, next friday
 *   offsets                      +3d, -2w, +1m, +1y, +90min, "in 3 days", "2 weeks ago"
 *   month names                  oct 1, 1 October 2026 (English, and the locale's own)
 *   numbers                      1/10/2026, 01.10.26, in the field's order
 *   times                        14:30, 2:30 pm, 9am, 930, 14:30:15.123
 *
 *   splitRange('oct 1 – oct 7') → ['oct 1', 'oct 7'] | null      also "to", "..", "/" between ISO dates
 *
 * Anything it doesn't fully understand is null: it never guesses past a word.
 */
import { addDays, civil, daysInMonth, parseISO, step, toCivil, weekday } from './datetime.js';
import { formatDate } from './date-format.js';

const UNITS = { d: 'day', day: 'day', w: 'week', week: 'week', m: 'month', mo: 'month', month: 'month', y: 'year', yr: 'year', year: 'year',
  h: 'hour', hr: 'hour', hour: 'hour', min: 'minute', minute: 'minute', s: 'second', sec: 'second', second: 'second' };
const DAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
const CLOCK = new Set(['hour', 'minute', 'second']);
const plain = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\.$/, '');

const tables = new Map();
function monthNames(locale) {
  if (!tables.has(locale)) {
    const map = new Map();
    for (const l of new Set(['en', locale].filter(Boolean))) for (let mo = 1; mo <= 12; mo++) for (const f of ['MMMM', 'MMM']) map.set(plain(formatDate({ y: 2026, mo, d: 1 }, f, { locale: l })), mo);
    map.set('sept', 9);
    tables.set(locale, map);
  }
  return tables.get(locale);
}

function timestamp(text) {
  const m = /^\d{10}$|^\d{13}$|^\d{16}$|^\d{19}$/.exec(text);
  if (!m) return null;
  const ns = BigInt(text) * 10n ** BigInt(19 - text.length);
  return { ...toCivil({ sec: Number(ns / 1000000000n), ns: Number(ns % 1000000000n) }, 'UTC'), offset: 0 };
}

/* pull a time out of the text → { time, rest } */
function takeTime(text, bareOk) {
  const word = /\b(noon|midnight)\b/.exec(text);
  if (word) return { time: { h: word[1] === 'noon' ? 12 : 0, mi: 0, s: 0, ns: 0 }, rest: text.replace(word[0], ' ') };
  const m = /(?:\bat\s+)?\b(\d{1,2})(?::(\d{2})(?::(\d{2})(?:[.,](\d{1,9}))?)?)?\s*([ap])\.?m?\.?(?![a-z\d])|(?:\bat\s+)?\b(\d{1,2}):(\d{2})(?::(\d{2})(?:[.,](\d{1,9}))?)?\b/.exec(text);
  let h, mi, s, frac;
  if (m) {
    [h, mi, s, frac] = m[1] ? [+m[1], +(m[2] ?? 0), +(m[3] ?? 0), m[4]] : [+m[6], +m[7], +(m[8] ?? 0), m[9]];
    if (m[5]) { if (h < 1 || h > 12) return null; h = (h % 12) + (m[5] === 'p' ? 12 : 0); }
  } else {
    const bare = bareOk && /^\s*(\d{1,2})(\d{2})?\s*$/.exec(text);        // 9 → 09:00, 930 → 09:30
    if (!bare) return { time: null, rest: text };
    [h, mi, s] = [+bare[1], +(bare[2] ?? 0), 0];
  }
  if (h > 23 || mi > 59 || s > 59) return null;
  return { time: { h, mi, s, ns: +(frac ?? '').padEnd(9, '0') }, rest: m ? text.replace(m[0], ' ') : '' };
}

/* pull a day out of what's left → civil date | null */
function readDate(text, { now, order, locale }) {
  const t = text.replace(/,/g, ' ').replace(/\bon\b/g, ' ').trim();
  const day = { y: now.y, mo: now.mo, d: now.d };
  const word = { today: 0, tomorrow: 1, tmr: 1, yesterday: -1 }[t];
  if (word != null) return addDays(civil(day), word);
  const wd = /^(next|last|this)?\s*([a-z]{2,9})$/.exec(t);
  const target = wd ? DAYS.findIndex(d => wd[2].length >= 3 && d.startsWith(wd[2])) : -1;
  if (target >= 0) {
    const ahead = (target - weekday(civil(day)) + 7) % 7;
    return addDays(civil(day), wd[1] === 'last' ? (ahead || 7) - 7 : wd[1] === 'next' ? ahead || 7 : ahead);
  }
  const iso = parseISO(t);
  if (iso) return iso;

  const months = monthNames(locale);
  let mo = null;
  const nums = [];
  for (const part of t.split(/[\s/.\-]+/).filter(Boolean)) {
    const num = /^(\d{1,4})(?:st|nd|rd|th)?$/.exec(part);
    if (num) { nums.push(num[1]); continue; }
    const named = months.get(plain(part));
    if (named && mo == null) mo = named;
    else if (DAYS.some(d => part.length >= 3 && d.startsWith(plain(part))) || /^(of|de|the)$/.test(part)) continue;       // "Thu 1 Oct": the date decides
    else return null;
  }
  const year = n => (n.length > 2 ? +n : 2000 + +n);
  let y = null, d = null;
  if (mo != null) {
    const long = nums.findIndex(n => n.length > 2);
    if (long >= 0) y = +nums.splice(long, 1)[0];
    if (nums.length) d = +nums.shift();
    if (nums.length && y == null) y = year(nums.shift());
    if (nums.length) return null;
  } else {
    if (nums.length < 2 || nums.length > 3) return null;
    const o = nums[0].length > 2 ? 'ymd' : nums.length === 2 ? order.replace('y', '') : order;
    [...o].slice(0, nums.length).forEach((k, i) => { if (k === 'y') y = year(nums[i]); else if (k === 'm') mo = +nums[i]; else d = +nums[i]; });
  }
  y ??= now.y; d ??= 1;
  return mo >= 1 && mo <= 12 && d >= 1 && d <= daysInMonth(y, mo) ? { y, mo, d } : null;
}

export function parseLoose(input, { kind = 'date', now, order = 'ymd', locale } = {}) {
  const raw = String(input ?? '').trim();
  if (!raw) return null;
  const iso = parseISO(raw);
  const hasDate = /^\d{4}(-|$)/.test(raw), hasTime = /:/.test(raw);
  if (iso && (kind === 'date' ? hasDate : kind === 'time' ? !hasDate || hasTime : hasDate && raw.length >= 10)) return iso;
  if (kind === 'datetime' && timestamp(raw)) return timestamp(raw);

  let text = raw.toLowerCase().replace(/\s+/g, ' ');
  if (text === 'now') return kind === 'date' ? civil({ y: now.y, mo: now.mo, d: now.d }) : { ...now };

  /* relative: +3d, in 2 weeks, 3 days ago */
  const rel = /^([+-])\s*(\d+)\s*([a-z]+)$/.exec(text) || /^in (\d+) ([a-z]+)$/.exec(text) || /^(\d+) ([a-z]+) ago$/.exec(text);
  if (rel) {
    const [n, word] = rel.length === 4 ? [+rel[2] * (rel[1] === '-' ? -1 : 1), rel[3]] : [+rel[1] * (/ago$/.test(text) ? -1 : 1), rel[2]];
    const unit = UNITS[word] ?? UNITS[word.replace(/s$/, '')];
    if (!unit || (kind === 'date' && CLOCK.has(unit)) || (kind === 'time' && !CLOCK.has(unit))) return null;
    const from = kind === 'date' ? civil({ y: now.y, mo: now.mo, d: now.d }) : now;
    return step(from, unit, n);
  }

  let time = null;
  if (kind !== 'date') {
    const got = takeTime(text, kind === 'time');
    if (!got) return null;
    ({ time, rest: text } = got);
    text = text.replace(/\bat\b/g, ' ').trim();
    if (kind === 'time') return time && !text ? civil({ ...time }) : null;
    if (!text) return time ? { ...civil({ y: now.y, mo: now.mo, d: now.d }), ...time } : null;
  }
  const date = readDate(text, { now, order, locale });
  return date ? { ...civil({ y: date.y, mo: date.mo, d: date.d }), ...(time || {}) } : null;
}

export function splitRange(text) {
  const t = String(text ?? '').trim();
  const m = /^(.+?)\s*(?:–|—|→|\.\.|\s-\s|\sto\s|\suntil\s)\s*(.+)$/i.exec(t) || /^(\d{4}-[\dT:.Z+-]*|\d{2}:[\d:.]*)\/(.+)$/.exec(t);
  return m ? [m[1].trim(), m[2].trim()] : null;
}
