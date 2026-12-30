/**
 * An icon by its name: one that's built in, one of Lucide's (icons/<name>.js, or icons/auto.js for all), or your own (addIcons).
 *
 *   <forgo-icon name="check"></forgo-icon>
 *   <forgo-icon name="pencil" size="lg"></forgo-icon>
 *   <forgo-icon name="trash" fit></forgo-icon>      (follows the parent's font size)
 *
 * Sizes follow the glyph scale (xs 12 · sm 14 · md 16 · lg 20); inside a sized
 * button or toolbar an unsized icon takes the container's size. Decorative unless
 * `label` is set (then role="img" with that name, via ElementInternals).
 *
 * @tag forgo-icon
 * @attr {string} name - Which icon. One that's added later shows then, and its place is kept.
 * @attr {'xs'|'sm'|'md'|'lg'} [size=md] - Glyph size.
 * @attr {'cover'|'contain'|'fill'} fit - Size to the parent's font (1em square).
 * @attr {boolean} filled - Its shapes filled with its color, for one that's on: a star, a folder.
 * @attr {string} label - Makes it meaningful: role="img" with this name.
 */
import { ForgoBase, css } from '../base.js';
import { drawIcon } from './draw.js';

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
    color: inherit;            /* and its color: dark text on a button means a dark icon */
  }
  svg {
    display: block;
    width: var(--forgo-icon-size, var(--_size-glyph, 16px));
    height: var(--forgo-icon-size, var(--_size-glyph, 16px));
  }
  :host([filled]) svg { fill: currentColor; }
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
    drawIcon(this.shadowRoot, this.getAttribute('name'));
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
