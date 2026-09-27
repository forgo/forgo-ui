/**
 * <forgo-icon-button> — icon-only button primitive.
 *
 * This component has zero dependencies on the rest of the library and
 * exposes its visual surface entirely through CSS custom properties.
 * Skin it by setting --forgo-icon-button-* on the host (or any ancestor)
 * — or load forgo-theme.css for the starter theme's data-* shortcuts.
 *
 * Public CSS custom-property surface:
 *   --forgo-icon-button-size      — 28px default. Square dimension of the button.
 *   --forgo-icon-button-icon-size — 18px default. SVG glyph size inside.
 *   --forgo-icon-button-radius    — border radius of the button.
 *   --forgo-icon-button-fg        — foreground/icon color (default state).
 *   --forgo-icon-button-fg-hover  — foreground on hover.
 *   --forgo-icon-button-bg        — background (transparent by default).
 *   --forgo-icon-button-bg-hover  — background on hover.
 *   --forgo-icon-button-border    — border color (transparent by default).
 *   --forgo-icon-button-focus-ring — focus ring shadow.
 *   --forgo-icon-button-bg-pressed / -fg-pressed — the pressed (on) state.
 *   --forgo-icon-button-transition — transition timing.
 *
 * Attributes:
 *   icon      — required, name of the registered icon to render.
 *   label     — required: the button's accessible name (host aria-label wins).
 *   disabled  — boolean, propagates to the inner <button>.
 *   pressed   — boolean; exposes aria-pressed (a toggle button's on state).
 *   toggle    — boolean; clicks flip `pressed` and fire `change`.
 *
 * No vocabulary attributes — sizes/variants/colors are styling concerns,
 * set via CSS variables or a theme stylesheet.
 *
 * Usage:
 *   <forgo-icon-button icon="pencil" label="Edit"></forgo-icon-button>
 *   <!-- with starter theme: -->
 *   <forgo-icon-button icon="trash" label="Delete" data-variant="danger"
 *                       data-size="sm"></forgo-icon-button>
 */
import { ForgoBase, css, isDisabled, syncLabel } from '../base.js';
import { renderIcon } from '../icon/registry.js';

const styles = css`
  :host {
    display: inline-flex;
  }
  button {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: var(--forgo-icon-button-size, var(--_size-h, 28px));
    height: var(--forgo-icon-button-size, var(--_size-h, 28px));
    padding: 0;
    border: 1px solid var(--forgo-icon-button-border, transparent);
    border-radius: var(--forgo-icon-button-radius, var(--forgo-radius-control, 4px));
    background: var(--forgo-icon-button-bg, transparent);
    color: var(--forgo-icon-button-fg, var(--forgo-text-2, #a1a1aa));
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
    background: var(--forgo-icon-button-bg-hover, var(--forgo-hover-bg, #232329));
    color: var(--forgo-icon-button-fg-hover, var(--forgo-text, #fafafa));
  }
  :host([pressed]) button {
    background: var(--forgo-icon-button-bg-pressed, var(--forgo-accent-soft, #6d9cff26));
    color: var(--forgo-icon-button-fg-pressed, var(--forgo-accent, #6d9cff));
  }
  button:focus-visible {
    box-shadow: var(--forgo-icon-button-focus-ring, var(--forgo-ring, 0 0 0 1px #09090b, 0 0 0 3px #6d9cff));
    outline: none;
  }
`;

export class ForgoIconButton extends ForgoBase {
  static observedAttributes = ['icon', 'label', 'aria-label', 'disabled', 'pressed', 'toggle'];

  constructor() {
    super();
    const root = this.createShadow(styles);
    /* Built once; attributes update it in place so focus survives. */
    this._btn = document.createElement('button');
    this._btn.type = 'button';
    this._btn.setAttribute('part', 'button');
    root.appendChild(this._btn);
    this._btn.addEventListener('click', () => {
      if (!this.hasAttribute('toggle') || isDisabled(this)) return;
      this.pressed = !this.pressed;
      this.dispatchEvent(new Event('change', { bubbles: true }));
    });
  }

  connectedCallback() {
    this._sync('icon');
    this._sync('label');
    this._sync('disabled');
    this._sync('pressed');
  }

  attributeChangedCallback(name) { this._sync(name); }

  _sync(name) {
    if (name === 'icon') this._btn.innerHTML = renderIcon(this.getAttribute('icon') || ''); // tenet-ok: registry SVG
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
  get button() { return this._btn; }
  focus(opts) { this._btn.focus(opts); }
}

customElements.define('forgo-icon-button', ForgoIconButton);
