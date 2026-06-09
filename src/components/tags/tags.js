/**
 * <forgo-tags> -- free-form pill input with optional suggestions.
 *
 * Usage:
 *   <forgo-tags name="tags" placeholder="Add tag">
 *     <option value="bug">bug</option>
 *     <option value="feature">feature</option>
 *   </forgo-tags>
 *
 * Attributes: name, placeholder, width
 * Properties: value (comma-separated), selectedValues (array)
 * Methods: setOptions(opts), clear()
 * Events: change (bubbles: true)
 *
 * Light DOM -- form-integrated via hidden input. Phase 4 Shadow DOM candidate.
 */
import { ForgoListbox } from '../select/listbox.js';
import { _comboReadOpts, _comboMkPill } from '../select/combo-helpers.js';

export class ForgoTags extends HTMLElement {
  connectedCallback() {
    this._values = [];
    const opts = _comboReadOpts(this);
    this.innerHTML = '';

    const name = this.getAttribute('name') || '';
    const ph = this.getAttribute('placeholder') || 'Add\u2026';

    this._hidden = document.createElement('input');
    this._hidden.type = 'hidden';
    this._hidden.name = name;
    this.appendChild(this._hidden);

    const wrap = document.createElement('div');
    wrap.className = 'forgo-combo';
    wrap.onclick = () => this._input.focus();

    this._inner = document.createElement('div');
    this._inner.className = 'forgo-combo-trigger';
    this._inner.style.flexWrap = 'wrap';
    this._inner.style.cursor = 'text';

    this._pillArea = document.createElement('div');
    this._pillArea.className = 'forgo-combo-pills';
    this._inner.appendChild(this._pillArea);

    /* Tags keeps inline input (different from select/multiselect) */
    this._input = document.createElement('input');
    this._input.type = 'text';
    this._input.className = 'forgo-combo-tag-input';
    this._input.placeholder = ph;
    this._pillArea.appendChild(this._input);

    wrap.appendChild(this._inner);

    this._listbox = new ForgoListbox(wrap, (v) => this._add(v));
    if (opts.length) this._listbox.setOptions(opts);

    if (this.hasAttribute('width')) this.style.width = this.getAttribute('width');
    this.appendChild(wrap);
    this._wrap = wrap;
    this._ph = ph;

    this._input.oninput = () => {
      const exclude = new Set(this._values);
      if (this._input.value && this._listbox.flat.length) {
        if (!this._listbox.isOpen) this._listbox.open(exclude);
        else this._listbox.filter(this._input.value, exclude);
      } else if (this._listbox.isOpen) {
        this._listbox.filter(this._input.value, exclude);
      }
    };
    this._input.onfocus = () => {
      if (this._listbox.flat.length) this._listbox.open(new Set(this._values));
    };
    this._input.onkeydown = e => {
      /* Let listbox handle arrow/enter for suggestion selection */
      if (this._listbox.isOpen && this._listbox.idx >= 0 && e.key === 'Enter') {
        this._listbox._onKey(e);
        return;
      }
      if (e.key === 'Enter') {
        e.preventDefault();
        const v = this._input.value.trim();
        if (v) this._add(v);
      } else if (e.key === 'Escape' && this._listbox.isOpen) {
        this._listbox.close();
        e.preventDefault();
      } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        if (this._listbox.isOpen) this._listbox._onKey(e);
      } else if (e.key === 'Backspace' && !this._input.value) {
        if (this._values.length) this._remove(this._values[this._values.length - 1]);
      }
    };

    this._outsideClick = e => { if (!this.contains(e.target) && !this._listbox.dropdown.contains(e.target)) this._listbox.close(); };
    document.addEventListener('click', this._outsideClick);
  }

  disconnectedCallback() { document.removeEventListener('click', this._outsideClick); this._listbox.destroy(); }

  get value() { return this._values.join(','); }
  get selectedValues() { return [...this._values]; }
  setOptions(opts) { this._listbox.setOptions(opts); }

  clear() {
    this._values = [];
    this._pillArea.querySelectorAll('.forgo-combo-pill').forEach(p => p.remove());
    this._sync();
    this._input.value = '';
  }

  _add(val) {
    if (this._values.includes(val)) return;
    this._values.push(val);
    this._pillArea.insertBefore(_comboMkPill(val, v => this._remove(v)), this._input);
    this._sync();
    this._input.value = '';
    this._listbox.close();
  }

  _remove(val) {
    this._values = this._values.filter(v => v !== val);
    const p = this._pillArea.querySelector('.forgo-combo-pill[data-value="' + CSS.escape(val) + '"]');
    if (p) p.remove();
    this._sync();
    this._input.focus();
  }

  _sync() {
    this._hidden.value = this.value;
    this._input.placeholder = this._values.length ? '' : this._ph;
    this.dispatchEvent(new Event('change', { bubbles: true }));
  }
}

customElements.define('forgo-tags', ForgoTags);
