/**
 * An icon-only button.
 *
 *   <forgo-icon-button icon="pencil" label="Edit"></forgo-icon-button>
 *   <forgo-icon-button icon="trash" label="Delete" intent="danger" size="sm"></forgo-icon-button>
 *   <forgo-icon-button toggle icon="bold" label="Bold"></forgo-icon-button>
 *
 * @tag forgo-icon-button
 * @attr {string} icon - Registered icon name.
 * @attr {string} label - Accessible name (required; host aria-label wins).
 * @attr {'solid'|'soft'|'outline'|'ghost'} [variant=ghost] - How strong it looks.
 * @attr {'neutral'|'accent'|'success'|'warn'|'danger'|string} [intent=neutral] - What it means; the theme picks the color. Any other word is an app's own intent.
 * @attr {string} color - Any CSS color instead of an intent's; its states and text color are worked out from it.
 * @attr {'sm'|'md'|'lg'} [size=md] - Size on the shared control scale.
 * @attr {boolean} toggle - Clicks flip pressed and fire change.
 * @attr {boolean} pressed - On (exposes aria-pressed).
 * @attr {string} commandfor - The id of what it acts on: a drawer, a modal, a menu, any popup.
 * @attr {string} command - What to ask of it: --show, --hide, --toggle (or a browser's own, such as show-modal, for a native element).
 * @attr {boolean} disabled - Disabled.
 * @attr {boolean} loading - Busy: a ring takes the place of the icon, it keeps the focus, and presses do nothing.
 * @prop {boolean} loading - Busy.
 * @prop {boolean} pressed - On.
 * @event change - Toggled (toggle mode).
 * @csspart button - The button.
 * @cssstate held - Space is down on it.
 */
import { ForgoBase, css, isDisabled, syncLabel } from '../base.js';
import { renderIcon } from '../icon/registry.js';
import { focusRing, intentStyles, soft, syncLook, text, variantStyles } from '../../shared/look.js';
import { heldByKey } from '../../shared/states.js';
import { invoker, commandProperties } from '../../shared/commands.js';
import { Busy, busyStyles } from '../../shared/spinner.js';
import { button } from '../../shared/kinds.js';

const styles = css`
  /* quiet until hovered */
  :host(:is(:not([intent]), [intent="neutral"]):not([color], [variant="solid"]):not(:is(:hover, :state(held)):not([disabled]))) { --_v-fg: ${text('neutral')}; }
  /* outlined, it's a plain button's twin */
  :host([variant="outline"]:is(:not([intent]), [intent="neutral"]):not([color])) { --_v-bg: ${button.plainBg}; --_v-edge: ${button.plainBorder}; }
  :host([variant="outline"]:is(:not([intent]), [intent="neutral"]):not([color], [disabled]):is(:hover, :state(held))) { --_v-bg: ${button.plainBgHover}, var(--_i-hover, var(--forgo-surface-raised, light-dark(#e7e7ea, #232329)))); }
  :host(:is([variant="solid"], [variant="outline"])) button {
    --_fin: ${button.finish}; --_sh: ${button.shadow};
    &:hover { --_sh: ${button.shadowHover}; }
    &:active { --_fin: ${button.finishActive}; --_sh: ${button.shadowActive}; }
  }
  :host {
    display: inline-flex;
  }
  button {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: var(--forgo-icon-button-size, var(--_size-h, 32px));
    height: var(--forgo-icon-button-size, var(--_size-h, 32px));
    padding: 0;
    border: 0 solid var(--forgo-icon-button-border, var(--_v-bd));
    border-width: ${button.borderWidth};
    box-shadow: var(--_sh, none);
    border-radius: var(--forgo-icon-button-radius, ${button.radius});
    background: var(--_fin, none), var(--forgo-icon-button-bg, var(--_v-bg));
    color: var(--forgo-icon-button-fg, var(--_v-fg));
    cursor: pointer;
    transition: var(--forgo-icon-button-transition, var(--forgo-transition, 150ms ease));
    transition-property: background, color, border-color, box-shadow;
    line-height: 0;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    min-height: auto;
  }
  button svg {
    width: var(--forgo-icon-button-icon-size, var(--_size-glyph, 16px));
    height: var(--forgo-icon-button-icon-size, var(--_size-glyph, 16px));
  }
  button:hover {
    background: var(--_fin, none), var(--forgo-icon-button-bg-hover, var(--_v-bg));
    color: var(--forgo-icon-button-fg-hover, var(--_v-fg));
    border-color: var(--forgo-icon-button-border, var(--_v-bd));
  }
  button:active {
    transform: ${button.press};
    background: var(--_fin, none), var(--forgo-icon-button-bg-active, var(--_v-bg));
    color: var(--forgo-icon-button-fg-active, var(--_v-fg));
    border-color: var(--forgo-icon-button-border, var(--_v-bd));
  }
  :host([pressed]) button {
    background: var(--forgo-icon-button-bg-pressed, ${soft('accent')});
    color: var(--forgo-icon-button-fg-pressed, ${text('accent')});
  }
  button:focus-visible {
    ${focusRing()}
  }
  ${busyStyles}
`;

