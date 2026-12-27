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
 * width, align ("start", "center", "end") and total ("sum", "average", "count", text, or a function
 * of the rows). Rows keep their place in the page as long as their id does (row-key).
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
 * @prop {object[]|null} columns - The columns, when the table comes from code.
 * @prop {object[]|null} rows - The rows, when the table comes from code.
 * @prop {object|null} sort - How it's sorted: { column, key, direction }, or null. Settable: { key: 'total', direction: 'descending' } or { column: 2, … } (from 0).
 * @prop {boolean} loading - Rows are on their way.
 * @prop {HTMLTableElement|null} table - The table in it. Read-only.
 * @method refresh() - Look again, after changing a row from code in place.
 * @event sort - A heading was pressed (cancelable; detail { column, key, label, direction }). Prevent it to sort elsewhere: the heading still shows it.
 * @slot - Your <table>.
 * @slot empty - What to show without rows: a <forgo-empty>.
 * @csspart frame - Around the table.
 * @csspart scroller - What scrolls.
 * @csspart note - The line that says columns are hidden.
 * @csspart empty - Around what shows without rows.
 * @cssstate scrolls - It doesn't fit, and scrolls sideways.
 * @cssstate scrolled - It's scrolled away from its start.
 * @cssstate cards - Each row is a card.
 * @cssstate empty - There are no rows.
 */
import { ForgoBase, css } from '../base.js';
import { announce, liveRegion } from '../../shared/announce.js';
import { compareValues, missingDecimals, readColumn } from '../../shared/cell-values.js';
import { cssLength } from '../../shared/css-length.js';
import { focusInside } from '../../shared/look.js';
import { buttonStyles, edge, panel } from '../../shared/kinds.js';
import { space } from '../../shared/shape.js';
import { setState } from '../../shared/states.js';
import { COLUMNS, SHADE, dressTable } from './sheet.js';

const RADIUS = 'var(--forgo-table-radius, var(--forgo-radius-panel, 4px))';
const styles = css`
  :host { --_lack: 0px; display: flex; flex-direction: column; min-width: 0; max-width: 100%; --_text: var(--_size-text); --_x: ${space(12)}; --_y: ${space(9)}; }
  :host([size="sm"]) { --_x: ${space(10)}; --_y: ${space(5)}; }
  :host([size="lg"]) { --_x: ${space(16)}; --_y: ${space(14)}; }
  :host([hidden]) { display: none; }
  .frame { position: relative; display: flex; flex-direction: column; min-height: 0; min-width: 0; isolation: isolate; }
  :host([variant="outline"]) .frame { border: 0 solid var(--forgo-table-border, ${panel.border}); ${edge(panel)} border-radius: ${RADIUS}; overflow: clip; }
  :host([variant="soft"]) .frame { border-radius: ${RADIUS}; overflow: clip; }
  :host(:is([variant="outline"], [variant="soft"])) .frame { background: var(--forgo-table-bg, var(--_bg)); }
  :host([sticky]) { --_bg: var(--forgo-bg, light-dark(#ffffff, #09090b)); }
  :host([variant="outline"]) { --_bg: ${panel.page}; }
  :host([variant="soft"]) { --_bg: ${panel.surface}; }
  .scroller { min-height: 0; overflow: auto; overscroll-behavior-inline: contain; }
  /* all of it fits: nothing here scrolls, so headings that stay can stay at the top of the page */
  .scroller.fits { overflow: clip; overflow-clip-margin: 4px; }
  .scroller:focus-visible { ${focusInside()} }
  :host(:state(cards)) .scroller { overflow: visible; }
  /* there's more that way */
  .more-that-way { position: absolute; inset-block: 0; inset-inline-end: 0; width: 24px; z-index: 4; pointer-events: none; opacity: 0; transition: opacity var(--forgo-transition, 150ms ease); background: linear-gradient(to right, transparent, ${SHADE}); }
  .more-that-way:dir(rtl) { scale: -1 1; }
  :host(:state(more)) .more-that-way { opacity: 1; }
  .note { display: flex; align-items: center; gap: ${space(10)}; padding-block-start: ${space(10)}; font-size: var(--forgo-font-size-xs, 0.8125rem); color: var(--forgo-fg-muted, light-dark(#66666f, #8a8a94)); }
  .note[hidden], .empty { display: none; }
  ${buttonStyles('.note button')}
  .empty { padding: ${space(20)} ${space(12)}; text-align: center; font-size: var(--_text); color: var(--forgo-fg-muted, light-dark(#66666f, #8a8a94)); }
  :host(:state(empty)) .empty { display: block; }
  @media print { :host([hidden]) { display: none; } .scroller { overflow: visible !important; } .note, .more-that-way { display: none; } }
`;
const INTERACTIVE = 'a[href], button, input, select, textarea, label, [tabindex], [role="button"], [role="checkbox"]';
const own = (cell, sel) => (cell.children.length === 1 && cell.firstElementChild.matches(sel) ? cell.firstElementChild : cell.querySelector(`:scope > ${sel}`));
const words = cell => { const data = own(cell, 'data[value]'), time = own(cell, 'time[datetime]'); return data ? data.value : time ? time.dateTime : cell.textContent; };
const labelOf = th => (th.querySelector(':scope > .forgo-sort') ?? th).textContent.replace(/\s+/g, ' ').trim();

