/**
 * What to show where there's nothing yet: say why, and what to do about it.
 *
 *   <forgo-empty icon="folder" heading="No recipes yet">
 *     The ones you save show up here.
 *     <forgo-button slot="actions" variant="solid" intent="accent">Add a recipe</forgo-button>
 *   </forgo-empty>
 *
 * For a search that finds nothing, add `announce`: a screen reader hears it when it appears.
 *   <forgo-empty announce size="sm" heading="Nothing found">Try fewer letters.</forgo-empty>
 *
 * @tag forgo-empty
 * @attr {string} heading - What isn't there.
 * @attr {number} [heading-level=3] - The heading's level, 1 to 6.
 * @attr {string} icon - An icon above it.
 * @attr {'sm'|'md'|'lg'} [size=md] - sm for a panel or a list, lg for a whole page.
 * @attr {'ghost'|'outline'|'soft'} [variant=ghost] - ghost: nothing around it. outline: a dashed line, as where something can be put. soft: a quiet color.
 * @attr {'center'|'start'} [align=center] - start: beside other text that starts at the side.
 * @attr {boolean} announce - Screen readers hear it when it appears or changes: for "Nothing found".
 * @attr {boolean} hidden - Native: not shown. With `announce` it's read out when it comes back.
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
import { announce, liveRegion } from '../../shared/announce.js';
import { panel } from '../../shared/kinds.js';
import { space } from '../../shared/shape.js';
import { type } from '../../shared/type.js';

const styles = css`
  :host { display: block; --_pad: ${space(40)}; --_glyph: 32px; }
  :host([size="sm"]) { --_pad: ${space(20)}; --_glyph: 24px; }
  :host([size="lg"]) { --_pad: calc(${space(40)} * 2); --_glyph: 44px; }
  :host([hidden]) { display: none; }
  .empty { display: flex; flex-direction: column; align-items: center; gap: ${space(6)}; padding: var(--forgo-empty-pad, var(--_pad)) ${space(16)}; text-align: center; }
  :host(:is([variant="outline"], [variant="soft"])) .empty { border-radius: var(--forgo-empty-radius, var(--forgo-radius-panel, 4px)); }
  :host([variant="outline"]) .empty { border: max(1.5px, var(--forgo-border-width, 1px)) dashed var(--forgo-empty-border, ${panel.border}); }
  :host([variant="soft"]) .empty { background: var(--forgo-empty-bg, ${panel.surface}); }
  :host([align="start"]) .empty { align-items: flex-start; text-align: start; }
  :host([align="start"]:is(:not([variant]), [variant="ghost"])) .empty { padding-inline: 0; }
  :host([align="start"]) .actions { justify-content: flex-start; }
  .icon { line-height: 0; margin-block-end: ${space(6)}; color: var(--forgo-empty-icon-fg, var(--forgo-fg-muted, light-dark(#66666f, #8a8a94))); }
  .icon svg { width: var(--forgo-empty-icon-size, var(--_glyph)); height: var(--forgo-empty-icon-size, var(--_glyph)); stroke-width: 1.5; }
  .icon:not(.has) { display: none; }
  .heading { margin: 0; ${type('subheading')} color: var(--forgo-empty-fg, var(--forgo-fg, light-dark(#18181b, #fafafa))); text-wrap: balance; overflow-wrap: anywhere; }
  :host([size="lg"]) .heading { ${type('heading')} }
  .body { max-width: var(--forgo-empty-max-width, 44ch); ${type('small', 'var(--_size-text, 0.875rem)')} color: var(--forgo-empty-body-fg, var(--forgo-fg-2, light-dark(#52525b, #a1a1aa))); text-wrap: balance; overflow-wrap: anywhere; }
  .actions { display: flex; flex-wrap: wrap; justify-content: center; gap: ${space(8)}; margin-block-start: ${space(10)}; }
  .heading:empty, :host(:not(:state(slot-default))) .body, :host(:not(:state(slot-actions))) .actions { display: none; }
`;

export class ForgoEmpty extends ForgoBase {
  static observedAttributes = ['heading', 'heading-level', 'icon', 'announce', 'hidden'];

  constructor() {
    super();
    this._internals = this.attachInternals();
    this.createShadow(styles).innerHTML = '<div class="empty"><div class="icon" part="icon"><slot name="media"></slot><span class="glyph" aria-hidden="true"></span></div>' +
      '<div class="heading" part="heading" role="heading"></div><div class="body" part="body"><slot></slot></div><div class="actions" part="actions"><slot name="actions"></slot></div></div>';
    const $ = s => this.shadowRoot.querySelector(s);
    this._els = { icon: $('.icon'), glyph: $('.glyph'), heading: $('.heading'), media: $('slot[name=media]'), words: $('.body slot') };
    trackSlots(this, this._internals);
    this._els.words.addEventListener('slotchange', () => this._say());
    this._els.media.addEventListener('slotchange', () => this._sync());
  }

  connectedCallback() { this._sync(); this._say(); }
  attributeChangedCallback() { this._sync(); this._say(); }

  /* once, however much of it changes at a time */
  _say() {
    if (!this.hasAttribute('announce') || this.hidden || !this.isConnected) return;
    this._live ??= liveRegion(this.shadowRoot);
    clearTimeout(this._saying);
    this._saying = setTimeout(() => {
      const { heading, words } = this._els, said = words.assignedNodes({ flatten: true }).map(n => n.textContent).join(' ').replace(/\s+/g, ' ').trim();
      if (this.isConnected && !this.hidden) announce(this._live, [heading.textContent, said].filter(Boolean).join('. '), { clearAfter: 2000 });
    }, 100);
  }

  _sync() {
    const { icon, glyph, heading, media } = this._els, name = this.getAttribute('icon'), own = media.assignedNodes().length > 0, level = this.getAttribute('heading-level');
    glyph.innerHTML = name && !own ? renderIcon(name) : ''; // tenet-ok: registry SVG
    icon.classList.toggle('has', own || !!name);
    heading.textContent = this.getAttribute('heading') || '';
    heading.setAttribute('aria-level', /^[1-6]$/.test(level) ? level : '3');
  }
}

customElements.define('forgo-empty', ForgoEmpty);
