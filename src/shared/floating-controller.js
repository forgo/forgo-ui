/**
 * FloatingController — owns the open/measure/position/reveal/auto-update/teardown
 * lifecycle for an anchored floating panel (menus, popovers, tooltips, combo
 * dropdowns).
 *
 * Wraps the low-level positioning primitives (position/autoUpdate) so each
 * component stops re-implementing the same "hide for measurement → add .open →
 * position → reveal → autoUpdate(onHide)" dance.
 *
 * The component still creates and owns the panel element; this controller just
 * drives it. Every managed panel is stamped with `data-forgo-floating` so the
 * focus trap (and anything else) can recognise body-appended floating panels by
 * marker instead of by hard-coded class name.
 *
 * Usage:
 *   this._floating = new FloatingController(trigger, panel, {
 *     placement: 'bottom-start', offset: 2, matchWidth: true,
 *     onHide: () => this.close(),
 *   });
 *   this._floating.open();   // measure, position, reveal, start auto-update
 *   this._floating.close();  // hide, stop auto-update
 *   this._floating.destroy();
 */
import { position, autoUpdate } from './positioning.js';

export class FloatingController {
  /**
   * @param {HTMLElement} anchor - element the panel is positioned against
   * @param {HTMLElement} panel  - the floating panel (already in the DOM)
   * @param {{
   *   placement?: string, offset?: number, padding?: number,
   *   matchWidth?: boolean, openClass?: string, onHide?: Function,
   *   onReposition?: (pos:{x:number,y:number,placement:string}) => void,
   * }} [opts]
   */
  constructor(anchor, panel, opts) {
    this.anchor = anchor;
    this.panel = panel;
    this.opts = opts || {};
    this._openClass = this.opts.openClass || 'open';
    this._cleanup = null;
    this._isOpen = false;
    panel.setAttribute('data-forgo-floating', '');
  }

  get isOpen() { return this._isOpen; }

  /** Recompute and apply the panel's position. */
  reposition() {
    const pos = position(this.anchor, this.panel, {
      placement: this.opts.placement || 'bottom',
      offset: this.opts.offset != null ? this.opts.offset : 4,
      padding: this.opts.padding,
    });
    this.panel.style.left = pos.x + 'px';
    this.panel.style.top = pos.y + 'px';
    if (this.opts.matchWidth) this.panel.style.width = this.anchor.offsetWidth + 'px';
    this.panel.dataset.placement = pos.placement;
    if (this.opts.onReposition) this.opts.onReposition(pos);
    return pos;
  }

  /** Show the panel: measure hidden, position, reveal, then auto-update. */
  open() {
    if (this._isOpen) return;
    this._isOpen = true;
    /* Measure with visibility:hidden so offsetWidth/Height are real but no flash. */
    this.panel.style.visibility = 'hidden';
    this.panel.classList.add(this._openClass);
    this.reposition();
    this.panel.style.visibility = '';
    this._cleanup = autoUpdate(
      this.anchor, this.panel,
      () => this.reposition(),
      { onHide: this.opts.onHide },
    );
  }

  /** Hide the panel and stop tracking position. */
  close() {
    if (!this._isOpen) return;
    this._isOpen = false;
    this.panel.classList.remove(this._openClass);
    if (this._cleanup) { this._cleanup(); this._cleanup = null; }
  }

  destroy() {
    this.close();
    this.anchor = null;
    this.panel = null;
  }
}
