/**
 * <forgo-combobox> — editable text field with a filtered suggestion list
 * (WAI-ARIA "editable combobox with list autocomplete").
 *
 * Usage:
 *   <forgo-combobox name="city" aria-label="City" placeholder="Start typing…">
 *     <option value="nyc">New York</option>
 *     <option value="sf">San Francisco</option>
 *   </forgo-combobox>
 *
 *   <forgo-combobox name="user" strict async debounce="200"></forgo-combobox>
 *   el.addEventListener('search', e => fetchUsers(e.detail.query).then(u => el.setOptions(u)));
 *
 * Attributes: name, value (option value or free text), placeholder, disabled,
 *   required, strict (value must be an option), async (filtering is the app's
 *   job: `search` events + setOptions), debounce (ms, async), aria-label
 * Properties: value, text (what's in the field), disabled, required, form,
 *   validity, checkValidity(), reportValidity(), setOptions([{value,label,disabled}])
 * Events: input (typing), change (committed: option picked, or text changed
 *   on blur), search (async: { detail: { query } })
 *
 * Keyboard: typing filters and opens; ArrowDown/ArrowUp open and move the
 * highlighted option (focus stays in the field — aria-activedescendant);
 * Enter picks it; Escape closes, or clears the field when already closed;
 * Alt+ArrowDown opens without moving; Tab leaves normally.
 *
 * The list lives in this element's shadow root next to the field (so
 * aria-controls / aria-activedescendant resolve) and renders in the top
 * layer via the Popover API, so it escapes clipping and stacking contexts.
 *
 * Form value: the picked option's value; free text otherwise (unless
 * `strict`, which then reports customError until an option is chosen).
 *
 * CSS custom properties: --forgo-combobox-bg / -fg / -border / -border-focus /
 *   -radius / -h / -focus-ring / -placeholder, --forgo-combobox-list-bg /
 *   -list-border / -list-shadow / -list-max-h, --forgo-combobox-option-bg-active
 * Parts: field, list, option
 */
import { ForgoBase, css, isDisabled, syncLabel, implicitSubmit } from '../base.js';
import { FloatingController } from '../../shared/floating-controller.js';
import { DismissController } from '../../shared/dismiss-controller.js';

const styles = css`
  :host { display: block; width: 100%; box-sizing: border-box; }
  .field {
    display: block; width: 100%; box-sizing: border-box;
    min-height: var(--forgo-combobox-h, var(--forgo-control-h, 28px));
    padding: 0 var(--forgo-space-2, 8px);
    border: 1px solid var(--forgo-combobox-border, var(--forgo-border, #27272a));
    border-radius: var(--forgo-combobox-radius, var(--forgo-radius-control, 4px));
    background: var(--forgo-combobox-bg, var(--forgo-bg, #09090b));
    color: var(--forgo-combobox-fg, var(--forgo-text, #fafafa));
    font-family: var(--forgo-font-sans, "Inter", system-ui, sans-serif);
    font-size: var(--forgo-text-sm, 0.8125rem);
    outline: none;
    transition: border-color var(--forgo-transition, 150ms ease), box-shadow var(--forgo-transition, 150ms ease);
  }
  .field::placeholder { color: var(--forgo-combobox-placeholder, var(--forgo-text-muted, #71717a)); }
  .field:focus-visible {
    border-color: var(--forgo-combobox-border-focus, var(--forgo-accent, #6d9cff));
    box-shadow: var(--forgo-combobox-focus-ring, var(--forgo-ring, 0 0 0 1px #09090b, 0 0 0 3px #6d9cff));
  }
  :host(:state(invalid)) .field { border-color: var(--forgo-danger, #ef4444); }
  .list {
    /* reset the UA popover box; FloatingController sets left/top/width */
    position: fixed; inset: auto; margin: 0; padding: 4px 0;
    box-sizing: border-box;
    max-height: var(--forgo-combobox-list-max-h, 240px);
    overflow-y: auto;
    background: var(--forgo-combobox-list-bg, var(--forgo-surface-sunken, #111113));
    border: 1px solid var(--forgo-combobox-list-border, var(--forgo-border, #27272a));
    border-radius: var(--forgo-radius-control, 4px);
    box-shadow: var(--forgo-combobox-list-shadow, var(--forgo-shadow-lg, 0 4px 12px rgba(0,0,0,0.5)));
    color: var(--forgo-text-2, #a1a1aa);
    display: none;
    z-index: var(--forgo-z-dropdown, 10000);
  }
  .list.open { display: block; }
  .option {
    display: flex; align-items: center; min-height: 26px;
    padding: 0 var(--forgo-space-2, 8px);
    font-size: var(--forgo-text-sm, 0.8125rem);
    cursor: pointer;
  }
  .option mark { background: none; color: var(--forgo-text, #fafafa); font-weight: 600; }
  .option[aria-selected="true"] {
    background: var(--forgo-combobox-option-bg-active, var(--forgo-surface-2, #232329));
    color: var(--forgo-text, #fafafa);
  }
  .option[aria-disabled="true"] { opacity: var(--forgo-disabled-opacity, 0.5); cursor: var(--forgo-disabled-cursor, not-allowed); }
  .sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
`;

