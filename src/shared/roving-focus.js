/**
 * RovingFocus — keyboard navigation for a list of items (menu entries, listbox
 * options). Handles ArrowUp/Down, Home/End, Enter/Space, Escape, Tab, with
 * optional wrap-around and skip-disabled.
 *
 * It owns only the active index and key handling; how an item is "highlighted"
 * (DOM focus vs. virtual active class + scrollIntoView) and "activated" is left
 * to callbacks, since menu focuses real elements while the listbox keeps focus
 * in its search input and tracks a virtual highlight.
 *
 * Usage:
 *   this._roving = new RovingFocus({
 *     getItems: () => this._entries,
 *     onHighlight: (idx, item) => { ...toggle active, focus/scroll... },
 *     onActivate:  (item, idx) => item.click(),
 *     onEscape: () => this.close(),
 *     onTab: () => this.close(),
 *   });
 *   el.addEventListener('keydown', e => this._roving.handleKey(e));
 */
export class RovingFocus {
  /**
   * @param {{
   *   getItems: () => Array,
   *   isDisabled?: (item:any) => boolean,
   *   wrap?: boolean,                 // default true
   *   activateOnSpace?: boolean,      // default true; false where Space must type
   *   onHighlight: (idx:number, item:any) => void,
   *   onActivate?: (item:any, idx:number) => void,
   *   onEscape?: () => void,
   *   onTab?: () => void,
   * }} opts
   */
  constructor(opts) {
    this.opts = opts || {};
    this._idx = -1;
  }

  get index() { return this._idx; }

  setIndex(i) {
    const items = this.opts.getItems();
    this._idx = i;
    if (this._idx >= 0 && this._idx < items.length) {
      this.opts.onHighlight(this._idx, items[this._idx]);
    } else {
      this.opts.onHighlight(-1, null);
    }
  }

  _step(dir) {
    const items = this.opts.getItems();
    const len = items.length;
    if (!len) return;
    const wrap = this.opts.wrap !== false;
    let i = this._idx;
    /* Advance at least once, then skip disabled items, up to len attempts. */
    for (let n = 0; n < len; n++) {
      i = i + dir;
      if (i < 0) i = wrap ? len - 1 : 0;
      else if (i >= len) i = wrap ? 0 : len - 1;
      if (!this.opts.isDisabled || !this.opts.isDisabled(items[i])) break;
    }
    this.setIndex(i);
  }

  _edge(start) {
    const items = this.opts.getItems();
    const len = items.length;
    if (!len) return;
    const dir = start ? 1 : -1;
    let i = start ? -1 : len;
    for (let n = 0; n < len; n++) {
      i += dir;
      if (i < 0 || i >= len) return;
      if (!this.opts.isDisabled || !this.opts.isDisabled(items[i])) break;
    }
    this.setIndex(i);
  }

  /** @returns {boolean} whether the key was handled */
  handleKey(e) {
    const items = this.opts.getItems();
    const len = items.length;
    switch (e.key) {
      case 'ArrowDown': e.preventDefault(); this._step(1); return true;
      case 'ArrowUp':   e.preventDefault(); this._step(-1); return true;
      case 'Home':      e.preventDefault(); this._edge(true); return true;
      case 'End':       e.preventDefault(); this._edge(false); return true;
      case ' ':
        if (this.opts.activateOnSpace === false) return false;
        /* falls through to activation */
      case 'Enter':
        e.preventDefault();
        if (this._idx >= 0 && this._idx < len && this.opts.onActivate) {
          const item = items[this._idx];
          if (!this.opts.isDisabled || !this.opts.isDisabled(item)) {
            this.opts.onActivate(item, this._idx);
          }
        }
        return true;
      case 'Escape':
        e.preventDefault();
        if (this.opts.onEscape) this.opts.onEscape();
        return true;
      case 'Tab':
        if (this.opts.onTab) this.opts.onTab();
        return true;
    }
    return false;
  }
}
