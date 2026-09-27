/**
 * <forgo-radio-group> — a labelled set of radio options (WAI-ARIA radio group).
 *
 * Usage:
 *   <forgo-radio-group name="plan" aria-label="Plan" value="pro">
 *     <option value="free">Free</option>
 *     <option value="pro" description="Unlimited projects">Pro</option>
 *     <option value="ent" disabled>Enterprise</option>
 *   </forgo-radio-group>
 *
 * Attributes: name, value, disabled, required, orientation (vertical|horizontal),
 *   aria-label. Options: value, label (text), description, disabled, selected.
 * Properties: value, disabled, required, form, validity, checkValidity(),
 *   reportValidity()
 * Events: change (bubbles: true) — user selections only
 *
 * One Tab stop (the checked option, else the first enabled); Arrow keys move
 * *and* select, wrapping and skipping disabled options; Home/End jump; Space
 * selects the focused option. Form-associated: submits `value` under `name`;
 * `required` blocks submit with nothing selected; form.reset() restores the
 * initial value; <label for> / aria-label name the group; descriptions are
 * each option's accessible description.
 *
 * CSS custom properties:
 *   --forgo-radio-size          dot diameter (16px)
 *   --forgo-radio-border        ring color
 *   --forgo-radio-checked       checked color
 *   --forgo-radio-gap           space between options
 *   --forgo-radio-focus-ring    keyboard focus ring
 * Parts: group, option, dot, label, description
 */
import { ForgoBase, css, isDisabled, syncLabel } from '../base.js';
import { nextRadio } from '../../shared/radio-keys.js';
import { isRtl } from '../../shared/dir.js';
import { readOptions } from '../../shared/options.js';

const styles = css`
  :host { display: block; }
  .group {
    display: flex;
    flex-direction: column;
    gap: var(--forgo-radio-gap, var(--forgo-space-2, 8px));
  }
  :host([orientation="horizontal"]) .group { flex-direction: row; flex-wrap: wrap; gap: var(--forgo-radio-gap, var(--forgo-space-4, 16px)); }
  .option {
    display: inline-flex;
    align-items: flex-start;
    gap: var(--forgo-space-2, 8px);
    cursor: pointer;
    outline: none;
    border-radius: var(--forgo-radius-control, 4px);
  }
  .option[aria-disabled="true"] {
    cursor: var(--forgo-disabled-cursor, not-allowed);
    opacity: var(--forgo-disabled-opacity, 0.5);
  }
  .dot {
    position: relative;
    flex-shrink: 0;
    box-sizing: border-box;
    width: var(--forgo-radio-size, 16px);
    height: var(--forgo-radio-size, 16px);
    margin-top: 1px;
    border: 1.5px solid var(--forgo-radio-border, var(--forgo-color-fg-3, #71717a));
    border-radius: 50%;
    transition: border-color var(--forgo-transition, 150ms ease);
  }
  .option:hover:not([aria-disabled="true"]) .dot { border-color: var(--forgo-color-fg-2, #a1a1aa); }
  .option[aria-checked="true"] .dot { border-color: var(--forgo-radio-checked, var(--forgo-accent, #6d9cff)); }
  .option[aria-checked="true"] .dot::after {
    content: '';
    position: absolute;
    inset: 3px;
    border-radius: 50%;
    background: var(--forgo-radio-checked, var(--forgo-accent, #6d9cff));
  }
  .option:focus-visible {
    box-shadow: var(--forgo-radio-focus-ring, var(--forgo-ring, 0 0 0 1px #09090b, 0 0 0 3px #6d9cff));
  }
  .text { display: flex; flex-direction: column; gap: 2px; }
  .label { font-size: var(--forgo-text-sm, 0.8125rem); color: var(--forgo-text, #fafafa); line-height: 1.3; }
  .desc { font-size: var(--forgo-text-xs, 0.6875rem); color: var(--forgo-text-muted, #71717a); line-height: 1.4; }
`;

export class ForgoRadioGroup extends ForgoBase {
  static formAssociated = true;
  static observedAttributes = ['disabled', 'required', 'aria-label', 'value'];

  constructor() {
    super();
    this._internals = this.attachInternals();
    this.createShadow(styles);
    this._group = document.createElement('div');
    this._group.className = 'group';
    this._group.setAttribute('role', 'radiogroup');
    this._group.setAttribute('part', 'group');
    this.shadowRoot.appendChild(this._group);
    this._items = [];
    this._value = '';
    this._group.addEventListener('keydown', e => this._onKey(e));
  }

