/**
 * An on/off toggle (WAI-ARIA switch).
 *
 *   <forgo-switch name="alerts">Email alerts</forgo-switch>
 *   <forgo-switch name="beta" value="yes" checked>Beta features</forgo-switch>
 *   <forgo-switch label-position="left" disabled>Locked</forgo-switch>
 *
 * The label is the content. Click, Space or Enter toggles. Submits `value` under
 * `name` while on; `required` blocks submit while off.
 *
 * @tag forgo-switch
 * @attr {boolean} checked - On.
 * @attr {'right'|'left'} [label-position=right] - Which side the label sits on.
 * @attr {'sm'|'md'|'lg'} [size=md] - Size on the shared control scale (the track scales with it).
 * @attr {string} name - Form field name.
 * @attr {string} [value=on] - Submitted while on.
 * @attr {boolean} required - Must be on to submit.
 * @attr {boolean} disabled - Disabled (also via <fieldset disabled>).
 * @attr {string} error - What's wrong with it, when only you can know ("That name is taken"): shown under it, and it's invalid until you take it away.
 * @prop {string} error - The message on show, from the attribute or setError().
 * @method setError(message) - The same from a script, until clearError().
 * @prop {boolean} checked - On.
 * @method toggle() - Flip as a user would (fires change).
 * @prop {HTMLFormElement|null} form - The owning form.
 * @method checkValidity() - Validity, like native controls (also reportValidity()).
 * @event change - Toggled by the user.
 * @event error-change - What `error` says changed (bubbles; detail { message }).
 * @csspart error - The message.
 * @slot - The label.
 * @csspart track - The track.
 * @csspart thumb - The thumb.
 * @csspart label - The label.
 */
import { css, isDisabled, syncLabel } from '../base.js';
import { FormControl } from '../form-control.js';
import { slotHasText } from '../../shared/slots.js';
import { focusRing, knob, rest } from '../../shared/look.js';
import { trim } from '../../shared/shape.js';
import { mark } from '../../shared/kinds.js';

const styles = css`
  :host {
    display: inline-flex; flex-direction: column;
    /* the track scales with the control height: 20px at md */
    --_track-h: var(--forgo-switch-h, calc(var(--_size-h, 32px) * 0.64));
    --_track-w: var(--forgo-switch-w, calc(var(--_track-h) * 1.78));
    cursor: pointer;
    user-select: none;
  }
  /* the track and its words: a message goes under both, and moves neither */
  .row { display: flex; align-items: center; justify-content: inherit; gap: var(--forgo-switch-gap, var(--forgo-space-2, 8px)); min-height: var(--_size-h, 32px); }
  :host([label-position="left"]) .row { flex-direction: row-reverse; }
  .track {
    position: relative;
    flex-shrink: 0;
    box-sizing: border-box;
    width: var(--_track-w);
    height: var(--_track-h);
    padding: 0;
    border: var(--forgo-border-width, 1px) solid var(--forgo-switch-border, var(--forgo-border, light-dark(#e0e0e4, #27272a)));
    border-radius: var(--forgo-switch-radius, 999px);
    box-shadow: var(--forgo-switch-shadow, none);
    background: var(--forgo-switch-bg, var(--forgo-surface-raised, light-dark(#e7e7ea, #232329)));
    cursor: pointer;
    transition: background var(--forgo-switch-transition, var(--forgo-transition, 150ms ease)),
                border-color var(--forgo-switch-transition, var(--forgo-transition, 150ms ease));
  }
  .thumb {
    position: absolute;
    top: 50%;
    left: 2px;
    width: calc(var(--_track-h) - 6px);
    height: calc(var(--_track-h) - 6px);
    border-radius: var(--forgo-switch-thumb-radius, 50%);
    box-shadow: var(--forgo-switch-thumb-shadow, none);
    background: var(--forgo-switch-thumb-finish, none), var(--forgo-switch-thumb, var(--forgo-fg-2, light-dark(#52525b, #a1a1aa)));
    transform: translateY(-50%);
    transition: left var(--forgo-switch-transition, var(--forgo-transition, 150ms ease)),
                background var(--forgo-switch-transition, var(--forgo-transition, 150ms ease));
  }
  :host([checked]) .track {
    background: var(--forgo-switch-bg-checked, ${mark.bgChecked});
    border-color: var(--forgo-switch-bg-checked, ${mark.bgChecked});
  }
  :host([checked]) .thumb {
    left: calc(100% - var(--_track-h) + 4px);
    background: var(--forgo-switch-thumb-finish, none), var(--forgo-switch-thumb-checked, ${knob('accent')});
  }
  /* what's on is what's wrong */
  :host(:state(invalid)) .track { border-color: ${rest('danger')}; }
  :host([checked]:state(invalid)) .track { background: ${rest('danger')}; }
  :host([checked]:state(invalid)) .thumb { background: var(--forgo-switch-thumb-finish, none), ${knob('danger')}; }
  .track:focus-visible {
    ${focusRing()}
  }
  :host { max-width: 100%; }
  .label {
    min-width: 0; overflow-wrap: anywhere;
    font-size: var(--forgo-switch-font-size, var(--_size-text, 0.875rem));
    line-height: 1.4; ${trim('0.25em')}
    color: var(--forgo-switch-fg, var(--forgo-fg, light-dark(#18181b, #fafafa)));
  }
  .label:not(.has-content) { display: none; }
  @media (prefers-reduced-motion: reduce) {
    .track, .thumb { transition: none; }
  }
`;

