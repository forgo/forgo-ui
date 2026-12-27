/**
 * Virtual list — render only the rows in view (plus an overscan margin) of a
 * long list inside a scrolling viewport. Rows may differ in height: each is
 * measured once rendered (and re-measured when it resizes), positions are
 * prefix sums of the known / estimated heights, and the row at a scroll
 * position is found by binary search. Short lists render every row as plain
 * DOM (find-in-page, no spacer).
 *
 *   const list = new VirtualList(viewport, {
 *     render: i => rowElement,     // build row i (called again whenever it re-enters view)
 *     itemHeight: 26,              // estimate (px) for rows not yet measured — a number,
 *                                  // or i => px when you know roughly (a heading row, a two-line row)
 *     threshold: 100,              // virtualize above this many rows
 *     overscan: 8,                 // extra rows above / below the view
 *     header: i => element | null, // optional: a heading before row i (e.g. option groups); in a virtual list the one you're
 *                                  // under also sticks to the top
 *     headerFor: i => element | null, // optional: that heading, for row i
 *   });
 *   list.setCount(n)               // (re)build for n rows; scroll resets to the top
 *   list.itemAt(i)                 // the row's element while rendered, else null
 *   list.scrollToIndex(i)          // bring row i into view (rendering it) → its element
 *   list.refresh()                 // re-render the rows in view (their data changed)
 *   list.destroy()
 *
 * Virtual rows get aria-posinset / aria-setsize so assistive tech still hears
 * "12 of 5000". Row ids are the caller's (keep them index-stable so
 * aria-activedescendant can point at a row after scrollToIndex). When measured
 * heights differ from the estimates above the view, the scroll position is
 * corrected so what you're looking at doesn't move.
 */
import { frameThrottle } from './frame.js';
import { revealIn } from './scroll.js';

export class VirtualList {
  constructor(viewport, { render, itemHeight = 26, threshold = 100, overscan = 8, header = null, headerFor = null } = {}) {
    this.viewport = viewport;
    this._render = render;
    this._estimate = typeof itemHeight === 'function' ? itemHeight : () => itemHeight;
    this._threshold = threshold;
    this._overscan = overscan;
    this._header = header;
    this._headerFor = headerFor;
    this._heads = new Map();
    this.count = 0;
    this.virtual = false;
    this._rows = new Map();
    this._range = [0, 0];
    this._sizes = new Float64Array(0);
    this._offsets = new Float64Array(1);   // _offsets[i] = top of row i; [count] = total
    this._validTo = 0;                     // offsets are correct up to and including this index
    this._onScroll = frameThrottle(() => this._paint());
    this._onResize = frameThrottle(() => this._measure());
    this._ro = new ResizeObserver(this._onResize);
    viewport.addEventListener('scroll', this._onScroll, { passive: true });
    viewport.style.overflowAnchor = 'none';     // it keeps the row in view still itself; twice would make it jump
  }

  setCount(n) {
    this.count = n;
    this.virtual = n > this._threshold;
    this._ro.disconnect();
    this._rows = new Map();
    this._heads = new Map();
    this._range = [0, 0];
    this.viewport.scrollTop = 0;
    if (!this.virtual) {
      const nodes = [];
      for (let i = 0; i < n; i++) {
        const head = this._header?.(i);
        if (head) nodes.push(head);
        const row = this._render(i);
        this._rows.set(i, row);
        nodes.push(row);
      }
      this.viewport.replaceChildren(...nodes);
      return;
    }
    this._sizes = new Float64Array(n);
    for (let i = 0; i < n; i++) this._sizes[i] = this._estimate(i);
    this._offsets = new Float64Array(n + 1);
    this._validTo = 0;
    this._spacer = document.createElement('div');
    this._spacer.style.cssText = 'position:relative';
    this._window = document.createElement('div');
    this._window.style.cssText = 'position:absolute;left:0;right:0;top:0';
    /* zero height: it lies over the row it covers, exactly where the real heading would be */
    this._stuck = document.createElement('div');
    this._stuck.style.cssText = 'position:sticky;top:0;height:0;z-index:1';
    this._stuck.setAttribute('aria-hidden', 'true');
    this._spacer.append(this._stuck, this._window);
    this.viewport.replaceChildren(this._spacer);
    this._spacer.style.height = `${this._offset(n)}px`;
    this._paint(true);
  }

