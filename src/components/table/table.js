/**
 * Your own <table>, made better: sorted by its headings, with headings that stay, numbers that line
 * up, and an answer for narrow screens.
 *
 *   <forgo-table sortable sticky>
 *     <table>
 *       <caption>Orders</caption>
 *       <thead><tr><th>Order<th>Customer<th>Total</thead>
 *       <tr><td>1042<td>Ada<td>€21.00
 *     </table>
 *   </forgo-table>
 *
 * It stays in the page: there before any script, found by search engines, and yours to fill in any
 * way. What a column holds is read from its cells: numbers go to the end of their column and line
 * up by their decimals, and sorting knows 9 from 10. For a value that's written in words, HTML has
 * its own elements: <data value="3">three</data>, <time datetime="2026-03-10">last Tuesday</time>.
 *
 * Or give it columns and rows from code, and it makes the same table:
 *   table.columns = [{ key: 'id', label: 'Order' }, { key: 'total', label: 'Total', total: 'sum',
 *                      format: { style: 'currency', currency: 'EUR' } }];
 *   table.rows = orders;
 * A column has key, label, and if you like: type, format (Intl.NumberFormat or DateTimeFormat
 * options, or a function of value and row), cell (a function of the row that gives text or a node),
 * width, align ("start", "center", "end"), filter ("values", "contains", "range" or false) and total ("sum", "average", "count", text, or a function
 * of the rows). Rows keep their place in the page as long as their id does (row-key).
 *
 * Working with rows: `selectable` puts a box before each, and what you put in slot="selection" shows
 * while some are chosen. `searchable` and `filterable` give a search field and a filter on each
 * heading; or set `query`, `filters` or `filter` (a function of the row) from controls of your own.
 * `page-size` shows a page at a time, `resizable`, `reorderable` and `column-menu` let people
 * arrange the columns, and `remember` keeps that in their browser. A row can open: give `detail`, a
 * function of the row, or follow a <tr> of yours with one of class="forgo-detail".
 *
 * For more rows than you'd send at once, a source gets what's asked for, one page at a time:
 *   table.source = async ({ page, pageSize, sort, query, filters, signal }) => ({ rows, total });
 *
 * @tag forgo-table
 * @attr {boolean} sortable - Its headings sort. A column that shouldn't: "none" in column-types. Start sorted with aria-sort="ascending" on a heading.
 * @attr {string} column-types - What the columns hold, where the cells don't make it clear: "text number date none", in order; "auto" leaves one to it.
 * @attr {'header'|'column'|'both'} sticky - What stays while the rest scrolls: the headings (and totals), the first column, or both. Alone it means header.
 * @attr {'scroll'|'hide'|'cards'} [narrow=scroll] - Without room for every column: scroll sideways, hide some and say so, or make each row a card.
 * @attr {string} hide-first - The columns to hide first, by number: "4 3". Otherwise from the last to the second.
 * @attr {'ghost'|'outline'|'soft'} [variant=ghost] - ghost: only lines. outline: a frame. soft: a quiet color.
 * @attr {'rows'|'grid'|'none'} [lines=rows] - Lines between the rows, around every cell, or none.
 * @attr {boolean} striped - Every other row in a quiet color.
 * @attr {boolean} hover - The row under the pointer lights up.
 * @attr {'sm'|'md'|'lg'} [size=md] - How much room each row has, and the size of its text.
 * @attr {boolean} loading - Rows are on their way: it says so, and shows stand-ins while there are none.
 * @attr {string} [empty-text=Nothing here yet.] - What it says without rows (or use the empty slot).
 * @attr {string} [row-key=id] - The field that tells rows from code apart.
 * @attr {'many'|'one'} selectable - Rows can be chosen: any number, or one. Alone it means many.
 * @attr {boolean} searchable - A search field above it.
 * @attr {string} query - What's searched for: rows with every word of it somewhere.
 * @attr {boolean} filterable - A filter on each heading: a list of values, from and to, or a word in it.
 * @attr {number} page-size - Rows shown at a time.
 * @attr {number} [page=1] - The page shown.
 * @attr {'pages'|'scroll'} [paging=pages] - Buttons to go from page to page, or more as you scroll.
 * @attr {boolean} resizable - Columns can be made wider and narrower: drag, or Shift with ← and → on a heading.
 * @attr {boolean} reorderable - Columns can be moved: drag a heading, or use the menu of columns.
 * @attr {boolean} column-menu - A menu above it, to hide columns and bring them back.
 * @attr {string} remember - A name to keep widths, order, hidden columns and sorting under, in the browser.
 * @prop {object[]|null} columns - The columns, when the table comes from code.
 * @prop {object[]|null} rows - The rows, when the table comes from code.
 * @prop {object|null} sort - How it's sorted: { column, key, direction }, or null. Settable: { key: 'total', direction: 'descending' } or { column: 2, … } (from 0).
 * @prop {boolean} loading - Rows are on their way.
 * @prop {Function|null} source - ({ page, pageSize, sort, query, filters, signal }) → { rows, total } or rows, or a promise of them. It then searches, filters and sorts.
 * @prop {string} query - What's searched for.
 * @prop {number} page - The page shown, from 1.
 * @prop {object} filters - The headings' filters, by key, or by number from 0: { total: { from: 10 }, who: { values: ['Ada'] }, note: { contains: 'x' } }.
 * @prop {Function|null} filter - A filter of your own: gets a row (or a <tr>), says whether it shows.
 * @prop {Array} selected - The chosen rows (your <tr>s, or rows from code). Settable, with rows or their keys.
 * @prop {Function|null} detail - What a row from code shows when it opens: gets the row, gives text or a node, or null for nothing to open.
 * @prop {HTMLTableElement|null} table - The table in it. Read-only.
 * @method refresh() - Look again, after changing a row from code in place; ask the source again.
 * @method toggleRow(row, force?) - Open or close a row that has more to show.
 * @event selection-change - Rows were chosen or let go (detail { selected }).
 * @event filter-change - Someone searched or filtered (detail { query, filters }).
 * @event page-change - Another page (detail { page }).
 * @event row-toggle - A row opened or closed (detail { row, open }).
 * @event sort - A heading was pressed (cancelable; detail { column, key, label, direction }). Prevent it to sort elsewhere: the heading still shows it.
 * @slot - Your <table>.
 * @slot toolbar - Controls above it, beside the search.
 * @slot selection - What to do with the chosen rows: shows while there are any.
 * @slot empty - What to show without rows: a <forgo-empty>.
 * @csspart frame - Around the table.
 * @csspart scroller - What scrolls.
 * @csspart toolbar - Above the table.
 * @csspart search - The search field.
 * @csspart panel - A heading's filter, or the menu of columns.
 * @csspart selection - The bar for the chosen rows.
 * @csspart footer - Below the table: how many, and the pages.
 * @csspart note - The line that says columns are hidden.
 * @csspart empty - Around what shows without rows.
 * @cssstate scrolls - It doesn't fit, and scrolls sideways.
 * @cssstate scrolled - It's scrolled away from its start.
 * @cssstate busy - Rows are on their way.
 * @cssstate sized - Someone changed a column's width.
 * @cssstate slot-toolbar - There's something in the toolbar.
 * @cssstate cards - Each row is a card.
 * @cssstate empty - There are no rows.
 */
import { ForgoBase, css } from '../base.js';
import { renderIcon } from '../icon/registry.js';
import { announce, liveRegion } from '../../shared/announce.js';
import { compareValues, foldText, hasWords, missingDecimals, passes, readColumn, tidyText } from '../../shared/cell-values.js';
import { cssLength } from '../../shared/css-length.js';
import { isRtl } from '../../shared/dir.js';
import { DismissController } from '../../shared/dismiss-controller.js';
import { FloatingController } from '../../shared/floating-controller.js';
import { buttonStyles, edge, fieldStyles, iconButtonStyles, panel, popup } from '../../shared/kinds.js';
import { focusColor, focusInside, popupShadow } from '../../shared/look.js';
import { startDrag } from '../../shared/pointer-drag.js';
import { popupStyles } from '../../shared/popup.js';
import { resizeHandle } from '../../shared/resize-handle.js';
import { panelPad, space } from '../../shared/shape.js';
import { trackSlots } from '../../shared/slots.js';
import { setState } from '../../shared/states.js';
import { tabbables } from '../../shared/tabbables.js';
import { focusIsWithin, onFocusLeave } from '../../shared/trigger.js';
import { uid } from '../../shared/ids.js';
import { columnContent, filterContent } from './panels.js';
import { COLUMNS, SHADE, checkStyles, dressTable } from './sheet.js';

