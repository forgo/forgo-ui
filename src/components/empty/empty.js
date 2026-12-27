/**
 * What to show where there's nothing yet: say why, and what to do about it.
 *
 *   <forgo-empty icon="folder" heading="No recipes yet">
 *     The ones you save show up here.
 *     <forgo-button slot="actions" variant="solid" intent="accent">Add a recipe</forgo-button>
 *   </forgo-empty>
 *
 * @tag forgo-empty
 * @attr {string} heading - What isn't there.
 * @attr {number} [heading-level=3] - The heading's level, 1 to 6.
 * @attr {string} icon - An icon above it.
 * @attr {'sm'|'md'|'lg'} [size=md] - sm for a panel or a list, lg for a whole page.
 * @slot - Why, or what will change it.
 * @slot media - A picture of your own instead of the icon.
 * @slot actions - Buttons.
 * @csspart icon - Around the icon or the picture.
 * @csspart heading - The heading.
 * @csspart body - Around the words.
 * @csspart actions - The row of buttons.
 * @cssstate slot-media - There's a picture.
 * @cssstate slot-default - There are words.
 * @cssstate slot-actions - There are buttons.
 */
import { ForgoBase, css } from '../base.js';
import { renderIcon } from '../icon/registry.js';
import { trackSlots } from '../../shared/slots.js';
import { space } from '../../shared/shape.js';
import { type } from '../../shared/type.js';

const styles = css`
  :host { display: block; --_pad: ${space(40)}; --_glyph: 32px; }
  :host([size="sm"]) { --_pad: ${space(20)}; --_glyph: 24px; }
  :host([size="lg"]) { --_pad: calc(${space(40)} * 2); --_glyph: 44px; }
  :host([hidden]) { display: none; }
  .empty { display: flex; flex-direction: column; align-items: center; gap: ${space(6)}; padding: var(--forgo-empty-pad, var(--_pad)) ${space(16)}; text-align: center; }
  .icon { line-height: 0; margin-block-end: ${space(6)}; color: var(--forgo-empty-icon-fg, var(--forgo-fg-muted, light-dark(#66666f, #8a8a94))); }
  .icon svg { width: var(--forgo-empty-icon-size, var(--_glyph)); height: var(--forgo-empty-icon-size, var(--_glyph)); stroke-width: 1.5; }
  .icon:not(.has) { display: none; }
  .heading { margin: 0; ${type('subheading')} color: var(--forgo-empty-fg, var(--forgo-fg, light-dark(#18181b, #fafafa))); text-wrap: balance; overflow-wrap: anywhere; }
  :host([size="lg"]) .heading { ${type('heading')} }
  .body { max-width: var(--forgo-empty-max-width, 44ch); ${type('small')} color: var(--forgo-empty-body-fg, var(--forgo-fg-2, light-dark(#52525b, #a1a1aa))); text-wrap: balance; overflow-wrap: anywhere; }
  .actions { display: flex; flex-wrap: wrap; justify-content: center; gap: ${space(8)}; margin-block-start: ${space(10)}; }
  .heading:empty, :host(:not(:state(slot-default))) .body, :host(:not(:state(slot-actions))) .actions { display: none; }
`;

export class ForgoEmpty extends ForgoBase {
  static observedAttributes = ['heading', 'heading-level', 'icon'];

  constructor() {
    super();
    this._internals = this.attachInternals();
    this.createShadow(styles).innerHTML = '<div class="empty"><div class="icon" part="icon"><slot name="media"></slot><span class="glyph" aria-hidden="true"></span></div>' +
      '<div class="heading" part="heading" role="heading"></div><div class="body" part="body"><slot></slot></div><div class="actions" part="actions"><slot name="actions"></slot></div></div>';
    const $ = s => this.shadowRoot.querySelector(s);
    this._els = { icon: $('.icon'), glyph: $('.glyph'), heading: $('.heading'), media: $('slot[name=media]') };
    trackSlots(this, this._internals);
    this._els.media.addEventListener('slotchange', () => this._sync());
  }

  connectedCallback() { this._sync(); }
  attributeChangedCallback() { this._sync(); }

  _sync() {
    const { icon, glyph, heading, media } = this._els, name = this.getAttribute('icon'), own = media.assignedNodes().length > 0, level = this.getAttribute('heading-level');
    glyph.innerHTML = name && !own ? renderIcon(name) : ''; // tenet-ok: registry SVG
    icon.classList.toggle('has', own || !!name);
    heading.textContent = this.getAttribute('heading') || '';
    heading.setAttribute('aria-level', /^[1-6]$/.test(level) ? level : '3');
  }
}

customElements.define('forgo-empty', ForgoEmpty);
