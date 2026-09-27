/**
 * <forgo-icon> — SVG icon primitive.
 *
 * This component has zero dependencies on the rest of the library and
 * exposes its visual surface entirely through CSS custom properties.
 * Skin it by setting --forgo-icon-* on the host (or any ancestor) — or
 * load forgo-theme.css for the starter theme's data-* shortcuts.
 *
 * Two sizing modes:
 *   - Fixed:   the host's width/height resolve to --forgo-icon-size.
 *              Default 20px, override via CSS variable or wrap in any
 *              styled parent.
 *   - Fit:     `fit="cover | contain | fill"` makes the icon respond to
 *              its parent's font-size — host is 1em square by default and
 *              the SVG scales to fill it (preserveAspectRatio honors fit).
 *              Use this when slotting into another component, e.g.
 *              <forgo-button>, so it inherits the parent's text scale.
 *
 * Public CSS custom-property surface:
 *   --forgo-icon-size   — 20px default. Square dimension when not in fit mode.
 *
 * Attributes:
 *   name        — required, name of the registered icon.
 *   fit         — cover (default if present) | contain | fill.
 *   label       — optional. Makes the icon meaningful: exposed as role="img"
 *                 with this name (via ElementInternals — no host attributes are
 *                 added). Without it the icon is decorative and hidden from AT.
 *
 * No vocabulary attributes — sizes are a styling concern, set via CSS
 * variables or a theme stylesheet.
 *
 * Usage:
 *   <forgo-icon name="check"></forgo-icon>
 *   <forgo-icon name="pencil" fit></forgo-icon>
 *   <forgo-icon name="trash" style="--forgo-icon-size: 24px"></forgo-icon>
 */
import { ForgoBase, css } from '../base.js';
import { renderIcon } from './registry.js';

const styles = css`
  :host {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    vertical-align: middle;
    line-height: 0;
    flex-shrink: 0;
    /* the shared tokens sheet sets a font-size on every host; an icon must
       inherit its surroundings' so fit mode (1em) tracks the parent text */
    font-size: inherit;
  }
  svg {
    display: block;
    width: var(--forgo-icon-size, var(--_size-glyph, 16px));
    height: var(--forgo-icon-size, var(--_size-glyph, 16px));
  }
  /* Responsive fit — host follows parent's text scale, svg fills host.
     1em fallback gives a sensible standalone default while still letting
     external CSS (e.g. forgo-button's slotted rules) override the host
     size and the SVG follow. */
  :host([fit]) {
    width: 1em;
    height: 1em;
  }
  :host([fit]) svg {
    width: 100%;
    height: 100%;
  }
`;

const PRESERVE_ASPECT = {
  cover: 'xMidYMid slice',
  contain: 'xMidYMid meet',
  fill: 'none',
};

export class ForgoIcon extends ForgoBase {
  static observedAttributes = ['name', 'fit', 'label'];

  constructor() {
    super();
    this.createShadow(styles);
    this._internals = this.attachInternals();
  }

  connectedCallback() { this._render(); }
  attributeChangedCallback() { if (this.isConnected) this._render(); }

  _render() {
    const label = this.getAttribute('label');
    this._internals.role = label ? 'img' : 'presentation';
    this._internals.ariaLabel = label || null;
    this.shadowRoot.innerHTML = renderIcon(this.getAttribute('name') || ''); // tenet-ok: registry SVG
    if (this.hasAttribute('fit')) {
      const svg = this.shadowRoot.querySelector('svg');
      if (svg) {
        const mode = this.getAttribute('fit') || 'cover';
        const par = PRESERVE_ASPECT[mode] || PRESERVE_ASPECT.cover;
        svg.setAttribute('preserveAspectRatio', par);
      }
    }
  }
}

customElements.define('forgo-icon', ForgoIcon);
