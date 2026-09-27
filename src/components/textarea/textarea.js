/**
 * <forgo-textarea> — multi-line text field, optionally auto-growing.
 *
 * Usage:
 *   <forgo-textarea name="bio" aria-label="Bio" rows="3"></forgo-textarea>
 *   <forgo-textarea name="note" autogrow max-rows="8" placeholder="Write a note…"></forgo-textarea>
 *   <forgo-textarea name="tweet" maxlength="280" show-count></forgo-textarea>
 *
 * Attributes: name, value, placeholder, rows (default 3), autogrow, max-rows,
 *   maxlength, minlength, required, readonly, disabled, show-count,
 *   autocomplete, spellcheck, wrap, aria-label
 * Properties: value, disabled, form, validity, checkValidity(), reportValidity(),
 *   setError(msg), clearError(), focus()
 * Events: input / change (from the inner field; change fires on commit)
 *
 * Form-associated: submits its value under `name`, validates natively
 * (required / minlength / maxlength); form.reset() restores the `value`
 * attribute; <label for> / aria-label name the field. `show-count` renders
 * "n / max", tied to the field as its description and announced politely
 * only near the limit (not on every keystroke).
 *
 * Autogrow uses CSS `field-sizing: content` where supported, with a JS
 * measurement fallback; `max-rows` caps the height (then it scrolls).
 *
 * CSS custom properties:
 *   --forgo-textarea-bg / -fg / -border / -border-focus / -radius
 *   --forgo-textarea-pad          inner padding
 *   --forgo-textarea-text         font size
 *   --forgo-textarea-focus-ring   focus ring
 *   --forgo-textarea-placeholder  placeholder color
 * Parts: field, count, error
 */
import { ForgoBase, css, isDisabled, syncLabel } from '../base.js';

const FWD = ['placeholder', 'rows', 'maxlength', 'minlength', 'required', 'readonly',
  'autocomplete', 'spellcheck', 'wrap'];

const styles = css`
  :host { display: block; width: 100%; box-sizing: border-box; position: relative; }
  .field {
    display: block;
    width: 100%;
    box-sizing: border-box;
    resize: vertical;
    padding: var(--forgo-textarea-pad, 6px 8px);
    border: 1px solid var(--forgo-textarea-border, var(--forgo-border, #27272a));
    border-radius: var(--forgo-textarea-radius, var(--forgo-radius-control, 4px));
    background: var(--forgo-textarea-bg, var(--forgo-bg, #09090b));
    color: var(--forgo-textarea-fg, var(--forgo-text, #fafafa));
    font-family: var(--forgo-font-sans, "Inter", system-ui, sans-serif);
    font-size: var(--forgo-textarea-text, var(--forgo-text-sm, 0.8125rem));
    line-height: 1.5;
    outline: none;
    transition: border-color var(--forgo-transition, 150ms ease), box-shadow var(--forgo-transition, 150ms ease);
  }
  .field::placeholder { color: var(--forgo-textarea-placeholder, var(--forgo-text-muted, #71717a)); }
  .field:focus-visible {
    border-color: var(--forgo-textarea-border-focus, var(--forgo-accent, #6d9cff));
    box-shadow: var(--forgo-textarea-focus-ring, var(--forgo-ring, 0 0 0 1px #09090b, 0 0 0 3px #6d9cff));
  }
  :host([autogrow]) .field { resize: none; overflow-y: auto; }
  @supports (field-sizing: content) {
    :host([autogrow]) .field { field-sizing: content; }
  }
  :host(.has-error) .field { border-color: var(--forgo-danger, #ef4444); }
  .meta { display: flex; justify-content: space-between; gap: 8px; margin-top: 4px; min-height: 0; }
  .meta:empty { display: none; }
  .error { color: var(--forgo-danger, #ef4444); font-size: 0.85em; }
  .error:empty { display: none; }
  .count { margin-left: auto; font-size: var(--forgo-text-xs, 0.6875rem); color: var(--forgo-text-muted, #71717a); font-variant-numeric: tabular-nums; }
  .count.near { color: var(--forgo-warn, #f59e0b); }
  .count.over { color: var(--forgo-danger, #ef4444); }
  .sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
`;

const FIELD_SIZING = typeof CSS !== 'undefined' && CSS.supports?.('field-sizing', 'content');

export class ForgoTextarea extends ForgoBase {
  static formAssociated = true;
  static observedAttributes = ['value', 'disabled', 'aria-label', 'max-rows', ...FWD];

  constructor() {
    super();
    this._internals = this.attachInternals();
    const root = this.createShadow(styles);
    this._field = document.createElement('textarea');
    this._field.className = 'field';
    this._field.setAttribute('part', 'field');
    this._field.rows = 3;
    this._meta = document.createElement('div');
    this._meta.className = 'meta';
    this._error = document.createElement('span');
    this._error.className = 'error';
    this._error.id = 'error';
    this._error.setAttribute('part', 'error');
    this._error.setAttribute('role', 'alert');
    this._count = document.createElement('span');
    this._count.className = 'count';
    this._count.id = 'count';
    this._count.setAttribute('part', 'count');
    this._live = document.createElement('span');
    this._live.className = 'sr';
    this._live.setAttribute('aria-live', 'polite');
    this._meta.append(this._error);
    root.append(this._field, this._meta, this._live);

    this._field.addEventListener('input', () => { this._grow(); this._sync(); });
    this._field.addEventListener('change', () => this.dispatchEvent(new Event('change', { bubbles: true })));
  }

