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
 * Shadow DOM + form-associated. Each value submits as its own entry under
 * `name` (FormData), no hidden input.
 */
import { ForgoBase } from '../base.js';
import { ForgoListbox } from '../select/listbox.js';
import { _comboReadOpts, _comboMkPill, comboTriggerStyles } from '../select/combo-helpers.js';

export class ForgoTags extends ForgoBase {
  static formAssociated = true;

  constructor() {
    super();
    this._internals = this.attachInternals();
    this.createShadow(comboTriggerStyles);
  }

  connectedCallback() {
    if (this._built) return;
    this._built = true;
    this._values = [];
    this._name = this.getAttribute('name') || '';
    const opts = _comboReadOpts(this);
    const ph = this.getAttribute('placeholder') || 'Add…';
    const root = this.shadowRoot;

    const wrap = document.createElement('div');
    wrap.className = 'forgo-combo';
    wrap.onclick = () => { this._input.focus(); };

    this._inner = document.createElement('div');
    this._inner.className = 'forgo-combo-trigger';
    this._inner.style.flexWrap = 'wrap';
    this._inner.style.cursor = 'text';

    this._pillArea = document.createElement('div');
    this._pillArea.className = 'forgo-combo-pills';
    this._inner.appendChild(this._pillArea);

    this._input = document.createElement('input');
    this._input.type = 'text';
    this._input.className = 'forgo-combo-tag-input';
    this._input.placeholder = ph;
    this._pillArea.appendChild(this._input);

    wrap.appendChild(this._inner);
    root.appendChild(wrap);
    this._wrap = wrap;
    this._ph = ph;

    this._listbox = new ForgoListbox(this, (v) => this._add(v), {
      onClose: () => this._listbox.close(),
    });
    if (opts.length) this._listbox.setOptions(opts);
    this._sync();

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
  }

  disconnectedCallback() { if (this._listbox) this._listbox.destroy(); }

  get value() { return this._values.join(','); }
  get selectedValues() { return [...this._values]; }
  focus() { if (this._input) this._input.focus(); }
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
    const fd = new FormData();
    this._values.forEach(v => fd.append(this._name, v));
    this._internals.setFormValue(fd);
    this._input.placeholder = this._values.length ? '' : this._ph;
    this.dispatchEvent(new Event('change', { bubbles: true }));
  }
}

customElements.define('forgo-tags', ForgoTags);
