/**
 * A mark on the corner of something else: a dot for news, a count, or a word.
 *
 *   <forgo-indicator count="3" label="unread messages">
 *     <forgo-icon-button icon="mail" label="Inbox"></forgo-icon-button>
 *   </forgo-indicator>
 *   <forgo-indicator placement="bottom-end" intent="success" label="Online">
 *     <forgo-avatar name="Ada Lovelace"></forgo-avatar>
 *   </forgo-indicator>
 *
 * It goes around anything and takes no room of its own, so nothing moves when the mark comes or goes.
 * What's under it is cut out around it: whatever is behind shows through the gap, a picture too, and no
 * background color has to be known. On a round corner, a picture's or a button's, the mark is on the curve.
 * The mark is above its neighbors, so leave some room between things that have one.
 * A press on the mark is a press on what it's on.
 *
 * With `label`, a screen reader hears it with the button or link it's on ("Inbox, 3 unread messages"),
 * and beside anything else.
 *
 * @tag forgo-indicator
 * @attr {number} count - A number instead of a dot. At 0 there's no mark.
 * @attr {number} max - The most it shows: 120 with max="99" is "99+".
 * @attr {boolean} dot - Only a dot, also with a count: there while the count isn't 0.
 * @attr {boolean} show-zero - Shows a count of 0 too.
 * @attr {boolean} off - No mark; what it's on stays.
 * @attr {string} label - What it means, for screen readers: "unread messages", "Online".
 * @attr {boolean} announce - Screen readers hear it when it changes.
 * @attr {'top-start'|'top'|'top-end'|'left'|'right'|'bottom-start'|'bottom'|'bottom-end'} [placement=top-end] - The corner or side it's on.
 * @attr {string} offset - How far out from there: "6" (px) or any CSS length; negative is further in, for an icon with no frame.
 * @attr {'circle'|'square'} shape - The mark's own shape; the theme's, if you don't say.
 * @attr {'sm'|'md'|'lg'} [size=md] - How large the mark is.
 * @attr {'solid'|'soft'|'outline'|'ghost'} [variant=solid] - How strong it looks.
 * @attr {'neutral'|'accent'|'success'|'warn'|'danger'|string} [intent=accent] - What it means; the theme picks the color. Any other word is an app's own intent.
 * @attr {string} color - Any CSS color instead of an intent's; its text color is worked out from it.
 * @attr {boolean} pulse - A slow wave around it, for something live. Still for those who want less motion.
 * @attr {boolean} no-cut - Lies on what's under it, with no gap cut out.
 * @prop {boolean} shown - Whether there's a mark now. Read-only.
 * @slot - What it's on: one element.
 * @slot mark - What the mark shows instead: a word, an icon.
 * @csspart mark - The mark.
 * @csspart label - The words for screen readers.
 * @cssprop --forgo-indicator-gap - How wide the gap around the mark is.
 * @cssprop --forgo-indicator-offset - How far out from the corner it is, everywhere; negative is further in.
 * @cssprop --forgo-indicator-z - Its z-index: 1, so above whatever is beside it.
 * @cssprop --forgo-indicator-radius - The mark's corners, and the gap's: a length.
 * @cssstate shown - There's a mark.
 * @cssstate slot-default - There's something to mark.
 * @cssstate slot-mark - The mark is your own.
 */
import { ForgoBase, css } from '../base.js';
import { announce, liveRegion } from '../../shared/announce.js';
import { cornerOf } from '../../shared/corner.js';
import { centerInk, countOf, countSaid, countText } from '../../shared/count.js';
import { cssLength } from '../../shared/css-length.js';
import { isRtl } from '../../shared/dir.js';
import { intentStyles, syncLook, variantStyles } from '../../shared/look.js';
import { space, trim } from '../../shared/shape.js';
import { trackSlots } from '../../shared/slots.js';
import { setState } from '../../shared/states.js';
import { controlOf } from '../../shared/trigger.js';

const RADIUS = 'var(--_radius)';
/* One piece of the hole: `w` by `h`, `x` and `y` in from the hole's own corner. A position in % is that much of the room
   left beside the piece, so the piece's own share is added back. */
