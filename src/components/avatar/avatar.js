/**
 * A person, or a thing with a name: their picture, else their initials on a color of their own.
 *
 *   <forgo-avatar name="Ada Lovelace" src="ada.jpg"></forgo-avatar>
 *   <forgo-avatar name="Ada Lovelace" status="success" status-label="Online"></forgo-avatar>
 *
 * The initials show until the picture is there, and stay if it never comes. The color is worked
 * out from the name, so it's the same everywhere, and light or dark enough to read on.
 *
 * With something to do it's a button or a link, and answers the pointer in the theme's way:
 *   <forgo-avatar name="Ada Lovelace" href="/people/ada"></forgo-avatar>
 *   <forgo-avatar name="Ada Lovelace" commandfor="profile" command="--show"></forgo-avatar>
 *   <forgo-menu><forgo-avatar name="You" pressable></forgo-avatar> …</forgo-menu>
 *
 * Resting the pointer on it shows the name. Beside the name in words, a screen reader would hear it twice:
 * add aria-hidden="true", which takes the tooltip away too.
 *
 * @tag forgo-avatar
 * @attr {string} name - Who or what it is. Screen readers hear it.
 * @attr {string} src - The picture.
 * @attr {string} initials - Your own letters instead of the ones worked out from the name.
 * @attr {string} icon - An icon instead of letters: for a team, a robot, or nobody yet.
 * @attr {'xs'|'sm'|'md'|'lg'} [size=md] - As high as a control of that size.
 * @attr {'circle'|'square'} [shape=circle] - People are round; companies and projects are square.
 * @attr {string} color - Any CSS color instead of the one from the name.
 * @attr {'neutral'|'accent'|'success'|'warn'|'danger'} status - A dot at the corner, in the color of what it means.
 * @attr {string} status-label - What the dot means, for screen readers: "Online".
 * @attr {string} href - Makes it a link.
 * @attr {string} target - Where the link opens: _blank for a new tab.
 * @attr {boolean} pressable - Makes it a button, for a click handler of yours, a menu or a popover.
 * @attr {string} commandfor - Makes it a button: the id of what it acts on.
 * @attr {string} command - What to ask of it: --show, --hide, --toggle.
 * @attr {boolean} disabled - Its link or button can't be used.
 * @attr {boolean} no-tooltip - No tooltip with the name.
 * @prop {HTMLElement|null} button - The button or link inside, if it is one. Read-only.
 * @csspart button - The button or link, if it is one.
 * @csspart avatar - The circle or square.
 * @csspart image - The picture.
 * @csspart status - The dot.
 */
import { ForgoBase, css } from '../base.js';
import { renderIcon } from '../icon/registry.js';
import { INTENTS, focusRing, own, rest } from '../../shared/look.js';
import { button } from '../../shared/kinds.js';
import { commandProperties, invoker } from '../../shared/commands.js';
import { nameTooltip } from '../../shared/cut-text.js';
import { TEXT_BOX, radiusBox } from '../../shared/shape.js';
import { hueOf, initials } from '../../shared/initials.js';

const SIZE = 'var(--forgo-avatar-size, var(--_size-h, 32px))';
const styles = css`
  :host { display: inline-flex; vertical-align: middle; flex: none; position: relative; width: ${SIZE}; height: ${SIZE}; --_hue: 0; }
  :host([hidden]) { display: none; }
  .avatar {
    display: grid; place-items: center; width: 100%; height: 100%; box-sizing: border-box; overflow: clip; border-radius: var(--forgo-avatar-radius, 50%);
    --_i: var(--forgo-avatar-bg, var(--_own, light-dark(oklch(0.89 0.07 var(--_hue)), oklch(0.38 0.08 var(--_hue)))));   /* lint-ok: a color for each name */
    --_ink: light-dark(oklch(0.36 0.1 var(--_hue)), oklch(0.93 0.05 var(--_hue)));   /* lint-ok: the same, to read on it */
    --_fill: var(--_i); background: var(--_fill); color: var(--forgo-avatar-fg, var(--_on, var(--_ink)));
    font-size: max(12px, ${SIZE} * 0.4); font-weight: var(--forgo-avatar-weight, var(--forgo-weight-strong, 600)); line-height: 1; letter-spacing: 0; user-select: none;
  }
  :host([shape="square"]) .avatar { border-radius: var(--forgo-avatar-radius, min(${radiusBox}, ${SIZE} * 0.3)); }
  .avatar > * { grid-area: 1 / 1; }
  .letters { text-box: ${TEXT_BOX}; }
  .letters svg { display: block; width: calc(${SIZE} * 0.55); height: calc(${SIZE} * 0.55); }
  img { width: 100%; height: 100%; object-fit: cover; opacity: 0; transition: opacity var(--forgo-transition, 150ms ease); }
  img.here { opacity: 1; }
  .press { display: block; width: 100%; height: 100%; margin: 0; padding: 0; border: 0; background: none; color: inherit; font: inherit; text-decoration: none; cursor: pointer; border-radius: var(--forgo-avatar-radius, 50%); -webkit-tap-highlight-color: transparent; }
  :host([shape="square"]) .press { border-radius: var(--forgo-avatar-radius, min(${radiusBox}, ${SIZE} * 0.3)); }
  .press .avatar { transition: background-color var(--forgo-transition, 150ms ease), color var(--forgo-transition, 150ms ease); }
  .press img { transition: opacity var(--forgo-transition, 150ms ease), filter var(--forgo-transition, 150ms ease); }
  /* its own color, as any button's: darker, and the letters with it. A picture has no color to change, so it dims */
  .press:hover .avatar { --_fill: ${own.hover}; --_ink: color-mix(in oklab, var(--forgo-fg, light-dark(#18181b, #fafafa)) 40%, light-dark(oklch(0.36 0.1 var(--_hue)), oklch(0.93 0.05 var(--_hue)))); }   /* lint-ok: as above */
  .press:active .avatar { --_fill: ${own.active}; --_ink: var(--forgo-fg, light-dark(#18181b, #fafafa)); }
  .press:hover img { filter: brightness(0.88); }
  .press:active img { filter: brightness(0.76); }
  .press:active { transform: ${button.press}; }
  .press:focus-visible { ${focusRing()} }
  .status {
    pointer-events: none;
    position: absolute; inset-block-end: -4%; inset-inline-end: -4%; box-sizing: border-box; width: max(8px, 30%); height: max(8px, 30%); border-radius: 50%;
    background: var(--_status); border: max(1.5px, ${SIZE} * 0.055) solid var(--forgo-avatar-ring, var(--forgo-bg, light-dark(#ffffff, #09090b)));
  }
  .status[hidden] { display: none; }
`;

