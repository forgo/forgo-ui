/**
 * <forgo-input> -- styled text input with prefix and password toggle.
 *
 * Usage:
 *   <forgo-input name="email" placeholder="Email" type="text"></forgo-input>
 *   <forgo-input name="pass" type="password"></forgo-input>
 *   <forgo-input prefix="https://" name="url" placeholder="example.com"></forgo-input>
 *
 * Attributes: type, prefix, name, placeholder, value, required, pattern,
 *   maxlength, minlength, readonly, autocomplete, inputmode, min, max,
 *   step, title, autofocus, width, disabled
 *
 * Properties: value, focus()
 * Methods: setError(msg), clearError()
 *
 * Shadow DOM + form-associated (ElementInternals): participates in <form>
 * submission and native validation without a hidden input. <label for> on the
 * host focuses and names the inner field; form.reset() restores the `value`
 * attribute; disabled (or inside <fieldset disabled>) submits nothing.
 */
import { ForgoBase, css, isDisabled, syncLabel, implicitSubmit, syncWidth } from '../base.js';

const FWD = ['placeholder', 'value', 'required', 'pattern', 'maxlength',
  'minlength', 'readonly', 'autocomplete', 'inputmode', 'min', 'max', 'step', 'title'];

const styles = css`
  :host {
    position: relative; display: flex; align-items: center; width: 100%;
    box-sizing: border-box;
    min-height: var(--forgo-input-h, var(--forgo-control-h, 28px));
    border: 1px solid var(--forgo-input-border, var(--forgo-border, #27272a));
    border-radius: var(--forgo-input-radius, var(--forgo-radius-control, 4px));
    background: var(--forgo-input-bg, var(--forgo-bg, #09090b));
    cursor: text;
    transition: border-color var(--forgo-transition, 150ms ease),
                box-shadow var(--forgo-transition, 150ms ease);
  }
  :host(:focus-within) {
    border-color: var(--forgo-input-border-focus, var(--forgo-accent, #6d9cff));
    box-shadow: var(--forgo-input-focus-ring, var(--forgo-ring, 0 0 0 1px #09090b, 0 0 0 3px #6d9cff));
  }
  :host(.has-error) { border-color: var(--forgo-danger, #ef4444); }
  :host(.has-error:focus-within) {
    box-shadow: var(--forgo-input-focus-ring-danger, var(--forgo-ring-danger, 0 0 0 1px #09090b, 0 0 0 3px #ef4444));
  }
  .field {
    border: none; outline: none; background: transparent;
    color: var(--forgo-input-fg, var(--forgo-text, #fafafa));
    font-size: var(--forgo-input-text, var(--forgo-text-sm, 0.8125rem));
    font-family: var(--forgo-font-sans, "Inter", system-ui, sans-serif);
    flex: 1; padding: 0 var(--forgo-space-2, 8px);
    min-width: 0; width: 0; box-shadow: none;
  }
  .field::placeholder { color: var(--forgo-input-placeholder, var(--forgo-text-muted, #71717a)); }
  .field[type="password"] {
    font-family: var(--forgo-font-mono, ui-monospace, monospace);
    letter-spacing: 0.05em;
  }
  .prefix {
    padding-left: var(--forgo-space-2, 8px);
    color: var(--forgo-input-placeholder, var(--forgo-text-muted, #71717a));
    font-size: var(--forgo-input-text, var(--forgo-text-sm, 0.8125rem));
    flex-shrink: 0; user-select: none; line-height: 1;
  }
  .toggle {
    all: unset; padding: 0 var(--forgo-space-2, 8px);
    color: var(--forgo-input-placeholder, var(--forgo-text-muted, #71717a));
    cursor: pointer; font-size: var(--forgo-text-xs, 0.7rem); flex-shrink: 0; line-height: 1;
  }
  .toggle:hover { color: var(--forgo-input-fg, var(--forgo-text, #fafafa)); }
  .toggle.active { color: var(--forgo-accent, #6d9cff); }
  .error {
    position: absolute; top: 100%; left: 0; margin-top: 4px;
    color: var(--forgo-danger, #ef4444); font-size: 0.85em; display: none;
  }
  :host(.has-error) .error { display: block; }
`;

export class ForgoInput extends ForgoBase {
  static formAssociated = true;
  static get observedAttributes() { return ['value', 'disabled', 'placeholder', 'required', 'readonly', 'aria-label', 'width']; }

  constructor() {
    super();
    this._internals = this.attachInternals();
    this.createShadow(styles);
  }

  connectedCallback() {
    syncWidth(this);
    if (this._built) { this._sync(); return; }
    this._built = true;
    const type = this.getAttribute('type') || 'text';
    const prefix = this.getAttribute('prefix');
    const root = this.shadowRoot;

    if (prefix) {
      const pre = document.createElement('span');
      pre.className = 'prefix';
      pre.textContent = prefix;
      root.appendChild(pre);
    }

    this._input = document.createElement('input');
    this._input.type = type;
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

    if (type === 'password') {
      const tog = document.createElement('button');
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
      root.appendChild(tog);
    }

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
    else if (name === 'value') { if (this._input.value !== val) this._input.value = val || ''; this._sync(); }
    else if (name === 'placeholder' || name === 'required' || name === 'readonly') {
      if (val == null) this._input.removeAttribute(name); else this._input.setAttribute(name, val);
    }
  }

  formDisabledCallback() { this._syncDisabled(); }
  formResetCallback() { this.value = this.getAttribute('value') || ''; this.clearError(); }
  formStateRestoreCallback(state) { if (typeof state === 'string') this.value = state; }

  _syncDisabled() {
    if (this._input) this._input.disabled = isDisabled(this);
  }

  _sync() {
    if (!this._input) return;
    this._internals.setFormValue(this._input.value);
    this._internals.setValidity(
      this._input.validity, this._input.validationMessage, this._input);
  }

  get value() { return this._input ? this._input.value : (this.getAttribute('value') || ''); }
  set value(v) { if (this._input) { this._input.value = v; this._sync(); } else this.setAttribute('value', v); }
  focus(opts) { if (this._input) this._input.focus(opts); }
  get disabled() { return this.hasAttribute('disabled'); }
  set disabled(v) { this.toggleAttribute('disabled', !!v); }
  get form() { return this._internals.form; }
  get validity() { return this._internals.validity; }
  checkValidity() { return this._internals.checkValidity(); }
  reportValidity() { return this._internals.reportValidity(); }

  setError(msg) {
    if (!this._error) return;
    this._error.textContent = msg;
    this.classList.add('has-error');
    this._input.setAttribute('aria-invalid', 'true');
    this._input.setAttribute('aria-describedby', 'error');
    this._internals.setValidity({ customError: true }, msg, this._input);
  }

  clearError() {
    if (!this._error) return;
    this._error.textContent = '';
    this.classList.remove('has-error');
    this._input.removeAttribute('aria-invalid');
    this._input.removeAttribute('aria-describedby');
    this._sync();
  }
}

customElements.define('forgo-input', ForgoInput);