let _uid = 0;

export class ForgoCombobox extends ForgoBase {
  static formAssociated = true;
  static observedAttributes = ['disabled', 'required', 'aria-label', 'placeholder', 'value', 'strict'];

  constructor() {
    super();
    this._internals = this.attachInternals();
    const root = this.createShadow(styles);
    const id = 'cb' + (++_uid);

    this._field = document.createElement('input');
    this._field.type = 'text';
    this._field.className = 'field';
    this._field.setAttribute('part', 'field');
    this._field.setAttribute('role', 'combobox');
    this._field.setAttribute('aria-autocomplete', 'list');
    this._field.setAttribute('aria-expanded', 'false');
    this._field.setAttribute('aria-controls', id + '-list');
    this._field.setAttribute('autocomplete', 'off');

    this._list = document.createElement('div');
    this._list.className = 'list';
    this._list.id = id + '-list';
    this._list.setAttribute('role', 'listbox');
    this._list.setAttribute('part', 'list');
    this._uidPrefix = id + '-opt-';

    this._status = document.createElement('span');
    this._status.className = 'sr';
    this._status.setAttribute('role', 'status');

    root.append(this._field, this._list, this._status);

    this._options = [];     // { value, label, disabled }
    this._shown = [];       // filtered, in display order
    this._active = -1;      // index into _shown
    this._picked = null;    // option matching the committed text, if any

    this._floating = new FloatingController(this._field, this._list, {
      placement: 'bottom-start', offset: 2, matchWidth: true, topLayer: true,
      onHide: () => this.close(),
    });
    this._dismiss = new DismissController({
      isInside: t => t === this || this.shadowRoot.contains(t),
      onDismiss: () => this.close(),
      escape: false,
    });

    this._field.addEventListener('input', () => this._onInput());
    this._field.addEventListener('keydown', e => this._onKey(e));
    this._field.addEventListener('blur', () => { this.close(); this._commitText(); });
    this._list.addEventListener('mousedown', e => e.preventDefault());   // keep focus in the field
    this._list.addEventListener('click', e => {
      const el = e.target.closest('[role=option]');
      if (el) this._pick(this._shown[+el.dataset.index]);
    });
  }

  connectedCallback() {
    if (!this._built) {
      this._built = true;
      this._options = [...this.querySelectorAll('option')].map(o => ({ value: o.value, label: o.textContent.trim() || o.value, disabled: o.disabled }));
      this._default = this.getAttribute('value') || '';
      this._setValue(this._default);
    }
    this._syncState();
  }

  disconnectedCallback() { this.close(); }

  attributeChangedCallback(name, _old, val) {
    if (!this._built) return;
    if (name === 'value') { this._setValue(val || ''); return; }
    if (name === 'placeholder') {
      if (val == null) this._field.removeAttribute('placeholder'); else this._field.placeholder = val;
    }
    this._syncState();
  }

