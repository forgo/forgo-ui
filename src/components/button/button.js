/**
 * A button: wraps a native <button> and submits/resets its form.
 *
 *   <forgo-button variant="solid" intent="accent">Save</forgo-button>
 *   <forgo-button><forgo-icon slot="left" name="plus"></forgo-icon>New</forgo-button>
 *   <forgo-button href="/account">Your account</forgo-button>
 *   <forgo-button aria-label="Add"><forgo-icon slot="left" name="plus"></forgo-icon></forgo-button>
 *
 * Form-associated: type=submit submits the owning <form> (validation and `submit` run, and its
 * name and value go along, so one form can have several answers); type=reset resets it. Clicks bubble from the
 * inner button. An icon-only button is centred (the empty label takes no space).
 *
 * With `href` it's a real link that looks like a button: it can be opened in a new tab and copied, and is
 * heard as a link. Use it to go somewhere, and a button to do something.
 *
 * @tag forgo-button
 * @wraps button
 * @attr {'solid'|'soft'|'outline'|'ghost'} [variant=outline] - How strong it looks.
 * @attr {'neutral'|'accent'|'success'|'warn'|'danger'|string} [intent=neutral] - What it means; the theme picks the color. Any other word is an app's own intent.
 * @attr {string} color - Any CSS color instead of an intent's; its states and text color are worked out from it.
 * @attr {'sm'|'md'|'lg'} [size=md] - Size on the shared control scale.
 * @attr {'submit'|'reset'|'button'} [type=submit] - Native: Form behaviour, like native.
 * @attr {string} href - Makes it a link to there; type and commandfor have no effect then.
 * @attr {string} target - Where the link opens: _blank for a new tab.
 * @attr {string} download - The link saves a file, under this name if there is one.
 * @attr {string} name - Native: Sent with the form, with its value, when this button submits it.
 * @attr {string} value - Native: What's sent under its name.
 * @attr {string} formaction - Native: Where to send the form instead of its action (also formmethod, formenctype, formtarget).
 * @attr {boolean} formnovalidate - Native: Submit without checking the fields, as for a draft.
 * @attr {'left'|'right'} justify - Align the content (default centred).
 * @attr {boolean} full-width - Fill the container's inline size.
 * @attr {string} commandfor - Native: The id of what it acts on: a drawer, a modal, a menu, any popup.
 * @attr {string} command - Native: What to ask of it: --show, --hide, --toggle (or a browser's own, such as show-modal, for a native element).
 * @attr {boolean} disabled - Native: Disabled (also via <fieldset disabled>).
 * @attr {boolean} loading - Busy: a ring takes the place of what it says, it keeps its width and the focus, and presses do nothing.
 * @attr {boolean} no-tooltip - No tooltip when text is cut off.
 * @prop {boolean} loading - Busy.
 * @slot - The label.
 * @slot left - Leading adornment (icon, svg, emoji).
 * @slot right - Trailing adornment.
 * @csspart label - The label wrapper.
 * @cssprop --forgo-button-h - Height (defaults to the size height).
 * @cssprop --forgo-button-bg - Background.
 * @cssprop --forgo-button-bg-hover - Background on hover.
 * @cssprop --forgo-button-fg - Text color.
 * @cssprop --forgo-button-border - Border color.
 * @cssstate slot-default - Has a label.
 * @cssstate held - Space is down on it.
 */
import { css, isDisabled, submitAs, syncLabel, sizeInheritStyles } from '../base.js';
import { FormControl } from '../form-control.js';
import { trackSlots } from '../../shared/slots.js';
import { focusRing, HELD, intentStyles, syncLook, variantStyles } from '../../shared/look.js';
import { heldByKey } from '../../shared/states.js';
import { space, trim } from '../../shared/shape.js';
import { invoker, commandProperties } from '../../shared/commands.js';
import { syncLink } from '../../shared/link.js';
import { Busy, busyStyles } from '../../shared/spinner.js';
import { cutTextTooltips } from '../../shared/cut-text.js';
import { button, buttonText, scaled } from '../../shared/kinds.js';

