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
 * Light DOM -- form-integrated via hidden input. Phase 4 Shadow DOM candidate.
 */
import { ForgoListbox } from './listbox.js';
import { _comboReadOpts, _comboChevron } from './combo-helpers.js';

export class ForgoSelect extends HTMLElement {
  connectedCallback() {
    this._value = this.getAttribute('value') || '';
    const opts = _comboReadOpts(this);
    this.innerHTML = '';

    const name = this.getAttribute('name') || '';
    const ph = this.getAttribute('placeholder') || 'Select\u2026';

    this._hidden = document.createElement('input');
    this._hidden.type = 'hidden';
    this._hidden.name = name;
    this._hidden.value = this._value;
    this.appendChild(this._hidden);

    const wrap = document.createElement('div');
    wrap.className = 'forgo-combo';

    /* Trigger: value text + chevron */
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

    var searchable = this.getAttribute('search') !== 'false';
    this._listbox = new ForgoListbox(wrap, (v, l) => this._pick(v, l), { searchable: searchable });
    if (opts.length) this._listbox.setOptions(opts);
    this._listbox.dropdown.setAttribute('aria-label', ph);

    if (this.hasAttribute('width')) this.style.width = this.getAttribute('width');
    this.appendChild(wrap);
    this._wrap = wrap;
    this._ph = ph;
    this._renderValue();

    /* Trigger click toggles dropdown */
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
          /* No search input -- forward arrow/enter to listbox for keyboard nav */
          this._listbox._onKey(e);
        }
      } else if (e.key === 'Escape') {
        this._close();
      } else if (e.key === 'Tab' && this._listbox.isOpen) {
        this._close();
      }
    };

    this._outsideClick = e => { if (!this.contains(e.target) && !this._listbox.dropdown.contains(e.target)) this._close(false); };
    document.addEventListener('click', this._outsideClick);
  }

  disconnectedCallback() { document.removeEventListener('click', this._outsideClick); this._listbox.destroy(); }

  get value() { return this._value; }
  set value(v) { this._value = v; this._hidden.value = v; this._renderValue(); }

  setOptions(opts) { this._listbox.setOptions(opts); this._renderValue(); }
  setHeader(t) { this._listbox.setHeader(t); }
  setFooter(t) { this._listbox.setFooter(t); }
  enableAsync(ms) { this._listbox.enableAsync(ms); }

  _pick(val) {
    this._value = val;
    this._hidden.value = val;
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