  /* ── form-associated lifecycle ── */
  formDisabledCallback() { this._syncState(); }
  formResetCallback() { this._setValue(this._default || ''); }
  formStateRestoreCallback(state) { if (typeof state === 'string') this._setValue(state); }

  /* ── public API ── */
  setOptions(opts) {
    this._options = (opts || []).map(o => (typeof o === 'string' ? { value: o, label: o } : { value: String(o.value), label: o.label ?? String(o.value), disabled: !!o.disabled }));
    this._picked = this._match(this._field.value);
    this._syncState();
    if (this.shadowRoot.activeElement === this._field) this._render(this._field.value, true);
  }
  get value() { return this._picked ? this._picked.value : this._field.value; }
  set value(v) { this._setValue(v ?? ''); }
  get text() { return this._field.value; }
  get disabled() { return this.hasAttribute('disabled'); }
  set disabled(v) { this.toggleAttribute('disabled', !!v); }
  get required() { return this.hasAttribute('required'); }
  set required(v) { this.toggleAttribute('required', !!v); }
  get form() { return this._internals.form; }
  get validity() { return this._internals.validity; }
  checkValidity() { return this._internals.checkValidity(); }
  reportValidity() { return this._internals.reportValidity(); }
  focus(opts) { this._field.focus(opts); }
  get isOpen() { return this._floating.isOpen; }

  open() {
    if (isDisabled(this) || this._floating.isOpen || !this._shown.length) return;
    this._floating.open();
    this._dismiss.enable();
    this._field.setAttribute('aria-expanded', 'true');
  }

  close() {
    if (!this._floating.isOpen) return;
    this._floating.close();
    this._dismiss.disable();
    this._field.setAttribute('aria-expanded', 'false');
    this._setActive(-1);
  }

  /* ── internals ── */
  _match(text) {
    const t = text.trim().toLowerCase();
    return this._options.find(o => !o.disabled && (o.label.toLowerCase() === t || o.value.toLowerCase() === t)) || null;
  }

  /* Programmatic: set by option value (preferred) or free text. No events. */
  _setValue(v) {
    const opt = this._options.find(o => o.value === v);
    this._field.value = opt ? opt.label : v;
    this._picked = opt || this._match(v);
    this._committed = this._field.value;
    this._syncState();
  }

  _onInput() {
    this._picked = this._match(this._field.value);   // typing a label exactly resolves to its option
    this._syncState();
    if (this.hasAttribute('async')) {
      clearTimeout(this._debounce);
      const q = this._field.value;
      this._debounce = setTimeout(() => this.dispatchEvent(new CustomEvent('search', { detail: { query: q }, bubbles: true })),
        parseInt(this.getAttribute('debounce'), 10) || 200);
    }
    this._render(this._field.value, true);
  }

  _render(query, openIfAny) {
    const q = query.trim().toLowerCase();
    this._shown = this.hasAttribute('async') || !q ? this._options.slice() : this._options.filter(o => o.label.toLowerCase().includes(q));
    this._list.textContent = '';
    this._shown.forEach((o, i) => {
      const el = document.createElement('div');
      el.className = 'option';
      el.id = this._uidPrefix + i;
      el.dataset.index = i;
      el.setAttribute('role', 'option');
      el.setAttribute('part', 'option');
      el.setAttribute('aria-selected', 'false');
      if (o.disabled) el.setAttribute('aria-disabled', 'true');
      /* highlight the matched substring (text nodes only — never markup) */
      const at = q ? o.label.toLowerCase().indexOf(q) : -1;
      if (at >= 0) {
        const mark = document.createElement('mark');
        mark.textContent = o.label.slice(at, at + q.length);
        el.append(o.label.slice(0, at), mark, o.label.slice(at + q.length));
      } else {
        el.textContent = o.label;
      }
      this._list.appendChild(el);
    });
    this._active = -1;
    this._field.removeAttribute('aria-activedescendant');
    this._status.textContent = q ? (this._shown.length ? `${this._shown.length} suggestion${this._shown.length === 1 ? '' : 's'}` : 'No matches') : '';
    if (!this._shown.length) this.close();
    else if (openIfAny) this.open();
    else if (this._floating.isOpen) this._floating.reposition();
  }

