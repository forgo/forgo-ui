/**
 * <forgo-segmented> — segmented button control (radio group).
 *
 * Usage:
 *   <forgo-segmented values="Public,Confidential" value="Public" aria-label="Visibility"></forgo-segmented>
 *   <forgo-segmented name="size" aria-label="Size">
 *     <option value="s">Small</option>
 *     <option value="m" selected>Medium</option>
 *     <option value="l" disabled>Large</option>
 *   </forgo-segmented>
 *
 * Attributes: values (comma-separated), value, name, disabled, aria-label
 * Properties: value (string), disabled, form
 * Events: change (bubbles: true) — user selections only
 *
 * WAI-ARIA radio group: one Tab stop (the checked option); Arrow keys move
 * *and* select, wrapping and skipping disabled options; Home/End jump.
 * Form-associated: submits `value` under `name`; form.reset() restores the
 * initial value; <label for> / aria-label name the group.
 */
import { ForgoBase, css, isDisabled, syncLabel } from '../base.js';

const styles = css`
  :host {
    display: inline-flex;
  }
  .wrap {
    display: inline-flex;
    background: var(--forgo-color-bg-3, #232329);
    border-radius: var(--forgo-radius-sm, 4px);
    padding: 2px;
    gap: 1px;
  }
  button {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    padding: 0 var(--forgo-space-2, 8px);
    min-height: var(--forgo-control-h-sm, 24px);
    border: none;
    border-radius: calc(var(--forgo-radius-sm, 4px) - 1px);
    background: transparent;
    color: var(--forgo-color-fg-3, #71717a);
    font-family: inherit;
    font-size: var(--forgo-text-xs, 0.6875rem);
    font-weight: 600;
    letter-spacing: 0.04em;
    cursor: pointer;
    transition: color var(--forgo-transition, 150ms ease), background var(--forgo-transition, 150ms ease);
    line-height: 1;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    min-height: auto;
  }
  button:hover {
    color: var(--forgo-color-fg-2, #a1a1aa);
  }
  button:disabled {
    opacity: var(--forgo-disabled-opacity, 0.5);
    cursor: var(--forgo-disabled-cursor, not-allowed);
  }
  button.active {
    background: var(--forgo-color-bg-1, #111113);
    color: var(--forgo-color-fg, #fafafa);
    box-shadow: 0 1px 2px rgba(0, 0, 0, 0.2);
  }
  button:focus-visible {
    box-shadow: var(--forgo-focus-ring, 0 0 0 1px #09090b, 0 0 0 3px #6d9cff);
    outline: none;
  }
`;

export class ForgoSegmented extends ForgoBase {
  static formAssociated = true;
  static observedAttributes = ['disabled', 'aria-label', 'value'];

  constructor() {
    super();
    this._internals = this.attachInternals();
    this.createShadow(styles);
    this._options = [];
    this._buttons = [];
    this._value = '';
    this._wrap = document.createElement('div');
    this._wrap.className = 'wrap';
    this._wrap.setAttribute('role', 'radiogroup');
    this._wrap.setAttribute('part', 'group');
    this.shadowRoot.appendChild(this._wrap);
    this._wrap.addEventListener('keydown', e => this._onKey(e));
  }

  connectedCallback() {
    if (this._built) { this._sync(); return; }
    this._built = true;
    /* Parse options from <option> children or the values attribute */
    for (const o of this.querySelectorAll('option'))
      this._options.push({ value: o.value, label: o.textContent, disabled: o.disabled, selected: o.selected && o.hasAttribute('selected') });
    if (!this._options.length && this.getAttribute('values'))
      for (let v of this.getAttribute('values').split(',')) { v = v.trim(); this._options.push({ value: v, label: v }); }

    this._default = this.getAttribute('value') ?? this._options.find(o => o.selected)?.value ?? this._firstEnabled()?.value ?? '';
    this._value = this._default;
    for (const opt of this._options) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.setAttribute('role', 'radio');
      btn.setAttribute('part', 'option');
      btn.textContent = opt.label;
      btn.disabled = !!opt.disabled;
      btn.addEventListener('click', () => this._select(opt.value, true));
      this._wrap.appendChild(btn);
      this._buttons.push({ el: btn, value: opt.value, disabled: !!opt.disabled });
    }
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

  _firstEnabled() { return this._options.find(o => !o.disabled); }

  _select(value, user) {
    if (isDisabled(this) || value === this._value) return;
    this._value = value;
    this._sync();
    if (user) this.dispatchEvent(new Event('change', { bubbles: true }));
  }

  /* Radio group keys: arrows move focus *and* selection, wrapping over disabled options. */
  _onKey(e) {
    const enabled = this._buttons.filter(b => !b.disabled);
    if (!enabled.length || isDisabled(this)) return;
    let i = enabled.findIndex(b => b.el === this.shadowRoot.activeElement);
    if (i < 0) i = Math.max(0, enabled.findIndex(b => b.value === this._value));
    let next = null;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') next = enabled[(i + 1) % enabled.length];
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') next = enabled[(i - 1 + enabled.length) % enabled.length];
    else if (e.key === 'Home') next = enabled[0];
    else if (e.key === 'End') next = enabled[enabled.length - 1];
    else if (e.key === ' ') { e.preventDefault(); const b = enabled[i]; if (b) this._select(b.value, true); return; }
    if (!next) return;
    e.preventDefault();
    this._select(next.value, true);
    next.el.focus();
  }

  /* State → DOM, in place: checked/tabindex/disabled, name, form value. */
  _sync() {
    const disabled = isDisabled(this);
    const checked = this._buttons.find(b => b.value === this._value && !b.disabled);
    const tabStop = checked || this._buttons.find(b => !b.disabled);
    for (const b of this._buttons) {
      const on = b === checked;
      b.el.classList.toggle('active', on);
      b.el.setAttribute('aria-checked', String(on));
      b.el.disabled = disabled || b.disabled;
      b.el.tabIndex = b === tabStop ? 0 : -1;
    }
    if (disabled) this._wrap.setAttribute('aria-disabled', 'true');
    else this._wrap.removeAttribute('aria-disabled');
    syncLabel(this, this._internals, this._wrap);
    this._internals.setFormValue(this._value || null, this._value);
  }

  get value() { return this._value; }
  set value(v) { this._value = v == null ? '' : String(v); if (this._built) this._sync(); }
  get disabled() { return this.hasAttribute('disabled'); }
  set disabled(v) { this.toggleAttribute('disabled', !!v); }
  get form() { return this._internals.form; }
  focus(opts) { (this._buttons.find(b => b.el.tabIndex === 0)?.el)?.focus(opts); }
}

customElements.define('forgo-segmented', ForgoSegmented);