export class ForgoTable extends ForgoBase {
  static observedAttributes = ['sortable', 'column-types', 'sticky', 'narrow', 'hide-first', 'loading', 'size', 'variant', 'lines', 'striped', 'hover', 'empty-text', 'row-key'];

  constructor() {
    super();
    const root = this.createShadow(styles);
    root.innerHTML = '<div class="frame" part="frame"><div class="scroller" part="scroller"><slot></slot></div><div class="more-that-way" aria-hidden="true"></div></div>' +
      '<div class="empty" part="empty"><slot name="empty"></slot></div><div class="note" part="note" hidden><span></span><button type="button"><span></span></button></div>';
    this._internals = this.attachInternals();
    const $ = s => root.querySelector(s);
    this._scroller = $('.scroller');
    this._none = $('slot[name=empty]');
    this._note = $('.note');
    this._live = liveRegion(root);
    this._look = new CSSStyleSheet();
    root.adoptedStyleSheets = [...root.adoptedStyleSheets, this._look];
    this._first = new WeakMap();                    // the order the rows came in
    this._spans = new WeakMap();                    // cells over several columns: over how many
    this._widths = [];                              // what it takes with 0, 1, 2… columns hidden
    this._hidden = [];
    this._sorted = null;
    this._scroller.addEventListener('scroll', () => this._edges(), { passive: true });
    this._note.lastElementChild.addEventListener('click', () => { this._all = !this._all; this._fit(true); });
    this.addEventListener('click', e => { const b = e.target.closest?.('.forgo-sort'); if (b && b.closest('forgo-table') === this) this._press(b.parentElement); });
    this._watch = new MutationObserver(() => this._soon());
    this._size = new ResizeObserver(() => { this._resizing ||= requestAnimationFrame(() => { this._resizing = 0; if (this.isConnected) this._fit(); }); });
  }

  connectedCallback() {
    this._undress = dressTable(this);
    this._size.observe(this);
    this._sync();
    document.fonts?.ready.then(() => { if (this.isConnected) this._fit(true); });
  }
  disconnectedCallback() { this._undress(); this._watch.disconnect(); this._size.disconnect(); }
  attributeChangedCallback() { if (this.isConnected) this._soon(); }

  get table() { return this.querySelector(':scope > table'); }
  get loading() { return this.hasAttribute('loading'); }
  set loading(v) { this.toggleAttribute('loading', !!v); }
  get columns() { return this._columns ?? null; }
  set columns(v) { this._columns = Array.isArray(v) ? v.map(c => (typeof c === 'string' ? { key: c, label: c } : c)) : null; this._soon(); }
  get rows() { return this._rows ?? null; }
  set rows(v) { this._rows = Array.isArray(v) ? v : null; this._soon(); }
  get sort() { return this._sorted && { ...this._sorted, key: this._columns?.[this._sorted.column]?.key ?? null }; }
  set sort(v) {
    const column = v ? v.column ?? this._columns?.findIndex(c => c.key === v.key) ?? -1 : -1;
    this._sorted = column >= 0 && v.direction !== 'none' ? { column, direction: v.direction === 'descending' ? 'descending' : 'ascending' } : null;
    this._told = true;
    this._soon();
  }
  refresh() { this._cells = null; this._sync(); }

