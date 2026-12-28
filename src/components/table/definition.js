/**
 * definition.js — one column as the rest of the table knows it, however it was described: by a
 * <forgo-column>, in table.columns, or only by its cells (table family only).
 *
 *   const col = new Column({ key: 'price', type: 'currency', currency: 'EUR', min: 0 }, { locale });
 *   col.settle(typeName)      the type, once it's known; col.is is its definition (types.js)
 *   col.say(value, row)       as it reads      col.word(value)  in a search or a spreadsheet      col.all(value)  each, for a list
 *   col.compare(descending)   for sort()       col.passes(value, filter)
 *   col.parse(text) → { value } or { error }
 *   col.rules                 for a field: text, as fields take it       col.wrong(value, row)  what a field can't know
 */
import { compareValues, foldText, tidyText } from '../../shared/cell-values.js';
import { typeOf } from './types.js';

const words = s => s.replace(/([a-z\d])([A-Z])/g, '$1 $2').replace(/[_-]+/g, ' ').trim();
/** A heading for a key nobody named: "firstName" → "First name". */
export const labelFor = key => { const w = words(String(key)).toLowerCase(); return w.charAt(0).toUpperCase() + w.slice(1); };
const nothing = v => v === null || v === undefined || v === '' || (typeof v === 'number' && Number.isNaN(v)) || (Array.isArray(v) && !v.length);

export class Column {
  constructor(given = {}, { locale } = {}) {
    Object.assign(this, given);
    this.given = given;
    this.locale = locale;
    this.label = given.label ?? (given.key != null ? labelFor(given.key) : '');
    this.options = given.options?.map(o => (o !== null && typeof o === 'object' ? { value: o.value, label: String(o.label ?? o.value) } : { value: o, label: String(o) }));
    this.is = typeOf('text');
  }
  settle(name) { this.is = typeOf(name) ?? (console.warn(`forgo-table: there is no type "${name}"`), typeOf('text')); return this; }

  optionOf(v) { if (!this.options) return null; this._by ??= new Map(this.options.map(o => [o.value, o])); return this._by.get(v) ?? null; }
  get align() { return this.given.align ?? this.is.align; }
  set align(_) { /* asked of the type */ }

  /* ── to people ── */
  say(v, row) { return typeof this.format === 'function' ? String(this.format(v, row) ?? '') : nothing(v) ? '' : this.is.say(v, this); }
  /* … and drawn, if its type is: a node. What says nothing in words gets its words for screen readers */
  show(v, row) {
    if (!this.is.show || typeof this.format === 'function' || nothing(v)) return this.say(v, row);
    const node = this.is.show(v, this);
    if (!(node instanceof Node)) return String(node ?? '');
    if (node.textContent.trim() || node.nodeType !== Node.ELEMENT_NODE) return node;
    node.setAttribute('role', 'img');
    if (!node.hasAttribute('aria-label')) node.setAttribute('aria-label', this.say(v, row));
    return node;
  }
  word(v, row) { return this.is.word && typeof this.format !== 'function' ? this.is.word(v, this) : this.say(v, row); }
  all(v, row) { return this.is.all ? this.is.all(v, this) : [tidyText(this.word(v, row))]; }

  /* what a column with options holds: each value, as its options have it */
  held(v) { return this.is.list ? this.is.list(v) : nothing(v) ? [] : [v]; }

  /* ── in order, and found ── */
  rank(v) { return nothing(v) ? null : this.is.rank ? this.is.rank(v, this) : this.is.words ? String(v) : v; }
  compare(descending) { return compareValues(this.is.words ? 'text' : 'other', { locale: this.locale, descending }); }
  get filterKind() { const f = this.given.filter; return f === false || f === 'none' ? null : f === true || f == null ? (this.is.filter === 'none' ? null : this.is.filter) : f; }
  /** `row` and `text` for a cell of yours, which reads as it does whatever it holds. */
  passes(v, filter, row, text) {
    if (filter.values && this.options) return this.held(v).some(x => filter.values.includes(x)) || (nothing(v) && filter.values.includes(''));
    if (filter.values) return (text !== undefined && !this.is.word && !this.is.all ? [text] : this.all(v, row)).some(x => filter.values.includes(x)) || (nothing(v) && !this.is.word && filter.values.includes(''));
    if (filter.contains) return foldText(text ?? this.word(v, row)).includes(foldText(filter.contains).trim());
    const [from, to] = [this.is.at?.(filter.from, false, this) ?? null, this.is.at?.(filter.to, true, this) ?? null], at = this.rank(v);
    return from === null && to === null ? true : at !== null && !Number.isNaN(at) && (from === null || at >= from) && (to === null || at <= to);
  }

  /* ── from people ── */
  parse(text) {
    const t = tidyText(String(text ?? ''));
    if (t === '') return { value: this.is.empty };
    const value = this.is.parse(this.is.name === 'text' ? String(text) : t, this);
    if (value !== undefined) return { value };
    return { error: this.invalidMessage ?? (this.options ? `Choose one of: ${this.options.slice(0, 6).map(o => o.label).join(', ')}${this.options.length > 6 ? '…' : ''}.` : `That isn’t a ${{ number: 'number', date: 'date', datetime: 'date', time: 'time', boolean: 'yes or no' }[this.is.field] ?? 'value it takes'}.`) };
  }
  get rules() {
    const { required, pattern, maxlength } = this, own = { ...this.is.rules }, end = x => (x == null || x === '' ? null : typeof x === 'string' && !['date', 'datetime', 'time'].includes(this.is.field) ? this.is.toField(Number(x)) : this.is.toField(x));
    for (const k of ['min', 'max', 'step']) if (this[k] != null) own[k] = this[k];
    const ends = ['number', 'date', 'datetime', 'time'].includes(this.is.field);
    return { required: this.is.field === 'boolean' ? false : required, ...(ends ? { min: end(own.min), max: end(own.max), step: own.step ?? null } : {}), ...(this.is.field === 'text' ? { pattern, maxlength } : {}) };
  }
  get fieldKind() { return this.is.field === 'text' && this.multiline ? 'longtext' : this.is.field; }
  /* what a field can't know: that a value is on the list, and a check of yours */
  wrong(v, row) {
    if (!nothing(v) && this.options) for (const x of this.is.list ? this.is.list(v) : [v]) if (!this.optionOf(x)) return this.parse('\u0000').error;
    return this.validate?.(v, row) || '';
  }
}