const RADIUS = 'var(--forgo-table-radius, var(--forgo-radius-panel, 4px))', FG = 'var(--forgo-fg, light-dark(#18181b, #fafafa))', MUTED = 'var(--forgo-fg-muted, light-dark(#66666f, #8a8a94))';
const styles = css`
  :host { --_lack: 0px; display: flex; flex-direction: column; min-width: 0; max-width: 100%; --_text: var(--_size-text); --_x: ${space(12)}; --_y: ${space(9)}; }
  :host([size="sm"]) { --_x: ${space(10)}; --_y: ${space(5)}; }
  :host([size="lg"]) { --_x: ${space(16)}; --_y: ${space(14)}; }
  :host([hidden]) { display: none; }
  [hidden] { display: none !important; }
  .tools { display: flex; flex-wrap: wrap; align-items: center; gap: ${space(8)}; padding-block-end: ${space(12)}; }
  .tools > .field { flex: 1 1 180px; max-width: 320px; }
  .tools > .columns { margin-inline-start: auto; }
  .tools slot { display: contents; }
  ${fieldStyles('.field', { height: 'var(--forgo-control-h, 32px)' })}
  .panel .field { flex: 1; }
  input[type="search"]::-webkit-search-cancel-button { display: none; }
  .frame { position: relative; display: flex; flex-direction: column; min-height: 0; min-width: 0; isolation: isolate; }
  :host([sticky]) { --_bg: var(--forgo-bg, light-dark(#ffffff, #09090b)); }
  :host([variant="outline"]) { --_bg: ${panel.page}; }
  :host([variant="soft"]) { --_bg: ${panel.surface}; }
  :host([variant="outline"]) .frame { border: 0 solid var(--forgo-table-border, ${panel.border}); ${edge(panel)} }
  :host(:is([variant="outline"], [variant="soft"])) .frame { border-radius: ${RADIUS}; overflow: clip; background: var(--forgo-table-bg, var(--_bg)); }
  .scroller { min-height: 0; overflow: auto; overscroll-behavior-inline: contain; }
  /* all of it fits: nothing here scrolls, so headings that stay can stay at the top of the page */
  .scroller.fits { overflow: clip; overflow-clip-margin: 4px; }
  .scroller:focus-visible { ${focusInside()} }
  :host(:state(cards)) .scroller { overflow: visible; }
  /* there's more that way */
  .more-that-way { position: absolute; inset-block: 0; inset-inline-end: 0; width: 24px; z-index: 4; pointer-events: none; opacity: 0; transition: opacity var(--forgo-transition, 150ms ease); background: linear-gradient(to right, transparent, ${SHADE}); }
  .more-that-way:dir(rtl) { scale: -1 1; }
  :host(:state(more)) .more-that-way { opacity: 1; }
  .end-of-rows { height: 1px; margin-block-start: -1px; }
  .drop { position: absolute; inset-block: 0; z-index: 5; width: 3px; margin-inline-start: -1.5px; background: ${focusColor}; pointer-events: none; }
  .note, .foot { display: flex; flex-wrap: wrap; align-items: center; gap: ${space(6)} ${space(10)}; padding-block-start: ${space(10)}; font-size: var(--forgo-font-size-xs, 0.8125rem); color: ${MUTED}; font-variant-numeric: tabular-nums; }
  .foot .pages { display: flex; align-items: center; gap: ${space(4)}; margin-inline-start: auto; }
  :is(.icon, .btn)[aria-disabled="true"] { opacity: var(--forgo-disabled-opacity, 0.5); cursor: var(--forgo-disabled-cursor, not-allowed); }
  .pages svg:dir(rtl) { scale: -1 1; }
  ${buttonStyles('.btn')}
  ${iconButtonStyles('.icon')}
  .icon.up svg { rotate: 180deg; }
  .empty { display: none; padding: ${space(20)} ${space(12)}; text-align: center; font-size: var(--_text); color: ${MUTED}; }
  .empty p { margin: 0 0 ${space(12)}; }
  :host(:state(empty)) .empty { display: block; }
  /* what to do with the chosen ones: at the bottom of the table, or of the window while that's further down */
  .chosen {
    position: sticky; inset-block-end: ${space(12)}; z-index: 5; display: flex; flex-wrap: wrap; align-items: center; gap: ${space(8)}; align-self: center; max-width: 100%; box-sizing: border-box; margin-block-start: ${space(12)};
    padding: ${panelPad(space(8))} ${panelPad(space(12))}; font-size: var(--forgo-font-size-sm, 0.875rem); color: ${FG};
    background: ${popup.bg}; backdrop-filter: ${popup.backdrop}; border: 0 solid ${popup.border}; ${edge(popup)} border-radius: ${popup.radius}; box-shadow: ${popupShadow};
  }
  .chosen > span { margin-inline-end: ${space(8)}; font-weight: var(--forgo-weight-medium, 500); }
  .panel {
    display: none; min-width: 200px; max-width: min(320px, 100vw - 16px); max-height: min(420px, 70vh); overflow: auto; padding: ${panelPad(space(10))}; font-size: var(--forgo-font-size-sm, 0.875rem); color: ${FG};
    background: ${popup.bg}; backdrop-filter: ${popup.backdrop}; border: 0 solid ${popup.border}; ${edge(popup)} border-radius: ${popup.radius}; box-shadow: ${popupShadow};
  }
  .panel.open { display: flex; flex-direction: column; gap: ${space(10)}; }
  .choices { display: flex; flex-direction: column; gap: ${space(2)}; min-height: 0; overflow: auto; }
  .choice { display: flex; align-items: center; gap: ${space(8)}; min-height: var(--forgo-control-h-sm, 28px); padding-inline: ${space(4)}; cursor: pointer; }
  .choice > span, .grow > span { min-width: 0; overflow-wrap: anywhere; }
  .choice .count { margin-inline-start: auto; color: ${MUTED}; font-size: var(--forgo-font-size-xs, 0.8125rem); font-variant-numeric: tabular-nums; }
  .grow { flex: 1; display: flex; align-items: center; gap: ${space(8)}; min-width: 0; cursor: pointer; }
  .end { display: flex; align-items: center; gap: ${space(8)}; }
  .end > span { min-width: 2.6em; color: ${MUTED}; }
  .panel > .btn { align-self: flex-start; }
  ${checkStyles('.panel input[type="checkbox"]')}
  @media print { :host([hidden]) { display: none; } .scroller { overflow: visible !important; } .note, .more-that-way, .tools, .foot, .chosen { display: none !important; } }
`;
const OURS = '.forgo-sort, .forgo-filter, .forgo-size';
const INTERACTIVE = 'a[href], button, input, select, textarea, label, [tabindex], [role="button"], [role="checkbox"]';
const own = (cell, sel) => (cell.children.length === 1 && cell.firstElementChild.matches(sel) ? cell.firstElementChild : cell.querySelector(`:scope > ${sel}`));
const words = cell => { const data = own(cell, 'data[value]'), time = own(cell, 'time[datetime]'); return data ? data.value : time ? time.dateTime : cell.textContent; };
const labelOf = th => tidyText((th.querySelector(':scope > .forgo-sort') ?? th).textContent);
const make = (tag, className, props) => Object.assign(document.createElement(tag), { className }, props);
const stop = e => e.stopPropagation();
const plural = (n, one) => `${n.toLocaleString()} ${one}${n === 1 ? '' : 's'}`;

export class ForgoTable extends ForgoBase {
  static observedAttributes = ['sortable', 'column-types', 'sticky', 'narrow', 'hide-first', 'loading', 'size', 'variant', 'lines', 'striped', 'hover', 'empty-text', 'row-key', 'selectable', 'searchable', 'filterable', 'resizable', 'reorderable', 'column-menu',
    'query', 'page', 'page-size', 'paging'];

  constructor() {
    super();
    const root = this.createShadow([popupStyles, styles]);
    root.innerHTML = // tenet-ok: static, but for registry SVG
      '<div class="tools" part="toolbar" hidden><div class="field" part="search"><input type="search" aria-label="Search the table" placeholder="Search…"></div><slot name="toolbar"></slot><button type="button" class="btn columns" aria-haspopup="dialog" aria-expanded="false"><span>Columns</span></button></div>' +
      '<div class="frame" part="frame"><div class="scroller" part="scroller"><slot></slot><div class="end-of-rows"></div></div><div class="more-that-way" aria-hidden="true"></div><div class="drop" hidden></div></div>' +
      '<div class="empty" part="empty"><slot name="empty"></slot><div class="nothing" hidden><p></p><button type="button" class="btn"><span></span></button></div></div>' +
      '<div class="note" part="note" hidden><span></span><button type="button" class="btn"><span></span></button></div>' +
      `<div class="foot" part="footer" hidden><span class="count"></span><button type="button" class="btn more"><span>Show more</span></button><div class="pages"><button type="button" class="icon" aria-label="Previous page">${renderIcon('chevron-left')}</button><span></span><button type="button" class="icon" aria-label="Next page">${renderIcon('chevron-right')}</button></div></div>` +
      '<div class="chosen" part="selection" role="region" aria-label="Chosen rows" hidden><span></span><slot name="selection"></slot><button type="button" class="btn"><span>Clear</span></button></div>' +
      '<div class="panel" part="panel" role="dialog" tabindex="-1"></div>';
    this._internals = this.attachInternals();
    trackSlots(this, this._internals);
    const $ = s => root.querySelector(s);
    this._els = { tools: $('.tools'), search: $('.tools .field'), find: $('.tools input'), menu: $('.columns'), drop: $('.drop'), nothing: $('.nothing'), foot: $('.foot'), count: $('.foot .count'), more: $('.more'), pages: $('.pages'), chosen: $('.chosen'), panel: $('.panel') };
    this._scroller = $('.scroller');
    this._none = $('slot[name=empty]');
    this._note = $('.note');
    this._live = liveRegion(root);
    this._look = new CSSStyleSheet();
    root.adoptedStyleSheets = [...root.adoptedStyleSheets, this._look];
    this._first = new WeakMap();                    // the order the rows came in
    this._spans = new WeakMap();                    // cells over several columns: over how many
    this._placed = new WeakMap();                   // which order a row's cells stand in
    this._away = new WeakSet();                     // rows hidden here, not by you
    this._details = new WeakMap();                  // a row of yours → the one it opens
    this._widths = [];                              // what it takes with 0, 1, 2… columns hidden
    this._hidden = [];
    this._off = new Set();                          // columns someone hid
    this._sized = new Map();                        // column → px, once someone changed one
    this._filters = new Map();                      // column → filter
    this._chosen = new Map();                       // key → row
    this._opened = new Set();                       // keys
    this._sorted = null;
    this._shown = [];
    this._id = uid('table');
    this._scroller.addEventListener('scroll', () => this._edges(), { passive: true });
    this._note.lastElementChild.addEventListener('click', () => { this._all = !this._all; this._fit(true); });
    this._listen();
    this._watch = new MutationObserver(records => { if (records.some(r => r.target !== this || [...r.addedNodes, ...r.removedNodes].some(n => n.localName === 'table'))) this._soon(true); });
    this._size = new ResizeObserver(() => { this._resizing ||= requestAnimationFrame(() => { this._resizing = 0; if (this.isConnected) this._fit(); }); });
    this._near = new IntersectionObserver(seen => { if (seen.some(s => s.isIntersecting)) this._further(); }, { rootMargin: '200px' });
  }

