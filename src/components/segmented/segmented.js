/**
 * A segmented button control (WAI-ARIA radio group).
 *
 *   <forgo-segmented values="Public,Confidential" value="Public" aria-label="Visibility"></forgo-segmented>
 *   <forgo-segmented name="size" aria-label="Size">
 *     <option value="s">Small</option>
 *     <option value="m" selected>Medium</option>
 *     <option value="l" disabled>Large</option>
 *   </forgo-segmented>
 *   <forgo-segmented icons="only" aria-label="View">
 *     <option value="list" icon="menu">List</option>
 *     <option value="days" icon="calendar">Calendar</option>
 *   </forgo-segmented>
 *
 * One Tab stop (the checked option); arrows move *and* select, wrapping and
 * skipping disabled options (mirrored in RTL); Home/End jump. Options come from
 * <option> children or `values`, and stay live. An option can have an `icon`. With icons only,
 * its words are still its name: a tooltip shows them, and screen readers hear them.
 *
 * @tag forgo-segmented
 * @attr {string} values - Options as a comma list (when there are no <option> children).
 * @attr {string} value - The selected value.
 * @attr {'left'|'right'|'only'} [icons=left] - Where an option's `icon` is: before its words, after them, or instead of them.
 * @attr {'sm'|'md'|'lg'} [size=md] - Size on the shared control scale.
 * @attr {string} name - Form field name.
 * @attr {boolean} disabled - Disabled (also via <fieldset disabled>).
 * @attr {boolean} no-tooltip - No tooltip, neither when text is cut off nor on an icon by itself.
 * @attr {string} error - What's wrong with it, when only you can know ("That name is taken"): shown under it, and it's invalid until you take it away.
 * @prop {string} error - The message on show, from the attribute or setError().
 * @method setError(message) - The same from a script, until clearError().
 * @prop {string} value - The selected value.
 * @prop {HTMLFormElement|null} form - The owning form.
 * @method checkValidity() - Validity, like native controls (also reportValidity()).
 * @event change - Selected by the user.
 * @event error-change - What `error` says changed (bubbles; detail { message }).
 * @csspart error - The message.
 * @csspart group - The button group.
 * @csspart option - Each option.
 * @csspart icon - An option's icon.
 */
import { css, isDisabled, syncLabel } from '../base.js';
import { FormControl } from '../form-control.js';
import { nextRadio } from '../../shared/radio-keys.js';
import { isRtl } from '../../shared/dir.js';
import { readOptions, observeOptions, splitList } from '../../shared/options.js';
import { focusRing, rest, shadow } from '../../shared/look.js';
import { space, trim, within } from '../../shared/shape.js';
import { cutTextTooltips, nameTooltip } from '../../shared/cut-text.js';
import { drawIcon } from '../icon/draw.js';

const styles = css`
  :host {
    display: inline-flex;
    max-width: 100%;
  }
  :host(:state(error)) .wrap { outline: 1px solid ${rest('danger')}; }
  .wrap {
    display: inline-flex;
    box-shadow: var(--forgo-segmented-shadow, none);
    background: var(--forgo-segmented-bg, var(--forgo-surface-raised, light-dark(#e7e7ea, #232329)));
    border-radius: var(--forgo-segmented-radius, var(--forgo-radius-control, 4px));
    padding: 2px;
    box-sizing: border-box;
    max-width: 100%; min-width: 0;
    min-height: var(--forgo-segmented-h, var(--_size-h, 32px));
    gap: 1px;
  }
  button {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: var(--forgo-segmented-icon-gap, ${space(6)});
    padding: 0 var(--forgo-segmented-pad-x, var(--_size-pad, 12px));
    border: none;
    border-radius: ${within('2px', 'var(--forgo-segmented-radius, var(--forgo-radius-control, 4px))')};
    background: transparent;
    color: var(--forgo-fg-muted, light-dark(#66666f, #8a8a94));
    font-family: inherit;
    font-size: var(--forgo-segmented-font-size, var(--_size-text, 0.875rem));
    font-weight: var(--forgo-segmented-weight, var(--forgo-weight-strong, 600));
    letter-spacing: var(--forgo-segmented-tracking, 0.04em); text-transform: var(--forgo-segmented-case, none);
    cursor: pointer;
    transition: color var(--forgo-transition, 150ms ease), background var(--forgo-transition, 150ms ease);
    line-height: 1;
    min-width: 0; flex-shrink: 1;
  }
  /* taller than the letters, or the tails of g, p, y are cut */
  .label { ${trim()} line-height: 1.4; min-width: 0; white-space: nowrap; overflow: clip; text-overflow: ellipsis; }
  .icon { display: inline-flex; flex: none; }
  .icon svg { display: block; width: var(--_size-glyph, 16px); height: var(--_size-glyph, 16px); }
  :host([icons="right"]) .icon { order: 1; }
  /* a square, near enough, that's easy to hit */
  button.bare { padding: 0; min-width: calc(var(--forgo-segmented-h, var(--_size-h, 32px)) - 2px); }
  button:hover {
    color: var(--forgo-fg-2, light-dark(#52525b, #a1a1aa));
  }
  button:disabled {
    opacity: var(--forgo-disabled-opacity, 0.5);
    cursor: var(--forgo-disabled-cursor, not-allowed);
  }
  button.active {
    background: var(--forgo-segmented-finish-selected, none), var(--forgo-segmented-bg-selected, var(--forgo-surface-sunken, light-dark(#f9f9fb, #111113)));
    color: var(--forgo-segmented-fg-selected, var(--forgo-fg, light-dark(#18181b, #fafafa)));
    box-shadow: var(--forgo-segmented-shadow-selected, ${shadow.sm});
  }
  button:focus-visible {
    ${focusRing()} outline-offset: 0px; z-index: 1;
  }
`;