  _soon() { if (this._due) return; this._due = true; queueMicrotask(() => { this._due = false; if (this.isConnected) this._sync(); }); }

  /* everything that follows from what's in the table; what it changes itself isn't news to it */
  _sync() {
    this._watch.disconnect();
    if (this._columns) this._build();
    const table = this.table;
    if (table) {
      const head = this._heads(), bodies = this._bodies();
      this._stand(table, head.length);
      if (!this._told) { const i = head.findIndex(th => /^(a|de)scending$/.test(th.getAttribute('aria-sort'))); if (i >= 0) this._sorted = { column: i, direction: head[i].getAttribute('aria-sort') }; }
      this._told = true;
      this._read(head, bodies);
      this._headings(head);
      if (!this._elsewhere) this._order(bodies);
      this._decimals(bodies);
      this._spread();
      const any = bodies.some(b => b.rows.length) || !!table.querySelector(':scope > .forgo-wait');
      setState(this._internals, 'empty', !any);
      if (this.loading) table.setAttribute('aria-busy', 'true'); else table.removeAttribute('aria-busy');
    }
    this._none.textContent = this.getAttribute('empty-text') ?? 'Nothing here yet.';
    this._fit(true);
    this._watch.observe(this, { childList: true, subtree: true, characterData: true });
  }

  _heads() { const rows = this.table?.tHead?.rows; return rows?.length ? [...rows[rows.length - 1].cells] : []; }
  _bodies() { return [...(this.table?.tBodies ?? [])].filter(b => !b.classList.contains('forgo-wait')); }

  /* ── what the columns hold ── */
  _read(head, bodies) {
    const given = (this.getAttribute('column-types') ?? '').trim().split(/\s+/), locale = this.closest('[lang]')?.lang || undefined;
    const rows = bodies.flatMap(b => [...b.rows]).filter(r => ![...r.cells].some(c => c.colSpan > 1)), some = rows.slice(0, 200);
    this._locale = locale;
    this._kinds = head.slice(0, COLUMNS).map((th, i) => {
      const col = this._columns?.[i], said = /^(text|number|date|none)$/.test(given[i]) ? given[i] : col?.type;
      if (col && this._rows) return { type: said ?? (this._rows.some(r => r[col.key] != null) && this._rows.every(r => r[col.key] == null || typeof r[col.key] === 'number') ? 'number' : this._rows.some(r => r[col.key] instanceof Date) ? 'date' : 'text'), align: col.align };
      if (said === 'none') return { type: 'none' };
      const cells = some.map(r => r.cells[i]), found = readColumn(cells.map(c => (c ? words(c) : '')), { type: said, locale });
      return { type: found.type, decimal: found.decimal, shown: found.type === 'number' && cells.some(c => c && own(c, 'data[value]')) };
    });
    const rules = this._kinds.map((k, i) => {
      const n = i + 1, side = k.align ?? (k.type === 'number' ? 'end' : null), out = [`--_h${n}: ${JSON.stringify(labelOf(head[i])).replace(/</g, '\\3c ')}`];
      if (side && side !== 'start') out.push(`--_a${n}: ${side}`, `--_j${n}: ${side === 'end' ? 'flex-start' : 'center'}`, ...(side === 'end' ? [`--_f${n}: row-reverse`] : []));
      if (k.type === 'number' || k.type === 'date') out.push(`--_n${n}: tabular-nums`, `--_w${n}: nowrap`);
      if (this._hidden.includes(i)) out.push(`--_d${n}: none`);
      return out.join('; ');
    });
    this._rules = rules;
    this._draw();
  }
  _draw() {
    const text = `:host { ${[...(this._rules ?? []), ...this._hidden.map(i => `--_d${i + 1}: none`)].join('; ')} }`;
    if (text !== this._drawn) this._look.replaceSync(this._drawn = text);
  }

