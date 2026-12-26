/**
 * An application shell: header, footer, left / right side columns and a main
 * column, each with its own header, footer and scroll area — so every region
 * is exactly as big as it needs to be and only the right things scroll.
 *
 *   <forgo-layout resizable="left">
 *     <header slot="header">…</header>
 *     <nav slot="left" aria-label="Sections">…</nav>
 *     <main>…</main>
 *     <aside slot="right" aria-label="Details">…</aside>
 *     <footer slot="footer">…</footer>
 *   </forgo-layout>
 *
 * By default it fills the window (fixed to the viewport, dvh-sized), so the
 * document itself never scrolls whatever the page CSS says; `fill="container"`
 * fills its parent instead (a panel, a demo). Empty regions take no space.
 * Landmarks come from your content (<header>, <nav>, <main>…): the layout's
 * own wrappers carry no roles.
 *
 * Side columns can be resized (a WAI-ARIA window-splitter handle: arrows,
 * Shift/PageUp/PageDown, Home/End, drag, Escape to cancel) and collapsed
 * (Enter / double-click on the handle, the *-collapsed attributes or toggle()).
 * A collapsed side keeps its handle, so the keyboard can reopen it; collapsed
 * content is inert, and focus inside it moves to the handle first.
 * In RTL the columns follow the writing direction: "left" is the start side.
 *
 * It publishes its geometry, for your CSS (inherited by everything inside it;
 * written to its own :host sheet, never to its style attribute):
 *   --forgo-layout-header-size / -footer-size      measured row heights
 *   --forgo-layout-left-size / -right-size         configured side widths — while the column exists
 *                                                  (even collapsed) or its *-size is set
 *   --forgo-layout-left-current / -right-current   the widths now
 *   --forgo-layout-body-top|right|bottom|left      viewport insets of the area between header and footer
 *   --forgo-layout-main-top|right|bottom|left      viewport insets of the main column
 * e.g. confine a drawer between the header and footer:
 *   .app-drawer { --forgo-drawer-inset-top: var(--forgo-layout-body-top); … }
 * (a drawer placed *in* a column needs none of this: `within` measures it).
 *
 * @tag forgo-layout
 * @attr {'viewport'|'container'} [fill=viewport] - Fill the window, or the parent element.
 * @attr {number} [left-size=240] - Left column width (px).
 * @attr {number} [right-size=240] - Right column width (px).
 * @attr {number} [left-min=120] - Smallest left width when resizing (px).
 * @attr {number} [left-max=480] - Largest left width when resizing (px).
 * @attr {number} [right-min=120] - Smallest right width when resizing (px).
 * @attr {number} [right-max=480] - Largest right width when resizing (px).
 * @attr {'left'|'right'|'both'} resizable - Which side columns get a resize handle (a bare attribute = both).
 * @attr {number} [step=10] - Keyboard resize step (px); Shift / PageUp / PageDown move ten steps.
 * @attr {string} [left-label=Resize left column] - The left handle's accessible name.
 * @attr {string} [right-label=Resize right column] - The right handle's accessible name.
 * @attr {boolean} left-collapsed - The left column is collapsed.
 * @attr {boolean} right-collapsed - The right column is collapsed.
 * @method toggle(side, force) - Collapse or restore a side ('left' | 'right'); force true collapses.
 * @method scrollerOf(region) - The scrolling element of 'main', 'left' or 'right'.
 * @command --toggle-left - Collapse or restore the left side.
 * @command --toggle-right - Collapse or restore the right side.
 * @event input - A side is being resized (detail { side, size }).
 * @event change - A resize was committed (detail { side, size }).
 * @event toggle - A side collapsed or reopened (detail { side, collapsed }).
 * @slot - The main content.
 * @slot header - The top bar, full width.
 * @slot footer - The bottom bar, full width.
 * @slot left - The left column's content (scrolls on its own).
 * @slot right - The right column's content (scrolls on its own).
 * @slot left-header - Pinned above the left column's content.
 * @slot left-footer - Pinned below the left column's content.
 * @slot main-header - Pinned above the main content.
 * @slot main-footer - Pinned below the main content.
 * @slot right-header - Pinned above the right column's content.
 * @slot right-footer - Pinned below the right column's content.
 * @csspart header - The top row.
 * @csspart footer - The bottom row.
 * @csspart body - The row between them.
 * @csspart left - The left column.
 * @csspart main - The main column.
 * @csspart right - The right column.
 * @csspart left-header - Left column header.
 * @csspart left-footer - Left column footer.
 * @csspart main-header - Main column header.
 * @csspart main-footer - Main column footer.
 * @csspart right-header - Right column header.
 * @csspart right-footer - Right column footer.
 * @csspart scroller - Each column's scroll area.
 * @csspart left-handle - The left resize handle / border.
 * @csspart right-handle - The right resize handle / border.
 * @cssstate resizing - A handle is being dragged.
 * @cssstate left-collapsed - The left column is collapsed.
 * @cssstate right-collapsed - The right column is collapsed.
 * @cssstate main-scrolled - The main column isn't at its top (also left-scrolled, right-scrolled).
 */
