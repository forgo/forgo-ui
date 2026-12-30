/**
 * A number input with stepper buttons (WAI-ARIA spinbutton).
 *
 *   <forgo-number-field name="qty" aria-label="Quantity" value="1" min="1" max="99"></forgo-number-field>
 *   <forgo-number-field name="price" step="0.01" min="0" placeholder="0.00"></forgo-number-field>
 *
 * ↑/↓ ±step, PageUp/PageDown ±10 steps, Home/End → min/max. The −/+ buttons are
 * named, out of the tab order and disabled at the bounds. Stepping clamps and
 * snaps; typed values aren't silently changed — validity reports badInput,
 * range under/overflow, stepMismatch, valueMissing. Enter submits the form.
 *
 * @tag forgo-number-field
 * @wraps input
 * @attr {string} value - Native: The value.
 * @attr {number} min - Native: Minimum.
 * @attr {number} max - Native: Maximum.
 * @attr {string} [step=1] - Native: Step, or "any" (like <input type=number>: any precision, ±1 steps, no step mismatch).
 * @attr {string} placeholder - Native: Placeholder text.
 * @attr {boolean} readonly - Native: Read-only.
 * @attr {'sm'|'md'|'lg'} [size=md] - Size on the shared control scale (not the native size).
 * @attr {string} width - Fixed width ("200" = px, or any CSS length); fields fill their container by default (not the native width).
 * @attr {boolean} no-buttons - Without − and +, for where there's little room: ↑ and ↓ still step. The number stands where text around it does.
 * @attr {string} name - Native: Form field name.
 * @attr {boolean} required - Native: Must have a value to submit.
 * @attr {boolean} disabled - Native: Disabled (also via <fieldset disabled>).
 * @attr {string} error - What's wrong with it, when only you can know ("That name is taken"): shown under it, and it's invalid until you take it away.
 * @prop {string} error - The message on show, from the attribute or setError().
 * @method setError(message) - The same from a script, until clearError().
 * @prop {string} value - The value ('' when empty).
 * @prop {number} valueAsNumber - The value (NaN when empty).
 * @method stepUp(n) - Step up n steps (also stepDown(n)).
 * @prop {HTMLFormElement|null} form - The owning form.
 * @method checkValidity() - Validity, like native controls (also reportValidity()).
 * @event input - Typing or stepping.
 * @event change - Committed (blur / Enter after typing, each step).
 * @event error-change - What `error` says changed (bubbles; detail { message }).
 * @csspart error - The message.
 * @csspart field - The text field.
 * @csspart decrement - The − button.
 * @csspart increment - The + button.
 */
import { css, isDisabled, syncLabel, implicitSubmit, syncWidth } from '../base.js';
import { FormControl } from '../form-control.js';
import { renderIcon } from '../icon/registry.js';
import { clean, quantize, decimalsOf, isStepMismatch } from '../../shared/numeric.js';
import { rest } from '../../shared/look.js';
import { fieldLine, fieldPad, onLine } from '../../shared/shape.js';
import { edge, field } from '../../shared/kinds.js';

