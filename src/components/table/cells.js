/**
 * cells.js — working in a forgo-table's cells (table family only). The table loads it when it has
 * `cells` or `edit`, or when a row is added; a table for reading never does.
 *
 * Moving: the table becomes a grid, one stop for Tab. Arrows go from cell to cell, Home and End along
 * the row, with Ctrl or ⌘ to the ends of the table, Page Up and Down by what's in sight. A cell with one
 * button or link in it gives that the focus. Shift, or dragging, chooses several cells: they copy as a
 * spreadsheet expects, and footers say what the numbers in them add up to.
 *
 * Changing: typing replaces, Enter, F2 or a double click edits what's there. Enter goes on down, Tab to
 * the side, Escape leaves it as it was. Pasting fills cells, Delete empties them, Ctrl or ⌘ with D copies
 * the first row down, with Z takes back. With edit="row" a whole row opens, with Save and Cancel.
 * Every way to change a value goes through the same check, event, and `save`.
 */
import { css } from '../base.js';
import { announce } from '../../shared/announce.js';
import { readColumn, tidyText } from '../../shared/cell-values.js';
import { readDelimited, writeDelimited } from '../../shared/delimited.js';
import { isRtl } from '../../shared/dir.js';
import { FloatingController } from '../../shared/floating-controller.js';
import { buttonStyles, edge, field, popup } from '../../shared/kinds.js';
import { focusInside, on, popupShadow, rest, tint } from '../../shared/look.js';
import { pageSheet } from '../../shared/page-sheet.js';
import { startDrag } from '../../shared/pointer-drag.js';
import { space } from '../../shared/shape.js';
import { setState } from '../../shared/states.js';
import { focusIsWithin } from '../../shared/trigger.js';
import { checkStyles } from './sheet.js';

