/**
 * <forgo-select> -- single searchable select (replaces <select>).
 *
 * Usage:
 *   <forgo-select name="role" placeholder="Choose role" value="admin">
 *     <option value="admin">Admin</option>
 *     <option value="user">User</option>
 *   </forgo-select>
 *
 * Attributes: name, value, placeholder, width, search (true|false), disabled, required
 * Properties: value, disabled, required, form, validity
 * Methods: setOptions(opts), setHeader(t), setFooter(t), enableAsync(ms)
 * Events: change (bubbles: true), search (for async mode)
 *
 * Shadow DOM + form-associated (ElementInternals) -- submits its value with the
 * form, no hidden input. The trigger lives in the shadow root; the dropdown is
 * a self-shadowed panel managed by ForgoListbox. `required` blocks submit while
 * empty; form.reset() restores the `value` attribute; <label for> and
 * aria-label name the trigger.
 */
import { ForgoBase, isDisabled, syncLabel, syncWidth } from '../base.js';
import { ForgoListbox } from './listbox.js';
import { _comboChevron, comboTriggerStyles } from './combo-helpers.js';
import { readOptions } from '../../shared/options.js';

export class ForgoSelect extends ForgoBase {
  static formAssociated = true;
  static observedAttributes = ['disabled', 'required', 'aria-label', 'value', 'width'];

  constructor() {
    super();
    this._internals = this.attachInternals();
    this.createShadow(comboTriggerStyles);
  }

  connectedCallback() {
    syncWidth(this);
    if (this._built) { this._syncState(); return; }
    this._built = true;
    this._value = this._value ?? (this.getAttribute('value') || '');
    const opts = readOptions(this);
    const ph = this.getAttribute('placeholder') || 'Select…';
    const root = this.shadowRoot;

    const wrap = document.createElement('div');
    wrap.className = 'forgo-combo';

    this._trigger = document.createElement('div');
    this._trigger.className = 'forgo-combo-trigger';
    this._trigger.tabIndex = 0;
    this._trigger.setAttribute('role', 'combobox');
    this._trigger.setAttribute('aria-expanded', 'false');
    this._trigger.setAttribute('aria-haspopup', 'listbox');

    this._valueEl = document.createElement('span');
    this._trigger.appendChild(this._valueEl);
    this._trigger.appendChild(_comboChevron());
    wrap.appendChild(this._trigger);
    root.appendChild(wrap);
    this._wrap = wrap;
    this._ph = ph;

    var searchable = this.getAttribute('search') !== 'false';
    this._listbox = new ForgoListbox(this, (v, l) => this._pick(v, l), {
      combobox: this._trigger,
      searchable: searchable,
      onClose: () => this._close(false),
      onEscape: () => this._close(true),
    });
    if (opts.length) this._listbox.setOptions(opts);

    this._renderValue();
    this._syncState();

    this._trigger.onclick = () => {
      if (this._listbox.isOpen) { this._close(); return; }
      this._trigger.setAttribute('aria-expanded', 'true');
      this._listbox.open();
    };
    this._trigger.onkeydown = e => {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        if (!this._listbox.isOpen) {
          this._trigger.setAttribute('aria-expanded', 'true');
          this._listbox.open();
        } else if (!this._listbox.searchInput) {
          this._listbox._onKey(e);
        }
      } else if (e.key === 'Escape') {
        this._close();
      } else if (e.key === 'Tab' && this._listbox.isOpen) {
        this._close();
      }
    };
  }

  /* the panel lives in our shadow root: just close it (moving the element keeps it working) */
  disconnectedCallback() { if (this._listbox) this._listbox.close(); }

  attributeChangedCallback(name, _old, val) {
    if (name === 'width') { syncWidth(this); return; }
    if (!this._built) return;
    if (name === 'value') { this.value = val || ''; return; }
    this._syncState();
  }

  /* ── form-associated lifecycle ── */
  formDisabledCallback() { this._syncState(); }
  formResetCallback() { this.value = this.getAttribute('value') || ''; }
  formStateRestoreCallback(state) { if (typeof state === 'string') this.value = state; }

  /* Disabled, name, form value and validity — everything derived from state. */
  _syncState() {
    const disabled = isDisabled(this);
    this._trigger.tabIndex = disabled ? -1 : 0;
    if (disabled) this._trigger.setAttribute('aria-disabled', 'true');
    else this._trigger.removeAttribute('aria-disabled');
    if (disabled) {
      if (this._listbox.isOpen) this._close(false);
      if (this.shadowRoot.activeElement === this._trigger) this._trigger.blur();
    }
    if (this.required) this._trigger.setAttribute('aria-required', 'true'); else this._trigger.removeAttribute('aria-required');
    syncLabel(this, this._internals, this._trigger);
    this._listbox.setLabel(this._trigger.getAttribute('aria-label') || this._ph);
    this._internals.setFormValue(this._value);
    if (this.required && !this._value)
      this._internals.setValidity({ valueMissing: true }, 'Please select an option.', this._trigger);
    else
      this._internals.setValidity({});
  }

  get value() { return this._value; }
  set value(v) {
    this._value = v;
    if (!this._built) return;
    this._renderValue();
    this._syncState();
  }

  get disabled() { return this.hasAttribute('disabled'); }
  set disabled(v) { this.toggleAttribute('disabled', !!v); }
  get required() { return this.hasAttribute('required'); }
  set required(v) { this.toggleAttribute('required', !!v); }
  get form() { return this._internals.form; }
  get validity() { return this._internals.validity; }
  checkValidity() { return this._internals.checkValidity(); }
  reportValidity() { return this._internals.reportValidity(); }

  focus(opts) { if (this._trigger) this._trigger.focus(opts); }
  setOptions(opts) { this._listbox.setOptions(opts); this._renderValue(); }
  setHeader(t) { this._listbox.setHeader(t); }
  setFooter(t) { this._listbox.setFooter(t); }
  enableAsync(ms) { this._listbox.enableAsync(ms); }

  _pick(val) {
    this.value = val;
    this._close(true);
    this.dispatchEvent(new Event('change', { bubbles: true }));
  }

  _close(returnFocus) {
    const wasOpen = this._listbox.isOpen;
    this._listbox.close();
    this._trigger.setAttribute('aria-expanded', 'false');
    if (returnFocus !== false && wasOpen) this._trigger.focus();
  }

  _renderValue() {
    const opt = this._listbox.flat.find(o => o.value === this._value);
    const label = opt ? opt.label : this._value;
    if (label) {
      this._valueEl.className = 'forgo-combo-value';
      this._valueEl.textContent = label;
    } else {
      this._valueEl.className = 'forgo-combo-value forgo-combo-placeholder';
      this._valueEl.textContent = this._ph;
    }
  }
}

customElements.define('forgo-select', ForgoSelect);