const styles = css`
  /* a plain button sits on the theme's own surfaces rather than a tint of gray */
  :host(:is(:not([variant]), [variant="outline"]):is(:not([intent]), [intent="neutral"]):not([color])) {
    --_v-bg: ${button.plainBg}; --_v-edge: ${button.plainBorder};
  }
  :host(:is(:not([variant]), [variant="outline"]):is(:not([intent]), [intent="neutral"]):not([color], [disabled], :disabled):hover) {
    --_v-bg: ${button.plainBgHover}, var(--_i-hover, var(--forgo-surface-raised, light-dark(#e7e7ea, #232329))));
  }
  :host(:is(:not([variant]), [variant="outline"]):is(:not([intent]), [intent="neutral"]):not([color], [disabled], :disabled)${HELD}) {
    --_v-bg: var(--_i-active, color-mix(in oklab, var(--forgo-fg, light-dark(#18181b, #fafafa)) max(0%, var(--forgo-active-shift, 24%) - var(--forgo-hover-shift, 12%)), var(--forgo-surface-raised, light-dark(#e7e7ea, #232329))));
  }
  :host {
    display: inline-flex;
    vertical-align: middle;
    max-width: 100%;
  }
  :host([full-width]) {
    display: flex;
    width: 100%;
  }
  :host([full-width]) :is(button, a) {
    width: 100%;
  }
  :is(button, a) {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: var(--forgo-button-gap, ${space(8)});
    box-sizing: border-box;
    width: auto;
    min-height: var(--forgo-button-h, var(--_size-h, 32px));
    padding: 0 var(--forgo-button-pad-x, var(--_size-pad, 12px));
    border: 0 solid var(--forgo-button-border, var(--_v-bd));
    border-width: ${button.borderWidth};
    border-radius: var(--forgo-button-radius, var(--forgo-radius-control, 4px));
    background: var(--_fin, none), var(--forgo-button-bg, var(--_v-bg));
    color: var(--forgo-button-fg, var(--_v-fg));
    box-shadow: var(--_sh, none);
    font-family: inherit;
    font-size: var(--forgo-button-font-size, ${scaled('var(--_size-text, 0.875rem)')});
    ${buttonText}
    font-weight: var(--forgo-button-weight, var(--forgo-weight-medium, 500));
    line-height: 1;
    white-space: nowrap;
    text-decoration: none;
    cursor: pointer;
    transition: background var(--forgo-button-transition, var(--forgo-transition, 150ms ease)),
                border-color var(--forgo-button-transition, var(--forgo-transition, 150ms ease)),
                color var(--forgo-button-transition, var(--forgo-transition, 150ms ease)),
                box-shadow var(--forgo-button-transition, var(--forgo-transition, 150ms ease));
  }
  /* a body to light: solid, outlined and plain ones have it; a tint and a bare label don't */
  :host(:not([variant="ghost"], [variant="soft"])) :is(button, a) {
    --_fin: ${button.finish}; --_sh: ${button.shadow};
    &:hover { --_sh: ${button.shadowHover}; }
    &:active { --_fin: ${button.finishActive}; --_sh: ${button.shadowActive}; }
  }
  :is(button, a):hover {
    background: var(--_fin, none), var(--forgo-button-bg-hover, var(--_v-bg));
    color: var(--forgo-button-fg-hover, var(--forgo-button-fg, var(--_v-fg)));
    border-color: var(--forgo-button-border-hover, var(--forgo-button-border, var(--_v-bd)));
  }
  :is(button, a):active {
    transform: ${button.press};
    background: var(--_fin, none), var(--forgo-button-bg-active, var(--_v-bg));
    color: var(--forgo-button-fg-active, var(--forgo-button-fg, var(--_v-fg)));
    border-color: var(--forgo-button-border-active, var(--forgo-button-border, var(--_v-bd)));
  }
  :is(button, a):focus-visible {
    ${focusRing()}
  }
  :host([justify="left"]) :is(button, a) { justify-content: flex-start; }
  :host([justify="right"]) :is(button, a) { justify-content: flex-end; }
  :is(button, a) { max-width: 100%; min-width: 0; }
  /* a long label ellipsizes instead of overflowing the layout */
  /* taller than the letters, or overflow would cut the tails of g, p, y */
  .label { ${trim()} line-height: 1.4; min-width: 0; overflow: clip; text-overflow: ellipsis; white-space: nowrap; }
  /* icon-only: the empty label must not add a gap */
  :host(:not(:state(slot-default))) .label { display: none; }
  /* Keep slotted adornments from stealing clicks / inheriting odd line-box. */
  ::slotted([slot="left"]),
  ::slotted([slot="right"]) {
    display: inline-flex;
    align-items: center;
    pointer-events: none;
    /* keys (forgo-kbd) are as high as fits inside, with a little air */
    --_key-room: calc(var(--forgo-button-h, var(--_size-h, 32px)) - 2 * ${button.borderWidth} - 6px);
  }
  ${busyStyles}
  :host([loading]) ::slotted(*) { opacity: 0; }
`;

