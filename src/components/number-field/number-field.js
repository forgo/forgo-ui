/**
 * <forgo-number-field> — numeric input with stepper buttons (WAI-ARIA spinbutton).
 *
 * Usage:
 *   <forgo-number-field name="qty" aria-label="Quantity" value="1" min="1" max="99"></forgo-number-field>
 *   <forgo-number-field name="price" step="0.01" min="0" placeholder="0.00"></forgo-number-field>
 *
 * Attributes: name, value, min, max, step (1), placeholder, disabled,
 *   readonly, required, aria-label
 * Properties: value (string, '' when empty), valueAsNumber (NaN when empty),
 *   disabled, form, validity, checkValidity(), reportValidity(), stepUp(n), stepDown(n)
 * Events: input (typing / stepping), change (committed: blur/Enter after
 *   typing, each step)
 *
 * Keyboard: ArrowUp/ArrowDown ±step, PageUp/PageDown ±10 steps, Home/End →
 * min/max (when set). The −/+ buttons are named, kept out of the tab order
 * (the keys cover them) and disabled at the bounds. Stepping clamps to
 * min/max and snaps to step; typed values are *not* silently changed — like
 * <input type=number>, validity reports badInput, rangeUnderflow /
 * rangeOverflow, stepMismatch and valueMissing. Enter submits the form.
 *
 * CSS custom properties: --forgo-number-field-bg / -fg / -border / -radius /
 *   -h / -focus-ring / -button-fg
 * Parts: field, decrement, increment
 */
import { ForgoBase, css, isDisabled, syncLabel, implicitSubmit } from '../base.js';
import { renderIcon } from '../icon/registry.js';

const styles = css`
  :host { display: inline-block; }
  .control {
    display: inline-flex; align-items: stretch; box-sizing: border-box;
    min-height: var(--forgo-number-field-h, var(--forgo-control-h, 28px));
    border: 1px solid var(--forgo-number-field-border, var(--forgo-border, #27272a));
    border-radius: var(--forgo-number-field-radius, var(--forgo-radius-control, 4px));
    background: var(--forgo-number-field-bg, var(--forgo-bg, #09090b));
    overflow: hidden;
  }
  .control:has(.field:focus-visible) {
    border-color: var(--forgo-accent, #6d9cff);
    box-shadow: var(--forgo-number-field-focus-ring, var(--forgo-ring, 0 0 0 1px #09090b, 0 0 0 3px #6d9cff));
  }
  :host(:state(invalid)) .control { border-color: var(--forgo-danger, #ef4444); }
  .field {
    width: 8ch; border: 0; outline: none; background: transparent; text-align: center;
    color: var(--forgo-number-field-fg, var(--forgo-text, #fafafa));
    font: inherit; font-size: var(--forgo-text-sm, 0.8125rem); font-variant-numeric: tabular-nums;
  }
  button {
    display: inline-flex; align-items: center; justify-content: center; width: 26px; padding: 0;
    border: 0; background: transparent; cursor: pointer;
    color: var(--forgo-number-field-button-fg, var(--forgo-text-2, #a1a1aa));
  }
  button:hover:not(:disabled) { background: var(--forgo-surface-2, #232329); color: var(--forgo-text, #fafafa); }
  button:disabled { opacity: var(--forgo-disabled-opacity, 0.5); cursor: var(--forgo-disabled-cursor, not-allowed); }
  button svg { width: 14px; height: 14px; }
`;

const MINUS = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M5 12h14"/></svg>';

export class ForgoNumberField extends ForgoBase {
  static formAssociated = true;
  static observedAttributes = ['value', 'min', 'max', 'step', 'placeholder', 'disabled', 'readonly', 'required', 'aria-label'];

  constructor() {
    super();
    this._internals = this.attachInternals();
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
    if (this._default === undefined) {
      this._default = this.getAttribute('value') || '';
      this._field.value = this._default;
      this._committed = this._default;
    }
    this._sync();
  }

  attributeChangedCallback(name, _old, val) {
    if (name === 'value' && this._default !== undefined) { this._field.value = val || ''; this._committed = this._field.value; }
    this._sync();
  }

