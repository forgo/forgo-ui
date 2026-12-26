/**
 * A multi-line text field, optionally auto-growing, with a character counter.
 *
 *   <forgo-textarea name="bio" aria-label="Bio" rows="3"></forgo-textarea>
 *   <forgo-textarea name="note" autogrow max-rows="8" placeholder="Write a note…"></forgo-textarea>
 *   <forgo-textarea name="tweet" maxlength="280" show-count></forgo-textarea>
 *
 * The counter ("n / max") is the field's description and is announced only near
 * the limit. Autogrow uses CSS field-sizing where supported (a measurement
 * fallback otherwise); max-rows caps the height.
 *
 * @tag forgo-textarea
 * @wraps textarea
 * @attr {string} value - The value; also the reset default.
 * @attr {string} placeholder - Native: Placeholder text.
 * @attr {number} [rows=3] - Native: Visible rows.
 * @attr {boolean} autogrow - Grow with the content.
 * @attr {number} max-rows - Cap for autogrow (then it scrolls).
 * @attr {number} minlength - Native: Minimum length.
 * @attr {number} maxlength - Native: Maximum length.
 * @attr {boolean} show-count - Show "n / max".
 * @attr {boolean} readonly - Native: Read-only.
 * @attr {string} autocomplete - Native: Autofill hint.
 * @attr {boolean} spellcheck - Native: Spell checking.
 * @attr {'soft'|'hard'|'off'} wrap - Native: Line wrapping (native).
 * @attr {string} name - Native: Form field name.
 * @attr {boolean} required - Native: Must have a value to submit.
 * @attr {boolean} disabled - Native: Disabled (also via <fieldset disabled>).
 * @prop {string} value - The value.
 * @method setError(message) - Show an error and mark it invalid (also clearError()).
 * @prop {HTMLFormElement|null} form - The owning form.
 * @method checkValidity() - Validity, like native controls (also reportValidity()).
 * @event change - Committed (like a native textarea's change).
 * @csspart field - The <textarea>.
 * @csspart count - The counter.
 * @csspart error - The error message.
 */
import { FormControl, css, isDisabled, syncLabel } from '../base.js';
import { liveRegion, announce } from '../../shared/announce.js';
import { setState } from '../../shared/states.js';
import { rest, text } from '../../shared/look.js';
import { space } from '../../shared/shape.js';
import { edge, field } from '../../shared/kinds.js';

const FWD = ['placeholder', 'rows', 'maxlength', 'minlength', 'required', 'readonly',
  'autocomplete', 'spellcheck', 'wrap'];

const styles = css`
  :host { display: block; width: 100%; box-sizing: border-box; position: relative; }
  .field {
    display: block;
    width: 100%;
    box-sizing: border-box;
    resize: vertical;
    padding: var(--forgo-textarea-pad, ${space(6)} ${space(8)});
    border: 0 solid var(--forgo-textarea-border, ${field.border}); ${edge(field)}
    border-radius: var(--forgo-textarea-radius, ${field.boxRadius});
    background: var(--forgo-textarea-bg, ${field.bg});
    box-shadow: ${field.shadow};
    color: var(--forgo-textarea-fg, var(--forgo-fg, light-dark(#18181b, #fafafa)));
    font-family: var(--forgo-font-sans, "Inter", system-ui, -apple-system, sans-serif);
    font-size: var(--forgo-textarea-font-size, var(--_size-text, 0.875rem));
    line-height: 1.5;
    outline: none;
    transition: border-color var(--forgo-transition, 150ms ease), box-shadow var(--forgo-transition, 150ms ease);
  }
  .field::placeholder { color: var(--forgo-textarea-placeholder, var(--forgo-fg-muted, light-dark(#66666f, #8a8a94))); }
  .field:focus-visible {
    border-color: var(--forgo-textarea-border-focus, ${field.borderFocus});
    box-shadow: var(--forgo-textarea-focus-ring, ${field.ring});
  }
  :host([autogrow]) .field { resize: none; overflow-y: auto; }
  @supports (field-sizing: content) {
    :host([autogrow]) .field { field-sizing: content; }
  }
  :host(:state(invalid)) .field { border-color: ${rest('danger')}; }
  :host(:state(invalid)) .field:not(:focus-visible) { box-shadow: ${field.shadowInvalid}; }
  .meta { display: flex; justify-content: space-between; gap: ${space(8)}; margin-top: ${space(4)}; min-height: 0; }
  .meta:empty { display: none; }
  .error { color: ${text('danger')}; font-size: var(--forgo-font-size-xs, 0.8125rem); }
  .error:empty { display: none; }
  .count { margin-left: auto; font-size: var(--forgo-font-size-xs, 0.8125rem); color: var(--forgo-fg-muted, light-dark(#66666f, #8a8a94)); font-variant-numeric: tabular-nums; }
  .count.near { color: ${text('warn')}; }
  .count.over { color: ${text('danger')}; }
`;