  _listen() {
    const { find, menu, nothing, more, pages, chosen, panel } = this._els, [back, , next] = pages.children;
    this.addEventListener('click', e => {
      const b = e.target.closest?.('.forgo-sort, .forgo-filter, .forgo-open');
      if (!b || b.closest('forgo-table') !== this) return;
      if (b.matches('.forgo-sort')) this._press(b.parentElement); else if (b.matches('.forgo-filter')) this._ask(b); else this._toggle(this._recordOf(b.closest('tr')), undefined, true);
    });
    this.addEventListener('keydown', e => this._widthKey(e));
    this.addEventListener('pointerdown', e => this._drag(e));
    find.addEventListener('input', () => { this._typed = true; this.query = find.value; this._told_('filter-change'); });
    find.addEventListener('change', stop);
    menu.addEventListener('click', () => this._columnMenu());
    nothing.lastElementChild.addEventListener('click', () => { if (this._failed) { this._asked = null; this._soon(false); } else this._clearFilters(); });
    back.addEventListener('click', () => this._turn(-1));
    next.addEventListener('click', () => this._turn(1));
    more.addEventListener('click', () => this._further());
    chosen.lastElementChild.addEventListener('click', () => { this._chosen.clear(); this._chose(); });
    this._floating = new FloatingController(menu, panel, { topLayer: true, placement: 'bottom-start', join: false, gap: 'var(--forgo-popup-gap, 4px)', onHide: () => this._closePanel() });
    this._dismiss = new DismissController({ isInside: t => panel.contains(t) || t === this._asking || this._asking?.contains(t) || (t === this && this.shadowRoot.activeElement && panel.contains(this.shadowRoot.activeElement)), onDismiss: () => this._closePanel() });
    onFocusLeave(panel, () => setTimeout(() => { if (!focusIsWithin(panel)) this._closePanel(); }));      // its content may only have been redrawn
    /* past its last control the focus goes on from the button that opened it */
    panel.addEventListener('keydown', e => {
      if (e.key !== 'Tab') return;
      const all = tabbables(panel), at = all.indexOf(this.shadowRoot.activeElement);
      if (at < 0 || at === (e.shiftKey ? 0 : all.length - 1)) this._closePanel();
    });
    panel.addEventListener('change', stop);
  }

  connectedCallback() {
    this._undress = dressTable(this);
    this._size.observe(this);
    this._near.observe(this._scroller.lastElementChild);
    this._sync();
    document.fonts?.ready.then(() => { if (this.isConnected) this._fit(true); });
  }
  disconnectedCallback() {
    this._closePanel();
    this._undress();
    this._watch.disconnect();
    this._size.disconnect();
    this._near.disconnect();
    this._request?.abort();
    clearTimeout(this._later);
  }
  attributeChangedCallback(name, was, now) { if (this.isConnected && was !== now) this._soon(!/^(query|page|page-size|paging)$/.test(name)); }

  get table() { return this.querySelector(':scope > table'); }
  get loading() { return this.hasAttribute('loading'); }
  set loading(v) { this.toggleAttribute('loading', !!v); }
  get columns() { return this._columns ?? null; }
  set columns(v) { this._columns = Array.isArray(v) ? v.map(c => (typeof c === 'string' ? { key: c, label: c } : c)) : null; this._cells = null; this._soon(true); }
  get rows() { return this._rows ?? null; }
  set rows(v) { this._rows = Array.isArray(v) ? v : null; this._soon(true); }
  get source() { return this._source ?? null; }
  set source(fn) { this._source = typeof fn === 'function' ? fn : null; if (this._source) this._rows ??= []; this._soon(true); }
  get detail() { return this._detail ?? null; }
  set detail(fn) { this._detail = typeof fn === 'function' ? fn : null; this._soon(true); }
  get filter() { return this._mine ?? null; }
  set filter(fn) { this._mine = typeof fn === 'function' ? fn : null; this._start(); this._soon(false); }
  get query() { return this.getAttribute('query') ?? ''; }
  set query(v) { this._start(); if (v) this.setAttribute('query', v); else this.removeAttribute('query'); }
  get page() { return Math.max(1, Math.round(Number(this.getAttribute('page'))) || 1); }
  set page(v) { this.setAttribute('page', String(Math.max(1, Math.round(Number(v)) || 1))); }
  get sort() { return this._sorted && { ...this._sorted, key: this._columns?.[this._sorted.column]?.key ?? null }; }
  set sort(v) {
    const column = v ? v.column ?? this._columns?.findIndex(c => c.key === v.key) ?? -1 : -1;
    this._sorted = column >= 0 && v.direction !== 'none' ? { column, direction: v.direction === 'descending' ? 'descending' : 'ascending' } : null;
    this._told = true;
    this._start();
    this._soon(true);
  }
  get filters() { return Object.fromEntries([...this._filters].map(([i, f]) => [this._columns?.[i]?.key ?? i, f])); }
  set filters(v) {
    this._filters = new Map(Object.entries(v ?? {}).map(([k, f]) => [this._columns ? this._columns.findIndex(c => c.key === k) : Number(k), f]).filter(([i, f]) => i >= 0 && f));
    this._start();
    this._soon(true);
  }
  get selected() { return [...this._chosen.values()]; }
  set selected(v) {
    const known = new Map(this._records().map(r => [this._key(r), r]));
    this._chosen = new Map([...(v ?? [])].map(r => { const key = known.has(r) ? r : this._key(r); return [key, known.get(key) ?? r]; }).filter(([key]) => key != null && (known.has(key) || this._source)));
    this._chose(false);
  }
  toggleRow(row, force) { this._toggle(row, force); }
  refresh() { this._cells = null; this._drawn_ = null; this._asked = null; this._sync(); }

  /* `all`: what's in the table may have changed; else only which rows show */
  _soon(all) {
    this._whole ||= all;
    if (this._due) return;
    this._due = true;
    queueMicrotask(() => { this._due = false; if (!this.isConnected) return; if (this._whole) this._sync(); else this._work(true); });
  }
  _start() { if (this.page !== 1) this.page = 1; this._upto = 0; }

  /* everything that follows from what's in the table; what it changes itself isn't news to it */
  _sync() {
    this._whole = false;
    this._watch.disconnect();
    if (this._columns) this._head();
    const table = this.table;
    if (table) {
      const head = this._plain(table.tHead?.rows[table.tHead.rows.length - 1]);
      if (this._order?.length !== head.length) this._order = head.map((_, i) => i);
      this._recall(head);
      this._arrange();
      this._vals = new Map();
      this._hay = new WeakMap();
      this._kinds = this._types();
      if (!this._told) { const i = this._heads().findIndex(th => /^(a|de)scending$/.test(th.getAttribute('aria-sort'))); if (i >= 0) this._sorted = { column: i, direction: this._heads()[i].getAttribute('aria-sort') }; }
      this._told = true;
      this._headings(this._heads());
      this._totals(table);
      for (const key of [...this._chosen.keys()]) if (!this._source && !this._keys().has(key)) this._chosen.delete(key);
    }
    const { tools, search, find, menu } = this._els, has = a => this.hasAttribute(a);
    search.hidden = !has('searchable');
    menu.hidden = !(has('column-menu') || has('reorderable'));
    tools.hidden = search.hidden && menu.hidden && !this.querySelector(':scope > [slot="toolbar"]');
    this._none.textContent = this.getAttribute('empty-text') ?? 'Nothing here yet.';
    if (this.shadowRoot.activeElement !== find) find.value = this.query;
    this._work(false);
    this._watch.observe(this, { childList: true, subtree: true, characterData: true });
  }

