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
 * Focus safety: if a panel closes while focus is inside it, focus would be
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
 * What every popup shares, so none can drift:
 *   box        a host inside something that is the field to the eye (a table's cell) has its popup hang
 *              from that: whoever put it there sets `host.popupBox = cell`
 *   gap        how far from the anchor: `offset` (one instance) wins, else the
 *              `gap` CSS value, e.g. 'var(--forgo-select-popup-gap, var(--forgo-popup-gap, 0px))'
 *   joining    while the gap is at most --forgo-popup-joined-distance (0px), the
 *              corners that face each other take --forgo-popup-joined-radius (0px),
 *              on the panel and on `box`, and their borders share one line. A corner
 *              with nothing across from it keeps its own radius.
 *   width      `width: () => popupWidth(host, 'var(--forgo-x-popup-width, …)')`: the anchor's own by
 *              default, else a length, or "content" (as wide as it needs, at least the anchor's)
 *   shadow     clipped at the anchor's edge: it may fill the gap, never fall on the field.
 *              `over: true` for what floats over things and belongs to no field (a tip): the shadow falls where it falls
 *   fitting    held to the room on its side (its own content scrolls), re-placed when
 *              the anchor or the panel changes size, closed when the anchor leaves view
 *   live       with `host`: its `placement`, `offset` and `popup-width` attributes, read
 *              here (so a component only documents them), while open too
 *   events     with `host`: `open` / `close` events (they don't bubble, like a dialog's),
 *              the `open` attribute and :state(open)
 *
 *   this._floating = new FloatingController(trigger, panel, {
 *     host: this, placement: 'bottom-start',
 *     gap: 'var(--forgo-x-popup-gap, var(--forgo-popup-gap, 0px))',
 *     onHide: () => this.hide(),
 *   });
 *   this._floating.open();   // measure, position, reveal, start following
 *   this._floating.close();
 */
import { position, autoUpdate } from './positioning.js';
import { controlOf, focusControl, focusIsWithin } from './trigger.js';
import { setState } from './states.js';
import { cssLength } from './css-length.js';

const JOINED = 'var(--forgo-popup-joined-radius, 0px)';
const CORNERS = ['borderTopLeftRadius', 'borderTopRightRadius', 'borderBottomLeftRadius', 'borderBottomRightRadius'];
/* facing corners by the panel's side: [panel's, box's], each [first, second] along the edge */
const FACING = {
  bottom: [[0, 1], [2, 3]], top: [[2, 3], [0, 1]],
  right: [[0, 2], [1, 3]], left: [[1, 3], [0, 2]],
};

/** A host's popup-width attribute as CSS — "content", "320", "20rem" — else the theme's, else the anchor's width. */
export function popupWidth(host, themed) {
  const own = (host.getAttribute('popup-width') || '').trim();
  if (own === 'content') return 'max-content';
  return (own && own !== 'match' && cssLength(own)) || themed;
}

export class FloatingController {
  /**
   * @param {HTMLElement} anchor - element the panel is positioned against
   * @param {HTMLElement} panel  - the floating panel (already in the DOM)
   * @param {{
   *   host?: HTMLElement, box?: HTMLElement, placement?: string, offset?: number, gap?: string,
   *   padding?: number, width?: () => string, join?: boolean, topLayer?: boolean, openClass?: string,
   *   restoreFocus?: boolean, onHide?: Function,
   *   onReposition?: (pos:{x:number,y:number,placement:string}) => void,
   * }} [opts] box: what the panel joins, when it isn't the anchor's own control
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
    /* two lengths the browser resolves for us, whatever unit a theme writes them in */
    panel.style.scrollMarginTop = this.opts.gap || 'var(--forgo-popup-gap, 4px)';
    panel.style.scrollMarginLeft = 'var(--forgo-popup-joined-distance, 0px)';
  }

  get isOpen() { return this._isOpen; }
  get _edges() { return this.opts.host?.popupBox ?? this.anchor; }

  /* one instance's own say, by attribute; else what the component asked for */
  _own(name) {
    const { host, [name]: usual } = this.opts, v = host?.getAttribute(name);
    if (!v) return usual;
    if (name !== 'offset') return v;
    return Number.isFinite(parseFloat(v)) ? parseFloat(v) : usual;
  }

  /** Recompute and apply the panel's position. */
  reposition() {
    const { panel, anchor, opts } = this, css = panel.style;
    if (opts.width) this._size(opts.width());
    const cs = getComputedStyle(panel);
    const gap = this._own('offset') ?? (parseFloat(cs.scrollMarginTop) || 0);
    const joined = opts.join !== false && anchor instanceof Element && gap <= (parseFloat(cs.scrollMarginLeft) || 0);
    /* at (nearly) no gap the two borders share a line */
    const overlap = joined ? Math.max(0, (parseFloat(cs.borderTopWidth) || 0) - gap) : 0;

    /* held shorter than its content: its natural height is what it had before */
    const now = panel.getBoundingClientRect().height;
    const natural = this._held && now >= this._held ? Math.max(this._natural, now) : now;
    const pos = position(this._edges, panel, { placement: this._own('placement') || 'bottom', offset: gap - overlap, padding: opts.padding, height: natural });
    this._natural = natural;
    this._held = natural > pos.room ? pos.room : 0;
    css.maxHeight = this._held ? `${this._held}px` : '';
    if (this._held && cs.overflowY === 'visible') css.overflowY = 'auto';

    css.left = `${pos.x}px`;
    css.top = `${pos.y}px`;
    css.setProperty('--_drop', pos.side === 'top' ? '-1' : '1');
    const cut = { bottom: 0, left: 1, top: 2, right: 3 }[pos.side];      // the edge facing the anchor
    css.clipPath = opts.over ? '' : `inset(${[0, 1, 2, 3].map(i => (i === cut ? `${-Math.max(0, gap - overlap)}px` : '-64px')).join(' ')})`;
    this._join(joined ? pos.side : null, pos);

    panel.dataset.placement = pos.placement;
    if (opts.onReposition) opts.onReposition(pos);
    return pos;
  }

  /* the anchor's width is there for CSS to use, so a theme's value can build on it */
  _size(value) {
    const css = this.panel.style;
    css.setProperty('--_anchor-w', `${this._edges.getBoundingClientRect().width}px`);
    css.width = value;
    css.maxWidth = 'calc(100vw - 16px)';
    const content = value === 'max-content';
    css.minWidth = content ? 'min(var(--_anchor-w), calc(100vw - 16px))' : '';
  }

  /* square the corners that face each other; `side` null undoes it */
  _join(side, pos) {
    const box = this._box ??= this.opts.host?.popupBox ?? (this.anchor instanceof Element ? this.opts.box || controlOf(this.anchor) : null);
    for (const el of [this.panel, box]) if (el) for (const c of CORNERS) el.style[c] = '';
    this.panel.toggleAttribute('data-joined', !!side);
    (this.opts.host?.popupBox ?? this.opts.box)?.toggleAttribute('data-joined', !!side);
    if (!side || !box) return;
    const a = box.getBoundingClientRect(), along = side === 'top' || side === 'bottom';
    const start = along ? pos.x : pos.y, end = start + (along ? this.panel.offsetWidth : this.panel.offsetHeight);
    const [from, to] = along ? [a.left, a.right] : [a.top, a.bottom];
    const within = (v, lo, hi) => v >= lo - 1 && v <= hi + 1;
    const [mine, theirs] = FACING[side];
    [start, end].forEach((v, i) => { if (within(v, from, to)) this.panel.style[CORNERS[mine[i]]] = JOINED; });
    [from, to].forEach((v, i) => { if (within(v, start, end)) box.style[CORNERS[theirs[i]]] = JOINED; });
  }

  /** Show the panel: measure hidden, position, reveal, then follow the anchor. */
  open() {
    if (this._isOpen) return;
    this._isOpen = true;
    this._held = 0;
    this._box = undefined;
    /* Measure with visibility:hidden so offsetWidth/Height are real but no flash. */
    this.panel.style.visibility = 'hidden';
    if (this._topLayer && !this.panel.matches(':popover-open')) this.panel.showPopover();
    this.panel.classList.add(this._openClass);
    this.reposition();
    this.panel.style.visibility = '';
    this._cleanup = autoUpdate(this._edges, this.panel, () => this.reposition(), { onHide: this.opts.onHide || (() => this.close()) });
    if (this.opts.host) (this._live ??= new MutationObserver(() => this.reposition())).observe(this.opts.host, { attributes: true, attributeFilter: ['placement', 'offset', 'popup-width'] });
    this._tell(true);
  }

  /** Hide the panel and stop tracking position; never strand focus inside it. */
  close() {
    if (!this._isOpen) return;
    const hadFocus = this.opts.restoreFocus !== false && focusIsWithin(this.panel);
    this._isOpen = false;
    this._live?.disconnect();
    this.panel.classList.remove(this._openClass);
    if (this._topLayer && this.panel.matches(':popover-open')) this.panel.hidePopover();
    if (this._cleanup) { this._cleanup(); this._cleanup = null; }
    this._join(null);
    this.panel.style.maxHeight = '';
    /* virtual anchors (a point) can't take focus: fall back to their context element */
    const focusTarget = this.anchor instanceof Element ? this.anchor : this.anchor?.contextElement;
    if (hadFocus && focusTarget) focusControl(focusTarget, { preventScroll: true });
    this._tell(false);
  }

  _tell(open) {
    const { host } = this.opts;
    if (!host) return;
    host.toggleAttribute('open', open);
    if (host._internals) setState(host._internals, 'open', open);
    host.dispatchEvent(new CustomEvent(open ? 'open' : 'close', { detail: this.opts.detail?.() ?? null }));
  }

  destroy() {
    this.close();
    this.anchor = null;
    this.panel = null;
  }
}
