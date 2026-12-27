/**
 * Offsets — where each row of a very long list starts, when rows differ in height and most have never
 * been measured. Changing one height, finding a row's top and finding the row at a point all take
 * a handful of steps, whatever the length (a Fenwick tree). Pure; no DOM.
 *
 *   const o = new Offsets(100000, 36);     or a function i => px
 *   o.size(i)  o.set(i, px)                 its height; set returns whether it changed (by half a pixel or more)
 *   o.top(i)   o.total                      the sum of what's before it; of all
 *   o.at(y)                                 the row at that height, within 0 … length - 1
 */
export class Offsets {
  constructor(length, estimate = 0) {
    this.length = length;
    this._sizes = new Float64Array(length);
    this._tree = new Float64Array(length + 1);
    const of = typeof estimate === 'function' ? estimate : () => estimate;
    for (let i = 0; i < length; i++) this._sizes[i] = this._tree[i + 1] = of(i);
    for (let i = 1; i <= length; i++) { const up = i + (i & -i); if (up <= length) this._tree[up] += this._tree[i]; }
    this._step = length ? 2 ** Math.floor(Math.log2(length)) : 0;
    this.total = this.top(length);
  }
  size(i) { return this._sizes[i]; }
  set(i, px) {
    const by = px - this._sizes[i];
    if (Math.abs(by) < 0.5) return false;
    this._sizes[i] = px;
    this.total += by;
    for (let k = i + 1; k <= this.length; k += k & -k) this._tree[k] += by;
    return true;
  }
  top(i) { let sum = 0; for (let k = i; k > 0; k -= k & -k) sum += this._tree[k]; return sum; }
  at(y) {
    let i = 0, left = y;
    for (let step = this._step; step; step >>= 1) if (i + step <= this.length && this._tree[i + step] <= left) { i += step; left -= this._tree[i]; }
    return Math.max(0, Math.min(this.length - 1, i));
  }
}
