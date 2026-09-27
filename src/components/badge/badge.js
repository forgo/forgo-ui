/**
 * <forgo-badge> — small status / count label.
 *
 * Usage:
 *   <forgo-badge>Draft</forgo-badge>
 *   <forgo-badge data-color="success" variant="solid">Live</forgo-badge>
 *   <forgo-badge data-color="danger" count="120" max="99" label="unread messages"></forgo-badge>
 *   <forgo-badge dot data-color="success" label="Online"></forgo-badge>
 *   <forgo-badge><forgo-icon slot="left" name="check" fit></forgo-icon>Verified</forgo-badge>
 *
 * Attributes: variant (soft | solid | outline; default soft), data-color
 *   (neutral | accent | success | warn | danger), data-size (sm | md | lg),
 *   count + max (renders "99+"), dot (status dot only), label (accessible
 *   text for counts/dots — "120 unread messages")
 * Slots: default (text), left / right (icons)
 *
 * Presentational: text is read as-is. A count or dot has no visible words,
 * so `label` supplies them (exposed via an sr-only span, not aria-label on a
 * generic element, which screen readers may ignore).
 *
 * CSS custom properties: --forgo-badge-bg / -fg / -border / -radius / -h / -pad-x / -text
 * Parts: badge, dot, label
 */
import { ForgoBase, css } from '../base.js';

const styles = css`
  :host {
    --_c: var(--forgo-color-fg-2, #a1a1aa);
    display: inline-flex; vertical-align: middle;
  }
  :host([data-color="accent"]) { --_c: var(--forgo-color-accent, #6d9cff); }
  :host([data-color="success"]) { --_c: var(--forgo-color-success, #22c55e); }
  :host([data-color="warn"]) { --_c: var(--forgo-color-warn, #f59e0b); }
  :host([data-color="danger"]) { --_c: var(--forgo-color-danger, #ef4444); }
  .badge {
    display: inline-flex; align-items: center; gap: 4px; box-sizing: border-box;
    min-height: var(--forgo-badge-h, 20px); padding: 0 var(--forgo-badge-pad-x, 7px);
    border-radius: var(--forgo-badge-radius, 999px);
    font-size: var(--forgo-badge-text, var(--forgo-text-xs, 0.6875rem)); font-weight: 600; line-height: 1;
    font-variant-numeric: tabular-nums; white-space: nowrap;
    color: var(--forgo-badge-fg, var(--_c));
    background: var(--forgo-badge-bg, color-mix(in srgb, var(--_c) 14%, transparent));
    border: 1px solid var(--forgo-badge-border, color-mix(in srgb, var(--_c) 30%, transparent));
  }
  :host([variant="solid"]) .badge { color: var(--forgo-badge-fg, #fff); background: var(--forgo-badge-bg, var(--_c)); border-color: transparent; }
  :host([variant="outline"]) .badge { background: var(--forgo-badge-bg, transparent); border-color: var(--forgo-badge-border, var(--_c)); }
  :host([data-size="sm"]) .badge { min-height: var(--forgo-badge-h, 16px); padding: 0 5px; font-size: var(--forgo-text-2xs, 0.65rem); }
  :host([data-size="lg"]) .badge { min-height: var(--forgo-badge-h, 24px); padding: 0 10px; font-size: var(--forgo-text-sm, 0.8125rem); }
  ::slotted([slot="left"]), ::slotted([slot="right"]) { display: inline-flex; font-size: 1.1em; }
  .dot { width: 8px; height: 8px; border-radius: 50%; background: var(--_c); display: none; }
  :host([dot]) .dot { display: block; }
  :host([dot]) .badge { padding: 0; min-height: 0; border: 0; background: none; }
  .sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
`;

export class ForgoBadge extends ForgoBase {
  static observedAttributes = ['count', 'max', 'label', 'dot'];

  constructor() {
    super();
    const root = this.createShadow(styles);
    root.innerHTML =
      '<span class="badge" part="badge"><span class="dot" part="dot"></span><slot name="left"></slot>' +
      '<span class="count" aria-hidden="true"></span><slot></slot><slot name="right"></slot>' +
      '<span class="sr" part="label"></span></span>';
    this._count = root.querySelector('.count');
    this._sr = root.querySelector('.sr');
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
