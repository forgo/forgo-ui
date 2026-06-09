/**
 * <forgo-multiselect> -- multiple selection with pills.
 *
 * Usage:
 *   <forgo-multiselect name="roles" placeholder="Select roles">
 *     <option value="admin">Admin</option>
 *     <option value="user">User</option>
 *   </forgo-multiselect>
 *
 * Attributes: name, placeholder, width
 * Properties: value (comma-separated), selectedValues (array)
 * Methods: setOptions(opts), setHeader(t), setFooter(t), enableAsync(ms), clear()
 * Events: change (bubbles: true), search (for async mode)
 *
 * Light DOM -- form-integrated via hidden input. Phase 4 Shadow DOM candidate.
 */
import { ForgoListbox } from '../select/listbox.js';
import { _comboReadOpts, _comboMkPill, _comboChevron } from '../select/combo-helpers.js';

export class ForgoMultiselect extends HTMLElement {
  connectedCallback() {
    this._selected = new Set();
    const opts = _comboReadOpts(this);
    this.innerHTML = '';

    const name = this.getAttribute('name') || '';
    const ph = this.getAttribute('placeholder') || 'Select\u2026';

    this._hidden = document.createElement('input');
    this._hidden.type = 'hidden';
    this._hidden.name = name;
    this.appendChild(this._hidden);

    const wrap = document.createElement('div');
    wrap.className = 'forgo-combo';

    /* Trigger: pills + chevron */
    this._trigger = document.createElement('div');
    this._trigger.className = 'forgo-combo-trigger';
    this._trigger.tabIndex = 0;
    this._trigger.setAttribute('role', 'combobox');
    this._trigger.setAttribute('aria-expanded', 'false');
    this._trigger.setAttribute('aria-haspopup', 'listbox');

    this._pillArea = document.createElement('div');
    this._pillArea.className = 'forgo-combo-pills';
    this._phEl = document.createElement('span');
    this._phEl.className = 'forgo-combo-placeholder';
    this._phEl.textContent = ph;
    this._pillArea.appendChild(this._phEl);
    this._trigger.appendChild(this._pillArea);
    this._trigger.appendChild(_comboChevron());
    wrap.appendChild(this._trigger);

    this._listbox = new ForgoListbox(wrap, (v) => this._add(v));
    if (opts.length) this._listbox.setOptions(opts);

    if (this.hasAttribute('width')) this.style.width = this.getAttribute('width');
    this.appendChild(wrap);
    this._wrap = wrap;
    this._ph = ph;

    /* Trigger click toggles dropdown */
    this._trigger.onclick = e => {
      if (e.target.closest('.forgo-combo-pill-x')) return; /* pill remove click */
      if (this._listbox.isOpen) { this._close(); return; }
      this._trigger.setAttribute('aria-expanded', 'true');
      this._listbox.open(this._selected);
    };
    this._trigger.onkeydown = e => {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        if (!this._listbox.isOpen) {
          this._trigger.setAttribute('aria-expanded', 'true');
          this._listbox.open(this._selected);
        }
      } else if (e.key === 'Escape') {
        this._close();
      } else if (e.key === 'Backspace') {
        const pills = this._pillArea.querySelectorAll('.forgo-combo-pill');
        if (pills.length) this._remove(pills[pills.length - 1].dataset.value);
      }
    };

    this._outsideClick = e => { if (!this.contains(e.target) && !this._listbox.dropdown.contains(e.target)) this._close(false); };
    document.addEventListener('click', this._outsideClick);
  }

  disconnectedCallback() { document.removeEventListener('click', this._outsideClick); this._listbox.destroy(); }

  get value() { return [...this._selected].join(','); }
  get selectedValues() { return [...this._selected]; }

  setOptions(opts) { this._listbox.setOptions(opts); }
  setHeader(t) { this._listbox.setHeader(t); }
  setFooter(t) { this._listbox.setFooter(t); }
  enableAsync(ms) { this._listbox.enableAsync(ms); }

  clear() {
    this._selected.clear();
    this._pillArea.querySelectorAll('.forgo-combo-pill').forEach(p => p.remove());
    this._sync();
  }

  _add(val) {
    if (this._selected.has(val)) return;
    this._selected.add(val);
    this._pillArea.insertBefore(_comboMkPill(val, v => this._remove(v)), this._phEl);
    this._sync();
    /* Keep dropdown open for additional selections, re-filter */
    this._listbox.filter(this._listbox.searchInput.value, this._selected);
    this._listbox.searchInput.focus();
  }

  _remove(val) {
    this._selected.delete(val);
    const p = this._pillArea.querySelector('.forgo-combo-pill[data-value="' + CSS.escape(val) + '"]');
    if (p) p.remove();
    this._sync();
    if (this._listbox.isOpen) {
      this._listbox.filter(this._listbox.searchInput.value, this._selected);
    }
  }

  _close(returnFocus) {
    const wasOpen = this._listbox.isOpen;
    this._listbox.close();
    this._trigger.setAttribute('aria-expanded', 'false');
    if (returnFocus !== false && wasOpen) this._trigger.focus();
  }

  _sync() {
    this._hidden.value = this.value;
    this._phEl.style.display = this._selected.size ? 'none' : '';
    this.dispatchEvent(new Event('change', { bubbles: true }));
  }
}

customElements.define('forgo-multiselect', ForgoMultiselect);