  /* numbers that only differ in how many decimals they show: room for the ones they lack */
  _decimals(bodies) {
    const rows = bodies.flatMap(b => [...b.rows]);
    if (rows.length > 1000) return;
    this._kinds?.forEach((k, i) => {
      const cells = rows.map(r => r.cells[i]).filter(Boolean), lack = k.type === 'number' && !k.shown ? missingDecimals(cells.map(c => c.textContent), k.decimal ?? '.') : null;
      if (!lack && !k.padded) return;
      k.padded = !!lack;
      const wide = new Map();             // in the cell's own font, digits as wide as each other: only the page can say
      cells.forEach((c, j) => {
        const text = lack?.[j];
        if (!text) { c.style.removeProperty('--_lack'); return; }
        if (!wide.has(text)) {
          const probe = Object.assign(document.createElement('span'), { textContent: text, style: 'position: absolute; visibility: hidden' });
          c.append(probe);
          wide.set(text, probe.getBoundingClientRect().width);
          probe.remove();
        }
        c.style.setProperty('--_lack', `${wide.get(text).toFixed(2)}px`);
      });
    });
  }

  /* ── sorting ── */
  _sorts(th, i) { return this.hasAttribute('sortable') && this._kinds[i] && this._kinds[i].type !== 'none' && this._columns?.[i]?.sortable !== false && labelOf(th) !== '' && th.colSpan === 1; }
  _headings(head) {
    head.forEach((th, i) => {
      if (!th.hasAttribute('scope')) th.setAttribute('scope', 'col');
      const button = th.querySelector(':scope > .forgo-sort'), want = this._sorts(th, i) && !(button ? false : th.querySelector(INTERACTIVE) || [...th.querySelectorAll('*')].some(n => n.localName.includes('-')));
      if (want && !button) {
        const b = Object.assign(document.createElement('button'), { type: 'button', className: 'forgo-sort' });
        b.append(...th.childNodes);
        b.setAttribute('aria-description', 'Sorts the table');
        th.append(b);
      } else if (!want && button) button.replaceWith(...button.childNodes);
      else if (button && th.childNodes.length > 1) for (const n of [...th.childNodes]) if (n !== button) button.append(n);      // its text was set anew
      const at = this._sorted?.column === i ? this._sorted.direction : null;
      if (at) th.setAttribute('aria-sort', at); else th.removeAttribute('aria-sort');
    });
  }

  /* up, down, and then as they came */
  _press(th) {
    const column = this._heads().indexOf(th), was = this._sorted?.column === column ? this._sorted.direction : null;
    if (column < 0) return;
    const direction = was === null ? 'ascending' : was === 'ascending' ? 'descending' : 'none', label = labelOf(th);
    const go = this.dispatchEvent(new CustomEvent('sort', { cancelable: true, detail: { column, key: this._columns?.[column]?.key ?? null, label, direction } }));
    this._sorted = direction === 'none' ? null : { column, direction };
    this._elsewhere = !go;
    this._sync();
    announce(this._live, direction === 'none' ? 'Not sorted' : `Sorted by ${label}, ${direction}`, { clearAfter: 2000 });
  }

  _order(bodies) {
    const at = this._sorted, col = at && this._columns?.[at.column];
    for (const body of bodies) {
      const rows = [...body.rows];
      rows.forEach(r => { if (!this._first.has(r)) this._first.set(r, this._count = (this._count ?? 0) + 1); });
      let next;
      if (this._rows && this._columns) {
        const kind = at && this._kinds[at.column], by = at && compareValues(kind.type === 'text' ? 'text' : 'number', { locale: this._locale, descending: at.direction === 'descending' });
        const place = new Map(this._rows.map((r, i) => [this._made.get(this._keyOf(r, i)), [i, col ? r[col.key] : null]]));
        next = rows.sort((a, b) => { const [i, x] = place.get(a) ?? [Infinity], [j, y] = place.get(b) ?? [Infinity]; return (by ? by(x, y) : 0) || i - j; });
      } else {
        const came = (a, b) => this._first.get(a) - this._first.get(b);
        if (!at) { if (!this._moved) continue; next = [...rows].sort(came); } else {
          const kind = this._kinds[at.column] ?? { type: 'text' }, { values, type } = readColumn(rows.map(r => (r.cells[at.column] ? words(r.cells[at.column]) : '')), { type: kind.type === 'none' ? 'text' : kind.type, locale: this._locale });
          const value = new Map(rows.map((r, i) => [r, values[i]])), by = compareValues(type, { locale: this._locale, descending: at.direction === 'descending' });
          next = [...rows].sort((a, b) => by(value.get(a), value.get(b)) || came(a, b));
          this._moved = true;
        }
      }
      const now = [...body.rows];
      if (next.every((r, i) => r === now[i])) continue;
      const focus = body.contains(document.activeElement) ? document.activeElement : null;
      body.append(...next);
      if (focus && document.activeElement !== focus) focus.focus({ preventScroll: true });
    }
  }