  itemAt(i) { return this._rows.get(i) || null; }

  scrollToIndex(i) {
    if (i < 0 || i >= this.count) return null;
    if (!this.virtual) {
      const el = this.itemAt(i);
      if (el) revealIn(this.viewport, el);
      return el;
    }
    /* twice: rendering the row can correct its (estimated) height */
    for (let pass = 0; pass < 2; pass++) {
      const top = this._offset(i), h = this._sizes[i], st = this.viewport.scrollTop, vh = this._viewHeight();
      if (top < st) this.viewport.scrollTop = top;
      else if (top + h > st + vh) this.viewport.scrollTop = top + h - vh;
      this._paint();
    }
    return this.itemAt(i);
  }

  refresh() {
    if (this.virtual) this._paint(true);
    else this.setCount(this.count);
  }

  destroy() {
    this._onScroll.cancel();
    this._onResize.cancel();
    this._ro.disconnect();
    this.viewport.removeEventListener('scroll', this._onScroll);
  }

  _viewHeight() { return this.viewport.clientHeight || this._estimate(0) * 10; }

  /* top of row i (prefix sums, extended lazily from the last valid index) */
  _offset(i) {
    for (let k = this._validTo; k < i; k++) this._offsets[k + 1] = this._offsets[k] + this._sizes[k];
    if (i > this._validTo) this._validTo = i;
    return this._offsets[i];
  }

  /* the row at scroll position y (binary search over the offsets) */
  _indexAt(y) {
    this._offset(this.count);
    let lo = 0, hi = this.count - 1;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (this._offsets[mid] <= y) lo = mid; else hi = mid - 1;
    }
    return lo;
  }

  _paint(force = false) {
    if (!this.virtual || !this.count) return;
    const st = this.viewport.scrollTop, vh = this._viewHeight();
    const first = this._indexAt(st);
    let last = first;
    while (last < this.count - 1 && this._offset(last + 1) < st + vh) last++;
    if (this._headerFor) {
      const head = st > 0 ? this._headerFor(first) : null;
      if ((head?.textContent ?? '') !== this._stuck.textContent) this._stuck.replaceChildren(...(head ? [head] : []));
    }
    const start = Math.max(0, first - this._overscan);
    const end = Math.min(this.count, last + 1 + this._overscan);
    if (!force && start === this._range[0] && end === this._range[1]) return;
    this._range = [start, end];
    const next = new Map(), heads = new Map();
    const nodes = [];
    for (let i = start; i < end; i++) {
      /* rows still in view are kept (focus / hover state survives scrolling) */
      const row = (!force && this._rows.get(i)) || this._render(i);
      row.setAttribute('aria-posinset', String(i + 1));
      row.setAttribute('aria-setsize', String(this.count));
      const head = (!force && this._heads.get(i)) || this._header?.(i);
      if (head) { heads.set(i, head); nodes.push(head); }
      next.set(i, row);
      nodes.push(row);
    }
    this._ro.disconnect();
    this._rows = next;
    this._heads = heads;
    this._window.style.transform = `translateY(${this._offset(start)}px)`;
    this._window.replaceChildren(...nodes);
    for (const row of nodes) this._ro.observe(row);
    this._measure();
  }

  /* real heights of the rendered rows → sizes; keep the first visible row still */
  _measure() {
    if (!this.virtual || !this._rows.size) return;
    const st = this.viewport.scrollTop;
    const anchor = this._indexAt(st), anchorTop = this._offset(anchor);
    let changedFrom = Infinity;
    for (const [i, row] of this._rows) {
      /* a heading is part of its first row's height */
      const h = row.getBoundingClientRect().height + (this._heads.get(i)?.getBoundingClientRect().height ?? 0);
      if (h > 0 && Math.abs(h - this._sizes[i]) > 0.5) { this._sizes[i] = h; changedFrom = Math.min(changedFrom, i); }
    }
    if (changedFrom === Infinity) return;
    this._validTo = Math.min(this._validTo, changedFrom);
    this._spacer.style.height = `${this._offset(this.count)}px`;
    this._window.style.transform = `translateY(${this._offset(this._range[0])}px)`;
    const drift = this._offset(anchor) - anchorTop;
    if (drift && anchor > 0) this.viewport.scrollTop = st + drift;
  }
}
