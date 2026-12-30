/**
 * A small status / count label.
 *
 *   <forgo-badge>Draft</forgo-badge>
 *   <forgo-badge intent="success" variant="solid">Live</forgo-badge>
 *   <forgo-badge intent="danger" count="120" max="99" label="unread messages"></forgo-badge>
 *   <forgo-badge dot intent="success" label="Online"></forgo-badge>
 *   <forgo-badge><forgo-icon slot="left" name="check"></forgo-icon>Verified</forgo-badge>
 *
 * Presentational: text is read as-is. A count or dot has no visible words, so
 * `label` supplies them (an sr-only span, not aria-label on a generic element,
 * which screen readers may ignore). Empty slots and pieces take no space.
 *
 * @tag forgo-badge
 * @attr {'solid'|'soft'|'outline'|'ghost'} [variant=soft] - How strong it looks.
 * @attr {'neutral'|'accent'|'success'|'warn'|'danger'|string} [intent=neutral] - What it means; the theme picks the color. Any other word is an app's own intent.
 * @attr {string} color - Any CSS color instead of an intent's; its states and text color are worked out from it.
 * @attr {'xs'|'sm'|'md'|'lg'} [size=md] - Its own scale: md fits inside a control.
 * @attr {number} count - A number to show (with max: "99+").
 * @attr {number} max - Cap for count.
 * @attr {boolean} dot - Only a status dot.
 * @attr {string} label - Words for AT ("unread messages" → "120 unread messages").
 * @attr {boolean} no-tooltip - No tooltip when text is cut off.
 * @slot - The text.
 * @slot left - Leading icon.
 * @slot right - Trailing icon.
 * @csspart badge - The pill.
 * @csspart dot - The status dot.
 * @csspart text - The text wrapper.
 * @csspart label - The screen-reader-only label.
 * @cssstate slot-default - Has text.
 */
import { ForgoBase, css } from '../base.js';
import { trackSlots } from '../../shared/slots.js';
import { intentStyles, own, syncLook, variantStyles } from '../../shared/look.js';
import { space, trim } from '../../shared/shape.js';
import { centerInk, countOf, countSaid, countText } from '../../shared/count.js';
import { cutTextTooltips } from '../../shared/cut-text.js';

const styles = css`
  :host {
    display: inline-flex; vertical-align: middle;
  }
  /* a soft badge keeps a faint edge, so it reads on any surface */
  :host(:is(:not([variant]), [variant="soft"])) { --_v-edge: var(--forgo-badge-soft-border, ${own.line}); }
  /* its own scale: a badge sits inside controls (md = the xs control height) */
  :host { --_badge-h: var(--forgo-control-h-xs, 22px); --_badge-pad: ${space(7)}; --_badge-text: var(--forgo-font-size-xs, max(0.8125rem, 13px)); }
  :host([size="xs"]) { --_badge-h: round(var(--forgo-control-h-xs, 22px) * 0.82, 2px); --_badge-pad: ${space(5)}; --_badge-text: var(--forgo-font-size-2xs, max(0.75rem, 12px)); }
  :host([size="sm"]) { --_badge-h: round(var(--forgo-control-h-xs, 22px) * 0.91, 2px); --_badge-pad: ${space(6)}; --_badge-text: var(--forgo-font-size-2xs, max(0.75rem, 12px)); }
  :host([size="lg"]) { --_badge-h: var(--forgo-control-h-sm, 28px); --_badge-pad: ${space(10)}; --_badge-text: var(--forgo-font-size-sm, max(0.875rem, 14px)); }
  .badge {
    display: inline-flex; align-items: center; gap: ${space(4)}; box-sizing: border-box;
    min-height: var(--forgo-badge-h, var(--_badge-h)); padding: 0 var(--forgo-badge-pad-x, var(--_badge-pad));
    border-radius: var(--forgo-badge-radius, 999px);
    font-size: var(--forgo-badge-font-size, var(--_badge-text)); font-weight: var(--forgo-badge-weight, var(--forgo-weight-strong, 600)); line-height: 1;
    font-variant-numeric: tabular-nums; white-space: nowrap; text-transform: var(--forgo-badge-case, none); letter-spacing: var(--forgo-badge-tracking, inherit);
    color: var(--forgo-badge-fg, var(--_v-fg));
    background: var(--forgo-badge-bg, var(--_v-bg));
    border: var(--forgo-border-width, 1px) solid var(--forgo-badge-border, var(--_v-bd));
  }
  :host { max-width: 100%; }
  .badge { max-width: 100%; }
  .count { font-variant-numeric: lining-nums tabular-nums; }
  .text, .count { ${trim('0.25em')} }
  .text { line-height: 1.4; min-width: 0; overflow: clip; text-overflow: ellipsis; white-space: nowrap; }
  ::slotted([slot="left"]), ::slotted([slot="right"]) { display: inline-flex; font-size: 1.1em; }
  .dot { width: 8px; height: 8px; border-radius: 50%; background: var(--_i); display: none; }
  :host([dot]) .dot { display: block; }
  :host([dot]) .badge { padding: 0; min-height: 0; border: 0; background: none; }
  /* empty pieces take no space (flex gap would count them) */
  .count:empty,
  :host(:not(:state(slot-default))) .text,
  :host([dot]) .text { display: none; }
`;

/* one sheet, shared by every instance */
const look = css`${intentStyles()}${variantStyles('soft', { interactive: false })}`;
const LOOK = { variant: 'soft' };

export class ForgoBadge extends ForgoBase {
  static observedAttributes = ['count', 'max', 'label', 'dot', 'variant', 'intent', 'color'];

  constructor() {
    super();
    cutTextTooltips(this);
    const root = this.createShadow([look, styles]);
    root.innerHTML =
      '<span class="badge" part="badge"><span class="dot" part="dot"></span><slot name="left"></slot>' +
      '<span class="count" aria-hidden="true"></span><span class="text" part="text"><slot></slot></span><slot name="right"></slot>' +
      '<span class="sr" part="label"></span></span>';
    this._count = root.querySelector('.count');
    this._sr = root.querySelector('.sr');
    this._internals = this.attachInternals();
    trackSlots(this, this._internals);
  }

  connectedCallback() { this._sync(); }
  attributeChangedCallback() { this._sync(); }

  _sync() {
    syncLook(this, this._internals, LOOK);
    const count = countOf(this.getAttribute('count')), label = this.getAttribute('label');
    this._count.textContent = this.hasAttribute('dot') ? '' : countText(count, this.getAttribute('max'));
    if (count != null) (this._center ??= centerInk(this._count))();
    this._sr.textContent = label ? countSaid(count, label) : '';
  }
}

customElements.define('forgo-badge', ForgoBadge);
