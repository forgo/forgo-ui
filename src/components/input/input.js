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
 * Light DOM -- form-integrated. The inner <input> must be accessible
 * for form submission and label association. Phase 4 Shadow DOM candidate.
 */

export class ForgoInput extends HTMLElement {
  connectedCallback() {
    const type = this.getAttribute('type') || 'text';
    const prefix = this.getAttribute('prefix');

    /* Forward native attributes to inner input (autofocus handled separately) */
    const fwd = ['name','placeholder','value','required','pattern','maxlength',
      'minlength','readonly','autocomplete','inputmode','min','max',
      'step','title'];
    const wantsAutofocus = this.hasAttribute('autofocus');
    this.removeAttribute('autofocus');

    if (prefix) {
      const pre = document.createElement('span');
      pre.className = 'forgo-input-prefix';
      pre.textContent = prefix;
      this.appendChild(pre);
    }

    this._input = document.createElement('input');
    this._input.type = type;
    this._input.className = 'forgo-input-field';
    for (const a of fwd) {
      if (this.hasAttribute(a)) {
        this._input.setAttribute(a, this.getAttribute(a));
        if (a !== 'id') this.removeAttribute(a);
      }
    }
    this.appendChild(this._input);

    if (wantsAutofocus) requestAnimationFrame(() => this._input.focus());

    if (type === 'password') {
      const tog = document.createElement('button');
      tog.type = 'button';
      tog.className = 'forgo-input-toggle';
      tog.textContent = 'Show';
      tog.setAttribute('aria-label', 'Toggle password visibility');
      tog.tabIndex = -1;
      tog.onclick = () => {
        const vis = this._input.type === 'text';
        this._input.type = vis ? 'password' : 'text';
        tog.textContent = vis ? 'Show' : 'Hide';
        tog.classList.toggle('active', !vis);
      };
      this.appendChild(tog);
    }

    /* Optional fixed width via attribute */
    if (this.hasAttribute('width')) this.style.width = this.getAttribute('width');

    /* Clicking wrapper or linked <label for> focuses the inner input */
    this.addEventListener('click', () => this._input.focus());
  }

  get value() { return this._input ? this._input.value : ''; }
  set value(v) { if (this._input) this._input.value = v; }
  focus() { if (this._input) this._input.focus(); }

  /**
   * Show an accessible error message on this input.
   * Sets aria-invalid, aria-describedby, and appends a role="alert" span.
   * @param {string} msg - The error message to display.
   */
  setError(msg) {
    if (!this._input) return;
    /* Ensure the error span has a stable id */
    var id = this.id || this.getAttribute('name') || ('forgo-input-' + Date.now());
    var errId = id + '-error';

    this._input.setAttribute('aria-invalid', 'true');
    this._input.setAttribute('aria-describedby', errId);
    this.classList.add('has-error');

    /* Create or update the error span (inserted after the host element, not inside) */
    var existing = this.parentElement
      ? this.parentElement.querySelector('#' + CSS.escape(errId))
      : null;
    if (existing) {
      existing.textContent = msg;
    } else {
      var span = document.createElement('span');
      span.id = errId;
      span.className = 'input-error-msg';
      span.setAttribute('role', 'alert');
      span.textContent = msg;
      /* Insert right after this element */
      if (this.nextSibling) {
        this.parentElement.insertBefore(span, this.nextSibling);
      } else {
        this.parentElement.appendChild(span);
      }
    }
  }

  /**
   * Clear any error state from this input.
   * Removes aria-invalid, aria-describedby, the error span, and .has-error.
   */
  clearError() {
    if (!this._input) return;
    this._input.removeAttribute('aria-invalid');
    this._input.removeAttribute('aria-describedby');
    this.classList.remove('has-error');

    var id = this.id || this.getAttribute('name') || '';
    var errId = id + '-error';
    var existing = this.parentElement
      ? this.parentElement.querySelector('#' + CSS.escape(errId))
      : null;
    if (existing) existing.remove();
  }
}

customElements.define('forgo-input', ForgoInput);