  connectedCallback() {
    if (!this._built) {
      this._built = true;
      for (const a of FWD) this._fwd(a);
      this._field.value = this.getAttribute('value') || '';
      if (this.hasAttribute('show-count')) this._meta.appendChild(this._count);
    }
    this._syncDisabled();
    syncLabel(this, this._internals, this._field);
    this._grow();
    this._sync();
  }

  attributeChangedCallback(name, _old, val) {
    if (!this._built) return;
    if (name === 'value') { if (this._field.value !== (val || '')) { this._field.value = val || ''; this._grow(); this._sync(); } }
    else if (name === 'disabled') this._syncDisabled();
    else if (name === 'aria-label') syncLabel(this, this._internals, this._field);
    else if (name === 'max-rows') this._grow();
    else { this._fwd(name); this._grow(); this._sync(); }
  }

  /* ── form-associated lifecycle ── */
  formDisabledCallback() { this._syncDisabled(); }
  formResetCallback() { this.value = this.getAttribute('value') || ''; this.clearError(); }
  formStateRestoreCallback(state) { if (typeof state === 'string') this.value = state; }

  _fwd(name) {
    if (this.hasAttribute(name)) this._field.setAttribute(name, this.getAttribute(name));
    else this._field.removeAttribute(name);
  }

  _syncDisabled() { this._field.disabled = isDisabled(this); }

  /* Autogrow: CSS field-sizing where available (capped by max-height), else measure. */
  _grow() {
    if (!this.hasAttribute('autogrow')) { this._field.style.maxHeight = ''; return; }
    const cs = getComputedStyle(this._field);
    const line = parseFloat(cs.lineHeight) || 20;
    const chrome = parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom) + parseFloat(cs.borderTopWidth) + parseFloat(cs.borderBottomWidth);
    const maxRows = parseInt(this.getAttribute('max-rows'), 10);
    const max = maxRows > 0 ? maxRows * line + chrome : Infinity;
    const min = (parseInt(this.getAttribute('rows'), 10) || 1) * line + chrome;
    this._field.style.maxHeight = isFinite(max) ? `${max}px` : '';
    this._field.style.minHeight = `${min}px`;
    if (FIELD_SIZING) return;
    this._field.style.height = 'auto';
    this._field.style.height = `${Math.min(Math.max(this._field.scrollHeight + parseFloat(cs.borderTopWidth) + parseFloat(cs.borderBottomWidth), min), max)}px`;
  }

  _sync() {
    this._internals.setFormValue(this._field.value, this._field.value);
    if (!this.classList.contains('has-error'))
      this._internals.setValidity(this._field.validity, this._field.validationMessage, this._field);
    const max = parseInt(this.getAttribute('maxlength'), 10);
    const describedBy = [];
    if (this.classList.contains('has-error')) describedBy.push('error');
    if (this.hasAttribute('show-count')) {
      const n = this._field.value.length;
      this._count.textContent = max > 0 ? `${n} / ${max}` : String(n);
      const left = max - n;
      this._count.classList.toggle('near', max > 0 && left <= Math.max(10, max * 0.1) && left >= 0);
      this._count.classList.toggle('over', max > 0 && left < 0);
      describedBy.push('count');
      /* announce only near the limit, not every keystroke */
      const msg = max > 0 && left <= Math.max(10, max * 0.1) ? `${Math.max(left, 0)} characters left` : '';
      if (msg !== this._lastAnnounce) { this._lastAnnounce = msg; this._live.textContent = msg; }
    }
    if (describedBy.length) this._field.setAttribute('aria-describedby', describedBy.join(' '));
    else this._field.removeAttribute('aria-describedby');
  }

  setError(msg) {
    this._error.textContent = msg;
    this.classList.add('has-error');
    this._field.setAttribute('aria-invalid', 'true');
    this._internals.setValidity({ customError: true }, msg, this._field);
    this._sync();
  }

  clearError() {
    this._error.textContent = '';
    this.classList.remove('has-error');
    this._field.removeAttribute('aria-invalid');
    this._sync();
  }

  get value() { return this._field.value; }
  set value(v) { this._field.value = v ?? ''; this._grow(); this._sync(); }
  get disabled() { return this.hasAttribute('disabled'); }
  set disabled(v) { this.toggleAttribute('disabled', !!v); }
  get form() { return this._internals.form; }
  get validity() { return this._internals.validity; }
  checkValidity() { return this._internals.checkValidity(); }
  reportValidity() { return this._internals.reportValidity(); }
  focus(opts) { this._field.focus(opts); }
}

customElements.define('forgo-textarea', ForgoTextarea);