  /* ── from code ── */
  _keyOf(r, i) { const k = r?.[this.getAttribute('row-key') || 'id']; return k ?? i; }

  _build() {
    let table = this.table;
    if (!table) { table = document.createElement('table'); this.append(table); }
    const cols = this._columns, rows = this._rows ?? [], body = table.tBodies[0] ?? table.createTBody();
    const head = table.tHead ?? table.createTHead(), line = head.rows[head.rows.length - 1] ?? head.insertRow();
    while (line.cells.length > cols.length) line.lastElementChild.remove();
    cols.forEach((c, i) => {
      const th = line.cells[i] ?? line.appendChild(document.createElement('th')), label = c.label ?? c.key ?? '', into = th.querySelector(':scope > .forgo-sort') ?? th;
      if (into.textContent !== label) into.textContent = label;
      th.style.width = cssLength(c.width) || '';
    });
    this._made ??= new Map();
    this._cells ??= new WeakMap();
    const seen = new Set();
    rows.forEach((r, i) => {
      const key = this._keyOf(r, i);
      let tr = this._made.get(key);
      if (!tr || seen.has(key)) { tr = document.createElement('tr'); this._made.set(key, tr); }
      seen.add(key);
      if (tr.parentNode !== body) body.append(tr);
      while (tr.cells.length > cols.length) tr.lastElementChild.remove();
      cols.forEach((c, j) => {
        const td = tr.cells[j] ?? tr.insertCell(), what = c.cell ? c.cell(r) : this._format(c, r[c.key], r);
        if (this._cells.get(td) === what) return;
        this._cells.set(td, what);
        td.replaceChildren(what instanceof Node ? what : document.createTextNode(what ?? ''));      // text is never markup
      });
    });
    for (const [key, tr] of this._made) if (!seen.has(key)) { tr.remove(); this._made.delete(key); }
    this._totals(table, cols, rows);
  }

  _format(c, value, r) {
    if (value == null) return '';
    if (typeof c.format === 'function') return c.format(value, r);
    const locale = this.closest('[lang]')?.lang || undefined, how = (this._formats ??= new Map());
    if (typeof value === 'number' || value instanceof Date) {
      const kind = value instanceof Date ? 'DateTimeFormat' : 'NumberFormat', key = `${kind} ${locale} ${JSON.stringify(c.format ?? null)}`;
      if (!how.has(key)) how.set(key, new Intl[kind](locale, c.format ?? (value instanceof Date ? { dateStyle: 'medium' } : {})));
      return how.get(key).format(value);
    }
    return String(value);
  }

  _totals(table, cols, rows) {
    if (!cols.some(c => c.total != null)) { if (this._foot) { this._foot.remove(); this._foot = null; } return; }
    const foot = this._foot ??= table.tFoot ?? table.createTFoot(), tr = foot.rows[0] ?? foot.insertRow();
    while (tr.cells.length > cols.length) tr.lastElementChild.remove();
    cols.forEach((c, i) => {
      const values = rows.map(r => r[c.key]).filter(v => typeof v === 'number'), sum = values.reduce((a, b) => a + b, 0);
      const all = { sum: () => sum, average: () => (values.length ? sum / values.length : null), count: () => rows.length }[c.total];
      const what = typeof c.total === 'function' ? c.total(rows) : all ? all() : c.total ?? (i ? '' : 'Total');
      const td = tr.cells[i] ?? tr.appendChild(document.createElement(i ? 'td' : 'th')), text = typeof what === 'number' ? (c.total === 'count' ? String(what) : this._format(c, what, null)) : what ?? '';
      if (!i) td.setAttribute('scope', 'row');
      if (td.textContent !== text) td.textContent = text;
    });
  }