  /* ── rows and cells ── */
  _plain(tr) { return tr ? [...tr.cells].filter(c => !c.classList.contains('forgo-lead')) : []; }
  /* a row's cells by column, wherever they stand now */
  _row(tr) {
    const cells = this._plain(tr);
    const stands = this._placed.get(tr);
    if (!stands || cells.length !== stands.length || stands.every((c, i) => c === i)) return cells;
    const out = [];
    stands.forEach((c, at) => { out[c] = cells[at]; });
    return out;
  }
  _heads() { const rows = this.table?.tHead?.rows; return rows?.length ? this._row(rows[rows.length - 1]) : []; }
  _bodies() { return [...(this.table?.tBodies ?? [])].filter(b => !b.classList.contains('forgo-wait')); }
  /* where column i stands, counting from 1 as :nth-child does */
  _at(i) { return this._order.indexOf(i) + 1 + (this._lead ? 1 : 0); }

  /* what can be searched, sorted and chosen: rows from code, or the <tr>s of yours */
  _records() {
    if (this._rows && this._columns) return this._rows;
    return this._bodies().flatMap(b => [...b.rows]).filter(tr => !tr.classList.contains('forgo-detail') && (!tr.hidden || this._away.has(tr)));
  }
  _key(r) { if (r instanceof Node) return r; const k = r?.[this.getAttribute('row-key') || 'id']; return k ?? (this._rows?.includes(r) ? `#${this._rows.indexOf(r)}` : r); }
  _keys() { return new Set(this._records().map(r => this._key(r))); }
  _recordOf(tr) { return this._rows && this._columns ? this._shown.find(r => this._made?.get(this._key(r)) === tr) : tr; }
  _trOf(r) { return r instanceof Node ? r : this._made?.get(this._key(r)); }

  /* a cell in front if rows can be chosen or opened, and every row's cells in the order of the columns */
  _arrange() {
    const table = this.table, markup = !(this._rows && this._columns);
    if (markup) for (const d of table.querySelectorAll(':scope > tbody > tr.forgo-detail')) { let of = d.previousElementSibling; while (of?.classList.contains('forgo-detail')) of = of.previousElementSibling; if (of && !this._details.has(of)) { this._details.set(of, d); this._first.set(d, 0); } }
    this._opens = !!this._detail || (markup && !!table.querySelector(':scope > tbody > tr.forgo-detail'));
    this._lead = this.hasAttribute('selectable') || this._opens;
    for (const tr of table.rows) this._line(tr);
  }
  _line(tr) {
    if (tr.classList.contains('forgo-detail')) return;
    if (tr.parentNode?.classList.contains('forgo-wait')) return;
    let lead = tr.querySelector(':scope > .forgo-lead');
    if (this._lead && !lead) tr.prepend(lead = make('td', 'forgo-lead')); else if (!this._lead) lead?.remove();
    const cells = this._plain(tr), was = this._placed.get(tr);
    if (cells.length !== this._order.length) return;
    if ((was ?? this._order.map((_, i) => i)).some((c, at) => c !== this._order[at])) { const by = this._row(tr); tr.append(...this._order.map(c => by[c])); }
    this._placed.set(tr, this._order);
  }

  /* ── what the columns hold ── */
  _types() {
    const given = (this.getAttribute('column-types') ?? '').trim().split(/\s+/), locale = this._locale = this.closest('[lang]')?.lang || undefined, all = this._records(), code = !!(this._rows && this._columns);
    const some = code ? all.slice(0, 200) : all.filter(tr => this._plain(tr).length === this._order.length).slice(0, 200).map(tr => this._row(tr));
    return this._heads().slice(0, COLUMNS).map((th, i) => {
      const col = this._columns?.[i], said = /^(text|number|date|none)$/.test(given[i]) ? given[i] : col?.type;
      if (code) { const has = some.map(r => r[col.key]).filter(v => v != null); return { type: said ?? (has.length && has.every(v => typeof v === 'number') ? 'number' : has.length && has.every(v => v instanceof Date) ? 'date' : 'text'), align: col.align }; }
      if (said === 'none') return { type: 'none' };
      const cells = some.map(r => r[i]), found = readColumn(cells.map(c => (c ? words(c) : '')), { type: said, locale });
      return { type: found.type, decimal: found.decimal, shown: found.type === 'number' && cells.some(c => c && own(c, 'data[value]')) };
    });
  }
  /* a column's values, for sorting and from–to */
  _column(i) {
    let known = this._vals.get(i);
    if (known) return known;
    const kind = this._kinds[i]?.type ?? 'text', key = this._columns?.[i]?.key, code = !!(this._rows && this._columns);
    if (code) known = { type: kind === 'none' ? 'text' : kind, of: r => { const v = r[key]; return kind === 'text' && v != null ? String(v) : v; } };
    else {
      const all = this._records(), { type, values } = readColumn(all.map(tr => { const c = this._row(tr)[i]; return c ? words(c) : ''; }), { type: kind === 'none' ? 'text' : kind, locale: this._locale }), by = new Map(all.map((tr, k) => [tr, values[k]]));
      known = { type, of: tr => by.get(tr) };
    }
    this._vals.set(i, known);
    return known;
  }
  _says(r, i) { if (r instanceof Node) return tidyText(this._row(r)[i]?.textContent ?? ''); const c = this._columns[i]; return c.cell ? String(r[c.key] ?? '') : this._format(c, r[c.key], r); }
  _text(r) { let t = this._hay.get(r); if (t === undefined) this._hay.set(r, t = foldText(r instanceof Node ? this._plain(r).map(c => c.textContent).join(' ') : this._columns.map((_, i) => this._says(r, i)).join(' '))); return t; }

  /* ── which rows show: searched, filtered, sorted, and then this page of them ── */
  _work(alone) {
    if (!this.table || !this._kinds) { this._fit(true); return; }
    if (alone) this._watch.disconnect();
    if (this._source) this._request_(); else this._display(this._records());
    if (alone) this._watch.observe(this, { childList: true, subtree: true, characterData: true });
  }

  _display(all) {
    let list = all;
    /* the order they came in: as they stand, until sorting has moved them; from then on, new ones are last */
    if (all[0] instanceof Node) { if (!this._moved) { this._count = 0; for (const r of all) this._first.delete(r); } for (const r of all) this._came(r); this._moved = !!this._sorted && !this._elsewhere; }
    if (!this._source) {
      const query = this.query, mine = this._mine;
      if (query) list = list.filter(r => hasWords(this._text(r), query));
      for (const [i, f] of this._filters) { const col = f.values || f.contains ? null : this._column(i); list = list.filter(r => passes(col?.of(r), f.values || f.contains ? this._says(r, i) : '', f)); }
      if (mine) list = list.filter(r => mine(r));
      if (this._sorted && !this._elsewhere && this._kinds[this._sorted.column]) {
        const col = this._column(this._sorted.column), by = compareValues(col.type, { locale: this._locale, descending: this._sorted.direction === 'descending' });
        const came = new Map(list.map((r, i) => [r, i]));
        if (all[0] instanceof Node) for (const r of list) came.set(r, this._came(r));
        list = [...list].sort((a, b) => by(col.of(a), col.of(b)) || came.get(a) - came.get(b));
      } else if (all[0] instanceof Node && !this._elsewhere) list = [...list].sort((a, b) => this._came(a) - this._came(b));
    }
    this._list = list;
    const size = this._pageSize(), total = this._source ? this._total : list.length;
    let from = 0, rows = list;
    if (size && !this._source) {
      if (this._scrolls()) { this._upto = Math.max(size, this._upto || 0); rows = list.slice(0, this._upto); } else { from = (Math.min(this.page, Math.max(1, Math.ceil(total / size))) - 1) * size; rows = list.slice(from, from + size); }
    } else if (size && !this._scrolls()) from = (this.page - 1) * size;
    this._place(rows);
    this._boxes();
    this._footer(from, rows.length, total, all.length);
    this._decimals();
    this._spread();
    const busy = this.loading || !!this._waiting, any = rows.length > 0;
    this._stand(busy && !any);
    setState(this._internals, 'busy', busy);
    setState(this._internals, 'empty', !any && !busy);
    if (busy) this.table.setAttribute('aria-busy', 'true'); else this.table.removeAttribute('aria-busy');
    /* nothing left is something else than nothing there */
    const { nothing } = this._els, narrowed = this._narrowed() && (this._source || all.length > 0), instead = !any && (narrowed || this._failed);
    nothing.hidden = !instead;
    this._none.hidden = !!instead;
    nothing.firstElementChild.textContent = this._failed ? 'The rows didn’t arrive.' : 'Nothing found.';
    nothing.querySelector('span').textContent = this._failed ? 'Try again' : 'Show everything';
    this._fit(true);
  }
  _came(tr) { let n = this._first.get(tr); if (n === undefined) this._first.set(tr, n = this._count = (this._count ?? 0) + 1); return n; }
  _pageSize() { const n = Math.round(Number(this.getAttribute('page-size'))); return n > 0 ? n : this._source ? 25 : 0; }
  _scrolls() { return this.getAttribute('paging') === 'scroll'; }
  _narrowed() { return !!this.query || this._filters.size > 0 || !!this._mine; }