const styles = css`
  :host { display: inline-flex; vertical-align: middle; }
  .control {
    display: inline-flex; align-items: stretch; box-sizing: border-box; flex: 1;
    height: var(--forgo-number-field-h, var(--_size-h, 32px));
    border: 0 solid var(--forgo-number-field-border, ${field.border}); ${edge(field)}
    border-radius: var(--forgo-number-field-radius, ${field.radius});
    background: var(--forgo-number-field-bg, ${field.bg});
    box-shadow: ${field.shadow};
    overflow: hidden;
  }
  .control:has(.field:focus-visible) {
    border-color: ${field.borderFocus};
    box-shadow: var(--forgo-number-field-focus-ring, ${field.ring});
  }
  :host(:state(invalid)) .control { border-color: ${rest('danger')}; }
  :host(:state(invalid)) .control:not(:has(:focus-visible)) { box-shadow: ${field.shadowInvalid}; }
  .control::before { ${fieldLine('0')} font-size: var(--forgo-number-field-font-size, var(--_size-text, 0.875rem)); }
  .field {
    ${onLine} height: 100%; box-sizing: border-box;
    width: 8ch; flex: 1; min-width: 0; padding: 0; border: 0; outline: none; background: transparent; text-align: center;
    color: var(--forgo-number-field-fg, var(--forgo-fg, light-dark(#18181b, #fafafa)));
    font: inherit; font-weight: normal; font-size: var(--forgo-number-field-font-size, var(--_size-text, 0.875rem)); font-variant-numeric: tabular-nums;
  }
  button {
    display: inline-flex; align-items: center; justify-content: center; width: calc(var(--forgo-number-field-h, var(--_size-h, 32px)) - 2px); padding: 0;
    border: 0; background: transparent; cursor: pointer;
    color: var(--forgo-number-field-button-fg, var(--forgo-fg-2, light-dark(#52525b, #a1a1aa)));
  }
  button:hover:not(:disabled) { background: var(--forgo-surface-raised, light-dark(#e7e7ea, #232329)); color: var(--forgo-fg, light-dark(#18181b, #fafafa)); }
  button:disabled { opacity: var(--forgo-disabled-opacity, 0.5); cursor: var(--forgo-disabled-cursor, not-allowed); }
  button svg { width: 14px; height: 14px; }
  :host([no-buttons]) button { display: none; }
  :host([no-buttons]) .field { text-align: inherit; padding-inline: ${fieldPad('var(--forgo-number-field-h, var(--_size-h, 32px))', `var(--forgo-number-field-radius, ${field.radius})`)}; }
`;

const MINUS = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M5 12h14"/></svg>';

export class ForgoNumberField extends FormControl {
  static observedAttributes = ['value', 'min', 'max', 'step', 'placeholder', 'disabled', 'readonly', 'required', 'aria-label', 'width'];

  constructor() {
    super();
    const root = this.createShadow(styles);
    root.innerHTML =
      '<div class="control">' +
        '<button class="dec" part="decrement" type="button" tabindex="-1" aria-label="Decrease"></button>' +
        '<input class="field" part="field" type="text" inputmode="decimal" autocomplete="off" role="spinbutton">' +
        '<button class="inc" part="increment" type="button" tabindex="-1" aria-label="Increase"></button>' +
      '</div>';
    this._field = root.querySelector('.field');
    this._dec = root.querySelector('.dec');
    this._inc = root.querySelector('.inc');
    this._dec.innerHTML = MINUS; // tenet-ok: static SVG constant
    this._inc.innerHTML = renderIcon('plus'); // tenet-ok: registry SVG

    this._field.addEventListener('input', () => this._sync());
    this._field.addEventListener('change', () => this._commit());
    this._field.addEventListener('keydown', e => this._onKey(e));
    /* buttons: keep focus in the field (mousedown), step on click */
    for (const [b, dir] of [[this._dec, -1], [this._inc, 1]]) {
      b.addEventListener('mousedown', e => e.preventDefault());
      b.addEventListener('click', () => { this._stepBy(dir); this._field.focus(); });
    }
  }

  connectedCallback() {
    if (!this._built) {
      this._built = true;
      this._default = this.getAttribute('value') || '';
      this._field.value = this._default;
      this._committed = this._default;
      this._replayEarly();
    }
    this._sync();
  }

  attributeChangedCallback(name, _old, val) {
    if (name === 'width') { syncWidth(this); return; }
    if (name === 'value' && this._default !== undefined) { this._field.value = val || ''; this._committed = this._field.value; }
    this._sync();
  }

  /* ── form-associated lifecycle ── */
  formDisabledCallback() { this._sync(); }
  formResetCallback() { this.clearError(); this._field.value = this._default || ''; this._committed = this._field.value; this._sync(); }
  formStateRestoreCallback(state) { if (typeof state === 'string') { this._field.value = state; this._sync(); } }

