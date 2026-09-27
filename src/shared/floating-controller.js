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
 * drives it.
 *
 * Focus safety: panels are appended to <body>, far from their anchor in
 * document order. If a panel closes while focus is inside it, focus would be
 * stranded (it drops to <body>, and the next Tab leaves the page for the
 * browser UI). close() therefore returns focus to the anchor's control. When
 * that happens during a Tab keydown, the browser's default Tab then continues
 * from the anchor — so Tab / Shift+Tab out of a panel reach the anchor's real
 * neighbours. Opt out with `restoreFocus: false`.
 *
 * The anchor may be an element or a virtual anchor ({ getBoundingClientRect,
 * contextElement? } — see positioning.virtualAnchor), e.g. the pointer.
 *
 * `topLayer: true` renders the panel in the browser's top layer via the
 * Popover API (the panel gets popover="manual"). The panel can then live
 * anywhere — e.g. inside a component's shadow root, next to its input, so
 * aria-controls / aria-activedescendant resolve — and still escape clipping
 * and stacking contexts. Falls back to plain fixed positioning where the
 * Popover API is unavailable. The panel's CSS must reset the UA popover box
 * (inset: auto; margin: 0). Every managed panel is stamped with `data-forgo-floating` so the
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
import { focusControl, focusIsWithin } from './trigger.js';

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
    this._topLayer = !!this.opts.topLayer && typeof panel.showPopover === 'function';
    if (this._topLayer) panel.setAttribute('popover', 'manual');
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
    if (this.opts.matchWidth) this.panel.style.width = this.anchor.getBoundingClientRect().width + 'px';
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
    if (this._topLayer && !this.panel.matches(':popover-open')) this.panel.showPopover();
    this.panel.classList.add(this._openClass);
    this.reposition();
    this.panel.style.visibility = '';
    this._cleanup = autoUpdate(
      this.anchor, this.panel,
      () => this.reposition(),
      { onHide: this.opts.onHide },
    );
  }

  /** Hide the panel and stop tracking position; never strand focus inside it. */
  close() {
    if (!this._isOpen) return;
    const hadFocus = this.opts.restoreFocus !== false && focusIsWithin(this.panel);
    this._isOpen = false;
    this.panel.classList.remove(this._openClass);
    if (this._topLayer && this.panel.matches(':popover-open')) this.panel.hidePopover();
    if (this._cleanup) { this._cleanup(); this._cleanup = null; }
    /* virtual anchors (a point) can't take focus: fall back to their context element */
    const focusTarget = this.anchor instanceof Element ? this.anchor : this.anchor?.contextElement;
    if (hadFocus && focusTarget) focusControl(focusTarget, { preventScroll: true });
  }

  destroy() {
    this.close();
    this.anchor = null;
    this.panel = null;
  }
}