/* one sheet, shared by every instance */
const look = css`${intentStyles()}${variantStyles('ghost')}`;
const LOOK = { variant: 'ghost' };

export class ForgoIconButton extends ForgoBase {
  static observedAttributes = ['icon', 'label', 'aria-label', 'disabled', 'pressed', 'toggle', 'variant', 'intent', 'color', 'commandfor', 'command', 'loading'];

  constructor() {
    super();
    const root = this.createShadow([look, styles]);
    this._internals = this.attachInternals();
    /* Built once; attributes update it in place so focus survives. */
    this._btn = document.createElement('button');
    this._btn.type = 'button';
    this._btn.setAttribute('part', 'button');
    root.appendChild(this._btn);
    this._busy = new Busy(this, this._btn);
    heldByKey(this._internals, this._btn);
    this._invoker = invoker(this, this._btn);
    this._btn.addEventListener('click', () => {
      if (!this.hasAttribute('toggle') || isDisabled(this)) return;
      this.pressed = !this.pressed;
      this.dispatchEvent(new Event('change', { bubbles: true }));
    });
  }

  connectedCallback() {
    syncLook(this, this._internals, LOOK);
    this._sync('icon');
    this._sync('label');
    this._sync('disabled');
    this._sync('pressed');
    this._invoker.sync();
    this._busy.sync();
  }

  disconnectedCallback() { this._invoker.stop(); }

  /* pressed from code, it does all that a press does */
  click() { this._btn.click(); }

  attributeChangedCallback(name) {
    if (name === 'loading') { if (this.isConnected) this._busy.sync(); }
    else if (name.startsWith('command')) { if (this.isConnected) this._invoker.sync(); } else this._sync(name);
  }

  _sync(name) {
    if (name === 'variant' || name === 'intent' || name === 'color') syncLook(this, this._internals, LOOK);
    else if (name === 'icon') { this._btn.innerHTML = renderIcon(this.getAttribute('icon') || ''); this._busy.sync(true); } // tenet-ok: registry SVG
    else if (name === 'label' || name === 'aria-label') syncLabel(this, null, this._btn, { attr: 'label' });
    else if (name === 'disabled') this._btn.disabled = isDisabled(this);
    else if (name === 'pressed' || name === 'toggle') {
      const on = this.hasAttribute('toggle') || this.hasAttribute('pressed');
      if (on) this._btn.setAttribute('aria-pressed', String(this.pressed));
      else this._btn.removeAttribute('aria-pressed');
    }
  }

  get disabled() { return this.hasAttribute('disabled'); }
  set disabled(v) { this.toggleAttribute('disabled', !!v); }
  get pressed() { return this.hasAttribute('pressed'); }
  set pressed(v) { this.toggleAttribute('pressed', !!v); }
  get loading() { return this.hasAttribute('loading'); }
  set loading(v) { this.toggleAttribute('loading', !!v); }
  get button() { return this._btn; }
  focus(opts) { this._btn.focus(opts); }
}

commandProperties(ForgoIconButton);
customElements.define('forgo-icon-button', ForgoIconButton);