  /* put them in the page: rows from code are made here and only the ones that show; yours are moved, or hidden */
  _place(rows) {
    const bodies = this._bodies(), focus = this.table.contains(document.activeElement) ? document.activeElement : null, before = this._shown;
    this._shown = rows;
    if (this._rows && this._columns) {
      const body = bodies[0] ?? this.table.createTBody(), next = [], made = this._made ??= new Map(), live = new Set();
      for (const r of rows) {
        const key = this._key(r), open = this._opened.has(key);
        let tr = made.get(key);
        if (!tr) made.set(key, tr = document.createElement('tr'));
        live.add(key);
        this._fill(tr, r);
        next.push(tr);
        if (open) { const d = this._detailRow(r, key); if (d) next.push(d); }
      }
      for (const [key] of made) if (!live.has(key)) { made.delete(key); this._drawn_?.delete(key); }
      const now = [...body.rows];
      if (next.length !== now.length || next.some((r, i) => r !== now[i])) body.replaceChildren(...next);
    } else {
      const on = new Set(rows), place = new Map(rows.map((r, i) => [r, i]));
      for (const body of bodies) {
        const all = [...body.rows].filter(tr => !tr.classList.contains('forgo-detail')), sorted = this._sorted && !this._elsewhere, rank = tr => (sorted ? place.get(tr) ?? rows.length + this._came(tr) : this._came(tr));      // not sorted, nothing moves
        for (const tr of all) {
          const hide = !on.has(tr);
          if (hide && !tr.hidden) { tr.hidden = true; this._away.add(tr); } else if (!hide && this._away.has(tr)) { tr.hidden = false; this._away.delete(tr); }
          const d = this._details.get(tr);
          if (d) d.hidden = hide || !this._opened.has(tr);
        }
        const next = (this._elsewhere ? all : all.sort((a, b) => rank(a) - rank(b))).flatMap(tr => [tr, ...(this._details.has(tr) ? [this._details.get(tr)] : [])]), now = [...body.rows];
        if (next.some((r, i) => r !== now[i])) body.append(...next);
      }
    }
    /* moved, it lost the focus; gone, the focus goes to the row that took its place */
    if (focus && document.activeElement !== focus) {
      const row = focus.closest('tr');
      if (focus.isConnected && focus.checkVisibility()) focus.focus({ preventScroll: true });
      else { const i = Math.max(0, before.findIndex(r => this._trOf(r) === row)), tr = this._trOf(rows[Math.min(i, rows.length - 1)]); (tr?.querySelector('input, button, a[href]') ?? this.table.querySelector('.forgo-sort') ?? this._els.find).focus({ preventScroll: true }); }
    }
    for (const d of this.table.querySelectorAll(':scope > tbody > .forgo-detail')) { const td = d.cells[0], over = Math.max(1, this._order.length - this._hidden.length + (this._lead ? 1 : 0)); if (d.cells.length === 1 && td.colSpan !== over) td.colSpan = over; }
  }

  _fill(tr, r) {
    const cols = this._columns;
    if (this._plain(tr).length !== cols.length) { tr.replaceChildren(...cols.map(() => document.createElement('td'))); this._placed.set(tr, this._order); }
    this._line(tr);
    this._cells ??= new WeakMap();
    const cells = this._row(tr);
    cols.forEach((c, j) => {
      const td = cells[j], v = r[c.key], was = this._cells.get(td);
      /* a function's node is made again only for another row or another value */
      if (was && was.row === r && was.value === v && !(v instanceof Object && !(v instanceof Date))) return;
      const what = c.cell ? c.cell(r) : this._format(c, v, r);
      this._cells.set(td, { row: r, value: v });
      if (what instanceof Node) td.replaceChildren(what); else if (td.textContent !== String(what ?? '') || td.firstElementChild) td.textContent = what ?? '';      // text is never markup
    });
  }

  _format(c, value, r) {
    if (value == null) return '';
    if (typeof c.format === 'function') return String(c.format(value, r));
    const locale = this._locale, how = (this._formats ??= new Map());
    if (typeof value === 'number' || value instanceof Date) {
      const kind = value instanceof Date ? 'DateTimeFormat' : 'NumberFormat', key = `${kind} ${locale} ${JSON.stringify(c.format ?? null)}`;
      if (!how.has(key)) how.set(key, new Intl[kind](locale, c.format ?? (value instanceof Date ? { dateStyle: 'medium' } : {})));
      return how.get(key).format(value);
    }
    return String(value);
  }

  /* ── from code: headings and totals ── */
  _head() {
    let table = this.table;
    if (!table) { table = document.createElement('table'); this.append(table); }
    const cols = this._columns, thead = table.tHead ?? table.createTHead(), line = thead.rows[thead.rows.length - 1] ?? thead.insertRow();
    if (!table.tBodies.length) table.createTBody();
    if (this._order?.length !== cols.length) { this._order = cols.map((_, i) => i); this._placed.delete(line); }
    while (this._plain(line).length > cols.length) this._plain(line).at(-1).remove();
    while (this._plain(line).length < cols.length) line.append(document.createElement('th'));
    this._row(line).forEach((th, i) => {
      const c = cols[i], label = c.label ?? c.key ?? '';
      if (labelOf(th) !== label) { const into = th.querySelector(':scope > .forgo-sort') ?? th; for (const n of [...into.childNodes]) if (!n.matches?.(OURS)) n.remove(); into.prepend(document.createTextNode(label)); }
      th.style.width = this._sized.size ? '' : cssLength(c.width) || '';
    });
  }
  _totals(table) {
    const cols = this._columns;
    if (!cols?.some(c => c.total != null)) { if (this._foot) { this._foot.remove(); this._foot = null; } return; }
    const foot = this._foot ??= table.tFoot ?? table.createTFoot(), tr = foot.rows[0] ?? foot.insertRow(), rows = this._rows ?? [];
    if (this._plain(tr).length !== cols.length) { tr.replaceChildren(...cols.map((_, i) => document.createElement(i ? 'td' : 'th'))); this._placed.delete(tr); }
    this._line(tr);
    this._row(tr).forEach((td, i) => {
      const c = cols[i], values = rows.map(r => r[c.key]).filter(v => typeof v === 'number'), sum = values.reduce((a, b) => a + b, 0);
      const all = { sum: () => sum, average: () => (values.length ? sum / values.length : null), count: () => rows.length }[c.total];
      const what = typeof c.total === 'function' ? c.total(rows) : all ? all() : c.total ?? (i ? '' : 'Total'), text = typeof what === 'number' ? (c.total === 'count' ? String(what) : this._format(c, what, null)) : String(what ?? '');
      if (td.localName === 'th') td.setAttribute('scope', 'row');
      if (td.textContent !== text) td.textContent = text;
    });
  }

  /* ── headings ── */
  _sorts(th, i) { return this.hasAttribute('sortable') && this._kinds[i] && this._kinds[i].type !== 'none' && this._columns?.[i]?.sortable !== false && labelOf(th) !== '' && th.colSpan === 1; }
  _filterKind(i) {
    const said = this._columns?.[i]?.filter, type = this._kinds[i]?.type;
    if (!this.hasAttribute('filterable') || said === false || !type || type === 'none') return null;
    if (said === 'values' || said === 'contains') return said;
    if (type === 'number' || type === 'date') return type;
    if (this._columns?.[i]?.options) return 'values';
    if (this._source) return 'contains';
    const seen = new Set();
    for (const r of this._records()) { seen.add(this._says(r, i)); if (seen.size > 50) return 'contains'; }
    return 'values';
  }
  _headings(head) {
    this._handles?.forEach(h => h.destroy());
    this._handles = [];
    head.forEach((th, i) => {
      if (!th.hasAttribute('scope')) th.setAttribute('scope', 'col');
      const theirs = [...th.querySelectorAll('*')].some(n => !n.matches(OURS) && (n.matches(INTERACTIVE) || n.localName.includes('-'))), label = labelOf(th), end = (this._columns?.[i]?.align ?? (this._kinds[i]?.type === 'number' ? 'end' : '')) === 'end';
      let sort = th.querySelector(':scope > .forgo-sort'), filter = th.querySelector(':scope > .forgo-filter'), size = th.querySelector(':scope > .forgo-size');
      const loose = () => [...th.childNodes].filter(n => !n.matches?.(OURS));
      if (this._sorts(th, i) && !theirs) {
        if (!sort) { sort = make('button', 'forgo-sort', { type: 'button' }); sort.setAttribute('aria-description', 'Sorts the table'); sort.append(...loose()); th.prepend(sort); } else if (loose().some(n => n.textContent.trim())) sort.replaceChildren(...loose());      // its text was set anew
      } else if (sort) { sort.replaceWith(...sort.childNodes); sort = null; }
      const kind = theirs ? null : this._filterKind(i), on = this._filters.has(i);
      if (kind) {
        filter ??= make('button', 'forgo-filter', { type: 'button' });
        filter.classList.toggle('forgo-on', on);
        filter.setAttribute('aria-label', `Filter ${label}${on ? ', on' : ''}`);
        filter.setAttribute('aria-haspopup', 'dialog');
        if (filter !== this._asking) filter.setAttribute('aria-expanded', 'false');
        if (end ? th.firstElementChild !== filter : filter.parentNode !== th || filter.previousSibling === null) { if (end) th.prepend(filter); else th.append(filter); }
      } else filter?.remove();
      if (this.hasAttribute('resizable')) {
        size ??= th.appendChild(make('span', 'forgo-size'));
        this._handles.push(resizeHandle(size, { get: () => this._sized.get(i) ?? th.offsetWidth, set: v => this._resize(i, v), min: () => 40, max: () => 2000, step: () => 8, label: `Width of ${label}`, toggle: () => this._natural(i), dragging: on => { size.classList.toggle('forgo-on', on); if (!on) this._keep(); } }));
        this._handles.at(-1).sync();
        if (sort || filter) size.tabIndex = -1;                 // from its button, with Shift and the arrows: one stop, not two
      } else size?.remove();
      if (kind || this.hasAttribute('resizable')) { th.setAttribute('aria-label', label); th._forgoLabel = true; } else if (th._forgoLabel) { th.removeAttribute('aria-label'); delete th._forgoLabel; }
      const at = this._sorted?.column === i ? this._sorted.direction : null;
      if (at) th.setAttribute('aria-sort', at); else th.removeAttribute('aria-sort');
    });
  }