import { acceptCommands } from '../../shared/commands.js';
import { ForgoBase, css } from '../base.js';
import { trackSlots, slotHasContent } from '../../shared/slots.js';
import { setState } from '../../shared/states.js';
import { resizeHandle } from '../../shared/resize-handle.js';
import { insetsOf, insetProps } from '../../shared/insets.js';
import { frameThrottle } from '../../shared/frame.js';
import { clamp } from '../../shared/numeric.js';
import { scrollParents } from '../../shared/positioning.js';
import { rest, ring } from '../../shared/look.js';

const styles = css`
  :host {
    --_hs: var(--forgo-layout-handle-size, 1px);
    display: grid; grid-template-rows: auto minmax(0, 1fr) auto; grid-template-columns: minmax(0, 1fr);
    /* the window: fixed to the viewport, its height the dynamic viewport (mobile browser bars) */
    position: fixed; inset: 0 0 auto 0; height: 100dvh; z-index: 0;
    /* clip, not hidden: a hidden box is still a scroll container that hash
       navigation / scrollIntoView can scroll — only the column scrollers may */
    box-sizing: border-box; overflow: clip;
    background: var(--forgo-layout-bg, var(--forgo-bg, light-dark(#ffffff, #09090b)));
    color: var(--forgo-layout-fg, var(--forgo-fg, light-dark(#18181b, #fafafa)));
  }
  :host([fill="container"]) { position: relative; inset: auto; height: 100%; min-height: 0; }
  :host([hidden]) { display: none; }

  .row { min-width: 0; }
  /* explicit rows: a hidden (empty) header / footer must not let the next
     item auto-place into its auto-sized track */
  .header { grid-row: 1; } .body { grid-row: 2; } .footer { grid-row: 3; }
  .col-header { grid-row: 1; } .scroller { grid-row: 2; } .col-footer { grid-row: 3; }
  .header { background: var(--forgo-layout-header-bg, var(--forgo-surface-sunken, light-dark(#f9f9fb, #111113))); border-bottom: var(--forgo-border-width, 1px) solid var(--forgo-layout-border, var(--forgo-border, light-dark(#e0e0e4, #27272a))); }
  .footer { background: var(--forgo-layout-footer-bg, var(--forgo-surface-sunken, light-dark(#f9f9fb, #111113))); border-top: var(--forgo-border-width, 1px) solid var(--forgo-layout-border, var(--forgo-border, light-dark(#e0e0e4, #27272a))); }
  :host(:not(:state(slot-header))) .header, :host(:not(:state(slot-footer))) .footer { display: none; }

  /* left | handle | main | handle | right — widths from JS (0 when absent) */
  .body {
    display: grid; min-height: 0; min-width: 0; overflow: clip;
    grid-template-rows: minmax(0, 1fr);
    grid-template-columns:
      min(var(--_forgo-lw, 0px), max(0px, calc(100% - var(--forgo-layout-main-min, 240px) - var(--_forgo-rw, 0px) - 2 * var(--_hs))))
      var(--_lh, 0px) minmax(0, 1fr) var(--_rh, 0px)
      min(var(--_forgo-rw, 0px), max(0px, calc(100% - var(--forgo-layout-main-min, 240px) - 2 * var(--_hs))));
  }
  .col { display: grid; grid-template-rows: auto minmax(0, 1fr) auto; min-width: 0; min-height: 0; overflow: clip; }
  .left, .right { background: var(--forgo-layout-side-bg, var(--forgo-surface-sunken, light-dark(#f9f9fb, #111113))); }
  .col-header { border-bottom: var(--forgo-border-width, 1px) solid var(--forgo-layout-border, var(--forgo-border, light-dark(#e0e0e4, #27272a))); }
  .col-footer { border-top: var(--forgo-border-width, 1px) solid var(--forgo-layout-border, var(--forgo-border, light-dark(#e0e0e4, #27272a))); }
  /* no overscroll containment: it would also stop a pinch-zoomed page from panning to its edges */
  .scroller { min-height: 0; overflow: auto; }
  :host(:not(:state(slot-left-header))) .left > .col-header,
  :host(:not(:state(slot-left-footer))) .left > .col-footer,
  :host(:not(:state(slot-main-header))) .main > .col-header,
  :host(:not(:state(slot-main-footer))) .main > .col-footer,
  :host(:not(:state(slot-right-header))) .right > .col-header,
  :host(:not(:state(slot-right-footer))) .right > .col-footer { display: none; }
  .col[data-collapsed] { visibility: hidden; }
  /* content passing under a header or over a footer: a theme can lift them (--forgo-layout-shadow-scrolled) */
  .header, .footer, .col-header, .col-footer { position: relative; z-index: 1; transition: box-shadow var(--forgo-layout-transition, var(--forgo-transition-slow, 250ms ease)); }
  .col-header, .col-footer { background: inherit; }
  ${['left', 'main', 'right'].map(r => `:host(:state(${r}-scrolled)) .${r} > .col-header`).join(', ')},
  :host(:state(main-scrolled):not(:state(slot-main-header))) .header { box-shadow: var(--forgo-layout-shadow-scrolled, none); }
  /* a side slides open and shut; a column that's new is just there */
  .body.moves { transition: --_forgo-lw var(--forgo-layout-transition, var(--forgo-transition-slow, 250ms ease)), --_forgo-rw var(--forgo-layout-transition, var(--forgo-transition-slow, 250ms ease)); }
  .body.moves .col { transition: visibility 0s; }
  .body.moves .col[data-collapsed] { transition: visibility 0s var(--_out, 200ms); }
  :host(:state(resizing)) .body.moves { transition: none; }

  .handle {
    position: relative; z-index: 1; outline: none; touch-action: none;
    background: var(--forgo-layout-handle-color, var(--forgo-border, light-dark(#e0e0e4, #27272a)));
    transition: background var(--forgo-transition, 150ms ease);
  }
  .handle[role="separator"] { cursor: col-resize; }
  /* a grab area wider than the line */
  .handle[role="separator"]::before {
    content: ''; position: absolute; inset: 0 calc((var(--forgo-layout-handle-hit, 9px) - var(--_hs)) / -2);
  }
  .handle[role="separator"]:hover, .handle[data-dragging], .handle[role="separator"]:focus-visible {
    background: var(--forgo-layout-handle-color-active, ${rest('accent')});
  }
  .handle:focus-visible { box-shadow: var(--forgo-layout-focus-ring, ${ring}); }
  :host(:state(resizing)) { user-select: none; cursor: col-resize; }
  @media (prefers-reduced-motion: reduce) { .handle { transition: none; } }
`;

