/**
 * <forgo-select> -- single searchable select (replaces <select>).
 *
 * Usage:
 *   <forgo-select name="role" placeholder="Choose role" value="admin">
 *     <option value="admin">Admin</option>
 *     <option value="user">User</option>
 *   </forgo-select>
 *
 * Attributes: name, value, placeholder, width, search (true|false)
 * Properties: value
 * Methods: setOptions(opts), setHeader(t), setFooter(t), enableAsync(ms)
 * Events: change (bubbles: true), search (for async mode)
 *
 * Shadow DOM + form-associated (ElementInternals) -- submits its value with the
 * form, no hidden input. The trigger lives in the shadow root; the dropdown is
 * a self-shadowed panel managed by ForgoListbox.
 */
import { ForgoBase } from '../base.js';
import { ForgoListbox } from './listbox.js';
import { _comboReadOpts, _comboChevron, comboTriggerStyles } from './combo-helpers.js';

export class ForgoSelect extends ForgoBase {
  static formAssociated = true;

  constructor() {
    super();
    this._internals = this.attachInternals();
    this.createShadow(comboTriggerStyles);
  }

  connectedCallback() {
    if (this._built) return;
    this._built = true;
    this._value = this.getAttribute('value') || '';
    const opts = _comboReadOpts(this);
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
      searchable: searchable,
      onClose: () => this._close(false),
    });
    if (opts.length) this._listbox.setOptions(opts);
    this._listbox.dropdown.setAttribute('aria-label', ph);

    this._renderValue();
    this._internals.setFormValue(this._value);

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

  disconnectedCallback() { if (this._listbox) this._listbox.destroy(); }

  get value() { return this._value; }
  set value(v) { this._value = v; this._internals.setFormValue(v); this._renderValue(); }

  focus() { if (this._trigger) this._trigger.focus(); }
  setOptions(opts) { this._listbox.setOptions(opts); this._renderValue(); }
  setHeader(t) { this._listbox.setHeader(t); }
  setFooter(t) { this._listbox.setFooter(t); }
  enableAsync(ms) { this._listbox.enableAsync(ms); }

  _pick(val) {
    this._value = val;
    this._internals.setFormValue(val);
    this._renderValue();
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
