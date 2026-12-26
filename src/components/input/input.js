/**
 * A text input with an optional prefix and a password reveal toggle.
 *
 *   <forgo-input name="email" type="email" placeholder="you@example.com"></forgo-input>
 *   <forgo-input name="pass" type="password"></forgo-input>
 *   <forgo-input prefix="https://" name="url" placeholder="example.com"></forgo-input>
 *
 * Form-associated with native validation (pattern, min/max…). <label for>
 * focuses and names the inner field. setError() adds an author error that holds
 * until clearError().
 *
 * @tag forgo-input
 * @wraps input
 * @attr {'text'|'email'|'password'|'search'|'url'|'tel'|'number'} [type=text] - Native: Input type.
 * @attr {string} prefix - Fixed leading text.
 * @attr {string} value - Native: The value; also the reset default.
 * @attr {string} placeholder - Native: Placeholder text.
 * @attr {string} pattern - Native: Regex the value must match.
 * @attr {number} minlength - Native: Minimum length.
 * @attr {number} maxlength - Native: Maximum length.
 * @attr {string} min - Native: Minimum (number / date types).
 * @attr {string} max - Native: Maximum (number / date types).
 * @attr {string} step - Native: Step (number / date types).
 * @attr {boolean} readonly - Native: Read-only.
 * @attr {string} autocomplete - Native: Autofill hint.
 * @attr {string} inputmode - Native: Virtual keyboard hint.
 * @attr {string} title - Native: Tooltip / pattern hint.
 * @attr {boolean} autofocus - Native: Focus on connect.
 * @attr {'sm'|'md'|'lg'} [size=md] - Size on the shared control scale (not the native size).
 * @attr {string} width - Fixed width ("200" = px, or any CSS length); fields fill their container by default (not the native width).
 * @attr {string} name - Native: Form field name.
 * @attr {boolean} required - Native: Must have a value to submit.
 * @attr {boolean} disabled - Native: Disabled (also via <fieldset disabled>).
 * @prop {string} value - The value.
 * @method setError(message) - Show an error and mark it invalid (also clearError()).
 * @prop {HTMLFormElement|null} form - The owning form.
 * @method checkValidity() - Validity, like native controls (also reportValidity()).
 * @event change - Committed (like a native input's change).
 */
import { FormControl, css, isDisabled, syncLabel, implicitSubmit, syncWidth } from '../base.js';
import { setState } from '../../shared/states.js';
import { rest, ring, ringDanger, text } from '../../shared/look.js';
import { fieldLine, fieldPad, onLine, space, trim } from '../../shared/shape.js';

const FWD = ['placeholder', 'value', 'required', 'pattern', 'maxlength',
  'minlength', 'readonly', 'autocomplete', 'inputmode', 'min', 'max', 'step', 'title'];

const INNER = 'calc(var(--forgo-input-h, var(--_size-h, 32px)) - 2 * var(--forgo-border-width, 1px))';
const PAD = fieldPad('var(--forgo-input-h, var(--_size-h, 32px))', 'var(--forgo-input-radius, var(--forgo-radius-control, 4px))');
const styles = css`
  :host {
    position: relative; display: flex; align-items: center; width: 100%;
    box-sizing: border-box;
    min-height: var(--forgo-input-h, var(--_size-h, 32px));
    border: var(--forgo-border-width, 1px) solid var(--forgo-input-border, var(--forgo-border, light-dark(#e0e0e4, #27272a)));
    border-radius: var(--forgo-input-radius, var(--forgo-radius-control, 4px));
    background: var(--forgo-input-bg, var(--forgo-bg, light-dark(#ffffff, #09090b)));
    cursor: text;
    transition: border-color var(--forgo-transition, 150ms ease),
                box-shadow var(--forgo-transition, 150ms ease);
  }
  :host(:focus-within) {
    border-color: var(--forgo-input-border-focus, ${rest('accent')});
    box-shadow: var(--forgo-input-focus-ring, ${ring});
  }
  :host(:state(invalid)) { border-color: ${rest('danger')}; }
  :host(:state(invalid):focus-within) {
    box-shadow: var(--forgo-input-focus-ring-danger, ${ringDanger});
  }
  :host::before { ${fieldLine(INNER)} font-size: var(--forgo-input-font-size, var(--_size-text, 0.875rem)); }
  .field {
    ${onLine} height: ${INNER};
    border: none; outline: none; background: transparent;
    color: var(--forgo-input-fg, var(--forgo-fg, light-dark(#18181b, #fafafa)));
    font-size: var(--forgo-input-font-size, var(--_size-text, 0.875rem));
    font-family: var(--forgo-font-sans, "Inter", system-ui, -apple-system, sans-serif);
    flex: 1; padding: 0 ${PAD};
    min-width: 0; width: 0; box-shadow: none;
  }
  .field::placeholder { color: var(--forgo-input-placeholder, var(--forgo-fg-muted, light-dark(#66666f, #8a8a94))); }
  .field[type="password"] {
    font-family: var(--forgo-font-mono, "SF Mono", "Cascadia Code", "Fira Code", ui-monospace, monospace);
    letter-spacing: 0.05em;
  }
  .prefix {
    ${trim()}
    padding-left: ${PAD};
    color: var(--forgo-input-placeholder, var(--forgo-fg-muted, light-dark(#66666f, #8a8a94)));
    font-size: var(--forgo-input-font-size, var(--_size-text, 0.875rem));
    flex-shrink: 0; user-select: none; line-height: 1;
  }
  .toggle {
    all: unset; padding: 0 ${PAD};
    color: var(--forgo-input-placeholder, var(--forgo-fg-muted, light-dark(#66666f, #8a8a94)));
    cursor: pointer; font-size: var(--forgo-font-size-xs, 0.8125rem); flex-shrink: 0; line-height: 1;
  }
  .toggle:hover { color: var(--forgo-input-fg, var(--forgo-fg, light-dark(#18181b, #fafafa))); }
  .toggle.active { color: ${text('accent')}; }
  .error {
    position: absolute; top: 100%; left: 0; margin-top: ${space(4)};
    color: ${text('danger')}; font-size: var(--forgo-font-size-xs, 0.8125rem); display: none;
  }
  :host(:state(invalid)) .error { display: block; }
`;

