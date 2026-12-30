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
 * Or give it rows from code, and it makes the same table. <forgo-column> says what each column holds
 * and accepts; `table.columns` is the same from code. With neither, the first row's fields are the columns.
 *   <forgo-table id="orders">
 *     <forgo-column key="id" label="Order"></forgo-column>
 *     <forgo-column key="total" type="currency" currency="EUR" total="sum"></forgo-column>
 *   </forgo-table>
 *   orders.rows = [{ id: 1042, total: 21 }];
 * From code a column can also have `cell` (a function of the row that gives text or a node), `validate` (value and row → what's
 * wrong, or nothing), `format` and `total` as functions, and `field`. Rows keep their place in the page as long as their id
 * does (row-key). Thousands of them are no trouble: past a thousand, only the ones in view are in the page.
 *
 * Working with rows: `selectable` puts a box before each, and what you put in slot="selection" shows
 * while some are chosen. `searchable` and `filterable` give a search field and a filter on each
 * heading; or set `query`, `filters` or `filter` (a function of the row) from controls of your own.
 * `page-size` shows a page at a time, `resizable`, `reorderable` and `column-menu` let people
 * arrange the columns, and `remember` keeps that in their browser. A row can open: give `detail`, a
 * function of the row, or follow a <tr> of yours with one of class="forgo-detail". `group-by` puts rows under a
 * heading for each value of a column, with the columns' totals for each.
 *
 * For more rows than you'd send at once, a source gets what's asked for, one page at a time:
 *   table.source = async ({ page, pageSize, sort, query, filters, signal }) => ({ rows, total });
 *
 * With `cells`, arrow keys go from cell to cell; what's chosen copies to a spreadsheet and back.
 * `edit="cell"` edits in place, each cell saved as you leave it. `edit="row"` opens a whole row, saved
 * or cancelled together. Rows from code are changed in place; give `save` a function and a failure
 * puts the old value back. The fields are whichever were introduced for each kind of value (shared/fields.js): this
 * library's with `import 'forgo-ui'` or 'forgo-ui/fields.js', else the browser's own.
 *
 * @tag forgo-table
 * @attr {boolean} sortable - Its headings sort. A column that shouldn't has no-sort. Start sorted with aria-sort="ascending" on a heading.
 * @attr {'header'|'column'|'both'} sticky - What stays while the rest scrolls: the headings (and totals), the first column, or both. Alone it means header.
 * @attr {'scroll'|'hide'|'cards'} [narrow=scroll] - Without room for every column: scroll sideways, hide some and say so (those with hide-first, then from the last), or make each row a card.
 * @attr {'ghost'|'outline'|'soft'} [variant=ghost] - ghost: only lines. outline: a frame. soft: a quiet color.
 * @attr {'rows'|'grid'|'none'} [lines=rows] - Lines between the rows, around every cell, or none.
 * @attr {boolean} striped - Every other row in a quiet color.
 * @attr {boolean} hover - The row under the pointer lights up.
 * @attr {'sm'|'md'|'lg'} [size=md] - How much room each row has, and the size of its text.
 * @attr {boolean} loading - Rows are on their way: it says so, and shows stand-ins while there are none.
 * @attr {string} [empty-text=Nothing here yet.] - What it says without rows (or use the empty slot).
 * @attr {string} [row-key=id] - The field that tells rows from code apart.
 * @attr {'many'|'one'} selectable - Rows can be chosen: any number, or one. Alone it means many.
 * @attr {boolean} searchable - A search field above it. This and the fields of filters and cells are the browser's own, unless the page has ours: `import 'forgo-ui'`, or src/fields.js beside table.js.
 * @attr {string} query - What's searched for: rows with every word of it somewhere.
 * @attr {boolean} filterable - A filter on each heading, as the column's type or its `filter` says: a list of values, from and to, or a word in it.
 * @attr {number} page-size - Rows shown at a time.
 * @attr {number} [page=1] - The page shown.
 * @attr {'pages'|'scroll'} [paging=pages] - Buttons to go from page to page, or more as you scroll.
 * @attr {boolean} resizable - Columns can be made wider and narrower: drag, or Shift with ← and → on a heading.
 * @attr {boolean} one-line - Text in cells stays on one line. Where a column is made narrower than its text it ends in “…”, with all of it in a tooltip.
 * @attr {boolean} no-tooltip - No tooltip when text is cut off.
 * @attr {boolean} reorderable - Columns can be moved: drag a heading, or use the menu of columns.
 * @attr {boolean} column-menu - A menu above it, to hide columns and bring them back.
 * @attr {string} remember - A name to keep widths, order, hidden columns and sorting under, in the browser.
 * @attr {string} group-by - The key of the column to group rows from code by.
 * @attr {boolean} cells - Arrow keys go from cell to cell, and cells can be copied. For working in a table, not for reading one.
 * @attr {'cell'|'row'} edit - Values can be changed: cell by cell, or a row at a time.
 * @prop {object[]|null} columns - The columns, from code: the same names as <forgo-column> has ({ key, type, min, invalidMessage… }).
 * @prop {object[]|null} rows - The rows, when the table comes from code.
 * @prop {object|null} sort - How it's sorted: { column, key, direction }, or null. Settable: { key: 'total', direction: 'descending' } or { column: 2, … } (from 0).
 * @prop {boolean} loading - Rows are on their way.
 * @prop {Function|null} source - ({ page, pageSize, sort, query, filters, signal }) → { rows, total } or rows, or a promise of them. It then searches, filters and sorts.
 * @prop {string} query - What's searched for.
 * @prop {number} page - The page shown, from 1.
 * @prop {object} filters - The headings' filters, by key, or by number from 0: { total: { from: 10 }, who: { values: ['Ada'] }, note: { contains: 'x' } }. For a column with options, `values` are theirs, not their labels.
 * @prop {Function|null} filter - A filter of your own: gets a row (or a <tr>), says whether it shows.
 * @prop {Function|null} save - Gets { row, changes, old } after a change, may give a promise. If it fails, the change is undone.
 * @prop {Array} selected - The chosen rows (your <tr>s, or rows from code). Settable, with rows or their keys.
 * @prop {Function|null} detail - What a row from code shows when it opens: gets the row, gives text or a node, or null for nothing to open.
 * @prop {HTMLTableElement|null} table - The table in it. Read-only.
 * @method refresh() - Look again, after changing a row from code in place; ask the source again.
 * @method toggleRow(row, force?) - Open or close a row that has more to show.
 * @method add(row?) - Fill in a new row, with these values to start from.
 * @method undo() - Take back the last change in cells.
 * @method redo() - Do it again.
 * @method toCSV(options?) - The rows as CSV, as they're found and sorted now: { separator, selected, raw }.
 * @method download(name?) - The same as a file.
 * @event cell-change - A value was changed (cancelable; detail { row, column, key, value, old }). Prevent it to change it yourself.
 * @event row-change - A row was saved (cancelable; detail { row, changes, old }).
 * @event row-add - A new row was filled in (cancelable; detail { row }). It joins the others unless you prevent that.
 * @command --add - Fill in a new row.
 * @command --download - Save the rows as a CSV file.
 * @event selection-change - Rows were chosen or let go (detail { selected }).
 * @event filter-change - Someone searched or filtered (detail { query, filters }).
 * @event page-change - Another page (detail { page }).
 * @event row-toggle - A row opened or closed (detail { row, open }).
 * @event sort - A heading was pressed (cancelable; detail { column, key, label, direction }). Prevent it to sort elsewhere: the heading still shows it.
 * @slot - Your <table>, and its <forgo-column>s.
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
 * @cssstate grid - Cells can be moved through (cells, or edit="cell").
 * @cssstate sized - Someone changed a column's width.
 * @cssstate slot-toolbar - There's something in the toolbar.
 * @cssstate cards - Each row is a card.
 * @cssstate empty - There are no rows.
 */