  /* ── number helpers ── */
  _num(attr) { const v = parseFloat(this.getAttribute(attr)); return Number.isFinite(v) ? v : null; }
  get _step() { const v = this._num('step'); return v && v > 0 ? v : 1; }
  get _anyStep() { return this.getAttribute('step')?.trim().toLowerCase() === 'any'; }
  _decimals() { return decimalsOf(this._step); }
  _parse(text) {
    const t = text.trim();
    if (!t) return NaN;
    return /^[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?$/i.test(t) ? Number(t) : NaN;
  }
  _format(n) { return this._anyStep ? String(clean(n)) : n.toFixed(this._decimals()); }

  _stepBy(steps) {
    if (isDisabled(this) || this.hasAttribute('readonly')) return;
    const min = this._num('min'), max = this._num('max'), step = this._step;
    let v = this._parse(this._field.value);
    if (!Number.isFinite(v)) v = min ?? 0;
    else if (this._anyStep) v = clean(v + steps);                  /* step="any": no grid, ±1 */
    else v = clean(quantize(v, step, min ?? 0) + steps * step);   /* snap to the grid from min, then step */
    if (min !== null) v = Math.max(min, v);
    if (max !== null) v = Math.min(max, v);
    this._setText(this._format(v));
  }

  _setText(text) {
    if (text === this._field.value) return;
    this._field.value = text;
    this._sync();
    this.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
    this._commit();
  }

  _commit() { this._commitChange(this._field.value); }

  _onKey(e) {
    if (e.key === 'Enter' && !e.isComposing) { this._commit(); implicitSubmit(this._internals); return; }
    const min = this._num('min'), max = this._num('max');
    const act = {
      ArrowUp: () => this._stepBy(1), ArrowDown: () => this._stepBy(-1),
      PageUp: () => this._stepBy(10), PageDown: () => this._stepBy(-10),
      Home: min !== null ? () => this._setText(this._format(min)) : null,
      End: max !== null ? () => this._setText(this._format(max)) : null,
    }[e.key];
    if (!act) return;
    e.preventDefault();
    act();
  }

  _sync() {
    const disabled = isDisabled(this);
    const readonly = this.hasAttribute('readonly');
    this._field.disabled = disabled;
    this._field.readOnly = readonly;
    const ph = this.getAttribute('placeholder');
    if (ph != null) this._field.placeholder = ph; else this._field.removeAttribute('placeholder');
    syncLabel(this, this._internals, this._field);

    const min = this._num('min'), max = this._num('max'), step = this._step;
    const text = this._field.value.trim();
    const v = this._parse(text);
    const set = (a, val) => (val === null ? this._field.removeAttribute(a) : this._field.setAttribute(a, String(val)));
    set('aria-valuemin', min);
    set('aria-valuemax', max);
    set('aria-valuenow', Number.isFinite(v) ? v : null);
    this._syncRequired(this._field);
    this._dec.disabled = disabled || readonly || (Number.isFinite(v) && min !== null && v <= min);
    this._inc.disabled = disabled || readonly || (Number.isFinite(v) && max !== null && v >= max);

    /* validity, like <input type=number> */
    let flags = {}, msg = '';
    if (!text) { if (this.required) { flags = { valueMissing: true }; msg = 'Please enter a number.'; } }
    else if (!Number.isFinite(v)) { flags = { badInput: true }; msg = 'Please enter a number.'; }
    else if (min !== null && v < min) { flags = { rangeUnderflow: true }; msg = `Value must be ${min} or more.`; }
    else if (max !== null && v > max) { flags = { rangeOverflow: true }; msg = `Value must be ${max} or less.`; }
    else if (!this._anyStep && isStepMismatch(v, step, min ?? 0)) {
      flags = { stepMismatch: true }; msg = `Please enter a multiple of ${step}.`;
    }
    this._internals.setFormValue(Number.isFinite(v) ? text : '', this._field.value);
    this._applyValidity(flags, msg, this._field);
  }

  get value() { const v = this._parse(this._field.value); return Number.isFinite(v) ? this._field.value.trim() : ''; }
  set value(v) { if (this._early('value', v)) return; this._field.value = v == null ? '' : String(v); this._committed = this._field.value; this._sync(); }
  get valueAsNumber() { return this._parse(this._field.value); }
  stepUp(n = 1) { this._stepBy(n); }
  stepDown(n = 1) { this._stepBy(-n); }
  focus(opts) { this._field.focus(opts); }
}

customElements.define('forgo-number-field', ForgoNumberField);