const piece = (image, x, y, w, h) =>
  `${image} calc(var(--_x) + ${x} + var(--_qx) * ${w}) calc(var(--_y) + ${y} + var(--_qy) * ${h}) / ${w} ${h} no-repeat content-box border-box`;
const FULL = 'linear-gradient(#000, #000)', ROUND = 'radial-gradient(closest-side, #000 calc(100% - 0.5px), #0000 calc(100% + 0.5px))';   /* lint-ok: a mask */
const R = 'var(--_r)', D = '(2 * var(--_r))', W = 'var(--_hw)', H = 'var(--_hh)';
/* everything, but for a rounded box: four corners and two bars across */
const HOLE = [
  `${FULL} border-box`,
  ...['0px', `(${W} - ${D})`].flatMap(x => ['0px', `(${H} - ${D})`].map(y => piece(ROUND, x, y, `calc(${D})`, `calc(${D})`))),
  piece(FULL, '0px', R, W, `calc(${H} - ${D})`),
  piece(FULL, R, '0px', `calc(${W} - ${D})`, H),
].join(', ');

const styles = css`
  :host {
    display: inline-grid; grid-template-columns: minmax(0, 1fr); vertical-align: middle; max-width: 100%;
    --_h: 18px; --_dot: 10px; --_text: var(--forgo-font-size-2xs, max(0.75rem, 12px));
    /* where on it, from 0 to 1, across in the writing direction and down */
    --_across: 1; --_down: 0; --_corner: 1;
  }
  :host([hidden]) { display: none; }
  :host([size="sm"]) { --_h: 16px; --_dot: 8px; }
  :host([size="lg"]) { --_h: 22px; --_dot: 14px; --_text: var(--forgo-font-size-xs, max(0.8125rem, 13px)); }
  :host([placement$="-start"]) { --_across: 0; }
  :host([placement^="bottom"]) { --_down: 1; }
  :host(:is([placement="top"], [placement="bottom"])) { --_across: 0.5; --_corner: 0; }
  :host(:is([placement="left"], [placement="right"])) { --_down: 0.5; --_corner: 0; }
  :host([placement="left"]) { --_across: 0; }

  .all {
    position: relative; display: grid; grid-template-columns: minmax(0, 1fr); min-width: 0;
    --_radius: var(--forgo-indicator-radius, 999px);
    /* its middle, as a share of what it's on, and what's to be added: the offset, less how far in the curve of the corner is */
    --_qx: var(--_across); --_qy: var(--_down); --_out: var(--_off, var(--forgo-indicator-offset, 0px));
    --_dx: calc((2 * var(--_qx) - 1) * (var(--_out) - var(--_corner) * var(--_curve-x, 0px))); --_dy: calc((2 * var(--_qy) - 1) * (var(--_out) - var(--_corner) * var(--_curve-y, 0px)));
  }
  :host(:dir(rtl):not([placement="left"], [placement="right"])) .all { --_qx: calc(1 - var(--_across)); }
  :host([shape="circle"]) .all { --_radius: 999px; }
  :host([shape="square"]) .all { --_radius: min(var(--forgo-radius-control, 4px), var(--_t, 16px) / 4); }
  /* as large as what a theme changes, so that its size says when one did */
  .theme { position: absolute; visibility: hidden; width: var(--forgo-radius-control, 4px); height: var(--forgo-control-h, 32px); }

  /* Layout containment: what sticks out, the mark and the room around what it's on (below), scrolls nothing.
     The mark is above the page's content, what comes after it too; what it's on is where it would be without one. */
  .under, .over { contain: layout; }
  .under { display: grid; grid-template-columns: minmax(0, 1fr); min-width: 0; }
  .over { position: absolute; inset: 0; z-index: var(--forgo-indicator-z, 1); pointer-events: none; }
  .on { display: grid; grid-template-columns: minmax(0, 1fr); min-width: 0; }
  /* A mask hides all that's outside its box, so the box has room for shadows and focus lines. That room lets presses through. */
  .cut {
    --_room: 64px; padding: var(--_room); margin: calc(-1 * var(--_room)); pointer-events: none;
    --_gap: var(--forgo-indicator-gap, 2px);
    --_hw: calc(var(--_w) + 2 * var(--_gap)); --_hh: calc(var(--_t) + 2 * var(--_gap)); --_r: min(${RADIUS} + var(--_gap), var(--_hh) / 2, var(--_hw) / 2);
    --_x: calc(var(--_qx) * 100% + var(--_dx) - var(--_hw) / 2); --_y: calc(var(--_qy) * 100% + var(--_dy) - var(--_hh) / 2);
    mask: ${HOLE};
    mask-composite: exclude, add, add, add, add, add;
  }
  .cut > ::slotted(*) { pointer-events: auto; }

  .mark, .catch { position: absolute; left: calc(var(--_qx) * 100% + var(--_dx)); top: calc(var(--_qy) * 100% + var(--_dy)); translate: -50% -50%; }
  /* the part of the mark that's beside the button, not over it, is pressed too: this lies behind both */
  .catch { display: none; width: var(--_w); height: var(--_t); border-radius: ${RADIUS}; cursor: pointer; }
  .catch.live { display: block; }
  .mark {
    pointer-events: none;
    display: inline-flex; align-items: center; justify-content: center; box-sizing: border-box; min-width: var(--_h); height: var(--_h); padding: 0 ${space(4)};
    border: var(--forgo-border-width, 1px) solid var(--forgo-indicator-border, var(--_v-bd)); border-radius: ${RADIUS};
    background: var(--forgo-indicator-bg, var(--_v-bg)); color: var(--forgo-indicator-fg, var(--_v-fg));
    font-size: var(--forgo-indicator-font-size, var(--_text)); font-weight: var(--forgo-indicator-weight, var(--forgo-weight-strong, 600)); line-height: 1;
    white-space: nowrap; user-select: none;
  }
  .mark[hidden] { display: none; }
  .mark.dot { min-width: 0; width: var(--_dot); height: var(--_dot); padding: 0; }
  .mark.dot > * { display: none; }
  /* old-style digits are lined up where a font can do it */
  .count { font-variant-numeric: lining-nums tabular-nums; }
  .text, .count { ${trim('0.25em')} }
  .count { display: block; }
  .count:empty, :host(:not(:state(slot-mark))) .text { display: none; }
  ::slotted([slot="mark"]) { --forgo-icon-size: 0.9em; }
  :host([pulse]) .mark::before {
    content: ""; position: absolute; inset: 0; z-index: -1; border-radius: inherit; background: var(--forgo-indicator-bg, var(--_i));
    animation: wave var(--forgo-indicator-pulse, 2s) ease-out infinite;
  }
  @keyframes wave { from { opacity: 0.6; } 70%, to { opacity: 0; scale: 2.2; } }
  @media (prefers-reduced-motion: reduce) { :host([pulse]) .mark::before { content: none; } }
`;