/* registered, so a width can move from one number to the next */
for (const name of ['--_forgo-lw', '--_forgo-rw']) { try { CSS.registerProperty({ name, syntax: '<length>', inherits: true, initialValue: '0px' }); } catch { /* already, or not supported: the sides then jump */ } }

const SIDES = ['left', 'right'];
const num = (v, d) => { const n = parseFloat(v); return Number.isFinite(n) ? n : d; };

export class ForgoLayout extends ForgoBase {
  static observedAttributes = ['fill', 'left-size', 'right-size', 'left-min', 'left-max', 'right-min', 'right-max',
    'resizable', 'left-collapsed', 'right-collapsed', 'step', 'left-label', 'right-label'];

  constructor() {
    super();
    acceptCommands(this, { '--toggle-left': () => this.toggle('left'), '--toggle-right': () => this.toggle('right') });
    this._internals = this.attachInternals();
    const root = this.createShadow(styles);
    /* the published contract lives in its own :host sheet — never in the host's style attribute */
    this._vars = new CSSStyleSheet();
    root.adoptedStyleSheets = [...root.adoptedStyleSheets, this._vars];
    root.innerHTML =
      '<div class="row header" part="header"><slot name="header"></slot></div>' +
      '<div class="body" part="body">' +
        '<div class="col left" part="left">' +
          '<div class="col-header" part="left-header"><slot name="left-header"></slot></div>' +
          '<div class="scroller" part="scroller"><slot name="left"></slot></div>' +
          '<div class="col-footer" part="left-footer"><slot name="left-footer"></slot></div>' +
        '</div>' +
        '<div class="handle" part="left-handle"></div>' +
        '<div class="col main" part="main">' +
          '<div class="col-header" part="main-header"><slot name="main-header"></slot></div>' +
          '<div class="scroller" part="scroller"><slot></slot></div>' +
          '<div class="col-footer" part="main-footer"><slot name="main-footer"></slot></div>' +
        '</div>' +
        '<div class="handle" part="right-handle"></div>' +
        '<div class="col right" part="right">' +
          '<div class="col-header" part="right-header"><slot name="right-header"></slot></div>' +
          '<div class="scroller" part="scroller"><slot name="right"></slot></div>' +
          '<div class="col-footer" part="right-footer"><slot name="right-footer"></slot></div>' +
        '</div>' +
      '</div>' +
      '<div class="row footer" part="footer"><slot name="footer"></slot></div>';
    this._body = root.querySelector('.body');
    this._cols = { left: root.querySelector('.left'), main: root.querySelector('.main'), right: root.querySelector('.right') };
    this._rows = { header: root.querySelector('.header'), footer: root.querySelector('.footer') };
    this._handleEls = { left: root.querySelector('[part="left-handle"]'), right: root.querySelector('[part="right-handle"]') };
    this._handles = {};
    this._committed = {};
    /* a side's slots (its content, header, footer), for "does this column exist?" */
    this._sideSlots = Object.fromEntries(SIDES.map(side =>
      [side, [side, `${side}-header`, `${side}-footer`].map(n => root.querySelector(`slot[name="${n}"]`))]));
    trackSlots(this, this._internals);
    for (const slot of root.querySelectorAll('slot')) slot.addEventListener('slotchange', () => this._sync());
    this._measure = frameThrottle(() => this._publish());
    for (const region of ['left', 'main', 'right']) {
      const scroller = this.scrollerOf(region);
      scroller.addEventListener('scroll', () => setState(this._internals, `${region}-scrolled`, scroller.scrollTop > 0), { passive: true });
    }
  }

