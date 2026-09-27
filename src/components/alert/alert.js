/**
 * An inline status message (banner / callout).
 *
 *   <forgo-alert kind="success" heading="Saved">Your changes are live.</forgo-alert>
 *   <forgo-alert kind="danger" heading="Payment failed" dismissible live>
 *     Update your card to continue.
 *     <forgo-button slot="actions" data-size="sm">Update card</forgo-button>
 *   </forgo-alert>
 *
 * Static alerts are plain regions named by their heading; only `live` ones get a
 * live role, so page-load content isn't announced out of context. On dismiss the
 * element hides and focus — if it was inside — moves to the next tabbable element,
 * never to <body>.
 *
 * @tag forgo-alert
 * @attr {'info'|'success'|'warn'|'danger'} [kind=info] - Meaning: sets the icon, the default color and (with live) the role.
 * @attr {'neutral'|'accent'|'success'|'warn'|'danger'|'confidential'} data-color - Color override (kind keeps the role).
 * @attr {string} heading - Heading text (or use the heading slot).
 * @attr {boolean} dismissible - Shows a dismiss button.
 * @attr {boolean} live - Announce it: danger/warn → role=alert, others → role=status.
 * @attr {string} icon - Icon name override, or "none".
 * @method dismiss() - Hide it (fires a cancelable dismiss first).
 * @event dismiss - About to hide (cancelable — preventDefault keeps it).
 * @slot - The message.
 * @slot heading - Rich heading content.
 * @slot actions - Buttons or links under the message.
 * @csspart alert - The box.
 * @csspart icon - The leading icon.
 * @csspart heading - The heading.
 * @csspart body - The message.
 * @csspart actions - The actions row.
 * @csspart dismiss - The dismiss button.
 * @cssstate slot-heading - A heading is slotted.
 * @cssstate slot-actions - Actions are slotted.
 */
import { ForgoBase, css } from '../base.js';
import { trackSlots } from '../../shared/slots.js';
import { renderIcon } from '../icon/registry.js';
import { neighborTabbable } from '../../shared/tabbables.js';
import { focusIsWithin } from '../../shared/trigger.js';

const ICONS = { info: 'info', success: 'check-circle', warn: 'alert-triangle', danger: 'x-circle' };

const styles = css`
  /* kind sets the role and, by default, the color; data-color overrides the
     color alone (the library-wide color set) */
  :host {
    --_c: var(--forgo-alert-accent, var(--forgo-accent, #6d9cff));
    --_soft: var(--forgo-accent-soft, #6d9cff26);
    --_line: var(--forgo-accent-soft-border, #6d9cff40);
    display: block;
  }
  :host([kind="success"]) { --_c: var(--forgo-alert-accent, var(--forgo-success, #22c55e)); --_soft: var(--forgo-success-soft, #22c55e18); --_line: var(--forgo-success-border, #22c55e30); }
  :host([kind="warn"]) { --_c: var(--forgo-alert-accent, var(--forgo-warn, #f59e0b)); --_soft: var(--forgo-warn-soft, #f59e0b18); --_line: var(--forgo-warn-border, #f59e0b30); }
  :host([kind="danger"]) { --_c: var(--forgo-alert-accent, var(--forgo-danger, #ef4444)); --_soft: var(--forgo-danger-soft, #ef444418); --_line: var(--forgo-danger-border, #ef444430); }
  :host([data-color="success"]) { --_c: var(--forgo-alert-accent, var(--forgo-success, #22c55e)); --_soft: var(--forgo-success-soft, #22c55e18); --_line: var(--forgo-success-border, #22c55e30); }
  :host([data-color="warn"]) { --_c: var(--forgo-alert-accent, var(--forgo-warn, #f59e0b)); --_soft: var(--forgo-warn-soft, #f59e0b18); --_line: var(--forgo-warn-border, #f59e0b30); }
  :host([data-color="danger"]) { --_c: var(--forgo-alert-accent, var(--forgo-danger, #ef4444)); --_soft: var(--forgo-danger-soft, #ef444418); --_line: var(--forgo-danger-border, #ef444430); }
  :host([data-color="accent"]) { --_c: var(--forgo-alert-accent, var(--forgo-accent, #6d9cff)); --_soft: var(--forgo-accent-soft, #6d9cff26); --_line: var(--forgo-accent-soft-border, #6d9cff40); }
  :host([data-color="confidential"]) { --_c: var(--forgo-alert-accent, var(--forgo-confidential, #a78bfa)); --_soft: var(--forgo-confidential-soft, #a78bfa18); --_line: var(--forgo-confidential-border, #a78bfa40); }
  :host([data-color="neutral"]) { --_c: var(--forgo-alert-accent, var(--forgo-text-2, #a1a1aa)); --_soft: var(--forgo-surface, #1a1a1f); --_line: var(--forgo-border, #27272a); }
  :host([hidden]) { display: none; }
  .alert {
    display: grid; grid-template-columns: auto minmax(0, 1fr) auto; gap: 4px 10px; align-items: start;
    padding: var(--forgo-alert-pad, 12px 14px);
    border: 1px solid var(--forgo-alert-border, var(--_line));
    border-left: 3px solid var(--_c);
    border-radius: var(--forgo-alert-radius, var(--forgo-radius, 4px));
    background: var(--forgo-alert-bg, var(--_soft));
    color: var(--forgo-alert-fg, var(--forgo-text, #fafafa));
    font-size: var(--forgo-alert-text, var(--forgo-text-sm, 0.8125rem));
  }
  .icon { color: var(--_c); line-height: 0; padding-top: 1px; }
  .icon svg { width: 16px; height: 16px; }
  :host([icon="none"]) .icon { display: none; }
  :host([icon="none"]) .alert { grid-template-columns: minmax(0, 1fr) auto; }
  /* no dismiss button → no third column (its gap would pad the right edge) */
  :host(:not([dismissible])) .alert { grid-template-columns: auto minmax(0, 1fr); }
  :host(:not([dismissible])[icon="none"]) .alert { grid-template-columns: minmax(0, 1fr); }
  :host(:not([heading]):not(:state(slot-heading))) .heading { display: none; }
  .heading { margin: 0 0 2px; font-weight: var(--forgo-alert-weight, var(--forgo-weight-strong, 600)); font-size: inherit; overflow-wrap: anywhere; }
  .body { color: var(--forgo-text-2, #a1a1aa); line-height: 1.5; overflow-wrap: anywhere; }
  .actions { display: flex; gap: 8px; margin-top: 8px; }
  :host(:not(:state(slot-actions))) .actions { display: none; }
  .dismiss {
    display: none; width: 24px; height: 24px; padding: 0; border: 0; border-radius: var(--forgo-radius-control, 4px);
    background: transparent; color: var(--forgo-text-2, #a1a1aa); cursor: pointer; line-height: 0;
  }
  :host([dismissible]) .dismiss { display: inline-flex; align-items: center; justify-content: center; }
  .dismiss:hover { background: color-mix(in srgb, var(--_c) 15%, transparent); color: var(--forgo-text, #fafafa); }
  .dismiss:focus-visible { outline: none; box-shadow: var(--forgo-ring, 0 0 0 1px #09090b, 0 0 0 3px #6d9cff); }
  .dismiss svg { width: 14px; height: 14px; }
`;

