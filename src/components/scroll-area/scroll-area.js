/**
 * A scroll container that fades the edges where more content waits, maps the
 * vertical wheel to horizontal scrolling, and reports what's hidden.
 *
 *   <forgo-scroll-area label="Release notes" style="max-height:240px">…</forgo-scroll-area>
 *   <forgo-scroll-area orientation="horizontal" buttons track-items>
 *     <forgo-badge>One</forgo-badge>
 *     <forgo-badge>Two</forgo-badge>
 *   </forgo-scroll-area>
 *
 * Size it like any block (height / max-height / width on the host). A labelled
 * region that overflows with nothing focusable inside becomes a Tab stop so the
 * keyboard can scroll it.
 *
 * @tag forgo-scroll-area
 * @attr {'vertical'|'horizontal'|'both'} [orientation=vertical] - Scroll axis (horizontal lays children in a row).
 * @attr {boolean} no-fade - No edge fades.
 * @attr {'thin'|'hidden'|'auto'} [scrollbar=thin] - Scrollbar style.
 * @attr {boolean} native-wheel - Horizontal: leave the wheel alone (default maps ↕ to ↔).
 * @attr {boolean} buttons - Horizontal: ‹ › buttons beside the row while it overflows (they line up on an item, and replace the scrollbar unless `scrollbar` is set).
 * @attr {boolean} track-items - Count fully hidden children in overflow events.
 * @attr {string} label - Names the scroll region.
 * @prop {HTMLElement} viewport - The scrolling element.
 * @method scrollToItem(indexOrElement, options) - Reveal a child (also scrollByPage(±1)).
 * @event overflow - Edges or hidden counts changed (detail { start, end, hiddenStart, hiddenEnd }).
 * @slot - The content.
 * @csspart viewport - The scrolling element.
 * @csspart content - The content box.
 * @csspart button - Both scroll buttons.
 * @csspart button-start - The start button.
 * @csspart button-end - The end button.
 * @cssstate overflowing - Content overflows.
 * @cssstate start - Content hidden before the view.
 * @cssstate end - Content hidden after the view.
 */
import { ForgoBase, css } from '../base.js';
import { renderIcon } from '../icon/registry.js';
import { frameThrottle } from '../../shared/frame.js';
import { revealIn, wheelAcross } from '../../shared/scroll.js';
import { OverflowItems } from '../../shared/overflow-items.js';
import { tabbables } from '../../shared/tabbables.js';
import { setState } from '../../shared/states.js';
import { isRtl } from '../../shared/dir.js';
import { borderHover, hoverBg, ring } from '../../shared/look.js';
import { space } from '../../shared/shape.js';