  connectedCallback() {
    this._sync();
    this._ro = new ResizeObserver(this._measure);
    for (const el of [this, this._body, ...Object.values(this._rows), ...Object.values(this._cols)]) this._ro.observe(el);
    this._syncFollow();
  }

  disconnectedCallback() {
    this._ro?.disconnect();
    this._ro = null;
    this._syncFollow();
    this._measure.cancel();
    for (const side of SIDES) { this._handles[side]?.destroy(); this._handles[side] = null; }
  }

  attributeChangedCallback(name) {
    if (name === 'fill') this._syncFollow();
    this._sync();
  }

  /* ── API ── */

  /** The scrolling element of a region: 'main' (default), 'left' or 'right'. */
  scrollerOf(region = 'main') { return this._cols[region]?.querySelector('.scroller') || null; }

  /** Collapse (force true) or restore (force false) a side; toggles without force. */
  toggle(side, force) {
    if (!SIDES.includes(side)) return;
    const collapsed = force === undefined ? !this.hasAttribute(`${side}-collapsed`) : !!force;
    this.toggleAttribute(`${side}-collapsed`, collapsed);
  }

  _sizeOf(side) { return clamp(num(this.getAttribute(`${side}-size`), 240), this._min(side), this._max(side)); }
  _min(side) { return num(this.getAttribute(`${side}-min`), 120); }
  _max(side) { return Math.max(this._min(side), num(this.getAttribute(`${side}-max`), 480)); }
  _present(side) { return this._sideSlots[side].some(slotHasContent); }
  _label(side) { return this.getAttribute(`${side}-label`) || `Resize ${side} column`; }
  _resizable(side) {
    if (!this.hasAttribute('resizable')) return false;
    const v = this.getAttribute('resizable');
    return v === '' || v === 'both' || v === side;
  }