  /* up, down, and then as they came */
  _press(th) {
    if (this._dragged) return;
    const column = this._heads().indexOf(th), was = this._sorted?.column === column ? this._sorted.direction : null;
    if (column < 0) return;
    const direction = was === null ? 'ascending' : was === 'ascending' ? 'descending' : 'none', label = labelOf(th);
    const go = this.dispatchEvent(new CustomEvent('sort', { cancelable: true, detail: { column, key: this._columns?.[column]?.key ?? null, label, direction } }));
    this._sorted = direction === 'none' ? null : { column, direction };
    this._elsewhere = !go;
    this._start();
    this._sync();
    this._keep();
    announce(this._live, direction === 'none' ? 'Not sorted' : `Sorted by ${label}, ${direction}`, { clearAfter: 2000 });
  }

  /* ── from a source ── */
  _request_() {
    const size = this._pageSize(), scroll = this._scrolls(), page = scroll ? 1 : this.page;
    const asks = JSON.stringify([page, size, this._sorted, this.query, [...this._filters], scroll]);
    if (asks === this._asked && this._answered === this._source) { this._display(this._rows); return; }
    this._asked = asks;
    this._failed = false;
    this._answered = this._source;
    clearTimeout(this._later);
    this._waiting = true;
    this._display(this._rows);
    if (this._typed) this._later = setTimeout(() => this._get(page, false), 250); else this._get(page, false);
    this._typed = false;
  }
  async _get(page, add) {
    this._request?.abort();
    const { signal } = this._request = new AbortController(), pageSize = this._pageSize();
    this._waiting = true;
    this._failed = false;
    try {
      const got = await this._source({ page, pageSize, sort: this.sort, query: this.query, filters: this.filters, signal }), rows = Array.isArray(got) ? got : got?.rows ?? [];
      if (signal.aborted) return;                       // something newer was asked
      this._rows = add ? [...this._rows, ...rows] : rows;
      this._total = Array.isArray(got) || got?.total == null ? null : Number(got.total);
      this._last = page;
      this._full = rows.length >= pageSize;
    } catch (error) {
      if (signal.aborted) return;
      this._failed = true;
      if (!add) { this._rows = []; this._total = 0; }
      console.warn('forgo-table: the source failed', error);
    }
    this._waiting = false;
    if (this.isConnected) this._sync();
  }

  /* ── pages ── */
  _footer(from, n, total, all) {
    const { foot, count, more, pages } = this._els, size = this._pageSize(), scroll = this._scrolls(), known = total != null, narrowed = this._narrowed() && !this._source && total !== all;
    foot.hidden = !(size || narrowed) || (!n && !this._waiting);
    count.textContent = !n ? '' : scroll || !size ? (known && n < total ? `${n.toLocaleString()} of ${plural(total, 'row')}` : plural(n, 'row')) + (narrowed ? ` (${all.toLocaleString()} in all)` : '') : `${(from + 1).toLocaleString()}–${(from + n).toLocaleString()}${known ? ` of ${plural(total, 'row')}` : ''}${narrowed ? ` (${all.toLocaleString()} in all)` : ''}`;
    const left = scroll && size && (this._source ? (known ? n < total : this._full) : n < total);
    more.hidden = !left;
    pages.hidden = scroll || !size;
    const [back, at, next] = pages.children, last = known ? Math.max(1, Math.ceil(total / size)) : null, page = last ? Math.min(this.page, last) : this.page;
    at.textContent = last ? `Page ${page} of ${last}` : `Page ${page}`;
    for (const [b, off] of [[back, page <= 1], [next, last ? page >= last : !this._full]]) if (off) b.setAttribute('aria-disabled', 'true'); else b.removeAttribute('aria-disabled');
    this._pages = last;
  }
  _turn(by) {
    const button = this._els.pages.children[by < 0 ? 0 : 2], page = Math.min(this.page, this._pages ?? Infinity) + by;
    if (button.getAttribute('aria-disabled') === 'true') return;
    this.page = page;
    this._scroller.scrollTop = 0;
    this.dispatchEvent(new CustomEvent('page-change', { detail: { page } }));
    announce(this._live, `Page ${page}`, { clearAfter: 2000 });
  }
  _further() {
    if (!this._scrolls() || this._waiting || this._els.more.hidden) return;
    if (this._source) { this._waiting = true; setState(this._internals, 'busy', true); this._get((this._last ?? 1) + 1, true); } else { this._upto = (this._upto || this._pageSize()) + this._pageSize(); this._soon(false); }
    /* still in sight? Then there's room for more */
    requestAnimationFrame(() => { const end = this._scroller.lastElementChild; this._near.unobserve(end); if (this.isConnected) this._near.observe(end); });
  }

  /* ── choosing and opening ── */
  _boxes() {
    if (!this._lead) { this._els.chosen.hidden = true; return; }
    const many = this.getAttribute('selectable') !== 'one', can = this.hasAttribute('selectable'), table = this.table;
    const box = (lead, name, checked, change) => {
      let input = lead.querySelector(':scope > input');
      if (!can) { input?.remove(); return null; }
      if (!input || input.type !== (many ? 'checkbox' : 'radio')) { input?.remove(); input = make('input', '', { type: many ? 'checkbox' : 'radio', name: many ? '' : this._id }); input.addEventListener('change', stop); input.addEventListener('click', e => { this._shift = e.shiftKey; }); lead.append(input); }
      input.oninput = change;
      input.checked = checked;
      input.setAttribute('aria-label', name);
      return input;
    };
    const top = table.tHead?.rows[table.tHead.rows.length - 1]?.querySelector(':scope > .forgo-lead');
    if (top) {
      if (many) { const n = this._list.filter(r => this._chosen.has(this._key(r))).length, all = box(top, 'Choose all rows', n > 0 && n === this._list.length, () => { const on = all.checked; for (const r of this._list) if (on) this._chosen.set(this._key(r), r); else this._chosen.delete(this._key(r)); this._chose(); }); if (all) all.indeterminate = n > 0 && n < this._list.length; } else top.querySelector('input')?.remove();
    }
    for (const r of this._shown) {
      const tr = this._trOf(r), lead = tr?.querySelector(':scope > .forgo-lead'), key = this._key(r);
      if (!lead) continue;
      const name = tidyText(tr.querySelector(':scope > th')?.textContent || this._plain(tr)[0]?.textContent || 'row');
      const input = box(lead, `Choose ${name}`, this._chosen.has(key), () => this._pick(r, input.checked));
      let open = lead.querySelector(':scope > .forgo-open');
      const has = r instanceof Node ? this._details.has(r) : this._opens && this._detail(r) != null;
      if (!has) { open?.remove(); continue; }
      if (!open) lead.prepend(open = make('button', 'forgo-open', { type: 'button' }));
      open.setAttribute('aria-expanded', String(this._opened.has(key)));
      open.setAttribute('aria-label', `More about ${name}`);
    }
    const { chosen } = this._els, n = this._chosen.size;
    if (!n && !chosen.hidden && focusIsWithin(chosen)) (top?.querySelector('input') ?? table.querySelector('.forgo-lead > input'))?.focus({ preventScroll: true });
    chosen.hidden = !n || !can || !(many || this.querySelector(':scope > [slot="selection"]'));
    chosen.firstElementChild.textContent = `${n.toLocaleString()} chosen`;
    requestAnimationFrame(() => { const w = top?.offsetWidth; if (w && w !== this._leadWidth) { this._leadWidth = w; this._draw(); } });
  }
  _pick(r, on) {
    const key = this._key(r), from = this._shown.indexOf(this._last_), to = this._shown.indexOf(r);
    if (this.getAttribute('selectable') === 'one') { this._chosen.clear(); this._chosen.set(key, r); } else for (const x of this._shift && from >= 0 ? this._shown.slice(Math.min(from, to), Math.max(from, to) + 1) : [r]) if (on) this._chosen.set(this._key(x), x); else this._chosen.delete(this._key(x));
    this._last_ = r;
    this._chose();
  }
  _chose(tell = true) {
    if (this.table && this._kinds) { this._watch.disconnect(); this._boxes(); this._watch.observe(this, { childList: true, subtree: true, characterData: true }); }
    if (!tell) return;
    announce(this._live, `${this._chosen.size} chosen`, { clearAfter: 1500 });
    this.dispatchEvent(new CustomEvent('selection-change', { detail: { selected: this.selected } }));
  }
  _toggle(r, force, tell) {
    if (r == null) return;
    const key = this._key(r), open = force ?? !this._opened.has(key);
    if (open === this._opened.has(key)) return;
    if (open) this._opened.add(key); else this._opened.delete(key);
    this._work(true);
    if (tell) this.dispatchEvent(new CustomEvent('row-toggle', { detail: { row: r, open } }));
  }
  _detailRow(r, key) {
    const made = this._drawn_ ??= new Map(), was = made.get(key);
    if (was?.row === r) return was.tr;
    const what = this._detail?.(r);
    if (what == null) return null;
    const tr = make('tr', 'forgo-detail'), td = tr.insertCell();
    td.append(what);
    made.set(key, { row: r, tr });
    return tr;
  }

