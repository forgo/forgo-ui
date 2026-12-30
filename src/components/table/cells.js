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
 * Every way to change a value goes through the same check, event, and `save`. The check is the column's own field,
 * kept out of sight: what it would refuse from someone typing, it refuses from a paste.
 */
import { css } from '../base.js';
import { announce } from '../../shared/announce.js';
import { tidyText } from '../../shared/cell-values.js';
import { readDelimited, writeDelimited } from '../../shared/delimited.js';
import { isRtl } from '../../shared/dir.js';
import { fieldFor } from '../../shared/fields.js';
import { FloatingController } from '../../shared/floating-controller.js';
import { bareField, buttonStyles, edge, field, popup } from '../../shared/kinds.js';
import { focusInside, on, popupShadow, rest, tint } from '../../shared/look.js';
import { pageSheet } from '../../shared/page-sheet.js';
import { startDrag } from '../../shared/pointer-drag.js';
import { space } from '../../shared/shape.js';
import { setState } from '../../shared/states.js';
import { deepActive, tabbables } from '../../shared/tabbables.js';
import { focusIsWithin } from '../../shared/trigger.js';

const T = 'forgo-table > table', CELL = `${T} > :is(thead, tbody, tfoot) > tr > :is(th, td)`, BODY = `${T} > tbody > tr > :is(th, td)`;
const FG = 'var(--forgo-fg, light-dark(#18181b, #fafafa))', BG = 'var(--forgo-bg, light-dark(#ffffff, #09090b))', X = 'var(--forgo-table-pad-x, var(--_x))', Y = 'var(--forgo-table-pad-y, var(--_y))';
const dress = pageSheet(`
  ${T}[role="grid"] > tbody > tr:not(.forgo-detail) > :is(th, td) { cursor: cell; user-select: none; -webkit-user-select: none; }
  ${CELL}:focus-visible, ${CELL}.forgo-at:focus { ${focusInside()} }
  ${CELL}:has(> .forgo-sort:focus-visible, > a:focus-visible) { outline: none; }
  ${BODY}.forgo-in { background: linear-gradient(${tint('accent', '16%')} 0 0), var(--_base, transparent); }
  ${BODY}.forgo-saving { opacity: 0.6; }
  ${BODY}.forgo-editing { position: relative; }
  forgo-table:is([sticky="column"], [sticky="both"]) > table > tbody > tr > .forgo-editing:is(:first-child, .forgo-lead + *) { position: sticky; }
  /* over its cell and exactly as big, so nothing moves */
  ${BODY} > .forgo-edit { ${bareField} position: absolute; inset: 0; z-index: 1; display: flex; align-items: center; min-width: 100%; box-sizing: border-box; padding-inline: max(0px, ${X} - 8px); border-radius: inherit; background: ${BG}; ${focusInside()} }
  ${BODY} > .forgo-edit.forgo-bad { ${focusInside({ color: rest('danger') })} }
  /* with a popup joined to it, one line goes around both */
  ${BODY} > .forgo-edit[data-joined] { outline: ${popup.borderWidth} solid ${field.borderFocus}; outline-offset: calc(-1 * ${popup.borderWidth}); }
  ${BODY} > .forgo-edit > * { flex: 1; min-width: 0; margin: 0; }
  ${BODY} > .forgo-edit > :is([type="checkbox"], forgo-checkbox) { flex: none; margin-inline: auto; }
  /* long text needs more room than a line */
  ${BODY} > .forgo-edit:has(> :is(textarea, forgo-textarea)) { inset-block-end: auto; min-height: 100%; min-width: max(100%, 16em); }
  ${BODY} > .forgo-field { display: flex; min-width: 7em; margin-block: -4px; }
  ${BODY} > .forgo-field > * { flex: 1; min-width: 0; }
  ${BODY} > .forgo-field > :is([type="checkbox"], forgo-checkbox) { flex: none; }
  /* the browser's own, where no others were introduced */
  ${BODY} > :is(.forgo-edit, .forgo-field) > :is(input:not([type="checkbox"]), select, textarea) { box-sizing: border-box; width: 100%; min-height: 28px; padding: ${space(3)} 8px; border: max(1px, var(--forgo-border-width, 1px)) solid var(--forgo-border, light-dark(#e0e0e4, #27272a)); border-radius: 4px; background: none; color: ${FG}; font: inherit; letter-spacing: inherit; text-align: inherit; color-scheme: inherit; }
  ${BODY} > .forgo-edit > :is(input, select, textarea) { border: 0; outline: none; }
  ${BODY} > .forgo-field > :is(input, select, textarea):focus-visible { ${focusInside()} }
  ${BODY} > .forgo-field > :is(input, select, textarea)[aria-invalid="true"] { border-color: ${rest('danger')}; }
  ${BODY} > .forgo-doing { display: flex; flex-wrap: wrap; align-items: center; gap: ${space(8)}; }
  ${BODY} > .forgo-doing > span { color: ${rest('danger')}; }
  ${buttonStyles(`${BODY} > .forgo-doing > button`)}
  ${BODY} > .forgo-doing > .forgo-save { background: ${rest('accent')}; border-color: ${rest('accent')}; color: ${on('accent')}; }
  ${BODY} > .forgo-doing > .forgo-save:hover { background: color-mix(in oklab, black 12%, ${rest('accent')}); color: ${on('accent')}; }
`);
const inside = css`
  .oops { display: none; max-width: min(280px, 100vw - 16px); padding: ${space(6)} ${space(10)}; font-size: var(--forgo-font-size-xs, max(0.8125rem, 13px)); line-height: 1.4; color: ${rest('danger')}; background: ${popup.bg}; border: 0 solid ${rest('danger')}; ${edge(popup)} border-radius: ${popup.radius}; box-shadow: ${popupShadow}; pointer-events: none; }
  .oops.open { display: block; }
  .sums { padding-block-start: ${space(8)}; font-size: var(--forgo-font-size-xs, max(0.8125rem, 13px)); color: var(--forgo-fg-muted, light-dark(#66666f, #8a8a94)); font-variant-numeric: tabular-nums; }
  .sums:empty { display: none; }
`;
const CONTROL = 'a[href], button, input, select, textarea, [tabindex], [contenteditable]';
const TYPING = 'input:not([type="checkbox"], [type="radio"], [type="button"]), textarea, select, [contenteditable]';
const PICKED = new Set(['choice', 'choices', 'boolean']);        // chosen, not typed
const make = (tag, className, props) => Object.assign(document.createElement(tag), { className }, props);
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
    /* the columns' fields, in the page but out of sight: they judge what comes in without being typed */
    this._judges = new Map();
    this._bench = make('div', 'bench', { hidden: true });
    root.append(this._bench);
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
    this._bench.remove();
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
    const c = td.classList.contains('forgo-lead') ? 'lead' : this.host._row(tr).indexOf(td), head = tr.parentElement.localName === 'thead', r = head ? -1 : this._index(this.host._code ? this.host._from.get(tr) : tr);
    return c === -1 || (!head && r < 0) ? null : { r, c };
  }
  _index(row) { if (this._of !== this.items) { this._of = this.items; this._by = new Map(this.items.map((x, i) => [x, i])); } return this._by.get(row) ?? -1; }
  _tdOf(e) { const td = e.composedPath().find(n => n.localName === 'td' || n.localName === 'th'); return td && td.closest('table') === this.host.table ? td : null; }
  /* a cell with one control in it, and nothing to write there, is that control */
  _target(td) {
    if (!td) return null;
    const place = this._place(td);
    if (place && this._can(place.r, place.c)) return td;
    if (place?.r === -1 && place.c !== 'lead') { const own = this._handles(td); if (own.length) return own.find(n => n.matches('.forgo-sort')) ?? own[0]; }
    const all = [...td.querySelectorAll('*')].filter(n => (n.matches(CONTROL) || (n.localName.includes('-') && n.focus !== HTMLElement.prototype.focus)) && !n.matches('.forgo-size, .forgo-filter') && !n.closest('.forgo-edit'));
    return all.length === 1 && !all[0].matches(TYPING) ? all[0] : td;
  }

  /* a heading's own buttons, as they stand */
  _handles(th) { return th ? [...th.querySelectorAll(':scope > :is(.forgo-sort, .forgo-filter)')] : []; }

  /* ── after the table has drawn itself ── */
  sync() {
    const { host } = this, { table } = host;
    if (!table) return;
    if (this.grid !== !!this._was_grid) this._grid(this.grid);
    this._row_();
    if (!this.grid) return;
    this._pads();
    /* few stops for Tab: whatever is in a cell is reached from the cell */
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
    if (r >= 0) this._below = r;
    /* the buttons of this column's heading come before its cells: Shift and Tab from a cell sorts or filters what it's in */
    const head = this._cell(-1, c), w = this.host._window, back = Math.min(this._below ?? 0, this.items.length - 1);
    const stops = new Set([next, ...(c === 'lead' ? [head?.querySelector('input, button')] : this._handles(head)), r < 0 && back >= 0 ? this._target(this._cell(w && (back < w.from || back >= w.to) ? w.from : back, c)) : null].filter(Boolean));
    for (const n of this._stops ?? []) if (!stops.has(n) && !n.closest?.('.forgo-edit')) n.tabIndex = -1;
    for (const n of stops) if (n.tabIndex !== 0 || !n.hasAttribute('tabindex')) n.tabIndex = 0;
    this._stops = stops;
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
  _reveal(td) { this._pads(td); td.scrollIntoView({ block: 'nearest', inline: 'nearest' }); }
  /* what a cell keeps clear of when it's scrolled into view: headings that stay, and the frame's round corners, which would cut into it */
  _pads(td) {
    const { host } = this, { _scroller: box, table } = host, r = Math.max(0, parseFloat(getComputedStyle(box.parentElement).borderEndStartRadius) || 0), sticky = host.getAttribute('sticky'), head = sticky !== null && sticky !== 'column' ? table.tHead?.offsetHeight ?? 0 : 0, foot = head ? table.tFoot?.offsetHeight ?? 0 : 0;
    const side = sticky === 'column' || sticky === 'both' ? (this._cell(-1, 'lead')?.offsetWidth ?? 0) + (this._cell(-1, this.cols.find(c => c !== 'lead'))?.offsetWidth ?? 0) : 0;
    box.style.scrollPaddingBlock = `${head || r}px ${foot || r}px`;
    box.style.scrollPaddingInline = `${side || r}px ${r}px`;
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
    if (s?.many) for (const c of s.cols) { if (c === 'lead') continue; for (let r = s.t; r <= s.e; r++) { const x = this.items[r]; if (!x || isGroup(x)) continue; cells++; if (!host._numeric(c)) continue; const v = host._value(x, c); if (typeof v === 'number' && !Number.isNaN(v)) { n++; sum += v; one ??= c; } } }
    const f = v => { const c = host._cols[one]; return c && host._code && s.cols.filter(x => host._numeric(x)).length === 1 ? c.say(v, null) : (+v.toPrecision(12)).toLocaleString(host._locale, { maximumFractionDigits: 6 }); };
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
    if (e.isComposing) return;
    if (this.edit) { this._editKey(e); return; }
    if (e.defaultPrevented) return;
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
    /* along the headings, from button to button */
    if (r === -1 && to && /^Arrow(Left|Right)$/.test(e.key) && !e.altKey && !mod && !extend) {
      const step = (e.key === 'ArrowRight' ? 1 : -1) * side, own = this._handles(td), at = own.indexOf(e.target), beside = at < 0 ? null : own[at + step];
      e.preventDefault();
      if (beside) { beside.focus({ preventScroll: true }); return; }
      const nx = x + step;
      if (nx < 0 || nx >= cols.length) return;
      this.go(-1, cols[nx]);
      const there = this._handles(this._cell(-1, cols[nx]));
      there.at(step > 0 ? 0 : -1)?.focus({ preventScroll: true });
      return;
    }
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
    else if (e.key.length === 1 && this.edits === 'cell' && this._can(r, c)) { if (e.key === ' ' && this._flip(r, c)) { e.preventDefault(); return; } this.begin(r, c, e.key); }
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
  _col(i) { return this.host._cols[i]; }
  _can(r, c) {
    const row = this.items[r];
    if (!this.edits || c === 'lead' || r < 0 || !row || isGroup(row)) return false;
    return this._may(row, c);
  }
  _may(row, c, col = this._col(c)) {
    if (typeof col.readonly === 'function' ? col.readonly(row) : col.readonly) return false;
    return row instanceof Node ? !this.host._row(row)[c]?.querySelector(CONTROL) : col.key != null;
  }

  /** Text as someone typed or pasted it → { value } or { error }. */
  read(text, i, row) { const got = this._col(i).parse(text); return got.error ? got : { value: got.value, error: this.wrong(got.value, i, row) }; }
  /** What's wrong with a value here, or ''. */
  wrong(value, i, row) {
    const col = this._col(i);
    let judge = this._judges.get(i);
    if (judge?.col !== col) {
      judge?.field.el.remove();
      const own = this._own(col, row);
      this._judges.set(i, judge = { col, field: fieldFor(col.fieldKind, { rules: col.rules, options: col.options, own }) });
      this._bench.append(judge.field.el);
    }
    /* our own options are checked by the column: not every select minds a value it doesn't have */
    const asked = col.is.toField(value);
    judge.field.value = asked;
    /* some fields don't complain but put something else in its place (a slider keeps to its ends): that's a no as well */
    const other = !PICKED.has(col.fieldKind) && !/text$/.test(col.fieldKind) && asked !== '' && judge.field.value !== asked;
    const said = judge.field.error || (other ? 'That isn’t a value it takes.' : '');
    return said ? col.invalidMessage ?? said : col.wrong(value, row);
  }
  /* a field of yours: an element to copy, or a function of the row that makes one */
  _own(col, row) { const own = typeof col.field === 'function' ? col.field(row) : col.field?.cloneNode(true); own?.removeAttribute('id'); return own; }

  /* a field for one value: { box, field, read() → { value, text, error } } */
  _field(row, i, className) {
    const { host } = this, col = this._col(i), box = make('div', className), field = fieldFor(col.fieldKind, { label: tidyText(host._heads()[i].getAttribute('aria-label') || host._heads()[i].textContent), rules: col.rules, options: col.options, own: this._own(col, row) });
    box.append(field.el);
    const start = col.is.toField(row instanceof Node && col.is.name === 'text' ? host._says(row, i) : host._value(row, i));
    const say = error => { field.invalid = !!error; box.classList.toggle('forgo-bad', !!error); };
    for (const type of ['input', 'change']) field.el.addEventListener(type, () => { say(''); this._bubble.close(); });
    const read = () => {
      const said = field.error, value = col.is.fromField(field.value);
      return { value, text: value == null ? '' : String(field.value), error: said ? col.invalidMessage ?? said : col.wrong(value, row) };
    };
    return { box, field, el: field.el, i, col, read, say, fill: () => { field.value = start; } };
  }

  /* ── one cell ── */
  begin(r, c, typed) {
    if (this.edit && !this._end(true)) return;
    if (!this._can(r, c)) return;
    this.go(r, c, { focus: false });
    const td = this._cell(r, c), row = this.items[r], one = this._field(row, c, 'forgo-edit'), { field, col } = one, picks = PICKED.has(col.fieldKind);
    this.edit = { ...one, td, row, c, quick: typed != null && !picks };
    td.classList.add('forgo-editing');
    field.el.popupBox = one.box;           // the cell is the field to the eye: a list or calendar hangs from its edge
    td.append(one.box);
    /* typed: all of it is selected, and the browser puts the letter in its place itself, whatever field it is */
    one.fill();
    field.focus(true);
    if (typed == null && !picks) this._caret();
    /* back from its calendar: to the text, where Enter keeps it */
    field.el.addEventListener('close', () => setTimeout(() => { if (this.edit?.field === field && !field.open && tabbables(one.box).length > 1 && one.box.contains(document.activeElement)) field.focus(true); }));
    if (!picks || col.field) return;
    field.show();                          // and here it goes into its search
    /* choosing is the whole answer; of several, there may be more to come */
    if (col.fieldKind === 'choice') field.el.addEventListener('change', () => setTimeout(() => { if (this.edit?.field === field) this._end(true); }));
  }
  _caret() { let a = document.activeElement; while (a?.shadowRoot?.activeElement) a = a.shadowRoot.activeElement; try { a.setSelectionRange?.(a.value.length, a.value.length); } catch { /* a date has no caret */ } }
  /* save: keep what's written. leave: the focus is already somewhere else */
  _end(save, { leave = false } = {}) {
    const { edit } = this;
    if (!edit) return true;
    const got = save ? edit.read() : null;
    if (got?.error && !leave) { edit.say(got.error); this._complain(edit.td, got.error); edit.field.focus(); return false; }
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
    const { edit } = this;
    if (!edit.box.contains(e.target) || (e.defaultPrevented && e.key !== 'Tab')) return;            // the field needed that key itself
    const several = edit.col.fieldKind === 'longtext';
    /* a field may have more to it than its text: a date's calendar button is a stop too, and its keys are its own */
    const stops = edit.field.open ? [] : tabbables(edit.box), at = stops.indexOf(deepActive());
    if (e.key === 'Tab' && (stops[at + (e.shiftKey ? -1 : 1)] && at >= 0 || (e.defaultPrevented && deepActive().closest('[role="dialog"]')))) return;
    if (e.key === 'Enter' && stops.length > 1 && deepActive().localName === 'button') return;
    const on = (dr, dc) => { e.preventDefault(); e.stopPropagation(); if (!this._end(true)) return; if (dc) this._side(dc); else this.go(Math.max(0, this.at.r + dr), this.at.c); };
    if (e.key === 'Escape') { if (edit.field.open) return; e.preventDefault(); e.stopPropagation(); this._end(false); }
    else if (e.key === 'Enter' && !(several && e.shiftKey) && !edit.field.open) on(e.shiftKey ? -1 : 1, 0);
    else if (e.key === 'Tab') on(0, e.shiftKey ? -1 : 1);
    else if (edit.quick && /^Arrow(Up|Down)$/.test(e.key) && edit.col.fieldKind === 'text') on(e.key === 'ArrowUp' ? -1 : 1, 0);
  }
  /* to the next cell that can be written in, on the next row after the last */
  _side(by) {
    const cols = this.cols, n = cols.length;
    let { r } = this.at, x = cols.indexOf(this.at.c);
    for (let k = 0; k < n * 3; k++) { x += by; if (x >= n) { x = 0; r++; } if (x < 0) { x = n - 1; r--; } if (r < 0 || r >= this.items.length) break; if (this._can(r, cols[x])) { this.go(r, cols[x]); return; } }
  }
  _flip(r, c) {
    const col = this._col(c);
    if (col.fieldKind !== 'boolean' || col.field) return false;
    const row = this.items[r];
    this.apply([{ row, i: c, value: !col.is.toField(this.host._value(row, c)) }]);
    return true;
  }
  _complain(td, text) { this._oops.textContent = text; this._bubble.close(); this._bubble.anchor = td; this._bubble.open(); clearTimeout(this._quiet); this._quiet = setTimeout(() => this._bubble.close(), 6000); }

  /* ── every change goes this way: told, written, saved, and it can be taken back ── */
  apply(list, { remember = true } = {}) {
    const { host } = this, made = [];
    host._watch.disconnect();
    for (const x of list) {
      const old = host._value(x.row, x.i), before = x.row instanceof Node ? host._says(x.row, x.i) : undefined, { key = null, is } = this._col(x.i);
      if (same(old, x.value) && (before === undefined || before === x.text || is.name !== 'text')) continue;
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
    for (let r = s.t; r <= s.e; r++) { const x = this.items[r]; if (isGroup(x)) continue; rows.push(cols.map(c => this.host._word(x, c))); }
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
    if (host._code) { row = { ...values }; host._draft = row; host._work(true); } else {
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
    first.field.focus(true);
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
    const fresh = !at.kept;
    at.kept = new Map();
    const cells = host._row(tr);
    for (const f of at.fields) { const td = cells[f.i], rest = document.createDocumentFragment(); rest.append(...td.childNodes); at.kept.set(td, rest); td.append(f.box); if (fresh) f.fill(); }
    if (at.row instanceof Node) tr.after(at.under);
    host._spread();
  }
  _rowKey(e) {
    const f = this.row.fields?.find(x => x.box.contains(e.target));
    if (e.defaultPrevented || f?.field.open) return;
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); this._closeRow(false); } else if (e.key === 'Enter' && f && f.col.fieldKind !== 'longtext' && !e.shiftKey) { e.preventDefault(); this._closeRow(true); }
  }
  _closeRow(save) {
    const at = this.row, { host } = this;
    if (!at) return true;
    const list = [];
    if (save) {
      let first = null, why = '';
      for (const f of at.fields) { const got = f.read(); f.say(got.error); if (got.error) { first ??= f; why ||= got.error; } list.push({ row: at.row, i: f.i, value: got.value, text: got.text }); }
      if (first) { at.under.querySelector('[role=alert]').textContent = why; first.field.focus(); return false; }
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
