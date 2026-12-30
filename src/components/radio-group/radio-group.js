/**
 * A labelled set of radio options (WAI-ARIA radio group).
 *
 *   <forgo-radio-group name="plan" aria-label="Plan" value="pro">
 *     <option value="free">Free</option>
 *     <option value="pro" description="Unlimited projects">Pro</option>
 *     <option value="ent" disabled>Enterprise</option>
 *   </forgo-radio-group>
 *
 * One Tab stop (the checked option, else the first enabled); arrows move *and*
 * select, wrapping and skipping disabled options (mirrored in RTL); Home/End
 * jump; Space selects. Options come from <option> children (value, label or
 * text, description, disabled, selected) and stay live.
 *
 * @tag forgo-radio-group
 * @attr {string} value - The selected option's value.
 * @attr {'vertical'|'horizontal'} [orientation=vertical] - Layout.
 * @attr {'sm'|'md'|'lg'} [size=md] - Size on the shared control scale.
 * @attr {string} name - Form field name.
 * @attr {boolean} required - Needs a selection to submit.
 * @attr {boolean} disabled - Disabled (also via <fieldset disabled>).
 * @attr {string} error - What's wrong with it, when only you can know ("That name is taken"): shown under it, and it's invalid until you take it away.
 * @prop {string} error - The message on show, from the attribute or setError().
 * @method setError(message) - The same from a script, until clearError().
 * @prop {string} value - The selected value.
 * @prop {HTMLFormElement|null} form - The owning form.
 * @method checkValidity() - Validity, like native controls (also reportValidity()).
 * @event change - Selected by the user.
 * @event error-change - What `error` says changed (bubbles; detail { message }).
 * @csspart error - The message.
 * @csspart group - The radio group.
 * @csspart option - Each option.
 * @csspart dot - Each option's circle.
 * @csspart label - Each option's label.
 * @csspart description - Each option's description.
 */
import { css, isDisabled, syncLabel } from '../base.js';
import { FormControl } from '../form-control.js';
import { nextRadio } from '../../shared/radio-keys.js';
import { isRtl } from '../../shared/dir.js';
import { readOptions, observeOptions } from '../../shared/options.js';
import { focusRing, rest } from '../../shared/look.js';
import { radiusBox, trim } from '../../shared/shape.js';
import { mark } from '../../shared/kinds.js';

const styles = css`
  :host { display: block; }
  .group {
    display: flex;
    flex-direction: column;
    gap: var(--forgo-radio-group-gap, var(--forgo-space-2, 8px));
  }
  :host([orientation="horizontal"]) .group { flex-direction: row; flex-wrap: wrap; gap: var(--forgo-radio-group-gap, var(--forgo-space-4, 16px)); }
  .option {
    display: inline-flex;
    align-items: var(--forgo-radio-group-align, center);   /* start: level with the first line */
    min-height: var(--_size-h, 32px);
    gap: var(--forgo-space-2, 8px);
    cursor: pointer;
    outline: none;
    border-radius: ${radiusBox};
  }
  .option[aria-disabled="true"] {
    cursor: var(--forgo-disabled-cursor, not-allowed);
    opacity: var(--forgo-disabled-opacity, 0.5);
  }
  .dot {
    position: relative;
    flex-shrink: 0;
    box-sizing: border-box;
    width: var(--forgo-radio-group-size, var(--_size-glyph, 16px));
    height: var(--forgo-radio-group-size, var(--_size-glyph, 16px));
    border: ${mark.borderWidth} solid var(--forgo-radio-group-border, ${mark.border}); background: ${mark.bg}; box-shadow: ${mark.shadow};
    border-radius: 50%;
    transition: border-color var(--forgo-transition, 150ms ease);
  }
  .option:hover:not([aria-disabled="true"]) .dot { border-color: var(--forgo-fg-2, light-dark(#52525b, #a1a1aa)); }
  :host(:state(invalid)) .dot { border-color: ${rest('danger')}; }
  .option[aria-checked="true"] .dot { border-color: var(--forgo-radio-group-checked, ${mark.bgChecked}); }
  .option[aria-checked="true"] .dot::after {
    content: '';
    position: absolute;
    inset: calc(var(--forgo-radio-group-size, var(--_size-glyph, 16px)) * 0.19);
    border-radius: 50%;
    background: var(--forgo-radio-group-checked, ${mark.bgChecked});
  }
  /* what's chosen is what's wrong */
  :host(:state(invalid)) .option[aria-checked="true"] .dot { border-color: ${rest('danger')}; }
  :host(:state(invalid)) .option[aria-checked="true"] .dot::after { background: ${rest('danger')}; }
  .option:focus-visible .dot { ${focusRing()} }
  .text { display: flex; flex-direction: column; gap: 2px; }
  .label { font-size: var(--forgo-radio-group-font-size, var(--_size-text, 0.875rem)); color: var(--forgo-fg, light-dark(#18181b, #fafafa)); line-height: 1.3; ${trim('0.25em')} }
  .desc { font-size: var(--_size-note, 0.8125rem); color: var(--forgo-fg-muted, light-dark(#66666f, #8a8a94)); line-height: 1.4; }
`;

export class ForgoRadioGroup extends FormControl {
  static observedAttributes = ['disabled', 'required', 'aria-label', 'value'];

  constructor() {
    super();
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
    /* <option> children stay live: added / relabelled / removed options re-render */
    this._stopOptions ||= observeOptions(this, () => { this._renderOptions(); this._sync(); });
    if (this._built) { this._sync(); return; }
    this._built = true;
    const opts = this._renderOptions();
    this._default = this.getAttribute('value') ?? opts.find(o => o.selected)?.value ?? '';
    this._value = this._default;
    this._replayEarly();
    this._sync();
  }

  disconnectedCallback() { this._stopOptions?.(); this._stopOptions = null; }

  _renderOptions() {
    const opts = readOptions(this);
    const focused = this._items.find(it => it.el === this.shadowRoot.activeElement)?.value;
    this._group.textContent = '';
    this._items = [];
    opts.forEach((o, i) => {
      const el = document.createElement('div');
      el.className = 'option';
      el.id = 'opt-' + i;
      el.setAttribute('role', 'radio');
      el.setAttribute('part', 'option');
      const dot = document.createElement('span');
      dot.className = 'dot';
      dot.setAttribute('part', 'dot');
      dot.setAttribute('data-focus-ring', '');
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
    /* the checked option went away: nothing is checked */
    if (this._value && !opts.some(o => o.value === this._value)) this._value = '';
    if (focused !== undefined) (this._items.find(it => it.value === focused) || this._items[0])?.el.focus();
    return opts;
  }

  attributeChangedCallback(name, _old, val) {
    if (!this._built) return;
    if (name === 'value') { this.value = val ?? ''; return; }
    this._sync();
  }

  /* ── form-associated lifecycle ── */
  formDisabledCallback() { this._sync(); }
  formResetCallback() { this.clearError(); this.value = this._default ?? ''; }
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
    this._syncRequired(this._group);
    syncLabel(this, this._internals, this._group);
    this._internals.setFormValue(checked ? this._value : null, this._value);
    if (this.required && !checked)
      this._internals.setValidity({ valueMissing: true }, 'Please select an option.', stop?.el);
    else
      this._internals.setValidity({});
  }

  get value() { return this._value; }
  set value(v) { if (this._early('value', v)) return; this._value = v == null ? '' : String(v); this._sync(); }
  focus(opts) { this._items.find(it => it.el.tabIndex === 0)?.el.focus(opts); }
}

customElements.define('forgo-radio-group', ForgoRadioGroup);