  /* ── searching and filtering ── */
  _told_(type) { this.dispatchEvent(new CustomEvent(type, { detail: { query: this.query, filters: this.filters } })); }
  _clearFilters() { this._filters.clear(); this._els.find.value = ''; this.query = ''; this._mine = null; this._start(); this._soon(true); this._told_('filter-change'); (this._els.search.hidden ? this.table.querySelector('.forgo-filter, .forgo-sort') : this._els.find)?.focus(); }
  _openPanel(by, label, fill) {
    const { panel } = this._els, again = this._asking === by && this._floating.isOpen;
    this._closePanel();
    if (again) return;
    this._asking = by;
    panel.setAttribute('aria-label', label);
    fill(panel);
    this._floating.anchor = by;
    this._floating.open();
    this._dismiss.enable();
    by.setAttribute('aria-expanded', 'true');
    tabbables(panel)[0]?.focus();
  }
  _closePanel() {
    if (!this._floating.isOpen) return;
    this._floating.close();
    this._dismiss.disable();
    this._asking?.setAttribute('aria-expanded', 'false');
    this._asking = null;
  }
  _ask(button) {
    const th = button.parentElement, i = this._heads().indexOf(th), kind = this._filterKind(i), label = labelOf(th);
    if (!kind) return;
    let options = this._columns?.[i]?.options?.map(o => ({ value: String(o) }));
    if (kind === 'values' && !options) {
      const count = new Map();
      for (const r of this._records()) { const v = this._says(r, i); count.set(v, (count.get(v) ?? 0) + 1); }
      options = [...count].sort((a, b) => compareValues('text', { locale: this._locale })(a[0] || null, b[0] || null)).map(([value, n]) => ({ value, count: n }));
    }
    this._openPanel(button, `Filter ${label}`, box => filterContent(box, { kind, options, filter: this._filters.get(i), onChange: f => {
      if (f) this._filters.set(i, f); else this._filters.delete(i);
      button.classList.toggle('forgo-on', !!f);
      button.setAttribute('aria-label', `Filter ${label}${f ? ', on' : ''}`);
      this._typed = kind !== 'values';
      this._start();
      this._work(true);
      this._told_('filter-change');
    } }));
  }

  /* ── arranging the columns ── */
  _columnMenu() {
    const fill = box => columnContent(box, {
      columns: this._order.map(i => ({ i, label: labelOf(this._heads()[i]), shown: !this._off.has(i) })), movable: this.hasAttribute('reorderable'),
      onShow: (i, on) => { if (on) this._off.delete(i); else this._off.add(i); this._fit(true); this._keep(); const at = `[data-column="${i}"] input`; fill(box); box.querySelector(at)?.focus(); },
      onMove: (i, by) => { this._move(i, this._order.indexOf(i) + by); fill(box); const b = box.querySelector(`[data-column="${i}"] .${by < 0 ? 'up' : 'down'}`); b?.focus(); announce(this._live, `${labelOf(this._heads()[i])}, column ${this._order.indexOf(i) + 1} of ${this._order.length}`); },
      onReset: () => { this._order = this._order.map((_, i) => i); this._off.clear(); this._sized.clear(); this._sync(); this._keep(); fill(box); tabbables(box)[0]?.focus(); },
    });
    this._openPanel(this._els.menu, 'Columns', fill);
  }
  _move(i, to) {
    const rest = this._order.filter(c => c !== i);
    rest.splice(Math.max(0, to), 0, i);
    if (rest.join() === this._order.join()) return;
    const focus = this.contains(document.activeElement) ? document.activeElement : null;
    this._order = rest;
    this._sync();
    if (focus && document.activeElement !== focus) focus.focus({ preventScroll: true });
    this._keep();
  }
  /* a heading dragged past the middle of another changes places with it */
  _drag(e) {
    const th = e.target.closest?.('th');
    if (!this.hasAttribute('reorderable') || !th || e.button !== 0 || e.pointerType === 'touch' || th.parentElement?.parentElement !== this.table?.tHead || e.target.closest('.forgo-filter, .forgo-size')) return;
    const heads = this._heads(), i = heads.indexOf(th), { drop } = this._els, rtl = isRtl(this), x0 = e.clientX;
    let to = null;
    if (i < 0) return;
    startDrag(e, {
      surface: this._scroller,
      onMove: ({ x }) => {
        if (to === null && Math.abs(x - x0) < 6) return;
        th.classList.add('forgo-moving');
        const seen = this._order.filter(c => !this._hidden.includes(c)), before = seen.findIndex(c => { const r = heads[c].getBoundingClientRect(), mid = (r.left + r.right) / 2; return rtl ? x > mid : x < mid; });
        const edgeOf = before < 0 ? heads[seen.at(-1)] : heads[seen[before]], r = edgeOf.getBoundingClientRect(), f = drop.parentElement.getBoundingClientRect(), line = (before < 0) === rtl ? r.left : r.right;
        to = before < 0 ? this._order.length : this._order.indexOf(seen[before]);
        drop.hidden = false;
        drop.style.left = `${line - f.left}px`;
      },
      onEnd: ({ cancelled }) => {
        drop.hidden = true;
        th.classList.remove('forgo-moving');
        if (to === null) return;
        this._dragged = true;                                  // the click that follows isn't one on the heading
        setTimeout(() => { this._dragged = false; });
        if (!cancelled) this._move(i, to > this._order.indexOf(i) ? to - 1 : to);
      },
    });
  }
  _resize(i, width) {
    if (!this._sized.size) { this._heads().forEach((th, c) => { if (!this._hidden.includes(c)) this._sized.set(c, th.offsetWidth); }); this._leadWidth = this.table.querySelector('.forgo-lead')?.offsetWidth; for (const th of this._heads()) th.style.width = ''; }
    this._sized.set(i, Math.round(width));
    this._draw();
    this._fit(true);
    this._handles?.forEach(h => { const stop_ = [...this.table.querySelectorAll('.forgo-size')].map(s => [s, s.tabIndex]); h.sync(); for (const [s, t] of stop_) s.tabIndex = t; });
  }
  /* back to the width its content asks for */
  _natural(i) {
    if (!this._sized.size) return;
    const all = new Map(this._sized);
    this._sized.clear();
    this._draw();
    const w = this._heads()[i].offsetWidth;
    this._sized = all;
    this._resize(i, w);
    this._keep();
  }
  _widthKey(e) {
    const th = e.target.closest?.('th');
    if (!e.shiftKey || !/^Arrow(Left|Right)$/.test(e.key) || !this.hasAttribute('resizable') || !th || !e.target.matches('.forgo-sort, .forgo-filter')) return;
    const i = this._heads().indexOf(th);
    if (i < 0) return;
    e.preventDefault();
    this._resize(i, Math.min(2000, Math.max(40, (this._sized.get(i) ?? th.offsetWidth) + ((e.key === 'ArrowRight') !== isRtl(this) ? 16 : -16))));
    this._keep();
  }
  /* what someone arranged, by the columns' names, so it survives columns you add later */
  _names(head = this._heads()) { return head.map((th, i) => this._columns?.[i]?.key ?? labelOf(th)); }
  _keep() {
    const name = this.getAttribute('remember');
    if (!name || !this.table) return;
    const names = this._names(), by = i => names[i];
    try { localStorage.setItem(`forgo-table:${name}`, JSON.stringify({ order: this._order.map(by), off: [...this._off].map(by), widths: [...this._sized].map(([i, w]) => [by(i), w]), sort: this._sorted && { column: by(this._sorted.column), direction: this._sorted.direction } })); } catch { /* private window, or full */ }
  }
  _recall(head) {
    const name = this.getAttribute('remember');
    if (!name || !head.length || this._recalled === name) return;
    this._recalled = name;
    let kept = null;
    try { kept = JSON.parse(localStorage.getItem(`forgo-table:${name}`)); } catch { /* not ours */ }
    if (!kept || typeof kept !== 'object') return;
    const names = this._names(head), at = n => names.indexOf(n), list = v => (Array.isArray(v) ? v : []);
    const order = list(kept.order).map(at).filter(i => i >= 0);
    names.forEach((_, i) => { if (!order.includes(i)) order.push(i); });
    if (new Set(order).size === names.length) this._order = order;
    this._off = new Set(list(kept.off).map(at).filter(i => i >= 0));
    if (this._off.size >= names.length) this._off.clear();
    this._sized = new Map(list(kept.widths).map(([n, w]) => [at(n), Number(w)]).filter(([i, w]) => i >= 0 && w > 0));
    if (kept.sort && at(kept.sort.column) >= 0) { this._sorted = { column: at(kept.sort.column), direction: kept.sort.direction === 'descending' ? 'descending' : 'ascending' }; this._told = true; }
  }

