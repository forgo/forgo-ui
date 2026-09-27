/**
 * <forgo-scroll-area> — a scroll container that fades the edges where more
 * content waits, maps the vertical wheel to horizontal scrolling, and
 * reports what's hidden.
 *
 * Usage:
 *   <forgo-scroll-area style="max-height:240px" label="Release notes">…long content…</forgo-scroll-area>
 *   <forgo-scroll-area orientation="horizontal" buttons track-items>
 *     <forgo-badge>One</forgo-badge> <forgo-badge>Two</forgo-badge> …
 *   </forgo-scroll-area>
 *
 * Size it like any block (height / max-height / width on the host).
 *
 * Attributes:
 *   orientation  vertical (default) | horizontal (children in a row) | both
 *   no-fade      no edge fades
 *   scrollbar    thin (default) | hidden | auto
 *   native-wheel horizontal: leave the wheel alone (default maps ↕ to ↔,
 *                handing the wheel back to the page at either end)
 *   buttons      horizontal: ‹ › pointer buttons at overflowing edges
 *                (keyboard users scroll the region or tab through it)
 *   track-items  count fully hidden children in `overflow` events
 *   label        names the scroll region; when it overflows and holds
 *                nothing focusable it becomes a focusable region so the
 *                keyboard can scroll it
 * Events: overflow — detail { start, end, hiddenStart, hiddenEnd } whenever
 *   any of them changes (start/end: content hidden before/after the view)
 * States: :state(overflowing), :state(start), :state(end)
 * Methods: scrollToItem(indexOrElement, { behavior }), scrollByPage(±1);
 *   viewport (the scrolling element)
 *
 * CSS custom properties: --forgo-scroll-area-fade (edge fade size),
 *   --forgo-scroll-area-gap (horizontal item gap), --forgo-scroll-area-thumb,
 *   --forgo-scroll-area-button-bg / -button-fg / -button-size, --forgo-scroll-area-focus-ring
 * Parts: viewport, content, button, button-start, button-end
 */
import { ForgoBase, css } from '../base.js';
import { renderIcon } from '../icon/registry.js';
import { frameThrottle } from '../../shared/frame.js';
import { revealIn } from '../../shared/scroll.js';
import { tabbables } from '../../shared/tabbables.js';
import { setState } from '../../shared/states.js';
import { isRtl } from '../../shared/dir.js';

const styles = css`
  :host { display: flex; flex-direction: column; position: relative; min-width: 0; min-height: 0; }
  .viewport {
    flex: 1 1 auto; min-width: 0; min-height: 0; max-height: inherit; overflow: auto; outline: none;
    border-radius: inherit; overscroll-behavior: contain;
    scrollbar-width: thin;
    scrollbar-color: var(--forgo-scroll-area-thumb, var(--forgo-border-hover, #3f3f46)) transparent;
    --_f: var(--forgo-scroll-area-fade, 24px);
    --_ys: 0px; --_ye: 0px; --_xs: 0px; --_xe: 0px;
  }
  .viewport:focus-visible { box-shadow: var(--forgo-scroll-area-focus-ring, var(--forgo-ring, 0 0 0 1px #09090b, 0 0 0 3px #6d9cff)); }
  :host([scrollbar="hidden"]) .viewport { scrollbar-width: none; }
  :host([scrollbar="auto"]) .viewport { scrollbar-width: auto; scrollbar-color: auto; }
  :host([orientation="horizontal"]) .viewport { overflow-x: auto; overflow-y: hidden; }
  :host(:not([orientation])) .viewport, :host([orientation="vertical"]) .viewport { overflow-x: hidden; overflow-y: auto; }
  :host([orientation="horizontal"]) .content {
    display: flex; align-items: center; width: max-content;
    gap: var(--forgo-scroll-area-gap, var(--forgo-space-2, 8px));
  }
  /* room for an overlay scrollbar under a row */
  :host([orientation="horizontal"]:not([scrollbar="hidden"])) .content { padding-block-end: 8px; }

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

  .btn {
    position: absolute; top: 50%; translate: 0 -50%; z-index: 1;
    display: none; align-items: center; justify-content: center;
    width: var(--forgo-scroll-area-button-size, 24px); height: var(--forgo-scroll-area-button-size, 24px);
    border-radius: 999px; cursor: pointer; user-select: none;
    background: var(--forgo-scroll-area-button-bg, var(--forgo-surface-2, #232329));
    color: var(--forgo-scroll-area-button-fg, var(--forgo-text, #fafafa));
    box-shadow: var(--forgo-shadow-sm, 0 1px 2px rgba(0, 0, 0, 0.4));
  }
  .btn svg { width: 14px; height: 14px; }
  .btn.start { inset-inline-start: 2px; }
  .btn.end { inset-inline-end: 2px; }
  :host(:dir(rtl)) .btn svg { scale: -1 1; }
  :host([buttons][orientation="horizontal"]:state(start)) .btn.start,
  :host([buttons][orientation="horizontal"]:state(end)) .btn.end { display: inline-flex; }
`;


