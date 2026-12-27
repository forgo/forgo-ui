/**
 * types.js — what a column can hold, each kind of value in one place (table family only). A type says how
 * a value is written and read, where it stands, how it sorts, how it's found and which field changes
 * it; nothing else in the table asks. Add your own as ours are made:
 *
 *   ForgoTable.defineType('rating', { extends: 'number', about: 'One to five stars.',
 *     say: v => `${v} of 5`, word: String, show: v => icons(v), rules: { min: 1, max: 5, step: 1 } });
 *
 *   extends        a type to start from: what you leave out is as it is there
 *   about          a line for people who read the docs
 *   say(value, col)        how it reads in a cell
 *   show(value, col)       … drawn instead: a node, made anew for each cell. say() stays its name for screen readers
 *   word(value, col)       … in a search, a filter's list, a spreadsheet, when that should differ (✓ is "Yes")
 *   parse(text, col)       what was typed or pasted → a value, or undefined if it can't be one
 *   cells          for a <table> of yours: 'number', 'date' or 'text', how to read a column of cells
 *   fromCell(value)        … and from there to a value of this type
 *   align, digits, nowrap  'start' | 'center' | 'end'; numbers of equal width; never on two lines
 *   rank(value, col)       something that sorts with <, when the value itself doesn't
 *   words          sorts as words, by the reader's language
 *   filter         'contains' | 'values' | 'range' | 'none'
 *   at(end, late, col)     for a range: what a from or to stands for, as rank gives it. `late`: a day is all of it
 *   field          the kind of field (shared/fields.js)
 *   toField(value) fromField(text)     between a value and what's in that field
 *   keep(value, old)       in the form the row had it (an ISO text stays a text)
 *   rules          what a column of this type accepts unless it says otherwise
 *   empty          what an emptied cell holds (null)
 */
import { readColumn } from '../../shared/cell-values.js';
import { clean } from '../../shared/numeric.js';

const TYPES = new Map(), formats = new Map();
export function defineType(name, { extends: from, ...own }) {
  const base = from ? TYPES.get(from) : {};
  if (!base) throw new Error(`forgo-table: type "${name}" extends "${from}", which isn't one`);
  TYPES.set(name, { ...base, ...own, name, rules: { ...base.rules, ...own.rules } });
}
export const typeOf = name => TYPES.get(name);
export const typeNames = () => [...TYPES.keys()];

/* one formatter for each locale and way of writing, and each column holds on to its own: making one costs more than
   using it a thousand times, and so does working out which one it is */
function intl(kind, col, options) {
  const own = col.formats ??= {};
  if (own[kind]) return own[kind];
  const how = options(), key = `${kind} ${col.locale} ${JSON.stringify(how)}`;
  if (!formats.has(key)) formats.set(key, new Intl[kind](col.locale, how));
  return (own[kind] = formats.get(key));
}
const pad = (n, w = 2) => String(n).padStart(w, '0');
export const day = d => `${pad(d.getFullYear(), 4)}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const minute = d => `${day(d)}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
const DAY = /^\d{4}-\d\d-\d\d$/;
/* a day written alone is that day here, not in Greenwich */
const moment = v => { const d = v instanceof Date ? v : typeof v === 'number' ? new Date(v) : typeof v === 'string' && v ? new Date(DAY.test(v) ? `${v}T00:00` : v) : null; return d && !Number.isNaN(d.getTime()) ? d : null; };
const written = (col, usual) => (typeof col.format === 'string' ? Object.fromEntries(Object.keys(usual).map(k => [k, k === 'timeStyle' ? 'short' : col.format])) : col.format ?? usual);

defineType('text', { about: 'Words. The usual one.', say: v => String(v), parse: t => t, cells: 'text', align: 'start', words: true, filter: 'contains', field: 'text', toField: v => String(v ?? ''), fromField: t => t, keep: v => v, empty: '' });

defineType('number', {
  extends: 'text', about: 'A number, as the reader’s language writes it.', cells: 'number', align: 'end', digits: true, nowrap: true, words: false, filter: 'range', field: 'number', empty: null,
  intl: col => ({ ...(col.decimals != null ? { minimumFractionDigits: col.decimals, maximumFractionDigits: col.decimals } : {}) }),
  say(v, col) { return typeof v === 'number' ? intl('NumberFormat', col, () => (col.format && typeof col.format === 'object' ? col.format : this.intl(col))).format(v) : String(v); },
  parse: (t, col) => readColumn([t], { type: 'number', locale: col.locale }).values[0] ?? undefined,
  toField: v => (v == null || v === '' ? '' : String(v)), fromField: t => (t === '' ? null : Number(t)), at: end => (end == null || end === '' ? null : Number(end)),
});
defineType('currency', { extends: 'number', about: 'Money: say which with currency="EUR".', intl: col => ({ ...(col.currency ? { style: 'currency', currency: col.currency } : { minimumFractionDigits: 2, maximumFractionDigits: 2 }), ...(col.decimals != null ? { minimumFractionDigits: col.decimals, maximumFractionDigits: col.decimals } : {}) }) });
defineType('percent', {
  extends: 'number', about: 'A share of one: 0.12 reads 12%, and is typed as 12.', intl: col => ({ style: 'percent', minimumFractionDigits: col.decimals ?? 0, maximumFractionDigits: col.decimals ?? 2 }),
  parse(t, col) { const n = TYPES.get('number').parse(t, col); return n === undefined ? n : clean(n / 100); }, fromCell: v => clean(v / 100),
  toField: v => (v == null || v === '' ? '' : String(clean(v * 100))), fromField: t => (t === '' ? null : clean(Number(t) / 100)),
});