export class ForgoSegmented extends FormControl {
  static observedAttributes = ['disabled', 'aria-label', 'value', 'values', 'icons'];

  constructor() {
    super();
    cutTextTooltips(this);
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
    /* <option> children stay live: added / relabelled / removed options re-render */
    this._stopOptions ||= observeOptions(this, () => { this._renderOptions(); this._sync(); });
    if (this._built) { this._sync(); return; }
    this._built = true;
    this._renderOptions();
    this._default = this.getAttribute('value') ?? this._options.find(o => o.selected)?.value ?? this._firstEnabled()?.value ?? '';
    this._value = this._default;
    this._replayEarly();
    this._sync();
  }

  disconnectedCallback() { this._stopOptions?.(); this._stopOptions = null; }

  /* options from <option> children, else the values attribute */
  _renderOptions() {
    this._options = readOptions(this);
    if (!this._options.length) this._options = splitList(this.getAttribute('values')).map(v => ({ value: v, label: v }));
    const focused = this._buttons.find(b => b.el === this.shadowRoot.activeElement)?.value;
    this._wrap.textContent = '';
    this._buttons = [];
    for (const opt of this._options) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.setAttribute('role', 'radio');
      btn.setAttribute('part', 'option');
      if (opt.icon) {
        const icon = Object.assign(document.createElement('span'), { className: 'icon' });
        icon.setAttribute('part', 'icon');
        icon.setAttribute('aria-hidden', 'true');
        drawIcon(icon, opt.icon);
        btn.append(icon);
      }
      if (opt.icon && this.getAttribute('icons') === 'only') {
        btn.classList.add('bare');
        btn.setAttribute('aria-label', opt.label);
        nameTooltip(btn, () => opt.label);
      } else btn.append(Object.assign(document.createElement('span'), { className: 'label', textContent: opt.label }));
      btn.disabled = !!opt.disabled;
      btn.addEventListener('click', () => this._select(opt.value, true));
      this._wrap.appendChild(btn);
      this._buttons.push({ el: btn, value: opt.value, disabled: !!opt.disabled });
    }
    /* the selected option went away: fall back to the first enabled one */
    if (this._value && !this._options.some(o => o.value === this._value)) this._value = this._firstEnabled()?.value ?? '';
    if (focused !== undefined) (this._buttons.find(b => b.value === focused) || this._buttons.find(b => b.value === this._value))?.el.focus();
  }

  attributeChangedCallback(name, _old, val) {
    if (!this._built) return;
    if (name === 'value') { this.value = val ?? ''; return; }
    if (name === 'values' || name === 'icons') { this._renderOptions(); this._sync(); return; }
    this._sync();
  }

  /* ── form-associated lifecycle ── */
  formDisabledCallback() { this._sync(); }
  formResetCallback() { this.clearError(); this.value = this._default ?? ''; }
  formStateRestoreCallback(state) { if (typeof state === 'string') this.value = state; }

  _firstEnabled() { return this._options.find(o => !o.disabled); }

  _select(value, user) {
    if (isDisabled(this) || value === this._value) return;
    this._value = value;
    this._sync();
    if (user) this.dispatchEvent(new Event('change', { bubbles: true }));
  }

  /* Radio group keys (shared model): arrows move focus *and* selection. */
  _onKey(e) {
    if (isDisabled(this)) return;
    if (e.key === ' ') {
      e.preventDefault();
      const b = this._buttons.find(x => x.el === this.shadowRoot.activeElement);
      if (b && !b.disabled) this._select(b.value, true);
      return;
    }
    let cur = this._buttons.findIndex(b => b.el === this.shadowRoot.activeElement);
    if (cur < 0) cur = this._buttons.findIndex(b => b.value === this._value);
    const next = nextRadio(e.key, this._buttons, cur, { rtl: isRtl(this) });
    if (next < 0) return;
    e.preventDefault();
    this._select(this._buttons[next].value, true);
    this._buttons[next].el.focus();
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
  set value(v) { if (this._early('value', v)) return; this._value = v == null ? '' : String(v); this._sync(); }
  focus(opts) { (this._buttons.find(b => b.el.tabIndex === 0)?.el)?.focus(opts); }
}

customElements.define('forgo-segmented', ForgoSegmented);