/* one sheet, shared by every instance */
const look = css`${intentStyles('accent')}${variantStyles('solid', { interactive: false })}`;
const LOOK = { variant: 'solid', intent: 'accent' };

export class ForgoIndicator extends ForgoBase {
  static observedAttributes = ['count', 'max', 'dot', 'show-zero', 'off', 'label', 'announce', 'offset', 'placement', 'no-cut', 'variant', 'intent', 'color'];

  constructor() {
    super();
    const root = this.createShadow([look, styles]);
    root.innerHTML = '<div class="all"><div class="under"><span class="theme"></span><span class="catch"></span><div class="on"><slot></slot></div></div><span class="over"><span class="mark" part="mark" aria-hidden="true" hidden><span class="count"></span><span class="text"><slot name="mark"></slot></span></span></span></div><span class="sr" part="label"></span>';
    this._all = root.querySelector('.all');
    [this._theme, this._catch, this._on] = root.querySelector('.under').children;
    this._mark = root.querySelector('.mark');
    this._sr = root.querySelector('.sr');
    this._count = root.querySelector('.count');
    [this._slot, this._own] = root.querySelectorAll('slot');
    this._internals = this.attachInternals();
    trackSlots(this, this._internals);
    for (const slot of [this._slot, this._own]) slot.addEventListener('slotchange', () => this._sync());
    this._catch.addEventListener('click', e => { e.stopPropagation(); this._slot.assignedElements()[0]?.click(); });
    this._sizes = new ResizeObserver(all => {
      for (const { target, borderBoxSize: [box] } of all) if (target === this._mark) {      // the hole is as large as the mark, whatever is in it
        this._all.style.setProperty('--_w', `${box.inlineSize}px`);
        this._all.style.setProperty('--_t', `${box.blockSize}px`);
      }
      this._curve();
      this._cut();
    });
  }

