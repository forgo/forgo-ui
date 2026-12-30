/**
 * A checkbox with a label, an optional description and an indeterminate state.
 *
 *   <forgo-checkbox name="agree" value="1">I agree</forgo-checkbox>
 *   <forgo-checkbox checked label="Enabled" description="Turn on notifications"></forgo-checkbox>
 *   <forgo-checkbox indeterminate label="Some selected"></forgo-checkbox>
 *
 * The label is the `label` attribute or the content. Space toggles (WAI-ARIA
 * checkbox); Enter doesn't. Form-associated: submits `value` (default "on")
 * under `name` while checked; `required` blocks submit while unchecked.
 *
 * @tag forgo-checkbox
 * @attr {boolean} checked - Checked.
 * @attr {boolean} indeterminate - Mixed state (cleared by a user toggle).
 * @attr {string} label - Label text (or use the content).
 * @attr {string} description - Secondary text under the label.
 * @attr {'right'|'left'} [label-position=right] - Which side the label sits on.
 * @attr {'sm'|'md'|'lg'} [size=md] - Size on the shared control scale.
 * @attr {string} name - Form field name.
 * @attr {string} [value=on] - Submitted while checked.
 * @attr {boolean} required - Must be checked to submit.
 * @attr {boolean} disabled - Disabled (also via <fieldset disabled>).
 * @attr {string} error - What's wrong with it, when only you can know ("That name is taken"): shown under it, and it's invalid until you take it away.
 * @prop {string} error - The message on show, from the attribute or setError().
 * @method setError(message) - The same from a script, until clearError().
 * @prop {boolean} checked - Checked.
 * @prop {boolean} indeterminate - Mixed state.
 * @method toggle() - Flip as a user would (fires change).
 * @prop {HTMLFormElement|null} form - The owning form.
 * @method checkValidity() - Validity, like native controls (also reportValidity()).
 * @event change - Toggled by the user.
 * @event error-change - What `error` says changed (bubbles; detail { message }).
 * @csspart error - The message.
 * @slot - The label (when there's no label attribute).
 * @csspart control - The box.
 */
import { css, isDisabled, syncLabel } from '../base.js';
import { FormControl } from '../form-control.js';
import { describedBy } from '../../shared/describe.js';
import { slotHasText } from '../../shared/slots.js';
import { focusRing, hover, on, rest } from '../../shared/look.js';
import { trim } from '../../shared/shape.js';
import { mark } from '../../shared/kinds.js';

const styles = css`
  :host { display: inline-flex; flex-direction: column; cursor: pointer; user-select: none; }
  /* the box and its words: a message goes under both, and moves neither */
  .row {
    display: flex; justify-content: inherit;
    align-items: var(--forgo-checkbox-align, center);   /* start: level with the first line */
    gap: var(--forgo-space-2, 8px);
    min-height: var(--_size-h, 32px);
  }
  :host([label-position="left"]) .row { flex-direction: row-reverse; }

  .control {
    display: flex;
    align-items: center;
    justify-content: center;
    box-sizing: border-box;
    width: var(--forgo-checkbox-size, var(--_size-glyph, 16px));
    height: var(--forgo-checkbox-size, var(--_size-glyph, 16px));
    padding: 0;
    border: ${mark.borderWidth} solid var(--forgo-checkbox-border, ${mark.border});
    /* never round enough to be taken for a radio */
    border-radius: var(--forgo-checkbox-radius, min(${mark.radius}, var(--forgo-checkbox-size, var(--_size-glyph, 16px)) * 0.35));
    background: ${mark.bg};
    box-shadow: ${mark.shadow};
    color: var(--forgo-checkbox-check, ${on('accent')});
    cursor: pointer;
    flex-shrink: 0;
    transition: border-color var(--forgo-transition, 150ms ease),
                background var(--forgo-transition, 150ms ease),
                box-shadow var(--forgo-transition, 150ms ease);
    /* Override button defaults */
    min-height: auto;
    font: inherit;
    white-space: normal;
    overflow: visible;
    text-overflow: clip;
  }
  .control:focus-visible {
    ${focusRing()}
  }
  .control:hover {
    border-color: var(--forgo-fg-2, light-dark(#52525b, #a1a1aa));
  }
  :host(:state(invalid)) .control { border-color: ${rest('danger')}; }

  .check, .dash {
    width: calc(var(--forgo-checkbox-size, var(--_size-glyph, 16px)) * 0.75);
    height: calc(var(--forgo-checkbox-size, var(--_size-glyph, 16px)) * 0.75);
    display: none;
  }

  :host([checked]) .control {
    background: ${mark.bgChecked};
    border-color: ${mark.bgChecked};
    box-shadow: ${mark.shadowChecked};
  }
  :host([checked]) .control:hover {
    background: ${mark.bgCheckedHover};
    border-color: ${mark.bgCheckedHover};
  }
  :host([checked]) .check { display: block; }

  :host([indeterminate]) .control {
    background: ${mark.bgChecked};
    border-color: ${mark.bgChecked};
    box-shadow: ${mark.shadowChecked};
  }
  :host([indeterminate]) .control:hover {
    background: ${mark.bgCheckedHover};
    border-color: ${mark.bgCheckedHover};
  }
  :host([indeterminate]) .dash { display: block; }
  :host([indeterminate]) .check { display: none; }

  /* what's chosen is what's wrong */
  :host([checked]:state(invalid)) .control, :host([indeterminate]:state(invalid)) .control { background: ${rest('danger')}; border-color: ${rest('danger')}; color: ${on('danger')}; }

  .text:not(.has-content) { display: none; }
  :host { max-width: 100%; }
  .text {
    min-width: 0; overflow-wrap: anywhere;
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
  .label {
    font-size: var(--forgo-checkbox-font-size, var(--_size-text, 0.875rem));
    color: var(--forgo-fg, light-dark(#18181b, #fafafa));
    line-height: 1.2;
    ${trim('0.25em')}
  }
  .label:empty:not(.slotted), .desc:empty { display: none; }
  .desc {
    font-size: var(--_size-note, 0.8125rem);
    color: var(--forgo-fg-muted, light-dark(#66666f, #8a8a94));
    line-height: 1.4;
  }
`;