defineType('date', {
  extends: 'text', about: 'A day. In a row a Date, or text like 2026-03-10.', cells: 'date', nowrap: true, digits: true, words: false, filter: 'range', field: 'date', empty: null,
  usual: { dateStyle: 'medium' },
  say(v, col) { const d = moment(v); return d ? intl('DateTimeFormat', col, () => written(col, this.usual)).format(d) : String(v); },
  parse(t) { const d = moment(readColumn([t], { type: 'date' }).values[0] ?? Date.parse(t)); return d ?? undefined; },
  fromCell: v => moment(v), rank: v => moment(v)?.getTime() ?? null,
  toField: v => { const d = moment(v); return d ? day(d) : ''; }, fromField: t => moment(t),
  keep(v, old) { return v == null ? v : typeof old === 'string' ? this.toField(v) : typeof old === 'number' ? moment(v).getTime() : moment(v); },
  at: (end, late) => { const d = moment(end); if (!d) return null; if (late && (end instanceof Date || DAY.test(end))) d.setHours(23, 59, 59, 999); return d.getTime(); },
});
defineType('datetime', { extends: 'date', about: 'A day and a time.', field: 'datetime', usual: { dateStyle: 'medium', timeStyle: 'short' }, toField: v => { const d = moment(v); return d ? minute(d) : ''; }, at: (end, late) => { const d = moment(end); return !d ? null : d.getTime() + (late && typeof end === 'string' ? (DAY.test(end) ? 86399999 : 59999) : 0); } });
const CLOCK = /^(\d{1,2})[:.](\d\d)(?:[:.]\d\d)?\s*([ap])?\.?m?\.?$/i;
const clock = t => { const m = CLOCK.exec(String(t ?? '').trim()); if (!m) return null; const h = m[3] ? (Number(m[1]) % 12) + (m[3].toLowerCase() === 'p' ? 12 : 0) : Number(m[1]); return h < 24 && Number(m[2]) < 60 ? h * 60 + Number(m[2]) : null; };
const hours = m => `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;
defineType('time', {
  extends: 'text', about: 'A time of day, as text: 14:30.', align: 'start', nowrap: true, digits: true, words: false, filter: 'range', field: 'time', empty: null,
  say(v, col) { const m = clock(v); return m == null ? String(v) : intl('DateTimeFormat', col, () => written(col, { timeStyle: 'short' })).format(new Date(2000, 0, 1, 0, m)); },
  parse: t => { const m = clock(t); return m == null ? undefined : hours(m); }, rank: clock, at: end => (end ? clock(end) : null), toField: v => { const m = clock(v); return m == null ? '' : hours(m); }, fromField: t => (t === '' ? null : t.slice(0, 5)),
});

defineType('choice', {
  extends: 'text', about: 'One of its options. Sorts in the order you give them.', filter: 'values', field: 'choice', empty: null,
  say: (v, col) => col.optionOf(v)?.label ?? String(v),
  parse: (t, col) => { const o = col.options?.find(x => x.label === t || String(x.value) === t) ?? col.options?.find(x => x.label.toLowerCase() === t.toLowerCase()); return col.options ? o?.value : t; },
  rank: (v, col) => (col.options ? col.options.findIndex(o => o.value === v) : v), get words() { return false; }, toField: v => v, fromField: v => v,
});
defineType('choices', {
  extends: 'choice', about: 'Any number of its options: a list in a row, commas in a cell.', field: 'choices', empty: null,
  list: v => (Array.isArray(v) ? v : v == null || v === '' ? [] : String(v).split(',').map(x => x.trim()).filter(Boolean)),
  say(v, col) { return this.list(v).map(x => TYPES.get('choice').say(x, col)).join(', '); },
  all(v, col) { return this.list(v).map(x => TYPES.get('choice').say(x, col)); },
  parse(t, col) { const got = this.list(t).map(x => TYPES.get('choice').parse(x, col)); return got.includes(undefined) ? undefined : got; },
  rank(v, col) { return this.list(v).map(x => pad(col.options ? col.options.findIndex(o => o.value === x) : 0, 4)).join(); },
  fromCell(v) { return this.list(v); }, toField(v) { return this.list(v); }, fromField: v => (v.length ? v : null), keep: (v, old) => (typeof old === 'string' && Array.isArray(v) ? v.join(', ') : v),
});
const YES = /^(true|yes|y|1|x|✓|✔|on)$/i, NO = /^(false|no|n|0|–|-|off)$/i;
defineType('boolean', { extends: 'text', about: 'Yes or no. A press of Space changes it.', align: 'center', words: false, filter: 'values', field: 'boolean', empty: false, say: v => (v === true || YES.test(v) ? '✓' : ''), word: v => (v === true || YES.test(v) ? 'Yes' : 'No'), parse: t => (YES.test(t) ? true : NO.test(t) ? false : undefined), fromCell: v => YES.test(v), rank: v => (v ? 1 : 0), toField: v => v === true || YES.test(v), fromField: v => v });