const T = 'forgo-table > table', CELL = `${T} > :is(thead, tbody, tfoot) > tr > :is(th, td)`, BODY = `${T} > tbody > tr > :is(th, td)`;
const FG = 'var(--forgo-fg, light-dark(#18181b, #fafafa))', BG = 'var(--forgo-bg, light-dark(#ffffff, #09090b))', X = 'var(--forgo-table-pad-x, var(--_x))', Y = 'var(--forgo-table-pad-y, var(--_y))';
const dress = pageSheet(`
  ${T}[role="grid"] > tbody > tr:not(.forgo-detail) > :is(th, td) { cursor: cell; user-select: none; -webkit-user-select: none; }
  ${CELL}:focus-visible, ${CELL}.forgo-at:focus { ${focusInside()} }
  ${CELL}:has(> .forgo-sort:focus-visible, > a:focus-visible) { outline: none; }
  ${BODY}.forgo-in { background: linear-gradient(${tint('accent', '16%')} 0 0), var(--forgo-table-bg, var(--_bg, transparent)); }
  ${BODY}.forgo-saving { opacity: 0.6; }
  ${BODY}.forgo-editing { position: relative; }
  forgo-table:is([sticky="column"], [sticky="both"]) > table > tbody > tr > .forgo-editing:is(:first-child, .forgo-lead + *) { position: sticky; }
  /* over its cell and exactly as big, so nothing moves */
  ${BODY} > .forgo-edit { position: absolute; inset: 0; z-index: 1; display: flex; }
  ${BODY} > .forgo-edit > :is(input:not([type="checkbox"]), select, textarea) { box-sizing: border-box; width: 100%; height: 100%; min-width: 0; margin: 0; padding: ${Y} ${X}; border: 0; border-radius: 0; background: ${BG}; color: ${FG}; font: inherit; letter-spacing: inherit; text-align: inherit; font-variant-numeric: inherit; ${focusInside()} }
  ${BODY} > .forgo-edit > select { padding-inline: calc(${X} - 4px); }
  ${BODY} > .forgo-edit > textarea { height: auto; min-height: 100%; field-sizing: content; resize: none; }
  ${BODY} > .forgo-edit > [aria-invalid="true"] { ${focusInside({ color: rest('danger') })} }
  /* a whole row: fields, in the flow */
  ${BODY} > .forgo-field { display: flex; min-width: 7em; }
  ${BODY} > .forgo-field > :is(input:not([type="checkbox"]), select, textarea) { box-sizing: border-box; flex: 1; width: 100%; min-width: 0; min-height: var(--forgo-control-h-sm, 28px); margin: -3px 0; padding: ${space(3)} ${space(7)}; border: max(1px, var(--forgo-border-width, 1px)) solid ${field.border}; border-radius: ${field.boxRadius}; background: ${field.bg}; color: ${FG}; font: inherit; letter-spacing: inherit; text-align: inherit; }
  ${BODY} > .forgo-field > :focus-visible { ${focusInside()} }
  ${BODY} > .forgo-field > [aria-invalid="true"] { border-color: ${rest('danger')}; }
  ${checkStyles(`${BODY} > :is(.forgo-field, .forgo-edit) > input[type="checkbox"]`)}
  ${BODY} > .forgo-edit > input[type="checkbox"] { margin: auto; }
  ${BODY} > .forgo-doing { display: flex; flex-wrap: wrap; align-items: center; gap: ${space(8)}; }
  ${BODY} > .forgo-doing > span { color: ${rest('danger')}; }
  ${buttonStyles(`${BODY} > .forgo-doing > button`)}
  ${BODY} > .forgo-doing > .forgo-save { background: ${rest('accent')}; border-color: ${rest('accent')}; color: ${on('accent')}; }
  ${BODY} > .forgo-doing > .forgo-save:hover { background: color-mix(in oklab, black 12%, ${rest('accent')}); color: ${on('accent')}; }
`);
const inside = css`
  .oops { display: none; max-width: min(280px, 100vw - 16px); padding: ${space(6)} ${space(10)}; font-size: var(--forgo-font-size-xs, 0.8125rem); line-height: 1.4; color: ${rest('danger')}; background: ${popup.bg}; border: 0 solid ${rest('danger')}; ${edge(popup)} border-radius: ${popup.radius}; box-shadow: ${popupShadow}; pointer-events: none; }
  .oops.open { display: block; }
  .sums { padding-block-start: ${space(8)}; font-size: var(--forgo-font-size-xs, 0.8125rem); color: var(--forgo-fg-muted, light-dark(#66666f, #8a8a94)); font-variant-numeric: tabular-nums; }
  .sums:empty { display: none; }
`;
const CONTROL = 'a[href], button, input, select, textarea, [tabindex], [contenteditable]';
const TYPING = 'input:not([type="checkbox"], [type="radio"], [type="button"]), textarea, select, [contenteditable]';
const make = (tag, className, props) => Object.assign(document.createElement(tag), { className }, props);
const day = d => `${String(d.getFullYear()).padStart(4, '0')}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const same = (a, b) => Object.is(a, b) || (a instanceof Date && b instanceof Date && a.getTime() === b.getTime()) || ((a ?? '') === '' && (b ?? '') === '');
const isGroup = r => !(r instanceof Node) && Array.isArray(r?.rows) && 'open' in r && 'value' in r;

export class Cells {
  constructor(host) {
    this.host = host;
    this.at = null;                 // { r, c }: r an index among what shows, -1 the headings; c a column, or 'lead'
    this.from = null;               // the other end of what's chosen
    this.done = [];
    this.undone = [];
    this._undress = dress(host);
    const root = host.shadowRoot;
    root.adoptedStyleSheets = [...root.adoptedStyleSheets, inside];
    this._oops = make('div', 'oops');
    this._oops.setAttribute('role', 'alert');
    this._sums = make('div', 'sums');
    host._els.foot.before(this._sums);
    root.append(this._oops);
    this._bubble = new FloatingController(this._oops, this._oops, { topLayer: true, placement: 'bottom-start', join: false, gap: '4px', restoreFocus: false });
    this._on = { keydown: e => this._key(e), focusin: e => this._in(e), focusout: e => this._out(e), pointerdown: e => this._down(e), dblclick: e => this._twice(e), copy: e => this._copy(e), cut: e => this._copy(e, true), paste: e => this._paste(e), click: e => this._click(e) };
    for (const [type, fn] of Object.entries(this._on)) host.addEventListener(type, fn);
  }
  stop() {
    this._end(false);
    if (this.row) this._closeRow(false);
    for (const [type, fn] of Object.entries(this._on)) this.host.removeEventListener(type, fn);
    this._bubble.close();
    this._oops.remove();
    this._sums.remove();
    this._undress();
    const { host } = this, { table } = host;
    host.shadowRoot.adoptedStyleSheets = host.shadowRoot.adoptedStyleSheets.filter(s => s !== inside);
    if (this._was_grid) this._grid(false);
    for (const td of this._marked ?? []) td.classList.remove('forgo-in', 'forgo-at');
    table?.querySelectorAll('.forgo-at').forEach(td => td.classList.remove('forgo-at'));
  }

  get edits() { return this.host.getAttribute('edit'); }
  get grid() { return this.host.hasAttribute('cells') || this.edits === 'cell'; }
  get items() { return this.host._items ?? []; }
  get cols() { const { _order: order, _hidden: hidden, _lead: lead } = this.host; return [...(lead ? ['lead'] : []), ...order.filter(i => !hidden.includes(i))]; }

  /* ── what's where ── */
  _tr(r) { return r < 0 ? this.host.table.tHead?.rows[this.host.table.tHead.rows.length - 1] : this.items[r] === undefined ? null : this.host._trOf(this.items[r]); }
  _cell(r, c) { const tr = this._tr(r); return !tr ? null : c === 'lead' ? tr.querySelector(':scope > .forgo-lead') : this.host._row(tr)[c]; }
  _place(td) {
    const tr = td?.parentElement, { table } = this.host;
    if (!tr || tr.closest('table') !== table || tr.classList.contains('forgo-detail') || tr.parentElement.localName === 'tfoot') return null;
    const c = td.classList.contains('forgo-lead') ? 'lead' : this.host._row(tr).indexOf(td), head = tr.parentElement.localName === 'thead', r = head ? -1 : this._index(this.host._rows && this.host._columns ? this.host._from.get(tr) : tr);
    return c === -1 || (!head && r < 0) ? null : { r, c };
  }
  _index(row) { if (this._of !== this.items) { this._of = this.items; this._by = new Map(this.items.map((x, i) => [x, i])); } return this._by.get(row) ?? -1; }
  _tdOf(e) { const td = e.composedPath().find(n => n.localName === 'td' || n.localName === 'th'); return td && td.closest('table') === this.host.table ? td : null; }
  /* a cell with one control in it, and nothing to write there, is that control */
  _target(td) {
    if (!td) return null;
    const place = this._place(td);
    if (place && this._can(place.r, place.c)) return td;
    const all = [...td.querySelectorAll('*')].filter(n => (n.matches(CONTROL) || n.localName.includes('-')) && !n.matches('.forgo-size, .forgo-filter') && !n.closest('.forgo-edit'));
    return all.length === 1 && !all[0].matches(TYPING) ? all[0] : td;
  }

  /* ── after the table has drawn itself ── */
  sync() {
    const { host } = this, { table } = host;
    if (!table) return;
    if (this.grid !== !!this._was_grid) this._grid(this.grid);
    this._row_();
    if (!this.grid) return;
    /* one stop for Tab: whatever is in a cell is reached from the cell */
    for (const n of table.querySelectorAll(`:scope > :is(thead, tbody) > tr > :is(th, td) :is(${CONTROL})`)) if (n.tabIndex !== -1 && !n.closest('.forgo-edit, .forgo-field, .forgo-doing, .forgo-detail')) n.tabIndex = -1;
    if (this.at) {
      const r = this.at.r < 0 ? -1 : this._index(this._row);
      this.at = { r: r < 0 && this.at.r >= 0 ? Math.min(this.at.r, this.items.length - 1) : r, c: this.cols.includes(this.at.c) ? this.at.c : this.cols.find(c => c !== 'lead') };
      if (r < 0 || !this.from) this.from = this.at;
      this._row = this.items[this.at.r];
    }
    this._stop();
    this._mark();
  }
  _grid(on) {
    const { host } = this, { table } = host;
    this._was_grid = on;
    setState(host._internals, 'grid', on);
    if (on) { table.setAttribute('role', 'grid'); table.setAttribute('aria-multiselectable', 'true'); if (!this.edits) table.setAttribute('aria-readonly', 'true'); return; }
    if (table) { for (const a of ['role', 'aria-multiselectable', 'aria-readonly']) table.removeAttribute(a); for (const n of table.querySelectorAll('[tabindex]')) if (n.matches('td, th')) n.removeAttribute('tabindex'); else if (n.matches('.forgo-sort, .forgo-filter, .forgo-open, .forgo-fold, .forgo-pencil, .forgo-lead > input, a, button, input, select, textarea')) n.removeAttribute('tabindex'); }
  }
  _stop() {
    const { r, c } = this.at ?? { r: this.items.length ? 0 : -1, c: this.cols.find(x => x !== 'lead') }, next = this._target(this._cell(r, c));
    if (this._tab && this._tab !== next && !this._tab.closest?.('.forgo-edit')) this._tab.tabIndex = -1;
    if (next && this._tab !== next || next?.tabIndex !== 0) if (next) next.tabIndex = 0;
    this._tab = next;
  }

  /* ── moving ── */
  go(r, c, { extend = false, focus = true } = {}) {
    const { host } = this, cols = this.cols;
    r = Math.max(host.table.tHead ? -1 : 0, Math.min(this.items.length - 1, r));
    if (!cols.includes(c)) c = cols[0];
    this.at = { r, c };
    this._row = this.items[r];
    if (!extend) this.from = this.at;
    if (r >= 0) host._window?.show(r);
    const td = this._cell(r, c);
    if (!td) return;
    if (focus && !extend) { this._moving = true; this._stop(); this._tab?.focus({ preventScroll: true }); this._moving = false; } else if (focus) { this._moving = true; td.tabIndex = -1; td.focus({ preventScroll: true }); this._moving = false; }
    this._reveal(td);
    this._mark();
  }
  _reveal(td) {
    const { host } = this, { _scroller: box, table } = host, sticky = host.getAttribute('sticky'), head = sticky !== null && sticky !== 'column' ? table.tHead?.offsetHeight ?? 0 : 0, foot = head ? table.tFoot?.offsetHeight ?? 0 : 0;
    const side = sticky === 'column' || sticky === 'both' ? (this._cell(-1, 'lead')?.offsetWidth ?? 0) + (this._cell(-1, this.cols.find(c => c !== 'lead'))?.offsetWidth ?? 0) : 0;
    box.style.scrollPaddingBlock = `${head}px ${foot}px`;
    box.style.scrollPaddingInline = `${td.offsetWidth && side ? side : 0}px 0px`;
    td.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }
  _span() {
    const cols = this.cols, a = this.from ?? this.at, b = this.at;
    if (!b) return null;
    const [x, y] = [cols.indexOf(a.c), cols.indexOf(b.c)].sort((p, q) => p - q), [t, e] = [a.r, b.r].sort((p, q) => p - q);
    return { t: Math.max(0, t), e, cols: cols.slice(Math.max(0, x), y + 1), many: a.r !== b.r || a.c !== b.c };
  }
  _mark() {
    for (const td of this._marked ?? []) { td.classList.remove('forgo-in', 'forgo-at'); td.removeAttribute('aria-selected'); }
    this._marked = [];
    const s = this._span();
    if (!s) { this._sums.textContent = ''; return; }
    const now = this._cell(this.at.r, this.at.c);
    if (now) { now.classList.add('forgo-at'); this._marked.push(now); }
    if (s.many) {
      const w = this.host._window, from = Math.max(s.t, w ? w.from : 0), to = Math.min(s.e, w ? w.to - 1 : this.items.length - 1);
      for (let r = from; r <= to; r++) for (const c of s.cols) { const td = c === 'lead' ? null : this._cell(r, c); if (td) { td.classList.add('forgo-in'); td.setAttribute('aria-selected', 'true'); this._marked.push(td); } }
    }
    clearTimeout(this._adding);
    this._adding = setTimeout(() => this._sum(), 60);
  }
  /* what the numbers chosen come to */
  _sum() {
    const s = this._span(), { host } = this;
    let n = 0, sum = 0, cells = 0, one = null;
    if (s?.many) for (const c of s.cols) { if (c === 'lead') continue; for (let r = s.t; r <= s.e; r++) { const x = this.items[r]; if (!x || isGroup(x)) continue; cells++; if (host._kinds[c]?.type !== 'number') continue; const v = host._value(x, c); if (typeof v === 'number' && !Number.isNaN(v)) { n++; sum += v; one ??= c; } } }
    const f = v => { const c = host._columns?.[one]; return c && s.cols.filter(x => host._kinds[x]?.type === 'number').length === 1 ? host._format(c, v, null) : (+v.toPrecision(12)).toLocaleString(host._locale, { maximumFractionDigits: 6 }); };
    this._sums.textContent = n > 1 ? `Sum ${f(sum)} · Average ${f(sum / n)} · ${n.toLocaleString()} numbers` : cells > 1 ? `${cells.toLocaleString()} cells` : '';
  }

  _in(e) {
    if (!this.grid || this._moving || this.edit) return;
    const td = this._tdOf(e), place = td && this._place(td);
    if (!place) return;
    if (!this.at || place.r !== this.at.r || place.c !== this.at.c) { this.at = this.from = place; this._row = this.items[place.r]; }
    this._stop();
    this._mark();
  }
  _out(e) {
    if (this.edit && !this.edit.box.contains(e.relatedTarget)) { const edit = this.edit; setTimeout(() => { if (this.edit === edit && !focusIsWithin(edit.box)) this._end(true, { leave: true }); }); }
  }
  /* scrolled out of the page with the focus in it: the scroller holds it, and any arrow comes back */
  hold() { this._moving = true; this.host._scroller.tabIndex = 0; this.host._scroller.focus({ preventScroll: true }); this._moving = false; }

  _key(e) {
    if (e.defaultPrevented || e.isComposing) return;
    if (this.edit) { this._editKey(e); return; }
    const td = this._tdOf(e), held = !td && this.host.shadowRoot.activeElement === this.host._scroller && this.at;
    if (this.row && td?.closest('tr') && (td.closest('tr') === this.row.tr || td.closest('tr') === this.row.under)) { this._rowKey(e); return; }
    if (!this.grid || (!td && !held)) { return; }
    if (td && !this._place(td)) return;
    if (e.target !== td && !held) { if (e.key === 'Escape' && e.target.matches?.(CONTROL)) { e.preventDefault(); td.tabIndex = -1; td.focus(); return; } if (e.target.matches?.(TYPING) || (e.target.localName?.includes('-') && !/^Arrow|Home|End|Page/.test(e.key))) return; }
    const mod = e.ctrlKey || e.metaKey, { r, c } = this.at ?? this._place(td), cols = this.cols, x = cols.indexOf(c), side = isRtl(this.host) ? -1 : 1, extend = e.shiftKey, last = this.items.length - 1;
    const to = {
      ArrowDown: () => [mod ? last : r + 1, x], ArrowUp: () => [mod ? 0 : r - 1, x], ArrowRight: () => [r, mod ? (side > 0 ? cols.length - 1 : 0) : x + side], ArrowLeft: () => [r, mod ? (side > 0 ? 0 : cols.length - 1) : x - side],
      Home: () => [mod ? 0 : r, 0], End: () => [mod ? last : r, cols.length - 1], PageDown: () => [r + this._sight(), x], PageUp: () => [Math.max(0, r - this._sight()), x],
    }[e.key];
    if (to && !e.altKey) { e.preventDefault(); const [nr, nx] = to(); this.go(nr, cols[Math.max(0, Math.min(cols.length - 1, nx))], { extend }); return; }
    if (held) return;
    if (mod && !e.altKey) {
      const key = e.key.toLowerCase();
      if (key === 'a') { e.preventDefault(); this.from = { r: 0, c: cols.find(k => k !== 'lead') }; this.at = { r: last, c: cols.at(-1) }; this._mark(); announce(this.host._live, 'All cells chosen', { clearAfter: 1500 }); }
      else if (key === 'z' || key === 'y') { e.preventDefault(); if (key === 'y' || e.shiftKey) this.redo(); else this.undo(); }
      else if (key === 'd' && this.edits === 'cell') { e.preventDefault(); this._down_(); }
      return;
    }
    if (e.altKey) return;
    if (e.key === ' ' && e.shiftKey && this.host.hasAttribute('selectable') && r >= 0) { e.preventDefault(); this._cell(r, 'lead')?.querySelector('input')?.click(); return; }
    if (e.target !== td) return;                              // a button or a link of its own
    if (e.key === 'Enter' || e.key === 'F2') {
      e.preventDefault();
      if (this._can(r, c)) { if (this.edits === 'row') this.openRow(this.items[r], c); else if (!this._flip(r, c)) this.begin(r, c); } else td.querySelector(CONTROL)?.focus();
    } else if ((e.key === 'Delete' || e.key === 'Backspace') && this.edits === 'cell') { e.preventDefault(); this._clear(); }
    else if (e.key.length === 1 && this.edits === 'cell' && this._can(r, c)) { e.preventDefault(); if (!(e.key === ' ' && this._flip(r, c))) this.begin(r, c, e.key); }
    else if (e.key === 'Escape' && this._span()?.many) { this.go(r, c); }
  }
  _sight() { const h = this._tr(this.at.r)?.offsetHeight || 36, room = Math.min(innerHeight, this.host._scroller.clientHeight || innerHeight); return Math.max(1, Math.floor(room / h) - 2); }

  /* ── by pointer ── */
  _down(e) {
    if (!this.grid || e.button !== 0 || this._reading(e)) return;
    const td = this._tdOf(e), place = td && this._place(td);
    if (!place || place.r < 0 || (this.edit && this.edit.td === td)) return;
    const target = e.composedPath()[0];
    if (target !== td && target.closest?.(CONTROL)) return;
    if (e.pointerType === 'touch') return;                     // a finger scrolls; its tap comes as a click
    e.preventDefault();
    if (this.edit && !this._end(true)) return;
    this.go(place.r, place.c, { extend: e.shiftKey && !!this.at });
    const root = this.host.getRootNode();
    startDrag(e, { surface: this.host._scroller, onMove: (_, ev) => { const over = root.elementFromPoint(ev.clientX, ev.clientY)?.closest?.('td, th'), to = over && this._place(over); if (to && to.r >= 0 && (to.r !== this.at.r || to.c !== this.at.c)) this.go(to.r, to.c, { extend: true, focus: false }); } });
  }
  _click(e) {
    const pencil = e.target.closest?.('.forgo-pencil');
    if (pencil && pencil.closest('forgo-table') === this.host) { this.openRow(this.host._recordOf(pencil.closest('tr')), null, pencil); return; }
    if (!this.grid || e.pointerType !== 'touch') return;
    const td = this._tdOf(e), place = td && this._place(td);
    if (!place || place.r < 0 || (e.target !== td && e.target.closest(CONTROL))) return;
    const again = this.at?.r === place.r && this.at.c === place.c;
    this.go(place.r, place.c);
    if (again && this._can(place.r, place.c)) { if (this.edits === 'row') this.openRow(this.items[place.r], place.c); else if (!this._flip(place.r, place.c)) this.begin(place.r, place.c); }
  }
  _twice(e) {
    const td = this._tdOf(e), place = td && this._place(td);
    if (!place || place.r < 0 || !this.edits || this.edit?.td === td || e.target.closest(CONTROL) || !this._can(place.r, place.c)) return;
    if (this.edits === 'row') this.openRow(this.items[place.r], place.c); else if (!this._flip(place.r, place.c)) this.begin(place.r, place.c);
  }
  _reading(e) { return e.target.closest?.('.forgo-detail'); }

  /* ── what a column takes ── */
  _col(i) { return this.host._columns?.[i] ?? {}; }
  _type(i) { return this._col(i).options ? 'options' : this.host._kinds[i]?.type ?? 'text'; }
  _can(r, c) {
    const row = this.items[r], col = this._col(c);
    if (!this.edits || c === 'lead' || r < 0 || !row || isGroup(row)) return false;
    return this._may(row, c, col);
  }
  _may(row, c, col = this._col(c)) {
    if (row instanceof Node) return this.host._kinds[c]?.type !== 'none' && !this.host._row(row)[c]?.querySelector(CONTROL);
    return col.key != null && (typeof col.editable === 'function' ? !!col.editable(row) : col.editable !== false);
  }
  _options(i) { return this._col(i).options.map(o => (typeof o === 'object' ? { value: o.value, label: o.label ?? String(o.value) } : { value: o, label: String(o) })); }

  /** Text as someone typed or pasted it → { value } or { error }. */
  read(text, i, row) {
    const type = this._type(i), t = tidyText(String(text ?? ''));
    let value;
    if (t === '') value = type === 'boolean' ? false : type === 'text' ? '' : null;
    else if (type === 'options') { const o = this._options(i).find(x => x.label === t || String(x.value) === t); if (!o) return { error: `Choose one of: ${this._options(i).slice(0, 6).map(x => x.label).join(', ')}.` }; value = o.value; }
    else if (type === 'number') { value = readColumn([t], { type: 'number', locale: this.host._locale }).values[0]; if (value === null) return { error: 'That isn’t a number.' }; }
    else if (type === 'date') { const ms = readColumn([t], { type: 'date' }).values[0] ?? Date.parse(t); if (!Number.isFinite(ms)) return { error: 'That isn’t a date.' }; value = row instanceof Node ? ms : new Date(ms); }
    else if (type === 'boolean') value = /^(true|yes|y|1|x|✓|on)$/i.test(t);
    else value = String(text);
    return { value, error: this.wrong(value, i, row) };
  }
  wrong(value, i, row) {
    const c = this._col(i), empty = value === null || value === undefined || value === '', n = value instanceof Date ? day(value) : value;
    if (empty) return c.required ? 'This can’t be empty.' : c.validate?.(value, row) || '';
    if (c.min != null && n < (c.min instanceof Date ? day(c.min) : c.min)) return `At least ${this.host._format(c, c.min, null) || c.min}.`;
    if (c.max != null && n > (c.max instanceof Date ? day(c.max) : c.max)) return `At most ${this.host._format(c, c.max, null) || c.max}.`;
    if (c.maxlength && String(value).length > c.maxlength) return `At most ${c.maxlength} characters.`;
    if (c.pattern && !new RegExp(`^(?:${c.pattern})$`, 'v').test(String(value))) return c.hint ?? 'That isn’t written the right way.';
    return c.validate?.(value, row) || '';
  }

  /* a field for one value: { box, read() → { value, text, error }, focus(all) } */
  _field(row, i, className, typed) {
    const { host } = this, c = this._col(i), type = this._type(i), value = row instanceof Node ? (type === 'text' ? host._says(row, i) : host._value(row, i)) : row[c.key], box = make('div', className), label = tidyText(host._heads()[i].getAttribute('aria-label') || host._heads()[i].textContent);
    let el, read;
    if (c.editor) { el = c.editor(row); read = () => { const v = typeof el.value === 'string' && type === 'number' ? this.read(el.value, i, row) : { value: el.value, error: this.wrong(el.value, i, row) }; return { ...v, text: String(el.value ?? '') }; }; }
    else if (type === 'options') {
      const all = this._options(i);
      el = make('select');
      if (!all.some(o => same(o.value, value)) || !c.required) el.append(make('option', '', { value: '', textContent: '' }));
      el.append(...all.map((o, k) => make('option', '', { value: `o${k}`, textContent: o.label, selected: same(o.value, value) })));
      if (typed) { const k = all.findIndex(o => o.label.toLowerCase().startsWith(typed.toLowerCase())); if (k >= 0) el.value = `o${k}`; }
      read = () => { const v = el.value ? all[Number(el.value.slice(1))].value : null; return { value: v, text: el.value ? all[Number(el.value.slice(1))].label : '', error: this.wrong(v, i, row) }; };
    } else if (type === 'boolean') { el = make('input', '', { type: 'checkbox', checked: !!value }); read = () => ({ value: el.checked, text: el.checked ? '✓' : '', error: this.wrong(el.checked, i, row) }); }
    else if (type === 'date') { const d = value instanceof Date ? value : value != null && value !== '' && Number.isFinite(Number(value)) ? new Date(Number(value)) : null; el = make('input', '', { type: 'date', value: d ? day(d) : '' }); read = () => (el.validity.badInput ? { value: null, text: '', error: 'That isn’t a date.' } : { ...this.read(el.value, i, row), text: el.value }); }
    else {
      const number = type === 'number', point = host._mark();
      el = c.multiline ? make('textarea', '', { rows: 1 }) : make('input', '', { type: 'text' });
      if (number) el.inputMode = 'decimal';
      if (c.maxlength) el.maxLength = c.maxlength;
      el.value = typed ?? (number && typeof value === 'number' ? String(value).replace('.', point) : String(value ?? ''));
      read = () => ({ ...this.read(el.value, i, row), text: el.value });
    }
    if (!el.getAttribute('aria-label')) el.setAttribute('aria-label', label);
    if (c.required) el.setAttribute('aria-required', 'true');
    box.append(el);
    const say = error => { if (error) el.setAttribute('aria-invalid', 'true'); else el.removeAttribute('aria-invalid'); };
    el.addEventListener('input', () => { say(''); this._bubble.close(); });
    return { box, el, i, read, say, focus: all => { el.focus(); if (typed != null) el.setSelectionRange?.(el.value.length, el.value.length); else if (all) el.select?.(); } };
  }

  /* ── one cell ── */
  begin(r, c, typed) {
    if (this.edit && !this._end(true)) return;
    if (!this._can(r, c)) return;
    this.go(r, c, { focus: false });
    const td = this._cell(r, c), row = this.items[r], one = this._field(row, c, 'forgo-edit', typed);
    this.edit = { ...one, td, row, c, quick: typed != null };
    td.classList.add('forgo-editing');
    td.append(one.box);
    one.focus(true);
    if (typed != null || one.el.localName === 'select') return;
    try { one.el.setSelectionRange?.(one.el.value.length, one.el.value.length); } catch { /* a date has no caret */ }
  }
  /* save: keep what's written. leave: the focus is already somewhere else */
  _end(save, { leave = false } = {}) {
    const { edit } = this;
    if (!edit) return true;
    const got = save ? edit.read() : null;
    if (got?.error && !leave) { edit.say(got.error); this._complain(edit.td, got.error); edit.el.focus(); return false; }
    this.edit = null;
    this._bubble.close();
    this._moving = true;
    edit.box.remove();
    this._moving = false;
    edit.td.classList.remove('forgo-editing');
    if (got?.error) announce(this.host._live, `Not saved. ${got.error}`, { clearAfter: 4000 }); else if (got) this.apply([{ row: edit.row, i: edit.c, value: got.value, text: got.text }]);
    if (!leave) this.go(this._index(edit.row), edit.c);
    return true;
  }
  _editKey(e) {
    const { edit } = this, several = edit.el.localName === 'textarea', own = edit.el.localName.includes('-');
    if (!edit.box.contains(e.target)) return;
    const on = (dr, dc) => { e.preventDefault(); e.stopPropagation(); if (!this._end(true)) return; if (dc) this._side(dc); else this.go(Math.max(0, this.at.r + dr), this.at.c); };
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); this._end(false); }
    else if (e.key === 'Enter' && !(several && e.shiftKey) && !own) on(e.shiftKey ? -1 : 1, 0);
    else if (e.key === 'Tab') on(0, e.shiftKey ? -1 : 1);
    else if (edit.quick && /^Arrow(Up|Down)$/.test(e.key) && edit.el.localName === 'input') on(e.key === 'ArrowUp' ? -1 : 1, 0);
  }
  /* to the next cell that can be written in, on the next row after the last */
  _side(by) {
    const cols = this.cols, n = cols.length;
    let { r } = this.at, x = cols.indexOf(this.at.c);
    for (let k = 0; k < n * 3; k++) { x += by; if (x >= n) { x = 0; r++; } if (x < 0) { x = n - 1; r--; } if (r < 0 || r >= this.items.length) break; if (this._can(r, cols[x])) { this.go(r, cols[x]); return; } }
  }
  _flip(r, c) {
    if (this._type(c) !== 'boolean') return false;
    const row = this.items[r];
    this.apply([{ row, i: c, value: !this.host._value(row, c), text: this.host._value(row, c) ? '' : '✓' }]);
    return true;
  }
  _complain(td, text) { this._oops.textContent = text; this._bubble.close(); this._bubble.anchor = td; this._bubble.open(); clearTimeout(this._quiet); this._quiet = setTimeout(() => this._bubble.close(), 6000); }

  /* ── every change goes this way: told, written, saved, and it can be taken back ── */
  apply(list, { remember = true } = {}) {
    const { host } = this, made = [];
    host._watch.disconnect();
    for (const x of list) {
      const old = host._value(x.row, x.i), before = x.row instanceof Node ? host._says(x.row, x.i) : undefined, key = this._col(x.i).key ?? null;
      if (same(old, x.value) && (before === undefined || before === x.text || this._type(x.i) !== 'text')) continue;
      if (!host._tell('cell-change', { row: x.row, column: x.i, key, value: x.value, old })) continue;
      host._write(x.row, x.i, x.value, x.text);
      made.push({ ...x, old, before });
    }
    if (made.length) {
      host._decimals();
      for (const x of made) { const tr = host._trOf(x.row); if (tr && !(x.row instanceof Node)) host._fill(tr, x.row); }
      host._totals(host.table);
      this._subtotals();
      host._draw();
    }
    host._look_out();
    if (!made.length) return made;
    if (remember) { this.done.push(made); if (this.done.length > 200) this.done.shift(); this.undone = []; }
    if (host._save) this._store(made);
    this._mark();
    return made;
  }
  _subtotals() { const { host } = this; if (!host.hasAttribute('group-by')) return; for (const r of this.items) if (isGroup(r)) { const tr = host._trOf(r); if (tr) host._heading(tr, r); } }
  _store(made) {
    const { host } = this, by = new Map();
    for (const x of made) { if (!by.has(x.row)) by.set(x.row, []); by.get(x.row).push(x); }
    for (const [row, list] of by) {
      const name = x => this._col(x.i).key ?? x.i, cells = () => list.map(x => host._trOf(row) && host._row(host._trOf(row))[x.i]).filter(Boolean);
      cells().forEach(td => td.classList.add('forgo-saving'));
      Promise.resolve().then(() => host._save({ row, changes: Object.fromEntries(list.map(x => [name(x), x.value])), old: Object.fromEntries(list.map(x => [name(x), x.old])) })).catch(error => {
        /* only what's still as it was sent goes back */
        for (const x of list) if (same(host._value(row, x.i), x.value)) host._write(row, x.i, x.old, x.before);
        this.done = this.done.filter(d => d !== made);
        const why = `Not saved${error?.message ? `: ${error.message}` : '.'}`, td = cells()[0];
        if (td?.isConnected) this._complain(td, why); else announce(host._live, why);
        host._totals(host.table);
        this._subtotals();
      }).finally(() => cells().forEach(td => td.classList.remove('forgo-saving')));
    }
  }
  undo() { const last = this.done.pop(); if (!last) return; this.apply(last.map(x => ({ row: x.row, i: x.i, value: x.old, text: x.before })), { remember: false }); this.undone.push(last); this._show(last, 'Taken back'); }
  redo() { const next = this.undone.pop(); if (!next) return; this.apply(next, { remember: false }); this.done.push(next); this._show(next, 'Done again'); }
  _show(list, said) { const r = this._index(list[0].row); if (r >= 0 && this.grid) this.go(r, list[0].i); announce(this.host._live, said, { clearAfter: 1500 }); }

  /* ── several at once ── */
  *_each() { const s = this._span(); if (s) for (let r = s.t; r <= s.e; r++) for (const c of s.cols) if (c !== 'lead') yield [r, c]; }
  _clear() {
    const list = [];
    let kept = 0;
    for (const [r, c] of this._each()) { if (!this._can(r, c)) continue; const row = this.items[r], got = this.read('', c, row); if (got.error) { kept++; continue; } list.push({ row, i: c, value: got.value, text: '' }); }
    this.apply(list);
    if (kept) this._complain(this._cell(this.at.r, this.at.c), kept === 1 ? 'One can’t be empty.' : `${kept} can’t be empty.`);
  }
  _down_() {
    const s = this._span();
    if (!s || s.e <= s.t) return;
    this._fill([...s.cols].filter(c => c !== 'lead').flatMap(c => { const from = this.items[s.t]; if (isGroup(from)) return []; return Array.from({ length: s.e - s.t }, (_, k) => ({ r: s.t + 1 + k, c, text: null, value: this.host._value(from, c), said: this.host._says(from, c) })); }));
  }
  _fill(list) {
    const good = [];
    let bad = 0, why = '';
    for (const { r, c, text, value, said } of list) {
      if (!this._can(r, c)) { if (this.items[r] && !isGroup(this.items[r])) bad++; continue; }
      const row = this.items[r], got = text === null ? { value, error: this.wrong(value, c, row) } : this.read(text, c, row);
      if (got.error) { bad++; why ||= got.error; continue; }
      good.push({ row, i: c, value: got.value, text: text === null ? said : tidyText(text) });
    }
    const n = this.apply(good).length;
    if (bad) this._complain(this._cell(this.at.r, this.at.c), `${bad === 1 ? 'One value' : `${bad} values`} left out. ${why}`.trim()); else announce(this.host._live, `${n} changed`, { clearAfter: 1500 });
  }
  _busy(e) { const t = e.composedPath()[0]; return !this.grid || this.edit || !this.at || t.matches?.(TYPING) || t.isContentEditable; }
  _copy(e, cut) {
    if (this._busy(e) || String(getSelection())) return;
    const s = this._span(), cols = s?.cols.filter(c => c !== 'lead') ?? [];
    if (!cols.length || this.at.r < 0) return;
    const rows = [];
    for (let r = s.t; r <= s.e; r++) { const x = this.items[r]; if (isGroup(x)) continue; rows.push(cols.map(c => this.host._says(x, c))); }
    e.preventDefault();
    e.clipboardData.setData('text/plain', writeDelimited(rows, { separator: '\t', newline: '\n' }));
    const t = document.createElement('table');
    for (const row of rows) { const tr = t.insertRow(); for (const text of row) tr.insertCell().textContent = text; }
    e.clipboardData.setData('text/html', t.outerHTML);
    const n = rows.length * cols.length;
    announce(this.host._live, n === 1 ? 'Copied' : `${n} cells copied`, { clearAfter: 1500 });
    if (cut && this.edits === 'cell') this._clear();
  }
  _paste(e) {
    if (this._busy(e) || this.edits !== 'cell' || this.at.r < 0) return;
    const rows = readDelimited(e.clipboardData.getData('text/plain')), s = this._span(), cols = this.cols.filter(c => c !== 'lead'), list = [];
    e.preventDefault();
    const one = rows.length === 1 && rows[0].length === 1, x0 = Math.max(0, cols.indexOf(s.cols.find(c => c !== 'lead')));
    if (one) for (const [r, c] of this._each()) list.push({ r, c, text: rows[0][0] });
    else {
      let r = s.t;
      for (const row of rows) { while (isGroup(this.items[r])) r++; if (r >= this.items.length) break; row.forEach((text, k) => { if (cols[x0 + k] !== undefined) list.push({ r, c: cols[x0 + k], text }); }); r++; }
      this.from = { r: s.t, c: cols[x0] };
      this.at = { r: Math.min(this.items.length - 1, r - 1), c: cols[Math.min(cols.length - 1, x0 + Math.max(...rows.map(x => x.length)) - 1)] };
      this._row = this.items[this.at.r];
    }
    this._fill(list);
    this._mark();
  }

  /* ── a whole row ── */
  add(values) {
    const { host } = this;
    if (this.row && !this._closeRow(false)) return;
    let row;
    if (host._rows && host._columns) { row = { ...values }; host._draft = row; host._work(true); } else {
      row = document.createElement('tr');
      row.className = 'forgo-draft';
      row.append(...host._order.map((_, i) => make('td', '', { textContent: values[i] ?? '' })));
      host._watch.disconnect();
      (host._bodies()[0] ?? host.table.createTBody()).prepend(row);
      host._line(row);
      host._look_out();
    }
    this.openRow(row, null, null, true);
  }
  openRow(row, c, by, fresh = false) {
    if (this.row) { if (this.row.row === row) return; if (!this._closeRow(true)) return; }
    if (!row || isGroup(row)) return;
    const { host } = this, i = this._index(row);
    if (i >= 0) host._window?.show(i);
    this.row = { row, fresh, by, tr: null, fields: null, under: this._under() };
    this._row_();
    host._work(true);
    const { fields } = this.row, first = fields.find(f => f.i === c) ?? fields[0];
    if (!first) { this._closeRow(false); return; }
    first.focus(true);
    this.row.tr.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }
  _under() {
    const tr = make('tr', 'forgo-detail forgo-doing-row'), td = tr.insertCell(), box = make('div', 'forgo-doing'), save = make('button', 'forgo-save', { type: 'button' }), cancel = make('button', '', { type: 'button' }), why = make('span');
    save.append(make('span', '', { textContent: 'Save' }));
    cancel.append(make('span', '', { textContent: 'Cancel' }));
    why.setAttribute('role', 'alert');
    save.addEventListener('click', () => this._closeRow(true));
    cancel.addEventListener('click', () => this._closeRow(false));
    box.append(save, cancel, why);
    td.append(box);
    return tr;
  }
  /** The row of buttons that goes under a row being changed; the table asks when it puts its rows in place. */
  under(row) { return this.row?.row === row ? this.row.under : null; }
  /* put the fields in; again when the row was made anew */
  _row_() {
    const at = this.row, { host } = this;
    if (!at) return;
    const tr = host._trOf(at.row);
    if (!tr || at.tr === tr) return;
    at.tr = tr;
    at.fields ??= host._order.filter(i => !host._hidden.includes(i) && this._may(at.row, i)).map(i => this._field(at.row, i, 'forgo-field'));
    at.kept = new Map();
    const cells = host._row(tr);
    for (const f of at.fields) { const td = cells[f.i], rest = document.createDocumentFragment(); rest.append(...td.childNodes); at.kept.set(td, rest); td.append(f.box); }
    if (at.row instanceof Node) tr.after(at.under);
    host._spread();
  }
  _rowKey(e) {
    const t = e.target;
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); this._closeRow(false); } else if (e.key === 'Enter' && t.matches('input, select') && !e.shiftKey) { e.preventDefault(); this._closeRow(true); }
  }
  _closeRow(save) {
    const at = this.row, { host } = this;
    if (!at) return true;
    const list = [];
    if (save) {
      let first = null, why = '';
      for (const f of at.fields) { const got = f.read(); f.say(got.error); if (got.error) { first ??= f; why ||= got.error; } list.push({ row: at.row, i: f.i, value: got.value, text: got.text }); }
      if (first) { at.under.querySelector('[role=alert]').textContent = why; first.el.focus(); return false; }
      const key = x => this._col(x.i).key ?? x.i, changed = list.filter(x => at.fresh || !same(host._value(at.row, x.i), x.value));
      if (at.fresh) { for (const x of list) if (!(at.row instanceof Node)) at.row[key(x)] = x.value; if (!host._tell('row-add', { row: at.row })) at.dropped = true; }
      else if (changed.length && !host._tell('row-change', { row: at.row, changes: Object.fromEntries(changed.map(x => [key(x), x.value])), old: Object.fromEntries(changed.map(x => [key(x), host._value(at.row, x.i)])) })) list.length = 0;
    }
    const focused = focusIsWithin(at.tr, at.under);
    this.row = null;
    host._watch.disconnect();
    for (const [td, rest] of at.kept ?? []) td.replaceChildren(rest);
    at.under.remove();
    if (at.fresh) {
      const keep = save && !at.dropped;
      if (at.row instanceof Node) { if (keep) { for (const x of list) host._write(at.row, x.i, x.value, x.text); at.row.classList.remove('forgo-draft'); } else at.row.remove(); } else { host._draft = null; if (keep) host._rows = [at.row, ...host._rows]; }
      if (keep && host._save) Promise.resolve().then(() => host._save({ row: at.row, changes: at.row instanceof Node ? {} : { ...at.row }, old: null, added: true })).catch(error => { announce(host._live, `Not saved${error?.message ? `: ${error.message}` : '.'}`); host._watch.disconnect(); if (at.row instanceof Node) at.row.remove(); else host._rows = host._rows.filter(r => r !== at.row); host._sync(); this._complain(host._els.foot.hidden ? host.table.tHead ?? host : host._els.foot, `Not saved${error?.message ? `: ${error.message}` : '.'}`); });
      host._cells = null;
      host._sync();
    } else { if (!(at.row instanceof Node)) for (const td of host._row(at.tr)) host._cells?.delete(td); if (list.length) this.apply(list); host._work(true); }
    if (focused) { const tr = host._trOf(at.row), to = (tr?.isConnected ? tr.querySelector('.forgo-pencil') : null) ?? (tr?.isConnected && this.grid ? this._target(this._cell(this._index(at.row), this.cols.find(c => c !== 'lead'))) : null) ?? host.table.querySelector('.forgo-pencil, .forgo-sort'); if (!to && this.grid) this.go(Math.max(0, this._index(at.row)), this.cols.find(c => c !== 'lead')); if (to) { if (to.tabIndex < 0 && !to.hasAttribute('tabindex')) to.tabIndex = -1; to.focus({ preventScroll: true }); } }
    return true;
  }
}