const styles = css`
  :host { display: flex; flex-direction: column; position: relative; min-width: 0; min-height: 0; }
  .viewport {
    position: relative;      /* so what's positioned inside it is clipped and scrolls too */
    flex: 1 1 auto; min-width: 0; min-height: 0; max-height: inherit; overflow: auto; outline: none;
    border-radius: inherit; overscroll-behavior: var(--forgo-scroll-area-overscroll, auto);
    scrollbar-width: thin;
    scrollbar-color: var(--forgo-scroll-area-thumb, ${borderHover}) transparent;
    --_f: var(--forgo-scroll-area-fade, 24px);
    --_ys: 0px; --_ye: 0px; --_xs: 0px; --_xe: 0px;
  }
  .viewport:focus-visible { box-shadow: var(--forgo-scroll-area-focus-ring, ${ring}); }
  /* buttons do a scrollbar's job: without one unless it's asked for */
  :host([scrollbar="hidden"]) .viewport, :host([buttons]:not([scrollbar])) .viewport { scrollbar-width: none; }
  :host([scrollbar="auto"]) .viewport { scrollbar-width: auto; scrollbar-color: auto; }
  :host([orientation="horizontal"]) .viewport { overflow-x: auto; overflow-y: hidden; }
  :host(:not([orientation])) .viewport, :host([orientation="vertical"]) .viewport { overflow-x: hidden; overflow-y: auto; }
  :host([orientation="horizontal"]) .content {
    display: flex; align-items: center; width: max-content;
    gap: var(--forgo-scroll-area-gap, var(--forgo-space-2, 8px));
  }
  /* room for an overlay scrollbar under a row */
  :host([orientation="horizontal"]:not([scrollbar="hidden"]):not([buttons]:not([scrollbar]))) .content { padding-block-end: ${space(8)}; }

  /* edge fades: a mask, so they work over any background */
  :host(:state(overflowing):not([no-fade])) .viewport {
    -webkit-mask-image:
      linear-gradient(to bottom, transparent, #000 var(--_ys), #000 calc(100% - var(--_ye)), transparent),   /* lint-ok: mask alpha */
      linear-gradient(to right, transparent, #000 var(--_xs), #000 calc(100% - var(--_xe)), transparent);   /* lint-ok: mask alpha */
    -webkit-mask-composite: source-in;
    mask-image:
      linear-gradient(to bottom, transparent, #000 var(--_ys), #000 calc(100% - var(--_ye)), transparent),   /* lint-ok: mask alpha */
      linear-gradient(to right, transparent, #000 var(--_xs), #000 calc(100% - var(--_xe)), transparent);   /* lint-ok: mask alpha */
    mask-composite: intersect;
  }
  :host(:state(y-start)) .viewport { --_ys: var(--_f); }
  :host(:state(y-end)) .viewport { --_ye: var(--_f); }
  :host(:state(x-left)) .viewport { --_xs: var(--_f); }
  :host(:state(x-right)) .viewport { --_xe: var(--_f); }

  /* the buttons have columns of their own, there whenever the row overflows — so
     nothing is covered, and nothing shifts as an end is reached */
  :host([buttons][orientation="horizontal"]:state(overflowing)) { flex-direction: row; align-items: center; gap: var(--forgo-scroll-area-button-gap, ${space(4)}); }
  .btn {
    display: none; flex: none; align-items: center; justify-content: center; order: 1;
    width: var(--forgo-scroll-area-button-size, var(--forgo-control-h-sm, 28px)); height: var(--forgo-scroll-area-button-size, var(--forgo-control-h-sm, 28px));
    border-radius: var(--forgo-scroll-area-button-radius, var(--forgo-radius-control, 4px)); cursor: pointer; user-select: none;
    background: var(--forgo-scroll-area-button-bg, transparent);
    color: var(--forgo-scroll-area-button-fg, var(--forgo-fg-2, light-dark(#52525b, #a1a1aa)));
    transition: opacity var(--forgo-transition, 150ms ease), background var(--forgo-transition, 150ms ease);
  }
  .btn.start { order: -1; }
  .btn:hover { background: var(--forgo-scroll-area-button-bg-hover, ${hoverBg}); color: var(--forgo-fg, light-dark(#18181b, #fafafa)); }
  .btn svg { width: 16px; height: 16px; }
  :host(:dir(rtl)) .btn svg { scale: -1 1; }
  :host([buttons][orientation="horizontal"]:state(overflowing)) .btn { display: inline-flex; }
  :host(:not(:state(start))) .btn.start, :host(:not(:state(end))) .btn.end { opacity: 0.35; pointer-events: none; }
  /* level with the row, not with the row plus its scrollbar */
  :host([scrollbar="thin"]) .btn, :host([scrollbar="auto"]) .btn { margin-block-end: ${space(8)}; }
`;


export class ForgoScrollArea extends ForgoBase {
  static observedAttributes = ['label', 'orientation', 'buttons', 'native-wheel'];

  constructor() {
    super();
    this._internals = this.attachInternals();
    const root = this.createShadow(styles);
    root.innerHTML = '<div class="viewport" part="viewport"><div class="content" part="content"><slot></slot></div></div>'
      + '<span class="btn start" part="button button-start" aria-hidden="true"></span>'
      + '<span class="btn end" part="button button-end" aria-hidden="true"></span>';
    this._viewport = root.querySelector('.viewport');
    this._content = root.querySelector('.content');
    this._slot = root.querySelector('slot');
    for (const [sel, icon, dir] of [['.btn.start', 'chevron-left', -1], ['.btn.end', 'chevron-right', 1]]) {
      const b = root.querySelector(sel);
      b.innerHTML = renderIcon(icon); // tenet-ok: registry SVG
      b.addEventListener('pointerdown', e => e.preventDefault());   // keep focus where it is
      b.addEventListener('click', () => this.scrollByPage(dir));
    }
    this._state = {};
    this._measure = frameThrottle(() => this._update());
    this._viewport.addEventListener('scroll', this._measure, { passive: true });
    this._onWheel = e => wheelAcross(this._viewport, e);
    this._over = new OverflowItems(this._viewport, { items: () => this._slot.assignedElements({ flatten: true }), visible: 0.01 });
    this._ro = new ResizeObserver(this._measure);
    this._slot.addEventListener('slotchange', this._measure);
  }