  connectedCallback() {
    if (this._built) { this._sync(); return; }
    this._built = true;
    const opts = readOptions(this);
    opts.forEach((o, i) => {
      const el = document.createElement('div');
      el.className = 'option';
      el.id = 'opt-' + i;
      el.setAttribute('role', 'radio');
      el.setAttribute('part', 'option');
      const dot = document.createElement('span');
      dot.className = 'dot';
      dot.setAttribute('part', 'dot');
      const text = document.createElement('span');
      text.className = 'text';
      const label = document.createElement('span');
      label.className = 'label';
      label.setAttribute('part', 'label');
      label.textContent = o.label;
      label.id = 'opt-' + i + '-label';
      el.setAttribute('aria-labelledby', label.id);   // name = label only; description stays separate
      text.appendChild(label);
      const d = o.description;
      if (d) {
        const desc = document.createElement('span');
        desc.className = 'desc';
        desc.id = 'opt-' + i + '-desc';
        desc.setAttribute('part', 'description');
        desc.textContent = d;
        text.appendChild(desc);
        el.setAttribute('aria-describedby', desc.id);
      }
      el.append(dot, text);
      const item = { el, value: o.value, disabled: o.disabled };
      if (item.disabled) el.setAttribute('aria-disabled', 'true');
      el.addEventListener('click', () => { if (!item.disabled) { this._select(item.value, true); el.focus(); } });
      this._group.appendChild(el);
      this._items.push(item);
    });
    this._default = this.getAttribute('value') ?? opts.find(o => o.selected)?.value ?? '';
    this._value = this._default;
    this._sync();
  }

  attributeChangedCallback(name, _old, val) {
    if (!this._built) return;
    if (name === 'value') { this.value = val ?? ''; return; }
    this._sync();
  }

  /* ── form-associated lifecycle ── */
  formDisabledCallback() { this._sync(); }
  formResetCallback() { this.value = this._default ?? ''; }
  formStateRestoreCallback(state) { if (typeof state === 'string') this.value = state; }

  _select(value, user) {
    if (isDisabled(this) || value === this._value) return;
    this._value = value;
    this._sync();
    if (user) this.dispatchEvent(new Event('change', { bubbles: true }));
  }

  _onKey(e) {
    if (isDisabled(this)) return;
    const cur = this._items.findIndex(it => it.el === this.shadowRoot.activeElement);
    if (e.key === ' ') {
      e.preventDefault();
      const it = this._items[cur];
      if (it && !it.disabled) this._select(it.value, true);
      return;
    }
    const next = nextRadio(e.key, this._items, cur, { rtl: isRtl(this) });
    if (next < 0) return;
    e.preventDefault();
    this._select(this._items[next].value, true);
    this._items[next].el.focus();
  }

  /* State → DOM in place: checked, one tab stop, name, form value, validity. */
  _sync() {
    const disabled = isDisabled(this);
    const checked = this._items.find(it => it.value === this._value && !it.disabled);
    const stop = checked || this._items.find(it => !it.disabled);
    for (const it of this._items) {
      it.el.setAttribute('aria-checked', String(it === checked));
      it.el.tabIndex = !disabled && it === stop ? 0 : -1;
      if (disabled || it.disabled) it.el.setAttribute('aria-disabled', 'true');
      else it.el.removeAttribute('aria-disabled');
    }
    if (this.required) this._group.setAttribute('aria-required', 'true');
    else this._group.removeAttribute('aria-required');
    syncLabel(this, this._internals, this._group);
    this._internals.setFormValue(checked ? this._value : null, this._value);
    if (this.required && !checked)
      this._internals.setValidity({ valueMissing: true }, 'Please select an option.', stop?.el);
    else
      this._internals.setValidity({});
  }

  get value() { return this._value; }
  set value(v) { this._value = v == null ? '' : String(v); if (this._built) this._sync(); }
  get disabled() { return this.hasAttribute('disabled'); }
  set disabled(v) { this.toggleAttribute('disabled', !!v); }
  get required() { return this.hasAttribute('required'); }
  set required(v) { this.toggleAttribute('required', !!v); }
  get form() { return this._internals.form; }
  get validity() { return this._internals.validity; }
  checkValidity() { return this._internals.checkValidity(); }
  reportValidity() { return this._internals.reportValidity(); }
  focus(opts) { this._items.find(it => it.el.tabIndex === 0)?.el.focus(opts); }
}

customElements.define('forgo-radio-group', ForgoRadioGroup);