  /* ── state → layout ── */

  _sync() {
    if (!this._body) return;
    const s = this._body.style;
    for (const side of SIDES) {
      const present = this._present(side);
      const collapsed = this.hasAttribute(`${side}-collapsed`);
      const resizable = present && this._resizable(side);
      const colEl = this._cols[side];
      const wasCollapsed = colEl.hasAttribute('data-collapsed');
      if (collapsed && !wasCollapsed) this._rescueFocus(side);
      colEl.toggleAttribute('data-collapsed', collapsed);
      colEl.inert = collapsed;
      s.setProperty(`--_forgo-${side[0]}w`, present && !collapsed ? `${this._sizeOf(side)}px` : '0px');
      /* the handle: a border when there's a column, a real separator when resizable (kept while collapsed) */
      s.setProperty(`--_${side[0]}h`, present && (!collapsed || resizable) ? 'var(--_hs)' : '0px');
      this._syncHandle(side, resizable);
      setState(this._internals, `${side}-collapsed`, collapsed);
      if (collapsed !== wasCollapsed && this.isConnected && this._synced) {
        this._body.classList.add('moves');
        clearTimeout(this._still);
        this._still = setTimeout(() => this._body.classList.remove('moves'), 800);
        this.dispatchEvent(new CustomEvent('toggle', { bubbles: true, detail: { side, collapsed } }));
      }
    }
    this._synced = true;
    this._measure();
  }

  _syncHandle(side, resizable) {
    const el = this._handleEls[side];
    if (resizable && !this._handles[side]) {
      this._handles[side] = resizeHandle(el, {
        get: () => (this.hasAttribute(`${side}-collapsed`) ? this._min(side) : this._sizeOf(side)),
        set: (v, { commit }) => this._resize(side, v, commit),
        min: () => this._min(side), max: () => this._max(side),
        step: () => Math.max(1, num(this.getAttribute('step'), 10)),
        reverse: side === 'right',
        label: () => this._label(side),
        begin: () => { this._committed[side] = this._sizeOf(side); },
        cancel: before => { this._committed[side] = before; },
        toggle: () => this.toggle(side),
        dragging: on => { el.toggleAttribute('data-dragging', on); setState(this._internals, 'resizing', on); },
      });
      if ('ariaControlsElements' in el) el.ariaControlsElements = [this._cols[side]];
      el.removeAttribute('aria-hidden');
    } else if (!resizable && this._handles[side]) {
      this._handles[side].destroy();
      this._handles[side] = null;
      for (const a of ['role', 'tabindex', 'aria-orientation', 'aria-valuenow', 'aria-valuemin', 'aria-valuemax', 'aria-label', 'aria-disabled']) el.removeAttribute(a);
      if ('ariaControlsElements' in el) el.ariaControlsElements = null;
    }
    /* not resizable: a presentational border */
    if (this._handles[side]) this._handles[side].sync();
    else el.setAttribute('aria-hidden', 'true');
  }

