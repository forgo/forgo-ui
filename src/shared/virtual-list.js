/**
 * Virtual list — render only the rows in view (plus an overscan margin) of a
 * long, fixed-row-height list inside a scrolling viewport. Short lists render
 * every row as plain DOM (find-in-page, no spacer), long ones virtualize.
 *
 *   const list = new VirtualList(viewport, {
 *     render: i => rowElement,     // build row i (called again whenever it re-enters view)
 *     itemHeight: 26,              // px, every row (virtual mode sets it on each row)
 *     threshold: 100,              // virtualize above this many rows
 *     overscan: 8,                 // extra rows above / below the view
 *     header: i => element | null, // optional: a heading before row i (plain mode only, e.g. option groups)
 *   });
 *   list.setCount(n);              // (re)build for n rows; scroll resets to the top
 *   list.itemAt(i)                 // the row's element while rendered, else null
 *   list.scrollToIndex(i)          // bring row i into view (rendering it) → its element
 *   list.refresh()                 // re-render the rows in view (their data changed)
 *   list.destroy()
 *
 * Virtual rows get aria-posinset / aria-setsize so assistive tech still hears
 * "12 of 5000". Row ids are the caller's (keep them index-stable so
 * aria-activedescendant can point at a row after scrollToIndex).
 */
import { frameThrottle } from './frame.js';
import { revealIn } from './scroll.js';

export class VirtualList {
  constructor(viewport, { render, itemHeight = 26, threshold = 100, overscan = 8, header = null } = {}) {
    this.viewport = viewport;
    this._render = render;
    this._h = itemHeight;
    this._threshold = threshold;
    this._overscan = overscan;
    this._header = header;
    this.count = 0;
    this.virtual = false;
    this._rows = new Map();
    this._range = [0, 0];
    this._onScroll = frameThrottle(() => this._paint());
    viewport.addEventListener('scroll', this._onScroll, { passive: true });
  }

  setCount(n) {
    this.count = n;
    this.virtual = n > this._threshold;
    this._rows = new Map();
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
    this._spacer = document.createElement('div');
    this._spacer.style.cssText = `position:relative;height:${n * this._h}px`;
    this._window = document.createElement('div');
    this._window.style.cssText = 'position:absolute;left:0;right:0;top:0';
    this._spacer.append(this._window);
    this.viewport.replaceChildren(this._spacer);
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
    const top = i * this._h, st = this.viewport.scrollTop, vh = this._viewHeight();
    if (top < st) this.viewport.scrollTop = top;
    else if (top + this._h > st + vh) this.viewport.scrollTop = top + this._h - vh;
    this._paint();
    return this.itemAt(i);
  }

  refresh() {
    if (this.virtual) this._paint(true);
    else this.setCount(this.count);
  }

  destroy() {
    this._onScroll.cancel();
    this.viewport.removeEventListener('scroll', this._onScroll);
  }

  _viewHeight() { return this.viewport.clientHeight || this._h * 10; }

  _paint(force = false) {
    if (!this.virtual) return;
    const st = this.viewport.scrollTop, vh = this._viewHeight();
    const start = Math.max(0, Math.floor(st / this._h) - this._overscan);
    const end = Math.min(this.count, Math.ceil((st + vh) / this._h) + this._overscan);
    if (!force && start === this._range[0] && end === this._range[1]) return;
    this._range = [start, end];
    const next = new Map();
    const nodes = [];
    for (let i = start; i < end; i++) {
      /* rows still in view are kept (focus / hover state survives scrolling) */
      const row = (!force && this._rows.get(i)) || this._render(i);
      row.style.height = `${this._h}px`;
      row.setAttribute('aria-posinset', String(i + 1));
      row.setAttribute('aria-setsize', String(this.count));
      next.set(i, row);
      nodes.push(row);
    }
    this._rows = next;
    this._window.style.transform = `translateY(${start * this._h}px)`;
    this._window.replaceChildren(...nodes);
  }
}
