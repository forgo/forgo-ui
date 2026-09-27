/**
 * A small status / count label.
 *
 *   <forgo-badge>Draft</forgo-badge>
 *   <forgo-badge data-color="success" data-variant="solid">Live</forgo-badge>
 *   <forgo-badge data-color="danger" count="120" max="99" label="unread messages"></forgo-badge>
 *   <forgo-badge dot data-color="success" label="Online"></forgo-badge>
 *   <forgo-badge><forgo-icon slot="left" name="check"></forgo-icon>Verified</forgo-badge>
 *
 * Presentational: text is read as-is. A count or dot has no visible words, so
 * `label` supplies them (an sr-only span, not aria-label on a generic element,
 * which screen readers may ignore). Empty slots and pieces take no space.
 *
 * @tag forgo-badge
 * @attr {'soft'|'solid'|'outline'} [data-variant=soft] - Fill style.
 * @attr {'neutral'|'accent'|'success'|'warn'|'danger'|'confidential'} [data-color=neutral] - Color.
 * @attr {'xs'|'sm'|'md'|'lg'} [data-size=md] - Its own scale: md fits inside a control.
 * @attr {number} count - A number to show (with max: "99+").
 * @attr {number} max - Cap for count.
 * @attr {boolean} dot - Only a status dot.
 * @attr {string} label - Words for AT ("unread messages" → "120 unread messages").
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

const styles = css`
  :host {
    --_c: var(--forgo-text-2, #a1a1aa);
    --_soft: var(--forgo-surface-2, #232329);
    --_line: var(--forgo-border, #27272a);
    display: inline-flex; vertical-align: middle;
  }
  :host([data-color="accent"]) { --_c: var(--forgo-accent, #6d9cff); --_soft: var(--forgo-accent-soft, #6d9cff26); --_line: var(--forgo-accent-soft-border, #6d9cff40); }
  :host([data-color="success"]) { --_c: var(--forgo-success, #22c55e); --_soft: var(--forgo-success-soft, #22c55e18); --_line: var(--forgo-success-border, #22c55e30); }
  :host([data-color="warn"]) { --_c: var(--forgo-warn, #f59e0b); --_soft: var(--forgo-warn-soft, #f59e0b18); --_line: var(--forgo-warn-border, #f59e0b30); }
  :host([data-color="danger"]) { --_c: var(--forgo-danger, #ef4444); --_soft: var(--forgo-danger-soft, #ef444418); --_line: var(--forgo-danger-border, #ef444430); }
  :host([data-color="confidential"]) { --_c: var(--forgo-confidential, #a78bfa); --_soft: var(--forgo-confidential-soft, #a78bfa18); --_line: var(--forgo-confidential-border, #a78bfa40); }
  /* its own scale: a badge sits inside controls (md = the xs control height) */
  :host { --_badge-h: var(--forgo-control-h-xs, 20px); --_badge-pad: 7px; --_badge-text: var(--forgo-text-xs, 0.6875rem); }
  :host([data-size="xs"]) { --_badge-h: 14px; --_badge-pad: 4px; --_badge-text: var(--forgo-text-2xs, 0.65rem); }
  :host([data-size="sm"]) { --_badge-h: 16px; --_badge-pad: 5px; --_badge-text: var(--forgo-text-2xs, 0.65rem); }
  :host([data-size="lg"]) { --_badge-h: var(--forgo-control-h-sm, 24px); --_badge-pad: 10px; --_badge-text: var(--forgo-text-sm, 0.8125rem); }
  .badge {
    display: inline-flex; align-items: center; gap: 4px; box-sizing: border-box;
    min-height: var(--forgo-badge-h, var(--_badge-h)); padding: 0 var(--forgo-badge-pad-x, var(--_badge-pad));
    border-radius: var(--forgo-badge-radius, 999px);
    font-size: var(--forgo-badge-text, var(--_badge-text)); font-weight: var(--forgo-badge-weight, var(--forgo-weight-strong, 600)); line-height: 1;
    font-variant-numeric: tabular-nums; white-space: nowrap;
    color: var(--forgo-badge-fg, var(--_c));
    background: var(--forgo-badge-bg, var(--_soft));
    border: 1px solid var(--forgo-badge-border, var(--_line));
  }
  :host([data-variant="solid"]) .badge { color: var(--forgo-badge-fg, var(--forgo-accent-fg, #ffffff)); background: var(--forgo-badge-bg, var(--_c)); border-color: transparent; }
  :host([data-variant="outline"]) .badge { background: var(--forgo-badge-bg, transparent); border-color: var(--forgo-badge-border, var(--_c)); }
  :host { max-width: 100%; }
  .badge { max-width: 100%; }
  .text { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  ::slotted([slot="left"]), ::slotted([slot="right"]) { display: inline-flex; font-size: 1.1em; }
  .dot { width: 8px; height: 8px; border-radius: 50%; background: var(--_c); display: none; }
  :host([dot]) .dot { display: block; }
  :host([dot]) .badge { padding: 0; min-height: 0; border: 0; background: none; }
  /* empty pieces take no space (flex gap would count them) */
  .count:empty,
  :host(:not(:state(slot-default))) .text,
  :host([dot]) .text { display: none; }
`;

export class ForgoBadge extends ForgoBase {
  static observedAttributes = ['count', 'max', 'label', 'dot'];

  constructor() {
    super();
    const root = this.createShadow(styles);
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
    const raw = this.getAttribute('count');
    const n = raw == null ? NaN : Number(raw);
    const max = Number(this.getAttribute('max'));
    const shown = Number.isFinite(n) ? (Number.isFinite(max) && max > 0 && n > max ? `${max}+` : String(n)) : '';
    this._count.textContent = this.hasAttribute('dot') ? '' : shown;
    const label = this.getAttribute('label');
    this._sr.textContent = label ? (Number.isFinite(n) ? `${n} ${label}` : label) : '';
  }
}

customElements.define('forgo-badge', ForgoBadge);