export class ForgoInput extends FormControl {
  /* forwarded attributes stay live after connect */
  static get observedAttributes() { return [...new Set([...FWD, 'type', 'prefix', 'disabled', 'aria-label', 'width'])]; }

  constructor() {
    super();
    this.createShadow(styles);
  }

  connectedCallback() {
    syncWidth(this);
    if (this._built) { this._sync(); return; }
    this._built = true;
    const root = this.shadowRoot;

    this._input = document.createElement('input');
    this._input.type = this.getAttribute('type') || 'text';
    this._input.className = 'field';
    for (const a of FWD) if (this.hasAttribute(a)) this._input.setAttribute(a, this.getAttribute(a));
    root.appendChild(this._input);

    this._error = document.createElement('span');
    this._error.className = 'error';
    this._error.id = 'error';
    this._error.setAttribute('role', 'alert');
    root.appendChild(this._error);

    this._input.addEventListener('input', () => this._sync());
    /* the inner field isn't a form member, so do implicit submission ourselves */
    this._input.addEventListener('keydown', e => {
      if (e.key === 'Enter' && !e.isComposing && !e.defaultPrevented) implicitSubmit(this._internals);
    });
    this._input.addEventListener('change', () => this.dispatchEvent(new Event('change', { bubbles: true })));

    if (this.hasAttribute('autofocus')) requestAnimationFrame(() => this._input.focus());

    this._syncPrefix();
    this._syncType();

    /* Clicking the host (or a linked <label for>) focuses the inner field. */
    this.addEventListener('click', () => this._input.focus());
    this._syncDisabled();
    syncLabel(this, this._internals, this._input);
    this._sync();
  }

  attributeChangedCallback(name, _old, val) {
    if (name === 'width') { syncWidth(this); return; }
    if (!this._input) return;
    if (name === 'disabled') this._syncDisabled();
    else if (name === 'aria-label') syncLabel(this, this._internals, this._input);
    else if (name === 'type') { this._syncType(); this._sync(); }
    else if (name === 'prefix') this._syncPrefix();
    else if (name === 'value') { if (this._input.value !== val) this._input.value = val || ''; this._sync(); }
    else if (FWD.includes(name)) {
      if (val == null) this._input.removeAttribute(name); else this._input.setAttribute(name, val);
      this._sync();
    }
  }

  formDisabledCallback() { this._syncDisabled(); }
  formResetCallback() { this.value = this.getAttribute('value') || ''; this.clearError(); }
  formStateRestoreCallback(state) { if (typeof state === 'string') this.value = state; }

  _syncPrefix() {
    const text = this.getAttribute('prefix');
    if (!text) { this._prefix?.remove(); return; }
    if (!this._prefix) { this._prefix = document.createElement('span'); this._prefix.className = 'prefix'; }
    this._prefix.textContent = text;
    this._input.before(this._prefix);
  }

  /* a password starts hidden, with a button that shows it */
  _syncType() {
    const type = this.getAttribute('type') || 'text';
    this._input.type = type;
    this._toggle?.remove();
    if (type !== 'password') return;
    const tog = this._toggle = document.createElement('button');
    tog.type = 'button';
    tog.className = 'toggle';
    tog.textContent = 'Show';
    tog.setAttribute('aria-label', 'Toggle password visibility');
    tog.tabIndex = -1;
    tog.onclick = () => {
      const vis = this._input.type === 'text';
      this._input.type = vis ? 'password' : 'text';
      tog.textContent = vis ? 'Show' : 'Hide';
      tog.classList.toggle('active', !vis);
    };
    this.shadowRoot.appendChild(tog);
  }

  _syncDisabled() {
    if (this._input) this._input.disabled = isDisabled(this);
  }

  _sync() {
    if (!this._input) return;
    this._internals.setFormValue(this._input.value);
    /* an author error (setError) holds until clearError(); else native validity */
    if (this._customError) this._internals.setValidity({ customError: true }, this._customError, this._input);
    else this._internals.setValidity(this._input.validity, this._input.validationMessage, this._input);
  }

  get value() { return this._input ? this._input.value : (this.getAttribute('value') || ''); }
  set value(v) { if (this._input) { this._input.value = v; this._sync(); } else this.setAttribute('value', v); }
  focus(opts) { if (this._input) this._input.focus(opts); }

  setError(msg) {
    if (!this._error) return;
    this._customError = msg;
    this._error.textContent = msg;
    setState(this._internals, 'invalid', true);
    this._input.setAttribute('aria-invalid', 'true');
    this._input.setAttribute('aria-describedby', 'error');
    this._sync();
  }

  clearError() {
    if (!this._error) return;
    this._customError = '';
    this._error.textContent = '';
    setState(this._internals, 'invalid', false);
    this._input.removeAttribute('aria-invalid');
    this._input.removeAttribute('aria-describedby');
    this._sync();
  }
}

customElements.define('forgo-input', ForgoInput);