  /* while there's nothing yet: rows that stand for what's coming, in the table's own columns */
  _stand(table, columns) {
    const now = table.querySelector(':scope > tbody.forgo-wait'), want = this.loading && !this._bodies().some(b => b.rows.length);
    if (!want) { now?.remove(); return; }
    const n = Math.max(1, columns);
    if (now?.rows[0]?.cells.length === n) return;
    now?.remove();
    const body = document.createElement('tbody');
    body.className = 'forgo-wait';
    body.setAttribute('aria-hidden', 'true');
    for (let r = 0; r < 5; r++) { const tr = body.insertRow(); for (let c = 0; c < n; c++) tr.insertCell().append(Object.assign(document.createElement('i'), { style: `--_long: ${40 + ((r * 7 + c * 13) % 5) * 11}%` })); }
    table.append(body);
  }

  /* ── room ── */
  _fit(again) {
    const table = this.table, box = this._scroller, room = this.clientWidth, how = this.getAttribute('narrow');
    if (!table || !room) return;
    if (again) this._widths = [];
    const count = this._heads().length, order = (this.getAttribute('hide-first') ?? '').split(/[\s,]+/).map(n => Number(n) - 1).filter(i => i > 0 && i < count);
    const go = [...new Set([...order, ...Array.from({ length: Math.max(0, count - 1) }, (_, k) => count - 1 - k)])].slice(0, Math.max(0, count - 1));
    /* what it needs with the first k gone; measured once, until something in it changes */
    const adapts = how === 'cards' || how === 'hide', needs = k => (this._widths[k] ??= (this._show(go.slice(0, k)), setState(this._internals, 'cards', false), box.classList.remove('fits'), box.scrollWidth > box.clientWidth + 1 ? box.scrollWidth : Math.min(box.clientWidth, this._least(table))));
    const inner = () => box.clientWidth || room;
    let gone = 0, cards = false;
    const tight = adapts && needs(0) > inner() + 1;
    if (tight) {
      if (how === 'cards') cards = true;
      else if (!this._all) while (gone < go.length && needs(gone) > inner() + 1) gone++;
    }
    this._show(go.slice(0, gone));
    this._role(cards);
    setState(this._internals, 'cards', cards);
    this._note.hidden = !(how === 'hide' && tight);
    this._note.firstElementChild.textContent = gone ? `${gone} ${gone === 1 ? 'column' : 'columns'} hidden` : '';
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
    if (hidden.length === this._hidden.length && hidden.every((h, i) => h === this._hidden[i])) return;
    this._hidden = hidden;
    this._draw();
    this._spread();
  }
  /* rows with a cell over several columns: their cells aren't in their column's place, so each is told
     which it is in, and what's over several covers fewer while some are hidden */
  _spread() {
    const hidden = this._hidden;
    for (const tr of this.table.rows) {
      if (tr.parentNode.localName === 'thead' || ![...tr.cells].some(c => c.colSpan > 1 || this._spans.has(c))) continue;
      let at = 0;
      for (const c of tr.cells) {
        const over = this._spans.get(c) ?? c.colSpan, left = Array.from({ length: over }, (_, k) => at + k).filter(i => !hidden.includes(i)).length;
        if (over > 1) this._spans.set(c, over);
        c.colSpan = Math.max(1, left);
        c.style.display = left ? 'table-cell' : 'none';
        if (over === 1) { c.style.textAlign = `var(--_a${at + 1}, start)`; c.style.fontVariantNumeric = `var(--_n${at + 1}, normal)`; }
        at += over;
      }
    }
  }

  /* as cards its parts are blocks, which some screen readers no longer take for a table: they say they are */
  _role(cards) {
    if (cards === !!this._roles && !cards) return;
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