  _setActive(i) {
    const prev = this._list.querySelector('[aria-selected="true"]');
    if (prev) prev.setAttribute('aria-selected', 'false');
    this._active = i;
    const el = i >= 0 ? this._list.children[i] : null;
    if (el) {
      el.setAttribute('aria-selected', 'true');
      this._field.setAttribute('aria-activedescendant', el.id);
      el.scrollIntoView({ block: 'nearest' });
    } else {
      this._field.removeAttribute('aria-activedescendant');
    }
  }

  _step(dir) {
    const n = this._shown.length;
    if (!n) return;
    let i = this._active;
    for (let k = 0; k < n; k++) {
      i = i < 0 ? (dir > 0 ? 0 : n - 1) : (i + dir + n) % n;
      if (!this._shown[i].disabled) break;
    }
    this._setActive(i);
  }

  _onKey(e) {
    if (isDisabled(this)) return;
    switch (e.key) {
      case 'ArrowDown':
      case 'ArrowUp': {
        e.preventDefault();
        if (!this._floating.isOpen) {
          if (!this._shown.length) this._render(this._field.value, false);
          this.open();
          if (e.altKey) return;
        }
        this._step(e.key === 'ArrowDown' ? 1 : -1);
        return;
      }
      case 'Enter':
        if (this._floating.isOpen && this._active >= 0) {
          e.preventDefault();
          this._pick(this._shown[this._active]);
        } else if (this._floating.isOpen) {
          e.preventDefault();
          this.close();
        } else if (!e.isComposing) {
          this._commitText();
          implicitSubmit(this._internals);
        }
        return;
      case 'Escape':
        e.preventDefault();
        if (this._floating.isOpen) this.close();
        else if (this._field.value) { this._field.value = ''; this._onInput(); this.close(); }
        return;
      case 'Tab':
        this.close();
        return;
    }
  }

  _pick(opt) {
    if (!opt || opt.disabled) return;
    this._field.value = opt.label;
    this._picked = opt;
    this.close();
    this._syncState();
    this._field.setSelectionRange(opt.label.length, opt.label.length);
    if (this._committed !== this._field.value) {
      this._committed = this._field.value;
      this.dispatchEvent(new Event('change', { bubbles: true }));
    }
  }

  /* Blur with edited text → commit (change) like a native input. */
  _commitText() {
    if (this._committed === this._field.value) return;
    this._committed = this._field.value;
    this._picked = this._match(this._field.value);
    this._syncState();
    this.dispatchEvent(new Event('change', { bubbles: true }));
  }

  _syncState() {
    const disabled = isDisabled(this);
    this._field.disabled = disabled;
    if (disabled) this.close();
    if (this.required) this._field.setAttribute('aria-required', 'true');
    else this._field.removeAttribute('aria-required');
    syncLabel(this, this._internals, this._field);
    this._list.setAttribute('aria-label', this._field.getAttribute('aria-label') || 'Suggestions');

    const text = this._field.value;
    const value = this._picked ? this._picked.value : text;
    const strictMiss = this.hasAttribute('strict') && text && !this._picked;
    this._internals.setFormValue(strictMiss ? '' : value, value);
    if (this.required && !text)
      this._internals.setValidity({ valueMissing: true }, 'Please fill out this field.', this._field);
    else if (strictMiss)
      this._internals.setValidity({ customError: true }, 'Please choose an option from the list.', this._field);
    else
      this._internals.setValidity({});
    if (strictMiss) this._field.setAttribute('aria-invalid', 'true');
    else this._field.removeAttribute('aria-invalid');
    try { this._internals.states?.[strictMiss ? 'add' : 'delete']('invalid'); } catch { /* :state() unsupported */ }
  }
}

customElements.define('forgo-combobox', ForgoCombobox);