export class ForgoAvatar extends ForgoBase {
  static observedAttributes = ['href', 'target', 'pressable', 'commandfor', 'command', 'disabled', 'aria-label', 'name', 'src', 'initials', 'icon', 'color', 'status', 'status-label'];

  constructor() {
    super();
    this.createShadow(styles).innerHTML = '<div class="avatar" part="avatar" role="img"><span class="letters" aria-hidden="true"></span></div><span class="status" part="status" hidden></span>';
    [this._box, this._dot] = this.shadowRoot.children;
    this._letters = this._box.firstChild;
    this._btn = Object.assign(document.createElement('button'), { type: 'button' });
    this._link = document.createElement('a');
    for (const el of [this._btn, this._link]) { el.className = 'press'; el.setAttribute('part', 'button'); }
    this._invoker = invoker(this, this._btn);
    nameTooltip(this, () => (this.getAttribute('aria-hidden') === 'true' ? '' : this._said));
  }

  connectedCallback() { this._sync(); this._picture(); this._invoker.sync(); }
  disconnectedCallback() { this._invoker.stop(); }
  attributeChangedCallback(name) { if (!this.isConnected) return; this._sync(); if (name === 'src') this._picture(); if (name.startsWith('command')) this._invoker.sync(); }

  get button() { return this._press ?? null; }
  get disabled() { return this.hasAttribute('disabled'); }
  set disabled(v) { this.toggleAttribute('disabled', !!v); }
  focus(options) { if (this._press) this._press.focus(options); else super.focus(options); }

  /* a link, a button, or neither: what's drawn moves into it, and stays the same */
  _control() {
    const href = this.getAttribute('href'), off = this.disabled, press = href != null ? this._link : this.hasAttribute('pressable') || this.hasAttribute('commandfor') ? this._btn : null, was = this._press;
    if (press !== was) {
      const had = !!was && this.shadowRoot.activeElement === was;
      this._press = press;
      if (press) { press.append(this._box); this.shadowRoot.prepend(press); } else this.shadowRoot.prepend(this._box);
      was?.remove();
      if (had) press?.focus();
    }
    this._btn.disabled = off;
    const set = (k, v) => (v == null ? this._link.removeAttribute(k) : this._link.setAttribute(k, v));
    set('href', off ? null : href);
    set('target', this.getAttribute('target'));
    set('rel', this.getAttribute('target') === '_blank' ? 'noopener' : null);
    set('role', off ? 'link' : null);
    set('aria-disabled', off ? 'true' : null);
  }

  _sync() {
    const name = (this.getAttribute('name') || '').trim(), icon = this.getAttribute('icon'), own = this.getAttribute('initials') ?? initials(name), status = this.getAttribute('status');
    if (icon || !own) this._letters.innerHTML = renderIcon(icon || 'user'); else this._letters.textContent = own; // tenet-ok: registry SVG
    this._box.style.setProperty('--_hue', String(hueOf(name)));
    const color = this.getAttribute('color'), set = (k, v) => (v ? this._box.style.setProperty(k, v) : this._box.style.removeProperty(k)), ok = color && CSS.supports('color', color);
    set('--_own', ok ? color : '');
    set('--_on', ok ? 'lab(from var(--_fill) calc((49.4 - l) * 99999) 0 0 / 1)' : '');
    this._dot.hidden = !status;
    if (status) this._dot.style.setProperty('--_status', rest(INTENTS.includes(status) ? status : 'neutral'));
    const said = [this.getAttribute('aria-label') || name, status && this.getAttribute('status-label')].filter(Boolean).join(', ');
    this._said = said;
    this._control();
    for (const el of [this._btn, this._link]) if (said) el.setAttribute('aria-label', said); else el.removeAttribute('aria-label');
    if (said && !this._press) { this._box.setAttribute('role', 'img'); this._box.setAttribute('aria-label', said); this._box.removeAttribute('aria-hidden'); } else { this._box.removeAttribute('role'); this._box.removeAttribute('aria-label'); this._box.setAttribute('aria-hidden', 'true'); }
  }

  _picture() {
    this._img?.remove();
    const src = this.getAttribute('src');
    this._img = null;
    if (!src) return;
    const img = this._img = Object.assign(document.createElement('img'), { alt: '', draggable: false });
    img.setAttribute('part', 'image');
    img.addEventListener('load', () => img.classList.add('here'));
    img.addEventListener('error', () => { img.remove(); });
    img.src = src;
    this._box.append(img);
  }
}

commandProperties(ForgoAvatar);
customElements.define('forgo-avatar', ForgoAvatar);