  _resize(side, v, commit) {
    const next = Math.round(clamp(v, this._min(side), this._max(side)));
    if (this.hasAttribute(`${side}-collapsed`)) this.removeAttribute(`${side}-collapsed`);   // resizing reopens
    if (next !== this._sizeOf(side)) {
      this.setAttribute(`${side}-size`, String(next));
      this.dispatchEvent(new CustomEvent('input', { bubbles: true, detail: { side, size: next } }));
    }
    if (commit && this._committed[side] !== next) {
      this._committed[side] = next;
      this.dispatchEvent(new CustomEvent('change', { bubbles: true, detail: { side, size: next } }));
    }
  }

  /* focus inside a side that's collapsing moves to its handle (or main) — never to <body> */
  _rescueFocus(side) {
    /* the focused element as seen from our tree (the layout may itself be in a shadow root) */
    let top = this.getRootNode().activeElement;
    if (!top || top === this || !this.contains(top)) return;
    while (top.parentElement !== this) top = top.parentElement;
    if (![side, `${side}-header`, `${side}-footer`].includes(top.slot)) return;
    const handle = this._handles[side] && this._handleEls[side];
    if (handle) { handle.focus(); return; }
    const main = this.scrollerOf('main');
    main.tabIndex = -1;
    main.focus({ preventScroll: true });
  }

  /* Filling the window, the viewport insets change only with its size (the
     ResizeObserver sees that). Embedded (fill="container"), its position also
     moves when the window resizes or any scroll ancestor scrolls — including
     shadow scrollers (scroll events aren't composed, so listen on each
     ancestor, found through the flat tree). */
  _syncFollow() {
    for (const el of this._followed || []) el.removeEventListener(el === window ? 'resize' : 'scroll', this._measure);
    this._followed = null;
    if (this.getAttribute('fill') !== 'container' || !this.isConnected) return;
    this._followed = [...scrollParents(this), document, window];
    for (const el of this._followed) el.addEventListener(el === window ? 'resize' : 'scroll', this._measure, { passive: true });
  }

  /* publish the geometry contract (see the header) */
  _publish() {
    if (!this.isConnected) return;
    const h = el => (getComputedStyle(el).display === 'none' ? 0 : Math.round(el.getBoundingClientRect().height));
    const w = side => Math.round(this._cols[side].getBoundingClientRect().width);
    const props = {
      '--forgo-layout-header-size': `${h(this._rows.header)}px`,
      '--forgo-layout-footer-size': `${h(this._rows.footer)}px`,
      /* a side's size is a promise only when it has a column (or an explicit size) */
      ...Object.fromEntries(SIDES.filter(side => this._present(side) || this.hasAttribute(`${side}-size`))
        .map(side => [`--forgo-layout-${side}-size`, `${this._sizeOf(side)}px`])),
      '--forgo-layout-left-current': `${w('left')}px`,
      '--forgo-layout-right-current': `${w('right')}px`,
      ...insetProps('--forgo-layout-body', insetsOf(this._body.getBoundingClientRect())),
      ...insetProps('--forgo-layout-main', insetsOf(this._cols.main.getBoundingClientRect())),
    };
    const text = `:host { ${Object.entries(props).map(([k, v]) => `${k}: ${v};`).join(' ')} }`;
    if (text !== this._published) { this._published = text; this._vars.replaceSync(text); }
  }
}

customElements.define('forgo-layout', ForgoLayout);