import { ForgoBase, css } from '../base.js';
import { renderIcon } from '../icon/registry.js';
import { announce, liveRegion } from '../../shared/announce.js';
import { acceptCommands } from '../../shared/commands.js';
import { compareValues, decimalsIn, foldText, hasWords, lacks, readColumn, tidyText } from '../../shared/cell-values.js';
import { cssLength } from '../../shared/css-length.js';
import { cutTextTooltips } from '../../shared/cut-text.js';
import { isRtl } from '../../shared/dir.js';
import { DismissController } from '../../shared/dismiss-controller.js';
import { fieldFor, loadFields } from '../../shared/fields.js';
import { FloatingController } from '../../shared/floating-controller.js';
import { buttonStyles, edge, fieldStyles, iconButtonStyles, panel, popup } from '../../shared/kinds.js';
import { focusColor, focusInside, popupShadow } from '../../shared/look.js';
import { writeDelimited } from '../../shared/delimited.js';
import { matchRange } from '../../shared/option-query.js';
import { startDrag } from '../../shared/pointer-drag.js';
import { popupStyles } from '../../shared/popup.js';
import { resizeHandle } from '../../shared/resize-handle.js';
import { panelPad, space } from '../../shared/shape.js';
import { trackSlots } from '../../shared/slots.js';
import { setState } from '../../shared/states.js';
import { tabbables, wrapTab } from '../../shared/tabbables.js';
import { focusIsWithin, onFocusLeave } from '../../shared/trigger.js';
import { uid } from '../../shared/ids.js';
import './column.js';
import { Column } from './definition.js';
import { columnContent, filterContent } from './panels.js';
import { day, defineType, typeNames, typeOf } from './types.js';
import { RowWindow } from './window.js';
import { COLUMNS, SHADE, checkStyles, dressTable } from './sheet.js';

const RADIUS = 'var(--forgo-table-radius, var(--forgo-radius-panel, 4px))', FG = 'var(--forgo-fg, light-dark(#18181b, #fafafa))', MUTED = 'var(--forgo-fg-muted, light-dark(#66666f, #8a8a94))';
const styles = css`
  :host { --_lack: 0px; display: flex; flex-direction: column; min-width: 0; max-width: 100%; --_text: var(--_size-text); --_x: ${space(12)}; --_y: ${space(9)}; }
  :host([size="sm"]) { --_x: ${space(10)}; --_y: ${space(5)}; }
  :host([size="lg"]) { --_x: ${space(16)}; --_y: ${space(14)}; }
  :host([hidden]) { display: none; }
  [hidden] { display: none !important; }
  .tools { display: flex; flex-wrap: wrap; align-items: center; gap: ${space(8)}; padding-block-end: ${space(12)}; }
  .tools > :is(.field, .ours) { flex: 1 1 180px; max-width: 320px; }
  .tools > .columns { margin-inline-start: auto; }
  .tools slot { display: contents; }
  ${fieldStyles('.field', { height: 'var(--forgo-control-h, 32px)' })}
  .panel .field { flex: 1; }
  input[type="search"]::-webkit-search-cancel-button { display: none; }
  .frame { position: relative; display: flex; flex-direction: column; min-height: 0; min-width: 0; isolation: isolate; }
  :host([variant="outline"]) { --_bg: ${panel.page}; }
  :host([variant="soft"]) { --_bg: ${panel.surface}; }
  :host([variant="outline"]) .frame { border: 0 solid var(--forgo-table-border, ${panel.border}); ${edge(panel)} }
  :host(:is([variant="outline"], [variant="soft"])) .frame { border-radius: ${RADIUS}; overflow: clip; }
  .frame { background: var(--forgo-table-bg, var(--_bg, transparent)); }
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
  .note, .foot { display: flex; flex-wrap: wrap; align-items: center; gap: ${space(6)} ${space(10)}; padding-block-start: ${space(10)}; font-size: var(--forgo-font-size-xs, max(0.8125rem, 13px)); color: ${MUTED}; font-variant-numeric: tabular-nums; }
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
    padding: ${panelPad(space(8))} ${panelPad(space(12))}; font-size: var(--forgo-font-size-sm, max(0.875rem, 14px)); color: ${FG};
    background: ${popup.bg}; backdrop-filter: ${popup.backdrop}; border: 0 solid ${popup.border}; ${edge(popup)} border-radius: ${popup.radius}; box-shadow: ${popupShadow};
  }
  .chosen > span { margin-inline-end: ${space(8)}; font-weight: var(--forgo-weight-medium, 500); }
  .panel {
    display: none; min-width: 200px; max-width: min(320px, 100vw - 16px); max-height: min(420px, 70vh); overflow: auto; padding: ${panelPad(space(10))}; font-size: var(--forgo-font-size-sm, max(0.875rem, 14px)); color: ${FG};
    background: ${popup.bg}; backdrop-filter: ${popup.backdrop}; border: 0 solid ${popup.border}; ${edge(popup)} border-radius: ${popup.radius}; box-shadow: ${popupShadow};
  }
  .panel.open { display: flex; flex-direction: column; gap: ${space(10)}; }
  .choices { display: flex; flex-direction: column; gap: ${space(2)}; min-height: 0; overflow: auto; }
  .choice { display: flex; align-items: center; gap: ${space(8)}; min-height: var(--forgo-control-h-sm, 28px); padding-inline: ${space(4)}; cursor: pointer; }
  .choice > span, .grow > span { min-width: 0; overflow-wrap: anywhere; }
  .choice .count { margin-inline-start: auto; color: ${MUTED}; font-size: var(--forgo-font-size-xs, max(0.8125rem, 13px)); font-variant-numeric: tabular-nums; }
  .grow { flex: 1; display: flex; align-items: center; gap: ${space(8)}; min-width: 0; cursor: pointer; }
  .end { display: flex; align-items: center; gap: ${space(8)}; }
  .end > span { min-width: 2.6em; color: ${MUTED}; }
  .panel > .btn { align-self: flex-start; }
  ${checkStyles('.panel input[type="checkbox"]')}
  @media print { :host([hidden]) { display: none; } .scroller { overflow: visible !important; } .note, .more-that-way, .tools, .foot, .chosen { display: none !important; } }
`;
const tables = new Set();
const FOUND = window.Highlight ? new Highlight() : null;
const PLAIN = 1000;           // up to so many rows are all in the page: find in page, printing and copying work as anywhere
/* a heading for the rows under it */
class Group { constructor(value, rows, open) { Object.assign(this, { value, rows, open }); } }
const OURS = '.forgo-sort, .forgo-name, .forgo-filter, .forgo-size';
const WIDEST = 2000;
const INTERACTIVE = 'a[href], button, input, select, textarea, label, [tabindex], [role="button"], [role="checkbox"]';
const own = (cell, sel) => (cell.children.length === 1 && cell.firstElementChild.matches(sel) ? cell.firstElementChild : cell.querySelector(`:scope > ${sel}`));
const words = cell => { const data = own(cell, 'data[value]'), time = own(cell, 'time[datetime]'); return data ? data.value : time ? time.dateTime : cell.textContent; };
const labelOf = th => tidyText((th.querySelector(':scope > .forgo-sort') ?? th).textContent);
const make = (tag, className, props) => Object.assign(document.createElement(tag), { className }, props);
const stop = e => e.stopPropagation();
const plural = (n, one) => `${n.toLocaleString()} ${one}${n === 1 ? '' : 's'}`;

export class ForgoTable extends ForgoBase {
  static observedAttributes = ['sortable', 'sticky', 'narrow', 'loading', 'size', 'variant', 'lines', 'striped', 'hover', 'empty-text', 'row-key', 'selectable', 'searchable', 'filterable', 'resizable', 'reorderable', 'column-menu',
    'query', 'page', 'page-size', 'paging', 'group-by', 'cells', 'edit'];