const CHECK_SVG =
  '<svg class="check" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="2" ' +
  'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.5 6l2.5 2.5 4.5-5"/></svg>' +
  '<svg class="dash" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="2" ' +
  'stroke-linecap="round" aria-hidden="true"><path d="M2.5 6h7"/></svg>';

export class ForgoCheckbox extends FormControl {
  static observedAttributes = ['checked', 'indeterminate', 'disabled', 'required', 'label',
    'description', 'value', 'aria-label'];

  constructor() {
    super();
    const root = this.createShadow(styles);

    /* Built once; state changes update these nodes in place so focus survives. */
    this._btn = document.createElement('button');
    this._btn.type = 'button';
    this._btn.className = 'control';
    this._btn.setAttribute('part', 'control');
    this._btn.setAttribute('role', 'checkbox');
    this._btn.innerHTML = CHECK_SVG; // tenet-ok: static SVG constant

    this._text = document.createElement('span');
    this._text.className = 'text';
    this._label = document.createElement('span');
    this._label.className = 'label';
    this._label.id = 'label';
    this._slot = document.createElement('slot');
    this._desc = document.createElement('span');
    this._desc.className = 'desc';
    this._desc.id = 'desc';
    this._text.append(this._label, this._desc);
    const row = root.appendChild(Object.assign(document.createElement('div'), { className: 'row' }));
    row.append(this._btn, this._text);

    this._slot.addEventListener('slotchange', () => this._syncText());
    this.addEventListener('click', e => this._onClick(e));
    this.addEventListener('keydown', e => this._onKey(e));
  }

  connectedCallback() {
    if (this._defaultChecked === undefined) this._defaultChecked = this.checked;
    this._syncText();
    this._sync();
  }

  attributeChangedCallback(name) {
    if (name === 'label' || name === 'description' || name === 'aria-label') this._syncText();
    this._sync();
  }

  /* ── form-associated lifecycle ── */
  formDisabledCallback() { this._sync(); }
  formResetCallback() {
    this.clearError();
    this.toggleAttribute('checked', !!this._defaultChecked);
    this.removeAttribute('indeterminate');
  }
  formStateRestoreCallback(state) {
    this.toggleAttribute('checked', state === 'checked');
  }

  _onClick(e) {
    if (e.target && e.target.closest && e.target.closest('a')) return;
    this.toggle();
  }

  _onKey(e) {
    if (e.key !== ' ') return;
    e.preventDefault();
    if (!e.repeat) this.toggle();
  }

  /** User toggle: flips checked, clears indeterminate, fires change. */
  toggle() {
    if (isDisabled(this)) return;
    this.removeAttribute('indeterminate');
    this.toggleAttribute('checked', !this.checked);
    this.dispatchEvent(new Event('change', { bubbles: true }));
  }

  _syncText() {
    const label = this.getAttribute('label');
    if (label != null) {
      this._label.textContent = label;
      this._label.classList.remove('slotted');
    } else if (this._slot.parentNode !== this._label) {
      /* only (re)insert the slot when needed — moving it fires slotchange */
      this._label.textContent = '';
      this._label.appendChild(this._slot);
      this._label.classList.add('slotted');
    }
    this._desc.textContent = this.getAttribute('description') || '';
    const hasLabel = label != null ? !!label : slotHasText(this._slot);
    const hasDesc = !!this._desc.textContent;
    this._text.classList.toggle('has-content', hasLabel || hasDesc);

    /* Name: host aria-label / <label for> win; else the visible label text. */
    syncLabel(this, this._internals, this._btn);
    if (this._btn.hasAttribute('aria-label') || !hasLabel) this._btn.removeAttribute('aria-labelledby');
    else this._btn.setAttribute('aria-labelledby', 'label');
    describedBy(this._btn, 'desc', hasDesc);
  }

  /* Reflect state into the inner control, the form value, and validity. */
  _sync() {
    const disabled = isDisabled(this);
    const mixed = this.indeterminate;
    const on = this.checked && !mixed;
    this._btn.setAttribute('aria-checked', mixed ? 'mixed' : String(this.checked));
    this._btn.disabled = disabled;
    this._syncRequired(this._btn);
    this._internals.setFormValue(on ? this.value : null, on ? 'checked' : 'unchecked');
    if (this.required && !on)
      this._internals.setValidity({ valueMissing: true }, 'Please check this box to continue.', this._btn);
    else
      this._internals.setValidity({});
  }

  get checked() { return this.hasAttribute('checked'); }
  set checked(v) { this.toggleAttribute('checked', !!v); }

  get indeterminate() { return this.hasAttribute('indeterminate'); }
  set indeterminate(v) { this.toggleAttribute('indeterminate', !!v); }



  get value() { return this.getAttribute('value') || 'on'; }
  set value(v) { this.setAttribute('value', v); }

  focus(opts) { this._btn.focus(opts); }
}

customElements.define('forgo-checkbox', ForgoCheckbox);