  get shown() { return !this._mark.hidden; }

  connectedCallback() { for (const el of [this._mark, this._theme, this._on]) this._sizes.observe(el); this._sync(); }
  disconnectedCallback() { this._sizes.disconnect(); this._describe(null, ''); }
  attributeChangedCallback(name) { if (!this.isConnected) return; this._sync(); if (name === 'placement') this._curve(); }

  /* The middle of a round corner is 1 - cos 45° of its radius in from the corner of the box */
  _curve() {
    const place = this.getAttribute('placement') ?? 'top-end', start = place.endsWith('-start') !== isRtl(this);
    const { x, y } = cornerOf(this._slot.assignedElements()[0], `${place.startsWith('bottom') ? 'Bottom' : 'Top'}${start ? 'Left' : 'Right'}`);
    this._all.style.setProperty('--_curve-x', `${x * 0.2929}px`);
    this._all.style.setProperty('--_curve-y', `${y * 0.2929}px`);
  }
  _cut() { this._on.classList.toggle('cut', this.shown && !this.hasAttribute('no-cut') && !!this._all.style.getPropertyValue('--_w')); }

  _sync() {
    if (!this.isConnected) return;
    syncLook(this, this._internals, LOOK);
    const count = countOf(this.getAttribute('count')), own = this._own.assignedNodes().length > 0, on = !this.hasAttribute('off') && (count !== 0 || this.hasAttribute('show-zero'));
    this._mark.hidden = !on;
    this._mark.classList.toggle('dot', this.hasAttribute('dot') || (count == null && !own));
    this._count.textContent = own ? '' : countText(count, this.getAttribute('max'));
    if (count != null) (this._center ??= centerInk(this._count))();
    const [, out, size] = /^\s*(-?)(.*)$/.exec(this.getAttribute('offset') ?? ''), length = cssLength(size), offset = length && out ? `calc(-1 * ${length})` : length;
    if (offset) this._all.style.setProperty('--_off', offset); else this._all.style.removeProperty('--_off');
    setState(this._internals, 'shown', on);
    this._cut();
    this._say(on ? countSaid(count, this.getAttribute('label') || (count == null && own ? this._own.assignedNodes().map(n => n.textContent).join(' ').trim() : '')) : '');
  }

  /* With a button or link it's part of what's heard there; anything else has the words beside it. */
  _say(words) {
    const on = this._slot.assignedElements()[0], control = on && controlOf(on);
    const live = !!control && (control !== on || on.tabIndex >= 0), can = live && (!on.hasAttribute('aria-description') || on === this._told);
    this._catch.classList.toggle('live', live && this.shown);
    this._describe(can ? on : null, words);
    if (this._sr.textContent !== (can ? '' : words)) this._sr.textContent = can ? '' : words;
    if (this.hasAttribute('announce') && this._was !== undefined && words !== this._was) announce(this._live ??= liveRegion(this.shadowRoot), words, { clearAfter: 2000 });
    this._was = words;
  }
  _describe(on, words) {
    if (this._told && (this._told !== on || !words)) { this._told.removeAttribute('aria-description'); this._told = null; }
    if (on && words) { on.setAttribute('aria-description', words); this._told = on; }
  }
}

customElements.define('forgo-indicator', ForgoIndicator);