  /* ── form-associated lifecycle ── */
  formDisabledCallback() { this._sync(); }
  formResetCallback() { this._field.value = this._default || ''; this._committed = this._field.value; this._sync(); }
  formStateRestoreCallback(state) { if (typeof state === 'string') { this._field.value = state; this._sync(); } }

  /* ── number helpers ── */
  _num(attr) { const v = parseFloat(this.getAttribute(attr)); return Number.isFinite(v) ? v : null; }
  get _step() { const v = this._num('step'); return v && v > 0 ? v : 1; }
  _decimals() { const s = String(this._step); return s.includes('.') ? s.split('.')[1].length : 0; }
  _parse(text) {
    const t = text.trim();
    if (!t) return NaN;
    return /^[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?$/i.test(t) ? Number(t) : NaN;
  }
  _format(n) { return n.toFixed(this._decimals()); }

  _stepBy(steps) {
    if (isDisabled(this) || this.hasAttribute('readonly')) return;
    const min = this._num('min'), max = this._num('max'), step = this._step;
    let v = this._parse(this._field.value);
    if (!Number.isFinite(v)) v = min ?? 0;
    else {
      /* snap relative to min (or 0), then step */
      const base = min ?? 0;
      v = base + Math.round((v - base) / step) * step + steps * step;
    }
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

  _commit() {
    if (this._committed === this._field.value) return;
    this._committed = this._field.value;
    this.dispatchEvent(new Event('change', { bubbles: true }));
  }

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
    if (this.required) this._field.setAttribute('aria-required', 'true'); else this._field.removeAttribute('aria-required');
    this._dec.disabled = disabled || readonly || (Number.isFinite(v) && min !== null && v <= min);
    this._inc.disabled = disabled || readonly || (Number.isFinite(v) && max !== null && v >= max);

    /* validity, like <input type=number> */
    let flags = {}, msg = '';
    if (!text) { if (this.required) { flags = { valueMissing: true }; msg = 'Please enter a number.'; } }
    else if (!Number.isFinite(v)) { flags = { badInput: true }; msg = 'Please enter a number.'; }
    else if (min !== null && v < min) { flags = { rangeUnderflow: true }; msg = `Value must be ${min} or more.`; }
    else if (max !== null && v > max) { flags = { rangeOverflow: true }; msg = `Value must be ${max} or less.`; }
    else if (Math.abs(((v - (min ?? 0)) / step) - Math.round((v - (min ?? 0)) / step)) > 1e-9) {
      flags = { stepMismatch: true }; msg = `Please enter a multiple of ${step}.`;
    }
    this._internals.setValidity(flags, msg, this._field);
    this._internals.setFormValue(Number.isFinite(v) ? text : '', this._field.value);
    const invalid = !!msg && !flags.valueMissing;
    if (invalid) this._field.setAttribute('aria-invalid', 'true'); else this._field.removeAttribute('aria-invalid');
    try { this._internals.states?.[invalid ? 'add' : 'delete']('invalid'); } catch { /* :state() unsupported */ }
  }

  get value() { const v = this._parse(this._field.value); return Number.isFinite(v) ? this._field.value.trim() : ''; }
  set value(v) { this._field.value = v == null ? '' : String(v); this._committed = this._field.value; this._sync(); }
  get valueAsNumber() { return this._parse(this._field.value); }
  get disabled() { return this.hasAttribute('disabled'); }
  set disabled(v) { this.toggleAttribute('disabled', !!v); }
  get required() { return this.hasAttribute('required'); }
  set required(v) { this.toggleAttribute('required', !!v); }
  get form() { return this._internals.form; }
  get validity() { return this._internals.validity; }
  checkValidity() { return this._internals.checkValidity(); }
  reportValidity() { return this._internals.reportValidity(); }
  stepUp(n = 1) { this._stepBy(n); }
  stepDown(n = 1) { this._stepBy(-n); }
  focus(opts) { this._field.focus(opts); }
}

customElements.define('forgo-number-field', ForgoNumberField);
