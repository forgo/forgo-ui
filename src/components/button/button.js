/**
 * <forgo-button> — text button primitive.
 *
 * Wraps a native <button> and exposes its visual surface entirely through
 * CSS custom properties. Skin it by setting --forgo-button-* on the host
 * (or any ancestor) — or load forgo-theme.css for the starter theme's
 * data-* shortcuts (data-variant / data-size).
 *
 * Three slots let any icon, svg, or emoji drop in with zero coupling:
 *   left    — leading adornment (e.g. <forgo-icon slot="left" fit>)
 *   default — the label
 *   right   — trailing adornment
 *
 * Public CSS custom-property surface (all have inline fallbacks — the
 * bare-primitive baseline you get with no theme loaded):
 *   --forgo-button-h            — control height (28px).
 *   --forgo-button-pad-x        — horizontal padding (14px).
 *   --forgo-button-gap          — gap between slots and label (8px).
 *   --forgo-button-radius       — border radius (6px).
 *   --forgo-button-text         — label font size (follows data-size).
 *   --forgo-button-weight       — label weight.
 *   --forgo-button-bg           — background.
 *   --forgo-button-bg-hover     — background on hover.
 *   --forgo-button-fg           — foreground/text color.
 *   --forgo-button-border       — border color.
 *   --forgo-button-shadow       — box-shadow.
 *   --forgo-button-focus-ring   — focus-visible ring.
 *   --forgo-button-transition   — transition timing.
 *
 * Attributes:
 *   data-variant — starter-theme shortcut: primary | success | warn | danger | ghost.
 *   data-size    — starter-theme shortcut: sm | lg.
 *   justify      — left | right (default: centered). Aligns slot/label row.
 *   full-width   — boolean. Button fills its container's inline size.
 *   disabled     — boolean. Propagates to the inner <button>; also honours
 *                  an ancestor <fieldset disabled>.
 *   type         — submit (default, like native) | reset | button.
 *
 * Events: forwards native click from the inner button (it bubbles out of
 * the shadow root). Form-associated (ElementInternals): type=submit submits
 * the owning <form> (form.requestSubmit(), so validation and `submit` run);
 * type=reset resets it.
 */
import { FormControl, css, isDisabled, syncLabel, sizeInheritStyles } from '../base.js';
import { trackSlots } from '../../shared/slots.js';

const styles = css`
  :host {
    display: inline-flex;
    vertical-align: middle;
    max-width: 100%;
  }
  :host([full-width]) {
    display: flex;
    width: 100%;
  }
  :host([full-width]) button {
    width: 100%;
  }
  button {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: var(--forgo-button-gap, 8px);
    width: auto;
    min-height: var(--forgo-button-h, var(--_size-h, 28px));
    padding: 0 var(--forgo-button-pad-x, var(--_size-pad, 12px));
    border: 1px solid var(--forgo-button-border, var(--forgo-border, #27272a));
    border-radius: var(--forgo-button-radius, var(--forgo-radius-control, 4px));
    background: var(--forgo-button-bg, var(--forgo-surface, #1a1a1f));
    color: var(--forgo-button-fg, var(--forgo-text, #fafafa));
    box-shadow: var(--forgo-button-shadow, none);
    font-family: inherit;
    font-size: var(--forgo-button-text, var(--_size-text, 0.8125rem));
    font-weight: var(--forgo-button-weight, var(--forgo-weight-medium, 500));
    line-height: 1;
    white-space: nowrap;
    cursor: pointer;
    transition: background var(--forgo-button-transition, var(--forgo-transition, 150ms ease)),
                border-color var(--forgo-button-transition, var(--forgo-transition, 150ms ease)),
                color var(--forgo-button-transition, var(--forgo-transition, 150ms ease)),
                box-shadow var(--forgo-button-transition, var(--forgo-transition, 150ms ease));
  }
  button:hover {
    background: var(--forgo-button-bg-hover, var(--forgo-surface-2, #232329));
  }
  button:focus-visible {
    outline: none;
    box-shadow: var(--forgo-button-focus-ring,
      var(--forgo-ring, 0 0 0 1px #09090b, 0 0 0 3px #6d9cff));
  }
  :host([justify="left"]) button { justify-content: flex-start; }
  :host([justify="right"]) button { justify-content: flex-end; }
  button { max-width: 100%; min-width: 0; }
  /* a long label ellipsizes instead of overflowing the layout */
  .label { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  /* icon-only: the empty label must not add a gap */
  :host(:not(:state(slot-default))) .label { display: none; }
  /* Keep slotted adornments from stealing clicks / inheriting odd line-box. */
  ::slotted([slot="left"]),
  ::slotted([slot="right"]) {
    display: inline-flex;
    align-items: center;
    pointer-events: none;
  }
`;

export class ForgoButton extends FormControl {
  static observedAttributes = ['disabled', 'aria-label'];

  constructor() {
    super();
    const root = this.createShadow([styles, sizeInheritStyles]);
    root.innerHTML =
      '<button type="button">' +
      '<slot name="left"></slot>' +
      '<span class="label" part="label"><slot></slot></span>' +
      '<slot name="right"></slot>' +
      '</button>';
    this._btn = root.querySelector('button');
    trackSlots(this, this._internals);
    this.addEventListener('click', () => this._activate());
  }

  connectedCallback() {
    this._syncDisabled();
    syncLabel(this, this._internals, this._btn);
  }

  attributeChangedCallback(name) {
    if (name === 'disabled') this._syncDisabled();
    else syncLabel(this, this._internals, this._btn);
  }

  formDisabledCallback() { this._syncDisabled(); }
  formResetCallback() { /* a button holds no form state */ }

  /* Runs after the capture-phase disabled guard, so never while disabled. */
  _activate() {
    const form = this._internals.form;
    if (!form) return;
    const type = this.type;
    if (type === 'submit') form.requestSubmit();
    else if (type === 'reset') form.reset();
  }

  _syncDisabled() {
    if (this._btn) this._btn.disabled = isDisabled(this);
  }

  get type() {
    const t = (this.getAttribute('type') || '').toLowerCase();
    return t === 'reset' || t === 'button' ? t : 'submit';
  }
  set type(v) { this.setAttribute('type', v); }


  get button() { return this._btn; }
  focus(opts) { this._btn.focus(opts); }
}

customElements.define('forgo-button', ForgoButton);