  /** A type of column of your own, for every table: see types.js, where ours are made the same way. */
  static defineType(name, definition) { defineType(name, definition); for (const t of tables) t.redefine(); }
  /** Every type there is: [{ name, about, filter, field, align }]. */
  static get types() { return typeNames().map(name => { const { about, filter, field, align } = typeOf(name); return { name, about, filter, field, align }; }); }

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
    cutTextTooltips(this);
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
    this._shut = new Set();                         // values of groups that are folded
    this._from = new WeakMap();                     // <tr> → its row or group
    this._auto = new Map();                         // column → px, while only the rows in view are there to measure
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
      const b = e.target.closest?.('.forgo-sort, .forgo-filter, .forgo-open, .forgo-fold');
      if (!b || b.closest('forgo-table') !== this) return;
      if (b.matches('.forgo-sort')) this._press(b.parentElement); else if (b.matches('.forgo-filter')) this._ask(b); else if (b.matches('.forgo-fold')) this._fold(this._from.get(b.closest('tr'))); else this._toggle(this._recordOf(b.closest('tr')), undefined, true);
    });
    this.addEventListener('keydown', e => this._headKey(e));
    this.addEventListener('pointerdown', e => this._drag(e));
    this._stopFind = stop;
    this._hearFind(find);
    acceptCommands(this, { '--add': () => this.add(), '--download': () => this.download() });
    menu.addEventListener('click', () => this._columnMenu());
    nothing.lastElementChild.addEventListener('click', () => { if (this._failed) { this._asked = null; this._soon(false); } else this._clearFilters(); });
    back.addEventListener('click', () => this._turn(-1));
    next.addEventListener('click', () => this._turn(1));
    more.addEventListener('click', () => this._further());
    chosen.lastElementChild.addEventListener('click', () => { this._chosen.clear(); this._chose(); });
    this._floating = new FloatingController(menu, panel, { topLayer: true, placement: 'bottom-start', join: false, gap: 'var(--forgo-popup-gap, 4px)', onHide: () => this._closePanel() });
    this._dismiss = new DismissController({ isInside: t => panel.contains(t) || t === this._asking || this._asking?.contains(t) || (t === this && this.shadowRoot.activeElement && panel.contains(this.shadowRoot.activeElement)), onDismiss: () => this._closePanel() });
    onFocusLeave(panel, () => setTimeout(() => { if (!focusIsWithin(panel)) this._closePanel(); }));      // its content may only have been redrawn
    /* a dialog: Tab goes round in it, Escape and Enter are done with it (what it does shows at once). A button's Enter is its own */
    panel.addEventListener('keydown', e => {
      if (wrapTab(e, panel) || e.key !== 'Enter' || e.isComposing) return;
      const at = e.composedPath()[0];
      if (!at.matches('[role="checkbox"]') && (e.defaultPrevented || at.closest('button, a[href], textarea'))) return;
      e.preventDefault();
      this._closePanel();
    });
    panel.addEventListener('change', stop);
  }

  connectedCallback() {
    tables.add(this);
    this._undress = dressTable(this);
    this._size.observe(this);
    this._near.observe(this._scroller.lastElementChild);
    this._sync();
    document.fonts?.ready.then(() => { if (this.isConnected) this._fit(true); });
  }
  disconnectedCallback() {
    tables.delete(this);
    this._closePanel();
    this._undress();
    this._watch.disconnect();
    this._size.disconnect();
    this._near.disconnect();
    this._request?.abort();
    clearTimeout(this._later);
    this._window?.stop();
    this._window = null;
    this._grid?.stop();
    this._grid = null;
    for (const range of this._lit ?? []) FOUND.delete(range);
    this._lit = null;
  }
  attributeChangedCallback(name, was, now) { if (this.isConnected && was !== now) this._soon(!/^(query|page|page-size|paging)$/.test(name)); }

  get table() { return this.querySelector(':scope > table'); }
  get loading() { return this.hasAttribute('loading'); }
  set loading(v) { this.toggleAttribute('loading', !!v); }
  get columns() { return this._columns ?? this._given(); }
  /* the columns as they're described: from code, by <forgo-column>s, or by the first row */
  _given() {
    if (this._columns) return this._columns;
    const own = [...this.children].filter(n => n.localName === 'forgo-column');
    if (own.length) return own.map(n => n.describe?.() ?? {});
    return this._rows?.length && !this.table?.tHead?.rows.length || this._guessed && this._rows ? (this._guessed = true, Object.keys(this._rows[0] ?? {}).map(key => ({ key }))) : null;
  }
  /* a <forgo-column> changed, or a type */
  redefine() { this._cells = null; this._auto.clear(); if (this.isConnected) this._soon(true); }
  /* the column a key, a label or a number means */
  _which(name) { const all = this._given() ?? [], i = all.findIndex(c => c.key === name); return i >= 0 ? i : (this._cols ?? []).findIndex(c => c.label === name) >= 0 ? this._cols.findIndex(c => c.label === name) : /^\d+$/.test(name) ? Number(name) : -1; }
  set columns(v) { this._columns = Array.isArray(v) ? v.map(c => (typeof c === 'string' ? { key: c } : c)) : null; this._cells = null; this._soon(true); }
  get rows() { return this._rows ?? null; }
  /* the first time at once, so the table is there on the next line of your code */
  set rows(v) { this._rows = Array.isArray(v) ? v : null; if (this.isConnected && !this.table && this._given()) this._sync(); else this._soon(true); }
  get source() { return this._source ?? null; }
  set source(fn) { this._source = typeof fn === 'function' ? fn : null; if (this._source) this._rows ??= []; this._soon(true); }
  get detail() { return this._detail ?? null; }
  set detail(fn) { this._detail = typeof fn === 'function' ? fn : null; this._soon(true); }
  get save() { return this._save ?? null; }
  set save(fn) { this._save = typeof fn === 'function' ? fn : null; }
  get filter() { return this._mine ?? null; }
  set filter(fn) { this._mine = typeof fn === 'function' ? fn : null; this._start(); this._soon(false); }
  get query() { return this.getAttribute('query') ?? ''; }
  set query(v) { this._start(); if (v) this.setAttribute('query', v); else this.removeAttribute('query'); }
  get page() { return Math.max(1, Math.round(Number(this.getAttribute('page'))) || 1); }
  set page(v) { this.setAttribute('page', String(Math.max(1, Math.round(Number(v)) || 1))); }
  get sort() { return this._sorted && { ...this._sorted, key: this._cols?.[this._sorted.column]?.key ?? null }; }
  set sort(v) {
    const column = v ? v.column ?? this._which(v.key) : -1;
    this._sorted = column >= 0 && v.direction !== 'none' ? { column, direction: v.direction === 'descending' ? 'descending' : 'ascending' } : null;
    this._told = true;
    this._start();
    this._soon(true);
  }
  get filters() { return Object.fromEntries([...this._filters].map(([i, f]) => [this._cols?.[i]?.key ?? i, f])); }
  set filters(v) {
    this._filters = new Map(Object.entries(v ?? {}).map(([k, f]) => [this._which(k), f]).filter(([i, f]) => i >= 0 && f));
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
  refresh() { this._cells = null; this._padded = null; this._drawn_ = null; this._asked = null; this._sync(); }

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
    const given = this._given();
    this._locale = this.closest('[lang]')?.lang || undefined;
    this._code = !!(this._rows && given);
    if (this._code) { this._cols = given.map(c => new Column(c, { locale: this._locale })); this._head(); }
    const table = this.table;
    if (table) {
      const head = this._plain(table.tHead?.rows[table.tHead.rows.length - 1]);
      if (this._order?.length !== head.length) this._order = head.map((_, i) => i);
      this._recall(head);
      this._arrange();
      this._vals = new Map();
      this._hay = new WeakMap();
      if (!this._code) this._cols = this._described(given ?? []);
      this._settle();
      if (!this._told) { const i = this._heads().findIndex(th => /^(a|de)scending$/.test(th.getAttribute('aria-sort'))); if (i >= 0) this._sorted = { column: i, direction: this._heads()[i].getAttribute('aria-sort') }; }
      this._told = true;
      this._headings(this._heads());
      this._totals(table);
      if (this._chosen.size && !this._source) { const keys = this._keys(); for (const key of [...this._chosen.keys()]) if (!keys.has(key)) this._chosen.delete(key); }
    }
    const { tools, search, find, menu } = this._els, has = a => this.hasAttribute(a);
    search.hidden = !has('searchable');
    menu.hidden = !(has('column-menu') || has('reorderable'));
    tools.hidden = search.hidden && menu.hidden && !this.querySelector(':scope > [slot="toolbar"]');
    this._none.textContent = this.getAttribute('empty-text') ?? 'Nothing here yet.';
    if (this.shadowRoot.activeElement !== find) find.value = this.query;
    if (has('searchable')) this._ourSearch();
    this._work(false);
    this._look_out();
    this._cellwise();
    this._fetch();
    this._warm();
  }
  /* searching a hundred thousand rows needs the text of each: worked out while nothing else happens, so the first letter is as quick as the next */
  _warm() {
    const rows = this._rows, idle = window.requestIdleCallback ?? (fn => setTimeout(() => fn({ timeRemaining: () => 8 }), 50));
    if (!this.hasAttribute('searchable') || this._source || !this._code || !(rows?.length > 3000)) return;
    let i = 0;
    const hay = this._hay, on = left => { while (i < rows.length && left.timeRemaining() > 2) for (const end = Math.min(rows.length, i + 100); i < end; i++) this._text(rows[i]); if (i < rows.length && this._hay === hay && this._rows === rows && this.isConnected) idle(on); };
    idle(on);
  }
  /* what was searched for, lit up where it stands: the browser paints it, your cells stay as they are */
  _found() {
    if (!window.Highlight || !CSS.highlights) return;
    for (const range of this._lit ?? []) FOUND.delete(range);
    this._lit = [];
    const query = this.query.split(/\s+/).filter(Boolean);
    if (!query.length || this._source && !this._shown.length) return;
    CSS.highlights.set('forgo-found', FOUND);
    for (const r of this._shown.slice(0, 300)) {
      const walk = document.createTreeWalker(this._trOf(r) ?? document.createElement('i'), NodeFilter.SHOW_TEXT);
      for (let n = walk.nextNode(); n; n = walk.nextNode()) for (const word of query) { const at = matchRange(n.data, word); if (!at) continue; const range = new StaticRange({ startContainer: n, startOffset: at[0], endContainer: n, endOffset: at[1] }); this._lit.push(range); FOUND.add(range); }
    }
  }
  /* rows from code are only changed here: nothing to watch */
  _look_out() { this._watch.observe(this, this._code ? { childList: true } : { childList: true, subtree: true, characterData: true }); }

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
    if (this._code) return this._rows;
    return this._bodies().flatMap(b => [...b.rows]).filter(tr => !tr.matches('.forgo-detail, .forgo-draft') && (!tr.hidden || this._away.has(tr)));
  }
  /* rows an app can use: groups are only headings */
  _key(r) { if (r instanceof Node) return r; const k = r?.[this.getAttribute('row-key') || 'id']; return k ?? r; }
  _keys() { return new Set(this._records().map(r => this._key(r))); }
  _recordOf(tr) { return this._code ? this._from.get(tr) : tr; }
  _trOf(r) { return r instanceof Node ? r : this._made?.get(this._key(r)); }

  /* a cell in front if rows can be chosen or opened, and every row's cells in the order of the columns */
  _arrange() {
    const table = this.table, markup = !this._code;
    if (markup) for (const d of table.querySelectorAll(':scope > tbody > tr.forgo-detail:not(.forgo-doing-row)')) { let of = d.previousElementSibling; while (of?.classList.contains('forgo-detail')) of = of.previousElementSibling; if (of && !this._details.has(of)) { this._details.set(of, d); this._first.set(d, 0); } }
    this._opens = !!this._detail || (markup && !!table.querySelector(':scope > tbody > tr.forgo-detail:not(.forgo-doing-row)'));
    this._lead = this.hasAttribute('selectable') || this._opens || this.getAttribute('edit') === 'row';
    for (const tr of table.rows) this._line(tr);
  }
  _line(tr) {
    if (tr.classList.contains('forgo-detail') || tr.classList.contains('forgo-space')) return;
    if (tr.parentNode?.classList.contains('forgo-wait')) return;
    let lead = tr.querySelector(':scope > .forgo-lead');
    if (this._lead && !lead) tr.prepend(lead = make('td', 'forgo-lead')); else if (!this._lead) lead?.remove();
    const cells = this._plain(tr), was = this._placed.get(tr);
    if (cells.length !== this._order.length) return;
    if ((was ?? this._order.map((_, i) => i)).some((c, at) => c !== this._order[at])) { const by = this._row(tr); tr.append(...this._order.map(c => by[c])); }
    this._placed.set(tr, this._order);
  }

  /* ── what the columns hold ── */
  /* your own headings, each with its description: by its name, else by its place */
  _described(given) {
    const heads = this._heads(), left = new Set(given), by = new Map();
    heads.forEach((th, i) => { const c = given.find(d => d.label != null && d.label === labelOf(th)); if (c && left.delete(c)) by.set(i, c); });
    given.forEach((c, i) => { if (left.has(c) && i < heads.length && !by.has(i) && c.label == null) { by.set(i, c); left.delete(c); } });
    for (const c of left) console.warn(`forgo-table: no heading for the column "${c.label ?? c.key ?? ''}"`);
    return heads.map((th, i) => new Column({ ...by.get(i), label: labelOf(th) }, { locale: this._locale }));
  }
  /* each column's type: said, or worked out from what's in it */
  _settle() {
    const all = this._records(), code = this._code, some = code ? all.slice(0, 200) : all.filter(tr => this._plain(tr).length === this._cols.length).slice(0, 200).map(tr => this._row(tr));
    this._cols.forEach((col, i) => {
      const said = col.given.type ?? (col.options ? 'choice' : null);
      if (code) { const has = some.map(r => r[col.key]).filter(v => v != null); return col.settle(said ?? (!has.length ? 'text' : has.every(v => typeof v === 'number') ? 'number' : has.every(v => v instanceof Date) ? 'date' : has.every(v => typeof v === 'boolean') ? 'boolean' : 'text')); }
      if (said) col.settle(said);
      const cells = some.map(r => r[i]), found = readColumn(cells.map(c => (c ? words(c) : '')), { type: said ? col.is.cells : undefined, locale: this._locale });
      if (!said) col.settle(found.type);
      col.decimal = found.decimal;
      col.shown = found.type === 'number' && cells.some(c => c && own(c, 'data[value]'));
      return col;
    });
  }
  _hearFind(find) {
    find.addEventListener('input', () => { this._typed = true; this.query = find.value; this._told_('filter-change'); });
    find.addEventListener('change', this._stopFind);
  }
  /* the search is the browser's until a field for text was introduced and is here */
  _ourSearch() {
    if (this._findAsked) return;
    this._findAsked = true;
    loadFields(['text']).then(() => {
      const { find, search } = this._els, { el } = fieldFor('text', { label: find.getAttribute('aria-label') });
      if (el.localName === 'input') { this._findAsked = false; return; }
      const had = this.shadowRoot.activeElement === find;
      el.setAttribute('type', 'search');
      el.setAttribute('placeholder', find.placeholder);
      this._hearFind(el);
      search.classList.replace('field', 'ours');
      search.replaceChildren(el);
      el.value = find.value;
      this._els.find = el;
      if (had) el.focus();
    });
  }
  /* the fields a table will need, brought in while nobody is waiting for them */
  _fetch() {
    const edit = this.hasAttribute('edit'), filter = this.hasAttribute('filterable'), menu = this.hasAttribute('column-menu');
    if (!this._cols || !(edit || filter || menu)) return;
    loadFields([...(menu ? ['boolean'] : []), ...this._cols.flatMap(c => [...(edit && !c.field && !c.readonly ? [c.fieldKind] : []), ...(filter && !c.filterField ? { contains: ['text'], values: ['boolean', 'text'], range: [c.is.field] }[c.filterKind] ?? [] : [])])]);
  }
  /* a column's values: record → value */
  _values(i) {
    let of = this._vals.get(i);
    if (of) return of;
    const col = this._cols[i];
    if (this._code) of = r => r[col.key];
    else {
      const all = this._records(), { cells, fromCell, name } = col.is, texts = all.map(tr => { const c = this._row(tr)[i]; return c ? words(c) : ''; }), { values } = readColumn(texts, { type: cells, locale: this._locale });
      const by = new Map(all.map((tr, k) => [tr, values[k] === null ? null : fromCell ? fromCell.call(col.is, values[k]) : name === 'text' ? values[k] : cells === 'text' ? col.is.parse(values[k], col) ?? values[k] : values[k]]));
      of = tr => by.get(tr);
    }
    this._vals.set(i, of);
    return of;
  }
  _value(r, i) { return this._values(i)(r); }
  _numeric(i) { return this._cols[i]?.is.cells === 'number'; }
  /* as it reads; and in a search, a filter's list or a spreadsheet, where ✓ is "Yes" */
  _says(r, i) { return r instanceof Node ? tidyText(this._row(r)[i]?.textContent ?? '') : this._cols[i].say(r[this._cols[i].key], r); }
  _word(r, i) { const col = this._cols[i]; return r instanceof Node ? (col.is.word ? col.word(this._value(r, i)) : this._says(r, i)) : col.word(r[col.key], r); }
  _text(r) { let t = this._hay.get(r); if (t === undefined) this._hay.set(r, t = foldText(r instanceof Node ? this._plain(r).map(c => c.textContent).join(' ') : this._cols.map((_, i) => this._word(r, i)).join(' '))); return t; }

  /* ── which rows show: searched, filtered, sorted, and then this page of them ── */
  _work(alone) {
    if (!this.table || !this._cols) { this._fit(true); return; }
    if (alone) this._watch.disconnect();
    if (this._source) this._request_(); else this._display(this._records());
    if (alone) { this._look_out(); this._grid?.sync(); }
  }

  _display(all) {
    let list = all;
    /* the order they came in: as they stand, until sorting has moved them; from then on, new ones are last */
    if (all[0] instanceof Node) { if (!this._moved) { this._count = 0; for (const r of all) this._first.delete(r); } for (const r of all) this._came(r); this._moved = !!this._sorted && !this._elsewhere; }
    if (!this._source) {
      const query = this.query, mine = this._mine;
      if (query) list = list.filter(r => hasWords(this._text(r), query));
      for (const [i, f] of this._filters) { const col = this._cols[i], of = col && this._values(i); if (col) list = list.filter(r => col.passes(of(r), f, r, this._code ? undefined : this._says(r, i))); }
      if (mine) list = list.filter(r => mine(r));
      if (this._sorted && !this._elsewhere && this._cols[this._sorted.column]) {
        const col = this._cols[this._sorted.column], of = this._values(this._sorted.column), by = col.compare(this._sorted.direction === 'descending'), mine = all[0] instanceof Node;
        /* each value looked at once, then sorted: not twice for every comparison */
        list = list.map((r, i) => [col.rank(of(r)), mine ? this._came(r) : i, r]).sort((a, b) => by(a[0], b[0]) || a[1] - b[1]).map(x => x[2]);
      } else if (all[0] instanceof Node && !this._elsewhere) list = [...list].sort((a, b) => this._came(a) - this._came(b));
    }
    this._list = list;
    const size = this._pageSize(), total = this._source ? this._total : list.length;
    let from = 0, rows = list;
    if (size && !this._source) {
      if (this._scrolls()) { this._upto = Math.max(size, this._upto || 0); rows = list.slice(0, this._upto); } else { from = (Math.min(this.page, Math.max(1, Math.ceil(total / size))) - 1) * size; rows = list.slice(from, from + size); }
    } else if (size && !this._scrolls()) from = (this.page - 1) * size;
    this._decimals();
    this._place(rows);
    this._boxes();
    this._found();
    this._footer(from, rows.length, total, all.length);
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
    const bodies = this._bodies(), focus = this.table.contains(document.activeElement) ? document.activeElement : null, was = focus && this._recordOf(focus.closest('tr')), before = this._list_ ?? [];
    this._shown = rows;
    this._list_ = rows;
    if (this._code) {
      const items = this._items = [...(this._draft ? [this._draft] : []), ...this._grouped(rows)], body = bodies[0] ?? this.table.createTBody(), many = items.length > PLAIN;
      if (many && !this._window) { body.replaceChildren(); this._window = new RowWindow(this, body, this._scroller, (from, to, force) => this._nodes(from, to, force)); } else if (!many && this._window) { this._window.stop(); this._window = null; this._auto.clear(); }
      if (many) {
        if (!this._auto.size && !this._sized.size) this._measure(body, rows);
        this._window.set(items.length);
        this.table.setAttribute('aria-rowcount', String(items.length + 1));
      } else {
        this.table.removeAttribute('aria-rowcount');
        const next = this._nodes(0, items.length, true).flat(), now = [...body.children];
        if (next.length !== now.length || next.some((r, i) => r !== now[i])) body.replaceChildren(...next);
      }
    } else {
      this._items = rows;
      const on = new Set(rows), place = new Map(rows.map((r, i) => [r, i]));
      for (const body of bodies) {
        const all = [...body.rows].filter(tr => !tr.matches('.forgo-detail, .forgo-draft')), sorted = this._sorted && !this._elsewhere, rank = tr => (sorted ? place.get(tr) ?? rows.length + this._came(tr) : this._came(tr));      // not sorted, nothing moves
        for (const tr of all) {
          const hide = !on.has(tr);
          if (hide && !tr.hidden) { tr.hidden = true; this._away.add(tr); } else if (!hide && this._away.has(tr)) { tr.hidden = false; this._away.delete(tr); }
          const d = this._details.get(tr);
          if (d) d.hidden = hide || !this._opened.has(tr);
        }
        const next = (this._elsewhere ? all : all.sort((a, b) => rank(a) - rank(b))).flatMap(tr => [tr, this._details.get(tr), this._grid?.under(tr)].filter(Boolean)), now = [...body.rows];
        if (next.some((r, i) => r !== now[i])) body.append(...next);
      }
    }
    /* moved, it lost the focus; gone, the focus goes to the row that took its place */
    if (focus && document.activeElement !== focus) {
      if (focus.isConnected && focus.checkVisibility()) focus.focus({ preventScroll: true });
      else if (!this._grid) { const i = Math.max(0, before.indexOf(was)), tr = this._trOf(rows[Math.min(i, rows.length - 1)]); (tr?.querySelector('input, button, a[href]') ?? this.table.querySelector('.forgo-sort') ?? this._els.find).focus({ preventScroll: true }); }
    }
  }

  /* the <tr>s for items from … to, each with the one it opens */
  _nodes(from, to, force) {
    const made = this._made ??= new Map(), live = new Set(), out = [], windowed = !!this._window;
    for (let i = from; i < to; i++) {
      const r = this._items[i], group = r instanceof Group, key = group ? r : this._key(r);
      let tr = made.get(key);
      const fresh = !tr;
      if (fresh) made.set(key, tr = document.createElement('tr'));
      live.add(key);
      if (fresh || force || this._from.get(tr) !== r) { this._from.set(tr, r); if (group) this._heading(tr, r); else this._fill(tr, r); }
      if (windowed) tr.setAttribute('aria-rowindex', String(i + 2)); else if (tr.hasAttribute('aria-rowindex')) tr.removeAttribute('aria-rowindex');
      const d = !group && this._opened.has(key) ? this._detailRow(r, key) : null;
      const e = this._grid?.under(r);                 // Save and Cancel, while it's being changed
      out.push([tr, d, e].filter(Boolean));
    }
    /* the ones that have the focus or are being changed stay made; the rest are made again if they come back */
    for (const [key, tr] of made) if (!live.has(key) && !tr.contains(document.activeElement)) { made.delete(key); this._drawn_?.delete(key); }
    if (windowed) {
      this._shown = this._items.slice(from, to).filter(r => !(r instanceof Group));
      queueMicrotask(() => { if (this.isConnected && this._cols) { this._boxes(); this._found(); if (this._roles) this._role(true); this._grid?.sync(); } });
    }
    return out;
  }

  /* ── groups ── */
  _grouped(rows) {
    const key = this.getAttribute('group-by'), i = key ? this._cols.findIndex(c => c.key === key) : -1;
    if (i < 0) return rows;
    const groups = new Map();
    for (const r of rows) { const v = this._says(r, i); if (!groups.has(v)) groups.set(v, []); groups.get(v).push(r); }
    /* in the order of their values, or the other way when that column is sorted so */
    const col = this._cols[i], by = col.compare(this._sorted?.column === i && this._sorted.direction === 'descending');
    const was = this._groups ?? new Map();
    this._groups = new Map([...groups].sort(([, a], [, b]) => by(col.rank(a[0][key]), col.rank(b[0][key]))).map(([v, list]) => { const g = was.get(v) ?? new Group(v); return [v, Object.assign(g, { rows: list, open: !this._shut.has(v) })]; }));
    return [...this._groups.values()].flatMap(g => (g.open ? [g, ...g.rows] : [g]));
  }
  _heading(tr, g) {
    const cols = this._cols;
    tr.className = 'forgo-group';
    if (this._plain(tr).length !== cols.length) { tr.replaceChildren(...cols.map((_, i) => document.createElement(i === this._order[0] ? 'th' : 'td'))); this._placed.set(tr, null); }
    this._line(tr);
    const cells = this._row(tr), seen = this._order.filter(i => !this._hidden.includes(i));
    cells.forEach((td, i) => {
      if (i === seen[0]) {
        let b = td.querySelector('.forgo-fold');
        if (!b) { td.replaceChildren(b = make('button', 'forgo-fold', { type: 'button' }), make('span', 'forgo-many')); td.setAttribute('scope', 'rowgroup'); }
        b.textContent = g.value || '(empty)';
        b.setAttribute('aria-expanded', String(g.open));
        td.lastElementChild.textContent = g.rows.length.toLocaleString();
      } else td.textContent = cols[i].total != null && typeof cols[i].total !== 'string' || /^(sum|average|count)$/.test(cols[i].total) ? this._total(cols[i], g.rows) : '';
    });
  }
  _fold(g) {
    if (!g) return;
    if (this._shut.has(g.value)) this._shut.delete(g.value); else this._shut.add(g.value);
    this._work(true);
  }

  /* what the columns need, once: only what's in view will be there to tell. The longest of a good many rows stand in for all */
  _measure(body, rows) {
    const step = Math.max(1, Math.floor(rows.length / 1500)), longest = new Map();
    for (let k = 0; k < rows.length; k += step) for (const i of this._order) { const n = String(this._says(rows[k], i)).length; if (!(longest.get(i)?.[0] >= n)) longest.set(i, [n, rows[k]]); }
    const some = [...new Set([...rows.slice(0, 20), ...[...longest.values()].map(([, r]) => r)])], table = this.table, was = table.style.width;
    this._shown = some;
    body.replaceChildren(...some.map(r => { const tr = document.createElement('tr'); this._fill(tr, r); return tr; }));
    this._draw();
    table.style.width = 'max-content';
    this._heads().forEach((th, i) => this._auto.set(i, Math.ceil(Math.min(360, th.getBoundingClientRect().width)) + 1));
    this._window._usual = body.offsetHeight / some.length || undefined;
    table.style.width = was;
    body.replaceChildren();
  }

  _fill(tr, r) {
    const cols = this._cols;
    if (this._plain(tr).length !== cols.length) { tr.replaceChildren(...cols.map(() => document.createElement('td'))); this._placed.set(tr, this._order); }
    this._line(tr);
    this._cells ??= new WeakMap();
    const cells = this._row(tr);
    cols.forEach((c, j) => {
      const td = cells[j], v = r[c.key], was = this._cells.get(td);
      /* a function's node is made again only for another row or another value */
      if (was && was.row === r && was.value === v && !(v instanceof Object && !(v instanceof Date))) return;
      const what = c.cell ? c.cell(r) : c.show(v, r);
      this._cells.set(td, { row: r, value: v });
      if (what instanceof Node) td.replaceChildren(what); else if (td.textContent !== String(what ?? '') || td.firstElementChild) td.textContent = what ?? '';      // text is never markup
      if (c.is.cells === 'number' && !c.cell && !(what instanceof Node) && (c.most || td.style.length)) this._pad(td, String(what ?? ''), c);
    });
  }

  /* ── from code: headings and totals ── */
  _head() {
    let table = this.table;
    if (!table) { table = document.createElement('table'); this.append(table); }
    const cols = this._cols, thead = table.tHead ?? table.createTHead(), line = thead.rows[thead.rows.length - 1] ?? thead.insertRow();
    if (!table.tBodies.length) table.createTBody();
    if (this._order?.length !== cols.length) { this._order = cols.map((_, i) => i); this._placed.delete(line); }
    while (this._plain(line).length > cols.length) this._plain(line).at(-1).remove();
    while (this._plain(line).length < cols.length) line.append(document.createElement('th'));
    this._row(line).forEach((th, i) => {
      const c = cols[i], { label } = c;
      if (labelOf(th) !== label) { const into = th.querySelector(':scope > .forgo-name, :scope > .forgo-sort > .forgo-name') ?? th; for (const n of [...into.childNodes]) if (!n.matches?.(OURS)) n.remove(); into.prepend(document.createTextNode(label)); }
      th.style.width = this._sized.size ? '' : cssLength(c.width) || '';
    });
  }
  _total(c, rows) {
    const values = rows.map(r => r[c.key]).filter(v => typeof v === 'number'), sum = () => values.reduce((a, b) => a + b, 0);
    const all = { sum, average: () => (values.length ? sum() / values.length : null), count: () => rows.length }[c.total], what = typeof c.total === 'function' ? c.total(rows) : all ? all() : c.total ?? '';
    return typeof what === 'number' ? (c.total === 'count' ? what.toLocaleString(this._locale) : c.say(what, null)) : String(what ?? '');
  }
  _totals(table) {
    const cols = this._code ? this._cols : null;
    if (!cols?.some(c => c.total != null)) { if (this._foot) { this._foot.remove(); this._foot = null; } return; }
    const foot = this._foot ??= table.tFoot ?? table.createTFoot(), tr = foot.rows[0] ?? foot.insertRow();
    if (this._plain(tr).length !== cols.length) { tr.replaceChildren(...cols.map((_, i) => document.createElement(i ? 'td' : 'th'))); this._placed.delete(tr); }
    this._line(tr);
    this._row(tr).forEach((td, i) => {
      const text = cols[i].total == null && !i ? 'Total' : this._total(cols[i], this._rows ?? []);
      if (td.localName === 'th') td.setAttribute('scope', 'row');
      if (td.textContent !== text) td.textContent = text;
    });
  }

  /* ── headings ── */
  _sorts(th, i) { return this.hasAttribute('sortable') && this._cols[i] && !this._cols[i].noSort && labelOf(th) !== '' && th.colSpan === 1; }
  _filterKind(i) {
    const col = this._cols[i], kind = this.hasAttribute('filterable') ? col?.filterKind ?? null : null;
    return kind === 'values' && this._source && !col.options && !col.is.word ? 'contains' : kind;      // only the source knows them all
  }
  _headings(head) {
    this._handles?.forEach(h => h.destroy());
    this._handles = [];
    head.forEach((th, i) => {
      if (!th.hasAttribute('scope')) th.setAttribute('scope', 'col');
      const theirs = [...th.querySelectorAll('*')].some(n => !n.matches(OURS) && (n.matches(INTERACTIVE) || n.localName.includes('-'))), label = labelOf(th), end = this._cols[i]?.align === 'end';
      let sort = th.querySelector(':scope > .forgo-sort'), filter = th.querySelector(':scope > .forgo-filter'), size = th.querySelector(':scope > .forgo-size');
      /* its words stand in one box, which can end in "…" beside the buttons */
      let name = th.querySelector(':scope > .forgo-name, :scope > .forgo-sort > .forgo-name');
      const loose = [...th.childNodes].filter(n => !n.matches?.(OURS)), sorts = this._sorts(th, i) && !theirs;
      if (!theirs && (sorts || this._filterKind(i) || this.hasAttribute('resizable'))) {
        if (!name) (name = make('span', 'forgo-name')).append(...loose); else if (loose.some(n => n.textContent.trim())) name.replaceChildren(...loose);      // its text was set anew
        if (sorts) {
          if (!sort) { sort = make('button', 'forgo-sort', { type: 'button' }); sort.setAttribute('aria-description', 'Sorts the table'); th.prepend(sort); }
          if (name.parentNode !== sort) sort.append(name);
        } else { if (name.parentNode !== th) th.prepend(name); sort?.remove(); sort = null; }
      } else if (name) { (sort ?? name).replaceWith(...name.childNodes, ...loose.filter(n => !n.isConnected)); sort = null; }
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
        this._handles.push(resizeHandle(size, { get: () => Math.round(th.getBoundingClientRect().width), set: v => this._resize(i, v), min: () => this._narrowest(i), max: () => WIDEST, step: () => 8, label: `Width of ${label}`, toggle: () => this._natural(i), dragging: on => { size.classList.toggle('forgo-on', on); if (!on) this._keep(); } }));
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
    const go = this.dispatchEvent(new CustomEvent('sort', { cancelable: true, detail: { column, key: this._cols[column]?.key ?? null, label, direction } }));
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
      if (many) { if (this._counted?.[0] !== this._list || this._counted[1] !== this._changes) this._counted = [this._list, this._changes, this._chosen.size ? this._list.reduce((k, r) => k + (this._chosen.has(this._key(r)) ? 1 : 0), 0) : 0];
      const n = this._counted[2], all = box(top, 'Choose all rows', n > 0 && n === this._list.length, () => { const on = all.checked; for (const r of this._list) if (on) this._chosen.set(this._key(r), r); else this._chosen.delete(this._key(r)); this._chose(); }); if (all) all.indeterminate = n > 0 && n < this._list.length; } else top.querySelector('input')?.remove();
    }
    for (const r of this._shown) {
      const tr = this._trOf(r), lead = tr?.querySelector(':scope > .forgo-lead'), key = this._key(r);
      if (!lead) continue;
      const name = tidyText(tr.querySelector(':scope > th')?.textContent || this._plain(tr)[0]?.textContent || 'row');
      const input = box(lead, `Choose ${name}`, this._chosen.has(key), () => this._pick(r, input.checked));
      let pencil = lead.querySelector(':scope > .forgo-pencil');
      if (this.getAttribute('edit') !== 'row') pencil?.remove(); else { if (!pencil) lead.append(pencil = make('button', 'forgo-pencil', { type: 'button' })); pencil.setAttribute('aria-label', `Change ${name}`); }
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
    const key = this._key(r), list = this._shown.length < this._list_.length ? this._list_ : this._shown, from = list.indexOf(this._last_), to = list.indexOf(r);
    if (this.getAttribute('selectable') === 'one') { this._chosen.clear(); this._chosen.set(key, r); } else for (const x of this._shift && from >= 0 ? list.slice(Math.min(from, to), Math.max(from, to) + 1) : [r]) if (on) this._chosen.set(this._key(x), x); else this._chosen.delete(this._key(x));
    this._last_ = r;
    this._chose();
  }
  _chose(tell = true) {
    this._changes = (this._changes ?? 0) + 1;
    if (this.table && this._cols) { this._watch.disconnect(); this._boxes(); this._look_out(); }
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
    const th = button.parentElement, i = this._heads().indexOf(th), kind = this._filterKind(i), label = labelOf(th), col = this._cols[i];
    if (!kind) return;
    let options = null;
    if (kind === 'values') {
      const count = new Map(col.options?.map(o => [o.value, 0]) ?? (col.is.word ? [[col.word(true), 0], [col.word(false), 0]] : [])), known = count.size > 0;
      if (!this._source) for (const r of this._records()) for (const v of col.options ? col.held(this._value(r, i)) : this._code || col.is.word || col.is.all ? col.all(this._value(r, i), r) : [this._says(r, i)]) count.set(v, (count.get(v) ?? 0) + 1);
      options = [...count].map(([value, n]) => ({ value, label: col.optionOf(value)?.label ?? String(value), count: this._source ? null : n }));
      if (!known) { const by = compareValues('text', { locale: this._locale }); options.sort((a, b) => by(a.value || null, b.value || null)); }
    }
    this._openPanel(button, `Filter ${label}`, box => filterContent(box, { col, kind, options, filter: this._filters.get(i), onChange: f => {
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
        drop.hidden = to === this._order.indexOf(i) || to === this._order.indexOf(i) + 1;      // where it is already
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
  /* room for its buttons and a letter or two */
  _narrowest(i) { return this._filterKind(i) ? 92 : 72; }
  /* A column someone changes is as wide as they make it, and the others stay as they are. Only the last takes what's left over,
     down to what its content needs; after that the table scrolls. */
  _resize(i, width) {
    if (!this._sized.size) {
      const heads = this._heads(), last = this._order.filter(c => !this._hidden.includes(c)).at(-1), now = heads.map(th => th.getBoundingClientRect().width), least = Math.min(Math.floor(now[last]), this._content(last));
      heads.forEach((th, c) => { if (!this._hidden.includes(c)) this._sized.set(c, c === last ? least : now[c]); });
      this._leadWidth = this.table.querySelector('.forgo-lead')?.offsetWidth;
      for (const th of heads) th.style.width = '';
    }
    this._sized.set(i, Math.round(width));
    this._draw();
    this._fit(true);
    this._handles?.forEach(h => { const stop_ = [...this.table.querySelectorAll('.forgo-size')].map(s => [s, s.tabIndex]); h.sync(); for (const [s, t] of stop_) s.tabIndex = t; });
  }
  /* back to the width its content asks for */
  _natural(i) {
    if (!this._sized.size) return;
    this._resize(i, this._content(i));
    this._keep();
  }
  /* as wide as all of its content on one line, within reason */
  _content(i) {
    if (this._auto.has(i)) return this._auto.get(i);
    const { table } = this, was = table.style.width, all = this._sized;
    this._sized = new Map();
    this._draw();
    table.style.width = 'max-content';
    const w = Math.ceil(this._heads()[i].getBoundingClientRect().width);
    table.style.width = was;
    this._sized = all;
    this._draw();
    return Math.max(this._narrowest(i), Math.min(480, w));
  }
  _headKey(e) {
    const th = e.target.closest?.('th');
    if (e.altKey && e.key === 'ArrowDown' && th && !e.defaultPrevented) {
      const filter = th.querySelector(':scope > .forgo-filter');
      if (filter && th.closest('forgo-table') === this) { e.preventDefault(); this._ask(filter); }
      return;
    }
    if (!e.shiftKey || !/^Arrow(Left|Right)$/.test(e.key) || !this.hasAttribute('resizable') || !th || !e.target.matches('.forgo-sort, .forgo-filter')) return;
    const i = this._heads().indexOf(th);
    if (i < 0) return;
    e.preventDefault();
    this._resize(i, Math.min(WIDEST, Math.max(this._narrowest(i), Math.round(th.getBoundingClientRect().width) + ((e.key === 'ArrowRight') !== isRtl(this) ? 16 : -16))));
    announce(this._live, `${Math.round(th.getBoundingClientRect().width)} pixels wide`, { clearAfter: 1500 });
    this._keep();
  }
  /* what someone arranged, by the columns' names, so it survives columns you add later */
  _names(head = this._heads()) { const given = this._given(); return head.map((th, i) => (this._code ? given?.[i]?.key : given?.find(c => c.label === labelOf(th))?.key ?? given?.[i]?.key) ?? labelOf(th)); }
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

  /* ── cells and changes: loaded when a table asks for them ── */
  _cellwise() {
    const edit = this.getAttribute('edit'), want = this.hasAttribute('cells') || edit === 'cell' || edit === 'row' || !!this._adding;
    if (!want) { this._grid?.stop(); this._grid = null; return; }
    if (this._grid) { this._grid.sync(); return; }
    this._loading_ ??= import('./cells.js');
    this._loading_.then(({ Cells }) => { if (this.isConnected && !this._grid && this.table) { this._grid = new Cells(this); this._grid.sync(); if (this._adding) this.add(this._adding); } });
  }
  add(row = {}) { if (this._grid) { this._adding = null; this._grid.add(row); } else { this._adding = row; this._cellwise(); } }
  undo() { this._grid?.undo(); }
  redo() { this._grid?.redo(); }
  _tell(type, detail) {
    return this.dispatchEvent(type === 'cell-change' ? new CustomEvent('cell-change', { cancelable: true, detail }) : type === 'row-change' ? new CustomEvent('row-change', { cancelable: true, detail }) : new CustomEvent('row-add', { cancelable: true, detail }));
  }
  /* write a value where it lives; `text` is how it was typed, for a cell of yours */
  _write(r, i, value, text) {
    this._vals.delete(i);
    this._hay.delete(r);
    if (!(r instanceof Node)) { const { key, is } = this._cols[i]; r[key] = is.keep(value, r[key]); const tr = this._trOf(r); if (tr) this._fill(tr, r); return; }
    const td = this._row(r)[i], data = own(td, 'data[value]'), time = own(td, 'time[datetime]');
    if (data) data.value = value ?? '';
    const col = this._cols[i];
    if (time) time.dateTime = col.is.toField(value);
    text = value == null || value === '' ? '' : col.is.name === 'text' ? text ?? String(value) : time || col.is.cells !== 'date' ? (typeof value === 'number' && col.is.cells === 'number' ? text : col.say(value)) : col.is.toField(value);
    /* a number keeps what's around it, and its decimals: €3.00 becomes €5.00 */
    const was = td.textContent, core = typeof value === 'number' && /^\D*([\d.,'’\u00a0\u202f]*\d)\D*$/.exec(was)?.[1], n = core ? decimalsIn(core, col.decimal ?? this._mark()) ?? 0 : 0;
    const said = core && !/[^\d.,\s-]/.test(text ?? '') ? was.replace(core, Math.abs(col.is.fromCell ? Number(col.is.toField(value)) : value).toLocaleString(this._locale, { minimumFractionDigits: n, maximumFractionDigits: Math.max(n, 6), useGrouping: /\d[,.'’\u00a0\u202f]\d{3}/.test(core) || Math.abs(value) >= 1000 && /[^\d.,]/.test(was) })).replace(/^(\D*?)[-−]?/, `$1${value < 0 ? '-' : ''}`) : text ?? String(value ?? '');
    const drawn = col.show(value, null);
    if (drawn instanceof Node) (data ?? time ?? td).replaceChildren(drawn); else (data ?? time ?? td).textContent = said;
  }

  toCSV({ separator = ',', selected = false, raw = false } = {}) {
    if (!this.table) return '';
    const cols = this._order.filter(i => !this._off.has(i)), heads = this._heads(), iso = v => (v instanceof Date ? `${day(v)}${v.getHours() || v.getMinutes() ? `T${String(v.getHours()).padStart(2, '0')}:${String(v.getMinutes()).padStart(2, '0')}` : ''}` : v);
    const say = (r, i) => (raw && !(r instanceof Node) ? iso(r[this._cols[i].key]) : this._word(r, i));
    return writeDelimited([cols.map(i => labelOf(heads[i])), ...(selected ? this.selected : this._list ?? []).map(r => cols.map(i => say(r, i)))], { separator, safe: true });
  }
  download(name = this.table?.caption?.textContent.trim() || 'table') {
    /* the mark in front tells Excel the letters are Unicode */
    const url = URL.createObjectURL(new Blob(['\ufeff', this.toCSV()], { type: 'text/csv;charset=utf-8' })), a = Object.assign(document.createElement('a'), { href: url, download: /\.csv$/i.test(name) ? name : `${name}.csv` });
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  }

  /* ── looks that depend on the columns ── */
  _draw() {
    const heads = this._heads(), kinds = this._cols ?? [], widths = this._sized.size ? this._sized : this._auto, sized = widths.size > 0, out = [`--_lead: ${this._leadWidth ?? 40}px`];
    let sum = this._lead ? this._leadWidth ?? 40 : 0;
    kinds.forEach((k, i) => {
      const n = this._at(i), side = k.align;
      out.push(`--_h${n}: ${JSON.stringify(labelOf(heads[i])).replace(/</g, '\\3c ')}`);
      if (side && side !== 'start') out.push(`--_a${n}: ${side}`, `--_j${n}: ${side === 'end' ? 'flex-start' : 'center'}`, ...(side === 'end' ? [`--_f${n}: row-reverse`] : []));
      if (k.is.digits) out.push(`--_n${n}: tabular-nums`);
      if (k.is.nowrap || k.oneLine) out.push(`--_w${n}: nowrap`);
      if (this._hidden.includes(i)) out.push(`--_d${n}: none`); else if (sized) { const w = widths.get(i) ?? 120; sum += w; out.push(`--_s${n}: ${w}px`); }
    });
    /* which cells are at the sides: the first and the last to be seen, wherever they stand */
    const seen = [...(this._lead ? [1] : []), ...(this._order ?? []).filter(i => !this._hidden.includes(i)).map(i => this._at(i))];
    if (seen.length) out.push(`--_cs${seen[0]}: 1`, `--_ce${seen.at(-1)}: 1`);
    this._sum = sized ? sum : 0;
    if (sized) out.push(`--_sum: ${sum}px`, `--_s${seen.at(-1)}: auto`);      // the last takes what's left
    setState(this._internals, 'sized', sized);
    const text = `:host { ${out.join('; ')} }`;
    if (text !== this._drawn) this._look.replaceSync(this._drawn = text);
  }

  /* Numbers that only differ in how many decimals they show get room for the ones they lack, so their
     units stand under each other. What a missing ".00" takes is measured once for each font. */
  _decimals() {
    const code = this._code, all = this._records(), some = code && all.length > 1000 ? all.slice(0, 1000) : all;
    this._cols.forEach((k, i) => {
      if (k.is.cells !== 'number' || k.shown || (code && k.cell)) return;
      let most = 0, least = Infinity;
      const texts = code ? some.map(r => this._says(r, i)) : some.map(tr => this._row(tr)[i]?.textContent ?? '');
      for (const t of texts) { const n = decimalsIn(t, k.decimal ?? this._mark()); if (n === undefined) { most = 0; break; } if (n !== null) { most = Math.max(most, n); least = Math.min(least, n); } }
      const was = k.most ?? 0;
      k.most = most > least ? most : 0;
      /* one cell can make room in all of them, or take it back: also in rows that are drawn already */
      if (code && k.most !== was) for (const tr of this._made?.values() ?? []) { const c = this._row(tr)[i]; if (c) this._pad(c, c.textContent, k); }
      if (!code && (k.most || this._padded?.has(i))) { (this._padded ??= new Set()).add(i); some.forEach((tr, j) => { const c = this._row(tr)[i]; if (c) this._pad(c, texts[j], k); }); }
    });
  }
  _mark() { return (this._point ??= new Intl.NumberFormat(this._locale).formatToParts(1.5).find(p => p.type === 'decimal')?.value ?? '.'); }
  _pad(td, text, k) {
    const mark = k.decimal ?? this._mark(), lack = k.most ? lacks(decimalsIn(text, mark), k.most, mark) : '', now = td.style.getPropertyValue('--_lack'), want = lack ? `${this._wide(lack)}px` : '';
    if (now !== want) { if (want) td.style.setProperty('--_lack', want); else td.style.removeProperty('--_lack'); }
  }
  _wide(text) {
    const cs = getComputedStyle(this.table), font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} / 1 ${cs.fontFamily}`, key = `${font} ${cs.letterSpacing} ${text}`, known = this._wides ??= new Map();
    if (!known.has(key)) {
      const probe = make('span', '', { textContent: text });
      probe.style.cssText = `position: absolute; visibility: hidden; white-space: pre; font: ${font}; letter-spacing: ${cs.letterSpacing}; font-variant-numeric: tabular-nums`;
      this.shadowRoot.append(probe);
      known.set(key, Math.round(probe.getBoundingClientRect().width * 100) / 100);
      probe.remove();
    }
    return known.get(key);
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
    const off = this._order.filter(i => this._off.has(i)), left = this._order.filter(i => !this._off.has(i));
    const asked = left.slice(1).filter(i => this._cols?.[i]?.hideFirst).reverse();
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
  _least(table) { if (this._sum) return this._sum; const was = table.style.width; table.style.width = '0'; const w = table.offsetWidth; table.style.width = was; return w; }

  /* how many columns there are to see */
  _across() { return Math.max(1, this._order.length - this._hidden.length + (this._lead ? 1 : 0)); }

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
      if (tr.classList.contains('forgo-detail') && cells.length === 1) { if (cells[0].colSpan !== this._across()) cells[0].colSpan = this._across(); continue; }
      if (!cells.some(c => c.colSpan > 1 || this._spans.has(c))) continue;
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
