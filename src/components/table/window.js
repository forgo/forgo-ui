/**
 * window.js — only the rows in view, for forgo-table with thousands of them (table family only).
 *
 * The rows stay real rows of the real table. Those above and below are one empty row each, as high as
 * all of them together, so the scrollbar is right and headings that stay keep working. Rows may
 * differ in height: each is measured when it shows, and what you're looking at never moves for it.
 * It works in the table's own scroller or in the page's. A browser can only make something so high
 * (Firefox: some 17.9 million pixels); beyond that the way is scaled, so the last row is always at the end.
 *
 *   const w = new RowWindow(table, (from, to) => rowElements by index, { onPaint });
 *   w.set(count)      w.stop()      w.show(i)  → row i is in the page and in sight      w.repaint()
 */
import { flatAncestors, flatParent } from '../../shared/flat-tree.js';
import { frameThrottle } from '../../shared/frame.js';
import { Offsets } from '../../shared/offsets.js';

const MOST = 15e6, OVER = 6, GUESS = 38;
const space = () => { const tr = document.createElement('tr'); tr.className = 'forgo-space'; tr.setAttribute('aria-hidden', 'true'); tr.append(document.createElement('td')); return tr; };

export class RowWindow {
  constructor(host, body, scroller, rows) {
    Object.assign(this, { host, body, scroller, rows, count: 0, from: 0, to: 0 });
    this._above = space();
    this._below = space();
    const later = frameThrottle(() => this.paint());
    this._paint = Object.assign(() => later(), { cancel: later.cancel });
    /* a scroll is only heard on what scrolls: it doesn't leave a shadow root, and the page's scroller may be in one */
    this._boxes = [scroller, ...flatAncestors(host), document, window];
    for (const box of this._boxes) box.addEventListener('scroll', this._paint, { passive: true });
    window.addEventListener('resize', this._paint);
  }
  stop() {
    this._paint.cancel();
    for (const box of this._boxes) box.removeEventListener('scroll', this._paint);
    window.removeEventListener('resize', this._paint);
    this._above.remove();
    this._below.remove();
  }

  /** So many rows now; heights seen so far make the guess for the rest. */
  set(count) {
    this.count = count;
    this.offsets = new Offsets(count, this._usual ?? GUESS);
    this.paint(true);
  }

  /* what shows: the part of the body between the edges of whatever scrolls */
  _view() {
    const own = this.scroller.scrollHeight > this.scroller.clientHeight + 1 && !this.scroller.classList.contains('fits'), box = this.scroller.getBoundingClientRect();
    const top = own ? Math.max(0, box.top) : 0, bottom = own ? Math.min(innerHeight, box.bottom) : innerHeight, start = (this._above.isConnected ? this._above : this.body).getBoundingClientRect().top;
    return { y: Math.max(0, top - start), high: Math.max(100, bottom - top) };
  }
  /* pixels in the page ↔ pixels of rows */
  get _tall() { return Math.min(MOST, this.offsets.total); }
  _ratio(high) { const { total } = this.offsets; return total <= MOST ? 1 : (total - high) / (MOST - high); }

  paint(force) {
    if (!this.count) { this.body.replaceChildren(); this.from = this.to = 0; return; }
    const { y, high } = this._view(), k = this._ratio(high), at = Math.min(this.offsets.total - 1, y * k);
    const first = this.offsets.at(at), last = this.offsets.at(at + high);
    if (!force && first >= this.from + (this.from ? 2 : 0) && last < this.to - (this.to < this.count ? 2 : 0)) return;        // still well within what's there
    let from = Math.max(0, first - OVER);
    if (from && !(from % 2)) from--;                                   // so every other row stays every other row
    this._render(from, Math.min(this.count, last + 1 + OVER), force, y, at);
  }
  _render(from, to, force, y, at) {
    const { scroller } = this, end = this._own() && to === this.count && scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 2;      // at the very end: stay there
    const now = this.rows(from, to, force), nodes = now.flat();
    this.from = from;
    this.to = to;
    const want = [...(from ? [this._above] : []), ...nodes, ...(to < this.count ? [this._below] : [])], had = [...this.body.children];
    if (want.length !== had.length || want.some((n, i) => n !== had[i])) {
      /* rows that stay aren't touched, so what has the focus keeps it */
      const keep = new Set(want);
      for (const n of had) if (!keep.has(n)) { if (n.contains(document.activeElement)) this.hold(); n.remove(); }
      let before = this.body.firstChild;
      for (const n of want) if (n === before) before = before.nextSibling; else this.body.insertBefore(n, before);
    }
    this._place(y, at);
    /* their real heights */
    let sum = 0, moved = false;
    const anchor = this.offsets.at(at), was = this.offsets.top(anchor);
    now.forEach((row, i) => { const h = row.reduce((s, n) => s + n.getBoundingClientRect().height, 0); sum += h; if (h && this.offsets.set(from + i, h)) moved = true; });
    if (now.length > 3) this._usual = sum / now.length;
    if (!moved) return;
    const drift = this.offsets.top(anchor) - was;
    this._place(y, at + drift);
    if (end) scroller.scrollTop = scroller.scrollHeight; else if (drift && this._ratio(1) === 1 && y > 0 && this._own()) scroller.scrollTop += drift;
  }
  /* the focus was in a row that scrolled away: what scrolls keeps it, so the keys still work */
  hold() { if (this.host._grid) this.host._grid.hold(); else { this.scroller.tabIndex = 0; this.scroller.focus({ preventScroll: true }); } }
  _own() { return this.scroller.scrollHeight > this.scroller.clientHeight + 1; }
  /* the rows go where the eye is, however the way there is scaled */
  _place(y, at) {
    const inside = this.offsets.top(this.to) - this.offsets.top(this.from), above = this._ratio(1) === 1 ? this.offsets.top(this.from) : Math.max(0, Math.min(this._tall - inside, y - (at - this.offsets.top(this.from))));
    const over = this.host._across();                 // exactly as many columns as there are: more would take room too
    for (const tr of [this._above, this._below]) if (tr.firstChild.colSpan !== over) tr.firstChild.colSpan = over;
    this._above.firstChild.style.height = `${above}px`;
    this._below.firstChild.style.height = `${Math.max(0, this._tall - above - inside)}px`;
  }
  repaint() { this._render(this.from, this.to, true, ...this._now()); }
  _now() { const { y, high } = this._view(); return [y, Math.min(this.offsets.total - 1, y * this._ratio(high))]; }

  show(i) {
    if (i >= this.from && i < this.to) return;
    const own = this._own(), { high } = this._view(), top = this.offsets.top(i) - (high - this.offsets.size(i)) / 2, y = Math.max(0, top / this._ratio(high));
    if (own) this.scroller.scrollTop = y;
    else { const start = (this._above.isConnected ? this._above : this.body).getBoundingClientRect().top; let at = flatParent(this.host); while (at && !(at.scrollHeight > at.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(at).overflowY))) at = flatParent(at); (at ?? document.scrollingElement).scrollBy(0, start + y); }
    this.paint();
    if (i < this.from || i >= this.to) { let from = Math.max(0, i - OVER); if (from && !(from % 2)) from--; this._render(from, Math.min(this.count, i + 1 + OVER * 3), false, ...this._now()); }
  }
}
