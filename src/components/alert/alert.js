/**
 * An inline status message (banner / callout).
 *
 *   <forgo-alert intent="success" heading="Saved">Your changes are live.</forgo-alert>
 *   <forgo-alert intent="danger" heading="Payment failed" dismissible live>
 *     Update your card to continue.
 *     <forgo-button slot="actions" size="sm">Update card</forgo-button>
 *   </forgo-alert>
 *
 * Static alerts are plain regions named by their heading; only `live` ones get a
 * live role, so page-load content isn't announced out of context. On dismiss the
 * element hides and focus — if it was inside — moves to the next tabbable element,
 * never to <body>.
 *
 * @tag forgo-alert
 * @attr {'solid'|'soft'|'outline'} [variant=soft] - How strong it looks.
 * @attr {'neutral'|'accent'|'success'|'warn'|'danger'|string} [intent=neutral] - What it means: sets the color, the icon and (with live) the role.
 * @attr {string} color - Any CSS color instead of an intent's; its states and text color are worked out from it.
 * @attr {string} heading - Heading text (or use the heading slot).
 * @attr {boolean} dismissible - Shows a dismiss button.
 * @attr {boolean} live - Announce it: danger/warn → role=alert, others → role=status.
 * @attr {string} icon - Icon name override, or "none".
 * @method dismiss() - Hide it (fires a cancelable dismiss first).
 * @command --dismiss - Hide it, as its own button does.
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
import { acceptCommands } from '../../shared/commands.js';
import { ForgoBase, css } from '../base.js';
import { trackSlots } from '../../shared/slots.js';
import { renderIcon } from '../icon/registry.js';
import { neighborTabbable } from '../../shared/tabbables.js';
import { focusIsWithin } from '../../shared/trigger.js';
import { ring, own, intentStyles, variantStyles, syncLook } from '../../shared/look.js';
import { headingFont, panelPad, space } from '../../shared/shape.js';

const ICONS = { success: 'check-circle', warn: 'alert-triangle', danger: 'x-circle' };

const styles = css`
  /* never wider than comfortable reading, nor than the window with room around it */
  :host { display: block; max-width: min(var(--forgo-alert-max-width, 40rem), 100vw - 2 * var(--forgo-space-4, 16px)); }
  :host(:is(:not([variant]), [variant="soft"])) { --_v-edge: ${own.line}; }
  :host([hidden]) { display: none; }
  .alert {
    display: grid; grid-template-columns: auto minmax(0, 1fr) auto; gap: ${space(4)} ${space(10)}; align-items: start;
    padding: var(--forgo-alert-pad, ${panelPad(space(12))} ${panelPad(space(14))});
    border: var(--forgo-border-width, 1px) solid var(--forgo-alert-border, var(--_v-bd));
    border-left: 3px solid var(--_i);
    border-radius: var(--forgo-alert-radius, var(--forgo-radius-panel, 4px));
    background: var(--forgo-alert-bg, var(--_v-bg));
    color: var(--forgo-alert-fg, var(--forgo-fg, light-dark(#18181b, #fafafa)));
    font-size: var(--forgo-alert-font-size, var(--forgo-font-size-sm, 0.875rem));
  }
  .icon { color: var(--_i); line-height: 0; align-self: var(--forgo-alert-icon-align, center); }
  .icon svg { width: 16px; height: 16px; }
  :host([icon="none"]) .icon { display: none; }
  :host([icon="none"]) .alert { grid-template-columns: minmax(0, 1fr) auto; }
  /* no dismiss button → no third column (its gap would pad the right edge) */
  :host(:not([dismissible])) .alert { grid-template-columns: auto minmax(0, 1fr); }
  :host(:not([dismissible])[icon="none"]) .alert { grid-template-columns: minmax(0, 1fr); }
  :host(:not([heading]):not(:state(slot-heading))) .heading { display: none; }
  .heading { margin: 0 0 2px; font-weight: var(--forgo-alert-weight, var(--forgo-weight-strong, 600)); font-size: inherit; font-family: ${headingFont}; overflow-wrap: anywhere; }
  .body { color: var(--forgo-fg-2, light-dark(#52525b, #a1a1aa)); line-height: 1.5; overflow-wrap: anywhere; }
  /* past this many lines, an ellipsis: a long message must not take over the page */
  .body { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: var(--forgo-alert-max-lines, 8); overflow: hidden; }
  .actions { display: flex; gap: ${space(8)}; margin-top: ${space(8)}; }
  :host(:not(:state(slot-actions))) .actions { display: none; }
  .dismiss {
    display: none; width: var(--forgo-control-h-sm, 28px); height: var(--forgo-control-h-sm, 28px); padding: 0; border: 0; border-radius: var(--forgo-radius-control, 4px);
    margin: calc(-1 * ${space(5)}) calc(-1 * ${space(7)}) calc(-1 * ${space(5)}) 0;      /* as far from the corner as it is from the top */
    background: color-mix(in srgb, var(--_i) 10%, transparent); color: var(--forgo-fg-2, light-dark(#52525b, #a1a1aa)); cursor: pointer; line-height: 0;
  }
  :host([dismissible]) .dismiss { display: inline-flex; align-items: center; justify-content: center; }
  .dismiss:hover { background: color-mix(in srgb, var(--_i) 22%, transparent); color: var(--forgo-fg, light-dark(#18181b, #fafafa)); }
  .dismiss:focus-visible { outline: none; box-shadow: ${ring}; }
  /* on a solid color everything takes the one readable text color */
  :host([variant="solid"]) :is(.alert, .icon, .body, .dismiss) { color: var(--forgo-alert-fg, var(--_v-fg)); }
  .dismiss svg { width: 14px; height: 14px; }
`;

/* one sheet, shared by every instance */
const look = css`${intentStyles()}${variantStyles('soft', { interactive: false })}`;
const LOOK = { variant: 'soft' };

export class ForgoAlert extends ForgoBase {
  static observedAttributes = ['intent', 'variant', 'color', 'heading', 'live', 'icon'];

  constructor() {
    super();
    const root = this.createShadow([look, styles]);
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
    acceptCommands(this, { '--dismiss': () => this.dismiss() });
  }

  connectedCallback() { this._sync(); }
  attributeChangedCallback() { this._sync(); }

  _sync() {
    if (this._syncing) return;          // slotchange ↔ fallback text must not loop
    this._syncing = true;
    try { this._doSync(); } finally { this._syncing = false; }
  }

  _doSync() {
    syncLook(this, this._internals, LOOK);
    const intent = this.getAttribute('intent') || 'neutral';
    const icon = this.getAttribute('icon');
    this._icon.innerHTML = icon === 'none' ? '' : renderIcon(icon || ICONS[intent] || 'info'); // tenet-ok: registry SVG
    const heading = this.getAttribute('heading');
    if (heading != null && !this._headingSlot.assignedNodes().length && this._headingSlot.textContent !== heading)
      this._headingSlot.textContent = heading;
    /* live alerts announce; static ones are named regions */
    if (this.hasAttribute('live')) {
      this._box.setAttribute('role', intent === 'danger' || intent === 'warn' ? 'alert' : 'status');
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
      if (!this.hasAttribute('live')) this._box.setAttribute('aria-label', ICONS[intent] ? intent[0].toUpperCase() + intent.slice(1) : 'Info');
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
