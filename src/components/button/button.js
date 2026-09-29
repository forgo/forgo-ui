/**
 * A button: wraps a native <button> and submits/resets its form.
 *
 *   <forgo-button variant="primary">Save</forgo-button>
 *   <forgo-button><forgo-icon slot="left" name="plus"></forgo-icon>New</forgo-button>
 *   <forgo-button aria-label="Add"><forgo-icon slot="left" name="plus"></forgo-icon></forgo-button>
 *
 * Form-associated: type=submit submits the owning <form> (requestSubmit, so
 * validation and `submit` run); type=reset resets it. Clicks bubble from the
 * inner button. An icon-only button is centred (the empty label takes no space).
 *
 * @tag forgo-button
 * @wraps button
 * @attr {'primary'|'success'|'warn'|'danger'|'ghost'} variant - Style (theme/vocabulary.css).
 * @attr {'sm'|'md'|'lg'} [size=md] - Size on the shared control scale.
 * @attr {'submit'|'reset'|'button'} [type=submit] - Native: Form behaviour, like native.
 * @attr {'left'|'right'} justify - Align the content (default centred).
 * @attr {boolean} full-width - Fill the container's inline size.
 * @attr {boolean} disabled - Native: Disabled (also via <fieldset disabled>).
 * @slot - The label.
 * @slot left - Leading adornment (icon, svg, emoji).
 * @slot right - Trailing adornment.
 * @csspart label - The label wrapper.
 * @cssprop --forgo-button-h - Height (defaults to the size height).
 * @cssprop --forgo-button-bg - Background.
 * @cssprop --forgo-button-bg-hover - Background on hover.
 * @cssprop --forgo-button-fg - Text color.
 * @cssprop --forgo-button-border - Border color.
 * @cssprop --forgo-button-focus-ring - Focus ring.
 * @cssstate slot-default - Has a label.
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