/* one sheet, shared by every instance */
const look = css`${intentStyles()}${variantStyles('outline')}`;
const LOOK = { variant: 'outline' };

export class ForgoButton extends FormControl {
  static observedAttributes = ['disabled', 'aria-label', 'variant', 'intent', 'color', 'commandfor', 'command', 'loading', 'href', 'target', 'download'];

  constructor() {
    super();
    cutTextTooltips(this);
    const root = this.createShadow([look, styles, sizeInheritStyles]);
    root.innerHTML =
      '<button type="button">' +
      '<slot name="left"></slot>' +
      '<span class="label" part="label"><slot></slot></span>' +
      '<slot name="right"></slot>' +
      '</button>';
    this._btn = this._press = root.querySelector('button');
    this._link = document.createElement('a');
    this._busy = new Busy(this, this._btn);
    heldByKey(this._internals, this._btn);
    trackSlots(this, this._internals);
    this.addEventListener('click', () => this._activate());
    this._invoker = invoker(this, this._btn);
  }

  connectedCallback() {
    syncLook(this, this._internals, LOOK);
    this._syncDisabled();
    syncLabel(this, this._internals, this._press);
    this._invoker.sync();
    this._busy.sync();
  }

  disconnectedCallback() { this._invoker.stop(); }

  attributeChangedCallback(name) {
    if (name.startsWith('command')) { if (this.isConnected) this._invoker.sync(); }
    else if (name === 'loading') { if (this.isConnected) this._busy.sync(); }
    else if (name === 'disabled' || name === 'href' || name === 'target' || name === 'download') this._syncDisabled();
    else if (name !== 'aria-label') syncLook(this, this._internals, LOOK);
    else syncLabel(this, this._internals, this._press);
  }

  formDisabledCallback() { this._syncDisabled(); }
  formResetCallback() { /* a button holds no form state */ }

  /* Runs after the capture-phase disabled guard, so never while disabled. */
  _activate() {
    const form = this._internals.form;
    if (!form) return;
    const type = this.type;
    if (type === 'submit') submitAs(form, this);
    else if (type === 'reset') form.reset();
  }

  /* a button or a link: what's inside moves from one to the other, and the focus with it */
  _syncDisabled() {
    if (!this._btn) return;
    const off = isDisabled(this), was = this._press, now = this.hasAttribute('href') ? this._link : this._btn, had = this.shadowRoot.activeElement === was;
    this._btn.disabled = off;
    syncLink(this._link, this, off);
    if (now !== was) {
      now.append(...was.childNodes);
      for (const name of ['aria-label', 'aria-description', 'aria-busy']) if (was.hasAttribute(name)) now.setAttribute(name, was.getAttribute(name)); else now.removeAttribute(name);
      was.replaceWith(now);
      this._press = this._busy.button = now;
      if (had) now.focus();
    }
  }

  get type() {
    if (this.hasAttribute('href')) return 'button';
    const t = (this.getAttribute('type') || '').toLowerCase();
    /* like native: a button with a command doesn't submit unless it says so */
    return t === 'reset' || t === 'button' || t === 'submit' ? t : this.hasAttribute('commandfor') ? 'button' : 'submit';
  }
  set type(v) { this.setAttribute('type', v); }


  get loading() { return this.hasAttribute('loading'); }
  set loading(v) { this.toggleAttribute('loading', !!v); }
  get button() { return this._press; }
  focus(opts) { this._press.focus(opts); }
  /* pressed from code, it does all that a press does */
  click() { this._press.click(); }
}

commandProperties(ForgoButton);
customElements.define('forgo-button', ForgoButton);