export class ForgoSwitch extends FormControl {
  static observedAttributes = ['checked', 'disabled', 'required', 'value', 'aria-label'];

  constructor() {
    super();
    const root = this.createShadow(styles);

    this._track = document.createElement('button');
    this._track.type = 'button';
    this._track.className = 'track';
    this._track.setAttribute('part', 'track');
    this._track.setAttribute('role', 'switch');
    const thumb = document.createElement('span');
    thumb.className = 'thumb';
    thumb.setAttribute('part', 'thumb');
    this._track.appendChild(thumb);

    this._label = document.createElement('span');
    this._label.className = 'label';
    this._label.id = 'label';
    this._label.setAttribute('part', 'label');
    const slot = document.createElement('slot');
    this._label.appendChild(slot);
    const row = root.appendChild(Object.assign(document.createElement('div'), { className: 'row' }));
    row.append(this._track, this._label);

    slot.addEventListener('slotchange', () => this._syncName());
    this.addEventListener('click', e => { if (!e.target.closest?.('a')) this.toggle(); });
    this.addEventListener('keydown', e => {
      if (e.key !== ' ' && e.key !== 'Enter') return;
      e.preventDefault();
      if (!e.repeat) this.toggle();
    });
  }

  connectedCallback() {
    if (this._default === undefined) this._default = this.checked;
    this._syncName();
    this._sync();
  }

  attributeChangedCallback(name) {
    if (name === 'aria-label') this._syncName();
    this._sync();
  }

  /* ── form-associated lifecycle ── */
  formDisabledCallback() { this._sync(); }
  formResetCallback() { this.clearError(); this.toggleAttribute('checked', !!this._default); }
  formStateRestoreCallback(state) { this.toggleAttribute('checked', state === 'on'); }

  /** User toggle: flips checked and fires change. */
  toggle() {
    if (isDisabled(this)) return;
    this.toggleAttribute('checked', !this.checked);
    this.dispatchEvent(new Event('change', { bubbles: true }));
  }

  _syncName() {
    const slot = this._label.querySelector('slot');
    const hasText = slotHasText(slot);
    this._label.classList.toggle('has-content', hasText);
    syncLabel(this, this._internals, this._track);
    if (this._track.hasAttribute('aria-label') || !hasText) this._track.removeAttribute('aria-labelledby');
    else this._track.setAttribute('aria-labelledby', 'label');
  }

  _sync() {
    const on = this.checked;
    this._track.setAttribute('aria-checked', String(on));
    this._track.disabled = isDisabled(this);
    this._syncRequired(this._track);
    this._internals.setFormValue(on ? this.value : null, on ? 'on' : 'off');
    if (this.required && !on)
      this._internals.setValidity({ valueMissing: true }, 'Please turn this on to continue.', this._track);
    else
      this._internals.setValidity({});
  }

  get checked() { return this.hasAttribute('checked'); }
  set checked(v) { this.toggleAttribute('checked', !!v); }
  get value() { return this.getAttribute('value') || 'on'; }
  set value(v) { this.setAttribute('value', v); }
  focus(opts) { this._track.focus(opts); }
}

customElements.define('forgo-switch', ForgoSwitch);