export class ForgoAlert extends ForgoBase {
  static observedAttributes = ['kind', 'heading', 'live', 'icon'];

  constructor() {
    super();
    const root = this.createShadow(styles);
    root.innerHTML =
      '<div class="alert" part="alert">' +
        '<span class="icon" part="icon" aria-hidden="true"></span>' +
        '<div><p class="heading" part="heading" id="heading"><slot name="heading"></slot></p>' +
        '<div class="body" part="body"><slot></slot></div>' +
        '<div class="actions" part="actions"><slot name="actions"></slot></div></div>' +
        '<button class="dismiss" part="dismiss" type="button" aria-label="Dismiss"></button>' +
      '</div>';
    this._box = root.querySelector('.alert');
    this._icon = root.querySelector('.icon');
    this._headingSlot = root.querySelector('slot[name=heading]');
    this._headingEl = root.querySelector('.heading');
    this._headingSlot.addEventListener('slotchange', () => this._sync());
    const dismiss = root.querySelector('.dismiss');
    dismiss.innerHTML = renderIcon('x'); // tenet-ok: registry SVG
    dismiss.addEventListener('click', () => this.dismiss());
    this._internals = this.attachInternals();
    trackSlots(this, this._internals);
  }

  connectedCallback() { this._sync(); }
  attributeChangedCallback() { this._sync(); }

  _sync() {
    if (this._syncing) return;          // slotchange ↔ fallback text must not loop
    this._syncing = true;
    try { this._doSync(); } finally { this._syncing = false; }
  }

  _doSync() {
    const kind = ICONS[this.getAttribute('kind')] ? this.getAttribute('kind') : 'info';
    const icon = this.getAttribute('icon');
    this._icon.innerHTML = icon === 'none' ? '' : renderIcon(icon || ICONS[kind]); // tenet-ok: registry SVG
    const heading = this.getAttribute('heading');
    if (heading != null && !this._headingSlot.assignedNodes().length && this._headingSlot.textContent !== heading)
      this._headingSlot.textContent = heading;
    /* live alerts announce; static ones are named regions */
    if (this.hasAttribute('live')) {
      this._box.setAttribute('role', kind === 'danger' || kind === 'warn' ? 'alert' : 'status');
      this._box.removeAttribute('aria-labelledby');
    } else {
      this._box.setAttribute('role', 'region');
      this._box.setAttribute('aria-labelledby', 'heading');
    }
    const named = !!heading || this._headingSlot.assignedNodes().length > 0;
    if (!named) this._box.removeAttribute('aria-labelledby');
    const hasHeading = !!heading || this._headingSlot.assignedNodes().length > 0;
    this._headingEl.hidden = !hasHeading;
    if (!hasHeading) {
      if (!this.hasAttribute('live')) this._box.setAttribute('aria-label', kind[0].toUpperCase() + kind.slice(1));
    } else {
      this._box.removeAttribute('aria-label');
    }
  }

  /** Hide the alert (cancelable `dismiss` event). Focus never falls to <body>. */
  dismiss() {
    if (!this.dispatchEvent(new Event('dismiss', { bubbles: true, cancelable: true }))) return;
    if (focusIsWithin(this)) neighborTabbable(this)?.focus();
    this.hidden = true;
  }
}

customElements.define('forgo-alert', ForgoAlert);
