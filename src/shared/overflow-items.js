/**
 * Overflow items — which children of a scrolling row (or column) are out of
 * view, live: while it scrolls, resizes, or its items change. The scroll area,
 * the tabs' strip and their "⋯" menu all read it.
 *
 *   const over = new OverflowItems(viewport, {
 *     items: () => elements,           // in order
 *     axis: 'x' | 'y',
 *     visible: 1,                      // the share of an item that must show to count as in view
 *     onChange({ before, after, start, end }),   // element lists; start / end: can it scroll that way?
 *   });
 *   over.start() / over.stop()         observe / let go (connect, disconnect)
 *   over.update()                      measure now
 *   over.reveal(item, { pad, behavior })
 *   over.page(±1, { pad, behavior })   the first cut-off item in that direction moves to the near edge
 *
 *   splitItems(view, boxes, { visible })  → { before: [i…], after: [i…] }   pure
 *     view: [start, end]; boxes: [[start, end]…] along the axis, in reading order
 */
import { revealIn } from './scroll.js';
import { isRtl } from './dir.js';

export function splitItems([lo, hi], boxes, { visible = 1 } = {}) {
  const before = [], after = [];
  boxes.forEach(([s, e], i) => {
    const size = Math.max(1, e - s);
    const shown = Math.max(0, Math.min(e, hi) - Math.max(s, lo)) / Math.min(size, Math.max(1, hi - lo));
    if (shown > 0 && shown >= visible - 0.01) return;
    (s + e < lo + hi ? before : after).push(i);
  });
  return { before, after };
}

const same = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);

export class OverflowItems {
  constructor(viewport, { items, axis = 'x', visible = 1, onChange }) {
    this.viewport = viewport;
    Object.assign(this, { items, axis, visible, onChange });
    this.state = { before: [], after: [], start: false, end: false };
    this._schedule = () => { this._frame ||= requestAnimationFrame(() => { this._frame = 0; this.update(); }); };
    this._ro = new ResizeObserver(this._schedule);
  }

  start() {
    this.viewport.addEventListener('scroll', this._schedule, { passive: true });
    this._ro.observe(this.viewport);
    this.update();
  }

  stop() {
    this.viewport.removeEventListener('scroll', this._schedule);
    this._ro.disconnect();
    cancelAnimationFrame(this._frame);
    this._frame = 0;
  }

  /* along the axis in reading order: mirrored for right-to-left rows */
  _box(rect) {
    if (this.axis === 'y') return [rect.top, rect.bottom];
    return this._rtl ? [-rect.right, -rect.left] : [rect.left, rect.right];
  }

  update() {
    const v = this.viewport, x = this.axis === 'x';
    this._rtl = x && isRtl(v);
    const items = this.items();
    const split = splitItems(this._box(v.getBoundingClientRect()), items.map(el => this._box(el.getBoundingClientRect())), this);
    const at = Math.abs(x ? v.scrollLeft : v.scrollTop), max = x ? v.scrollWidth - v.clientWidth : v.scrollHeight - v.clientHeight;
    const next = { before: split.before.map(i => items[i]), after: split.after.map(i => items[i]), start: at > 1, end: at < max - 1 };
    const prev = this.state;
    this.state = next;
    if (next.start !== prev.start || next.end !== prev.end || !same(next.before, prev.before) || !same(next.after, prev.after)) this.onChange?.(next);
    return next;
  }

  reveal(item, { pad = 0, behavior = 'auto' } = {}) {
    if (item) revealIn(this.viewport, item, { axis: this.axis, pad, behavior });
  }

  /* line up on an item rather than stopping mid-way through one */
  page(dir, { pad = 0, behavior = 'smooth' } = {}) {
    const v = this.viewport, x = this.axis === 'x';
    const [lo, hi] = this._box(v.getBoundingClientRect()), size = hi - lo;
    const boxes = this.items().map(el => this._box(el.getBoundingClientRect()));
    let by;
    if (dir > 0) {
      const cut = boxes.find(([s, e]) => e > hi + 1 && s > lo + pad + 1);
      by = cut ? cut[0] - lo - pad : size * 0.8;
    } else {
      const cut = boxes.findLast(([s, e]) => s < lo - 1 && e < hi - pad - 1);
      by = cut ? cut[1] - hi + pad : -size * 0.8;
    }
    v.scrollBy({ [x ? 'left' : 'top']: this._rtl ? -by : by, behavior });
  }
}