export class ForgoScrollArea extends ForgoBase {
  static observedAttributes = ['label', 'orientation'];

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
    this._viewport.addEventListener('wheel', e => this._onWheel(e), { passive: false });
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
    const yOn = o !== 'horizontal' && maxY > 1, xOn = o !== 'vertical' && maxX > 1;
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
    if (needsStop) v.tabIndex = 0; else v.removeAttribute('tabindex');

    const hidden = this.hasAttribute('track-items') ? this._hidden(horizontal, rtl) : { hiddenStart: 0, hiddenEnd: 0 };
    const next = { start, end, ...hidden };
    const prev = this._state;
    if (Object.keys(next).some(k => next[k] !== prev[k])) {
      this._state = next;
      this.dispatchEvent(new CustomEvent('overflow', { bubbles: true, detail: { ...next } }));
    }
  }

  _hidden(horizontal, rtl) {
    const c = this._viewport.getBoundingClientRect();
    let before = 0, after = 0;
    for (const el of this._slot.assignedElements({ flatten: true })) {
      const r = el.getBoundingClientRect();
      if (horizontal) {
        const left = r.right <= c.left, right = r.left >= c.right;
        if (left) rtl ? after++ : before++;
        if (right) rtl ? before++ : after++;
      } else {
        if (r.bottom <= c.top) before++;
        if (r.top >= c.bottom) after++;
      }
    }
    return { hiddenStart: before, hiddenEnd: after };
  }

  _onWheel(e) {
    if (this.orientation !== 'horizontal' || this.hasAttribute('native-wheel') || e.ctrlKey) return;
    if (Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;   // a real horizontal gesture
    const v = this._viewport;
    const px = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? v.clientWidth : 1);
    const max = v.scrollWidth - v.clientWidth;
    const x = Math.abs(v.scrollLeft);
    const rtl = isRtl(this);
    /* at the end in the wheel's direction: let the page scroll instead */
    if ((px < 0 && x <= 0) || (px > 0 && x >= max - 1)) return;
    e.preventDefault();
    v.scrollLeft += rtl ? -px : px;
  }

  /** Scroll by most of a view: dir = +1 toward the end, -1 toward the start. */
  scrollByPage(dir = 1, { behavior = 'smooth' } = {}) {
    const v = this._viewport;
    if (this.orientation === 'horizontal') {
      const d = dir * v.clientWidth * 0.8;
      v.scrollBy({ left: isRtl(this) ? -d : d, behavior });
    } else {
      v.scrollBy({ top: dir * v.clientHeight * 0.8, behavior });
    }
  }

  /** Bring a child (by index or element) fully into view, clear of the fades. */
  scrollToItem(target, { behavior = 'smooth' } = {}) {
    const el = typeof target === 'number' ? this._slot.assignedElements({ flatten: true })[target] : target;
    if (!el) return;
    const pad = this.hasAttribute('no-fade') ? 0 : parseFloat(getComputedStyle(this._viewport).getPropertyValue('--_f')) || 0;
    const axes = this.orientation === 'both' ? ['y', 'x'] : [this.orientation === 'horizontal' ? 'x' : 'y'];
    for (const axis of axes) revealIn(this._viewport, el, { axis, pad, behavior });
  }
}

customElements.define('forgo-scroll-area', ForgoScrollArea);