  connectedCallback() {
    this._ro.observe(this._viewport);
    this._ro.observe(this._content);
    this._syncLabel();
    this._update();
  }

  disconnectedCallback() { this._ro.disconnect(); this._measure.cancel(); }

  attributeChangedCallback() { this._syncLabel(); if (this.isConnected) this._update(); }

  /* a wheel listener that may block costs scrolling performance: only where it's needed */
  _syncWheel(on) {
    if (on === !!this._wheeling) return;
    this._wheeling = on;
    this._viewport[on ? 'addEventListener' : 'removeEventListener']('wheel', this._onWheel, { passive: false });
  }

  get viewport() { return this._viewport; }
  get orientation() { return this.getAttribute('orientation') || 'vertical'; }


  _syncLabel() {
    const label = this.getAttribute('label');
    if (label) { this._viewport.setAttribute('aria-label', label); this._viewport.setAttribute('role', 'region'); }
    else { this._viewport.removeAttribute('aria-label'); this._viewport.removeAttribute('role'); }
  }

  _update() {
    const v = this._viewport;
    const o = this.orientation;
    const maxY = v.scrollHeight - v.clientHeight, maxX = v.scrollWidth - v.clientWidth;
    const y = v.scrollTop, x = Math.abs(v.scrollLeft);       // RTL scrollLeft runs negative
    /* the buttons' own columns don't count: without them it might fit */
    const spare = o === 'horizontal' && this.hasAttribute('buttons') ? this.clientWidth - v.clientWidth : 0;
    const yOn = o !== 'horizontal' && maxY > 1, xOn = o !== 'vertical' && maxX - spare > 1;
    this._over.axis = o === 'horizontal' ? 'x' : 'y';
    this._syncWheel(o === 'horizontal' && xOn && !this.hasAttribute('native-wheel'));
    const yStart = yOn && y > 1, yEnd = yOn && y < maxY - 1;
    const xStart = xOn && x > 1, xEnd = xOn && x < maxX - 1;
    const rtl = isRtl(this);
    setState(this._internals, 'overflowing', yOn || xOn);
    setState(this._internals, 'y-start', yStart);
    setState(this._internals, 'y-end', yEnd);
    setState(this._internals, 'x-left', rtl ? xEnd : xStart);
    setState(this._internals, 'x-right', rtl ? xStart : xEnd);
    const horizontal = o === 'horizontal';
    const start = horizontal ? xStart : yStart, end = horizontal ? xEnd : yEnd;
    setState(this._internals, 'start', start);
    setState(this._internals, 'end', end);

    /* keyboard access to an overflowing region with nothing focusable in it */
    const needsStop = (yOn || xOn) && !tabbables(this).some(el => el !== v);
    /* -1, not nothing: browsers make a scrolling box a Tab stop of their own accord, some even with controls inside */
    v.tabIndex = needsStop ? 0 : -1;

    const { before, after } = this.hasAttribute('track-items') ? this._over.update() : { before: [], after: [] };
    const hidden = { hiddenStart: before.length, hiddenEnd: after.length };
    const next = { start, end, ...hidden };
    const prev = this._state;
    if (Object.keys(next).some(k => next[k] !== prev[k])) {
      this._state = next;
      this.dispatchEvent(new CustomEvent('overflow', { bubbles: true, detail: { ...next } }));
    }
  }

  /** Scroll by about a view, lining up on an item: dir = +1 toward the end, -1 toward the start. */
  scrollByPage(dir = 1, { behavior = 'smooth' } = {}) {
    this._over.axis = this.orientation === 'horizontal' ? 'x' : 'y';
    this._over.update();
    this._over.page(dir, { pad: this._pad(), behavior });
  }

  _pad() { return this.hasAttribute('no-fade') ? 0 : parseFloat(getComputedStyle(this._viewport).getPropertyValue('--_f')) || 0; }

  /** Bring a child (by index or element) fully into view, clear of the fades. */
  scrollToItem(target, { behavior = 'smooth' } = {}) {
    const el = typeof target === 'number' ? this._slot.assignedElements({ flatten: true })[target] : target;
    if (!el) return;
    const pad = this._pad();
    const axes = this.orientation === 'both' ? ['y', 'x'] : [this.orientation === 'horizontal' ? 'x' : 'y'];
    for (const axis of axes) revealIn(this._viewport, el, { axis, pad, behavior });
  }
}

customElements.define('forgo-scroll-area', ForgoScrollArea);