  /* ── looks that depend on the columns ── */
  _draw() {
    const heads = this._heads(), kinds = this._kinds ?? [], sized = this._sized.size > 0, out = [`--_lead: ${this._leadWidth ?? 40}px`];
    let sum = this._lead ? this._leadWidth ?? 40 : 0;
    kinds.forEach((k, i) => {
      const n = this._at(i), side = k.align ?? (k.type === 'number' ? 'end' : null);
      out.push(`--_h${n}: ${JSON.stringify(labelOf(heads[i])).replace(/</g, '\\3c ')}`);
      if (side && side !== 'start') out.push(`--_a${n}: ${side}`, `--_j${n}: ${side === 'end' ? 'flex-start' : 'center'}`, ...(side === 'end' ? [`--_f${n}: row-reverse`] : []));
      if (k.type === 'number' || k.type === 'date') out.push(`--_n${n}: tabular-nums`, `--_w${n}: nowrap`);
      if (this._hidden.includes(i)) out.push(`--_d${n}: none`); else if (sized) { const w = this._sized.get(i) ?? 120; sum += w; out.push(`--_s${n}: ${w}px`); }
    });
    if (sized) out.push(`--_sum: ${sum}px`);
    setState(this._internals, 'sized', sized);
    const text = `:host { ${out.join('; ')} }`;
    if (text !== this._drawn) this._look.replaceSync(this._drawn = text);
  }

  /* numbers that only differ in how many decimals they show: room for the ones they lack */
  _decimals() {
    const rows = this._shown.map(r => this._trOf(r)).filter(tr => tr && this._plain(tr).length === this._order.length).map(tr => this._row(tr));
    if (rows.length > 1000) return;
    this._kinds.forEach((k, i) => {
      const cells = rows.map(r => r[i]), lack = k.type === 'number' && !k.shown ? missingDecimals(cells.map(c => c.textContent), k.decimal ?? '.') : null;
      if (!lack && !k.padded) return;
      k.padded = !!lack;
      const wide = new Map();             // in the cell's own font, digits as wide as each other: only the page can say
      cells.forEach((c, j) => {
        const text = lack?.[j];
        if (!text) { c.style.removeProperty('--_lack'); return; }
        if (!wide.has(text)) {
          const probe = make('span', '', { textContent: text, style: 'position: absolute; visibility: hidden' });
          c.append(probe);
          wide.set(text, probe.getBoundingClientRect().width);
          probe.remove();
        }
        c.style.setProperty('--_lack', `${wide.get(text).toFixed(2)}px`);
      });
    });
  }

  /* while there's nothing yet: rows that stand for what's coming, in the table's own columns */
  _stand(want) {
    const table = this.table, now = table.querySelector(':scope > tbody.forgo-wait'), n = Math.max(1, this._order.length + (this._lead ? 1 : 0));
    if (!want) { now?.remove(); return; }
    if (now?.rows[0]?.cells.length === n) return;
    now?.remove();
    const body = make('tbody', 'forgo-wait'), rows = Math.min(10, this._pageSize() || 5);
    body.setAttribute('aria-hidden', 'true');
    for (let r = 0; r < rows; r++) { const tr = body.insertRow(); for (let c = 0; c < n; c++) tr.insertCell().append(make('i', '', { style: `--_long: ${40 + ((r * 7 + c * 13) % 5) * 11}%` })); }
    table.append(body);
  }

  /* ── room ── */
  _fit(again) {
    const table = this.table, box = this._scroller, room = this.clientWidth, how = this.getAttribute('narrow');
    if (!table || !room || !this._order) return;
    if (again) this._widths = [];
    const count = this._order.length, off = this._order.filter(i => this._off.has(i)), left = this._order.filter(i => !this._off.has(i));
    const asked = (this.getAttribute('hide-first') ?? '').split(/[\s,]+/).map(n => Number(n) - 1).filter(i => i >= 0 && i < count && left.includes(i) && i !== left[0]);
    const go = [...new Set([...asked, ...left.slice(1).reverse()])];
    const adapts = how === 'cards' || how === 'hide';
    /* what it needs with the first k gone; measured once, until something in it changes */
    const needs = k => (this._widths[k] ??= (this._show([...off, ...go.slice(0, k)]), setState(this._internals, 'cards', false), box.classList.remove('fits'), box.scrollWidth > box.clientWidth + 1 ? box.scrollWidth : Math.min(box.clientWidth, this._least(table))));
    const inner = () => box.clientWidth || room;
    let gone = 0, cards = false;
    const tight = adapts && needs(0) > inner() + 1;
    if (tight) {
      if (how === 'cards') cards = true;
      else if (!this._all) while (gone < go.length && needs(gone) > inner() + 1) gone++;
    }
    this._show([...off, ...go.slice(0, gone)]);
    this._role(cards);
    setState(this._internals, 'cards', cards);
    this._note.hidden = !(how === 'hide' && tight);
    this._note.firstElementChild.textContent = gone ? `${plural(gone, 'column')} hidden` : '';
    this._note.lastElementChild.firstElementChild.textContent = this._all ? 'Show fewer columns' : 'Show all';
    box.classList.remove('fits');
    const across = !cards && box.scrollWidth > box.clientWidth + 1, down = !cards && box.scrollHeight > box.clientHeight + 1;
    box.classList.toggle('fits', !across && !down);
    setState(this._internals, 'scrolls', across);
    /* what scrolls has to be reachable by keyboard, and to have a name */
    if (across || down) { box.tabIndex = 0; box.setAttribute('role', 'region'); box.setAttribute('aria-label', this.getAttribute('aria-label') || table.caption?.textContent.trim() || 'Table'); } else for (const a of ['tabindex', 'role', 'aria-label']) box.removeAttribute(a);
    this._edges();
  }
  /* the least width its columns can do with */
  _least(table) { const was = table.style.width; table.style.width = '0'; const w = table.offsetWidth; table.style.width = was; return w; }

  _show(hidden) {
    const same = hidden.length === this._hidden.length && hidden.every((h, i) => h === this._hidden[i]);
    this._hidden = hidden;
    this._draw();
    if (!same) this._spread();
  }
  /* rows with a cell over several columns: their cells aren't in their column's place, so each is told
     which it is in, and what's over several covers fewer while some are hidden */
  _spread() {
    const { _hidden: hidden, _order: order } = this;
    for (const tr of this.table.rows) {
      if (tr.parentNode.localName === 'thead') continue;
      const cells = this._plain(tr);
      if (!cells.some(c => c.colSpan > 1 || this._spans.has(c))) continue;
      if (tr.classList.contains('forgo-detail') && cells.length === 1) { cells[0].colSpan = Math.max(1, order.length - hidden.length + (this._lead ? 1 : 0)); continue; }
      let at = 0;
      for (const c of cells) {
        const over = this._spans.get(c) ?? c.colSpan, left = Array.from({ length: over }, (_, k) => order[at + k]).filter(i => !hidden.includes(i)).length, n = at + 1 + (this._lead ? 1 : 0);
        if (over > 1) this._spans.set(c, over);
        c.colSpan = Math.max(1, left);
        c.style.display = left ? 'table-cell' : 'none';
        if (over === 1) { c.style.textAlign = `var(--_a${n}, start)`; c.style.fontVariantNumeric = `var(--_n${n}, normal)`; }
        at += over;
      }
    }
  }

  /* as cards its parts are blocks, which some screen readers no longer take for a table: they say they are */
  _role(cards) {
    if (!cards && !this._roles) return;
    this._roles = cards;
    const set = (el, role) => { if (cards) { if (!el.hasAttribute('role')) { el.setAttribute('role', role); el._forgoRole = true; } } else if (el._forgoRole) { el.removeAttribute('role'); delete el._forgoRole; } };
    const table = this.table;
    set(table, 'table');
    for (const part of [table.tHead, ...table.tBodies, table.tFoot]) if (part) set(part, 'rowgroup');
    for (const tr of table.rows) { set(tr, 'row'); for (const c of tr.cells) set(c, c.localName === 'td' ? 'cell' : c.closest('thead') ? 'columnheader' : 'rowheader'); }
  }

  _edges() {
    const box = this._scroller, at = Math.abs(box.scrollLeft), across = !box.classList.contains('fits');
    setState(this._internals, 'scrolled', across && at > 1);
    setState(this._internals, 'more', across && at < box.scrollWidth - box.clientWidth - 1);
  }
}

customElements.define('forgo-table', ForgoTable);