const FIELD_SIZING = typeof CSS !== 'undefined' && CSS.supports?.('field-sizing', 'content');

export class ForgoTextarea extends FormControl {
  static observedAttributes = ['value', 'disabled', 'aria-label', 'max-rows', 'autogrow', 'show-count', ...FWD];

  constructor() {
    super();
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
    this._meta.append(this._error);
    root.append(this._field, this._meta);
    this._live = liveRegion(root);

    this._field.addEventListener('input', () => { this._grow(); this._sync(); });
    this._field.addEventListener('change', () => this.dispatchEvent(new Event('change', { bubbles: true })));
  }

  connectedCallback() {
    if (!this._built) {
      this._built = true;
      for (const a of FWD) this._fwd(a);
      this._field.value = this.getAttribute('value') || '';
      this._replayEarly();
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
    else if (name === 'max-rows' || name === 'autogrow') this._grow();
    else if (name === 'show-count') this._sync();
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
    if (!this.hasAttribute('autogrow')) { for (const p of ['maxHeight', 'minHeight', 'height']) this._field.style[p] = ''; return; }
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
    if (this._customError) this._internals.setValidity({ customError: true }, this._customError, this._field);
    else this._internals.setValidity(this._field.validity, this._field.validationMessage, this._field);
    const max = parseInt(this.getAttribute('maxlength'), 10);
    const describedBy = [];
    if (this._customError) describedBy.push('error');
    const counts = this.hasAttribute('show-count');
    if (counts !== !!this._count.parentNode) { if (counts) this._meta.append(this._count); else this._count.remove(); }
    if (counts) {
      const n = this._field.value.length;
      this._count.textContent = max > 0 ? `${n} / ${max}` : String(n);
      const left = max - n;
      this._count.classList.toggle('near', max > 0 && left <= Math.max(10, max * 0.1) && left >= 0);
      this._count.classList.toggle('over', max > 0 && left < 0);
      describedBy.push('count');
      /* announce only near the limit, not every keystroke */
      const msg = max > 0 && left <= Math.max(10, max * 0.1) ? `${Math.max(left, 0)} characters left` : '';
      if (msg !== this._lastAnnounce) { this._lastAnnounce = msg; announce(this._live, msg); }
    }
    if (describedBy.length) this._field.setAttribute('aria-describedby', describedBy.join(' '));
    else this._field.removeAttribute('aria-describedby');
  }

  setError(msg) {
    this._customError = msg;
    this._error.textContent = msg;
    setState(this._internals, 'invalid', true);
    this._field.setAttribute('aria-invalid', 'true');
    this._sync();
  }

  clearError() {
    this._customError = '';
    this._error.textContent = '';
    setState(this._internals, 'invalid', false);
    this._field.removeAttribute('aria-invalid');
    this._sync();
  }

  get value() { return this._field.value; }
  set value(v) { if (this._early('value', v)) return; this._field.value = v ?? ''; this._grow(); this._sync(); }
  focus(opts) { this._field.focus(opts); }
}

customElements.define('forgo-textarea', ForgoTextarea);
