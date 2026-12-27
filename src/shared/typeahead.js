/**
 * Typeahead — type characters to jump to a matching item (WAI-ARIA APG:
 * listbox, menu, tree). Keystrokes within `timeout` ms build a prefix;
 * repeating one character cycles through the items starting with it. With
 * `cycle: false`, only when nothing starts with it twice: in a list of numbers
 * "22" is 22, not the second 2.
 *
 *   const ta = new Typeahead();
 *   if (Typeahead.isChar(e)) {
 *     const i = ta.next(e.key, labels, currentIndex);   // -1 when nothing matches
 *     if (i >= 0) focus(items[i]);
 *   }
 */
export class Typeahead {
  /** @param {{ timeout?: number, now?: () => number }} [opts] `now` is injectable for tests */
  constructor({ timeout = 500, cycle = true, now = () => performance.now() } = {}) {
    this.timeout = timeout;
    this.cycle = cycle;
    this._now = now;
    this._buf = '';
    this._at = -Infinity;
  }

  /** A printable character with no command modifier (Space only mid-search). */
  static isChar(e, ta) {
    if (e.key.length !== 1 || e.ctrlKey || e.metaKey || e.altKey) return false;
    return e.key !== ' ' || !!ta?.active;
  }

  get active() { return this._buf !== '' && this._now() - this._at <= this.timeout; }

  reset() { this._buf = ''; }

  /**
   * @param {string} char       the typed character
   * @param {string[]} labels   item labels, in order (disabled ones as '' to skip)
   * @param {number} from       the current index (-1 for none)
   * @returns {number}          matching index, or -1
   */
  next(char, labels, from = -1) {
    const t = this._now();
    if (t - this._at > this.timeout) this._buf = '';
    this._at = t;
    this._buf += char.toLowerCase();
    const n = labels.length;
    if (!n) return -1;
    const starts = q => labels.findIndex(l => l && l.trim().toLowerCase().startsWith(q));
    if (!this.cycle) { const i = starts(this._buf); if (i >= 0) return i; }
    const cycling = [...this._buf].every(c => c === this._buf[0]);
    const q = cycling ? this._buf[0] : this._buf;
    /* a fresh or cycling search starts after the current item; a longer
       prefix may still match the current one */
    const start = cycling ? from + 1 : Math.max(from, 0);
    for (let k = 0; k < n; k++) {
      const i = (((start + k) % n) + n) % n;
      if (labels[i] && labels[i].trim().toLowerCase().startsWith(q)) return i;
    }
    return -1;
  }
}
