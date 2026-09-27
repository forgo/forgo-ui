/**
 * <forgo-switch> — on/off toggle (WAI-ARIA switch).
 *
 * Usage:
 *   <forgo-switch name="alerts">Email alerts</forgo-switch>
 *   <forgo-switch name="beta" value="yes" checked>Beta features</forgo-switch>
 *   <forgo-switch label-position="left" disabled>Locked</forgo-switch>
 *
 * Attributes: checked, disabled, required, name, value (default "on"),
 *   label-position (right|left), aria-label
 * Properties: checked, disabled, required, value, form, validity,
 *   checkValidity(), reportValidity(), toggle()
 * Events: change (bubbles: true) — user toggles only
 *
 * The label is the element's content (default slot). Click, Space or Enter
 * toggles. Form-associated: submits `value` under `name` while on; `required`
 * blocks submit while off; form.reset() restores the initial state;
 * <label for> and aria-label name the switch.
 *
 * CSS custom properties:
 *   --forgo-switch-w / -h          track size (32px / 18px)
 *   --forgo-switch-bg              track (off)
 *   --forgo-switch-bg-checked      track (on)
 *   --forgo-switch-thumb           thumb color
 *   --forgo-switch-gap             space between switch and label
 *   --forgo-switch-focus-ring      keyboard focus ring
 *   --forgo-switch-transition      thumb/track timing
 * Parts: track, thumb, label
 */
import { FormControl, css, isDisabled, syncLabel } from '../base.js';
import { slotHasText } from '../../shared/slots.js';

const styles = css`
  :host {
    display: inline-flex;
    align-items: center;
    gap: var(--forgo-switch-gap, var(--forgo-space-2, 8px));
    min-height: var(--_size-h, 28px);
    /* the track scales with the control height: 18px at md */
    --_track-h: var(--forgo-switch-h, calc(var(--_size-h, 28px) * 0.64));
    --_track-w: var(--forgo-switch-w, calc(var(--_track-h) * 1.78));
    cursor: pointer;
    user-select: none;
  }
  :host([label-position="left"]) { flex-direction: row-reverse; }
  .track {
    position: relative;
    flex-shrink: 0;
    box-sizing: border-box;
    width: var(--_track-w);
    height: var(--_track-h);
    padding: 0;
    border: 1px solid var(--forgo-switch-border, var(--forgo-border, #27272a));
    border-radius: 999px;
    background: var(--forgo-switch-bg, var(--forgo-surface-2, #232329));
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
    border-radius: 50%;
    background: var(--forgo-switch-thumb, var(--forgo-text-2, #a1a1aa));
    transform: translateY(-50%);
    transition: left var(--forgo-switch-transition, var(--forgo-transition, 150ms ease)),
                background var(--forgo-switch-transition, var(--forgo-transition, 150ms ease));
  }
  :host([checked]) .track {
    background: var(--forgo-switch-bg-checked, var(--forgo-accent, #6d9cff));
    border-color: var(--forgo-switch-bg-checked, var(--forgo-accent, #6d9cff));
  }
  :host([checked]) .thumb {
    left: calc(100% - var(--_track-h) + 4px);
    background: var(--forgo-switch-thumb-checked, var(--forgo-accent-fg, #ffffff));
  }
  .track:focus-visible {
    outline: none;
    box-shadow: var(--forgo-switch-focus-ring, var(--forgo-ring, 0 0 0 1px #09090b, 0 0 0 3px #6d9cff));
  }
  :host { max-width: 100%; }
  .label {
    min-width: 0; overflow-wrap: anywhere;
    font-size: var(--forgo-switch-text, var(--_size-text, 0.8125rem));
    color: var(--forgo-switch-fg, var(--forgo-text, #fafafa));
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
    root.append(this._track, this._label);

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
  formResetCallback() { this.toggleAttribute('checked', !!this._default); }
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
