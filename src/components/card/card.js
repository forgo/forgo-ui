/**
 * A panel for things that belong together: a picture, a heading, words, and what you can do.
 *
 *   <forgo-card heading="Sourdough">
 *     <img slot="media" src="bread.jpg" alt="">
 *     Flour, water, salt and time.
 *     <forgo-button slot="footer">Bake it</forgo-button>
 *   </forgo-card>
 *
 *   <forgo-card linked>
 *     <a slot="header" href="/sourdough">Sourdough</a>
 *     Flour, water, salt and time.
 *   </forgo-card>
 *
 * Parts you leave out take no room. `linked` makes the whole card press its first link: the
 * link is yours and in the page, so it's found by search engines, works before any script,
 * and is one stop for Tab. Other buttons and links in the card keep working, and its text can
 * be selected. ⌘, Ctrl, Shift and the middle button open it where they would for any link.
 *
 * @tag forgo-card
 * @attr {string} heading - Its heading (or use the header slot).
 * @attr {number} [heading-level=3] - The heading's level, 1 to 6.
 * @attr {'soft'|'outline'|'ghost'} variant - soft: a color and no border. outline: a border and no color. ghost: neither. With none, both, as panels are.
 * @attr {'neutral'|'accent'|'success'|'warn'|'danger'|string} [intent=neutral] - What it means: colors the border, or the whole of a soft card. A ghost card has neither. Say it in words too.
 * @attr {string} color - Any CSS color instead of an intent's.
 * @attr {'sm'|'md'|'lg'} [size=md] - How much room there is inside.
 * @attr {'top'|'bottom'|'start'|'end'} [media-position=top] - Where the picture goes; at a side it moves to the top where it's narrow. Only where it's seen: it's always read first, so keep buttons out of a picture at the bottom or end.
 * @attr {boolean} linked - The whole card is its first link.
 * @slot - What it's about.
 * @slot media - A picture, a video or a color, out to the edges.
 * @slot header - A link, which becomes the heading, or a heading of your own with whatever goes with it.
 * @slot actions - Buttons at the end of the header.
 * @slot footer - Buttons, or small print, at the bottom. Put slot="footer" on each: they line up in a row.
 * @csspart card - The panel.
 * @csspart media - Around the picture.
 * @csspart header - The heading and the actions.
 * @csspart body - Around what it's about.
 * @csspart footer - The bottom row.
 * @cssstate slot-media - There's a picture.
 * @cssstate slot-header - A header is slotted.
 * @cssstate slot-actions - There are actions.
 * @cssstate slot-default - There's something in it.
 * @cssstate slot-footer - There's a footer.
 * @cssstate link-focused - Its link has the keyboard's focus (`linked`).
 */
import { ForgoBase, css } from '../base.js';
import { setState } from '../../shared/states.js';
import { trackSlots } from '../../shared/slots.js';
import { borderHover, focusRing, intentStyles, own, syncLook } from '../../shared/look.js';
import { panelPad, space } from '../../shared/shape.js';
import { edge, panel } from '../../shared/kinds.js';
import { type } from '../../shared/type.js';

const RADIUS = 'var(--forgo-card-radius, var(--forgo-radius-panel, 4px))';
const MEANT = ':is([color], [intent]:not([intent=""], [intent="neutral"]))';
const look = css`${intentStyles()}`;
const styles = css`
  :host { display: flex; min-width: 0; box-sizing: border-box; font-size: var(--forgo-card-font-size, var(--_size-text, 0.875rem)); --_pad: ${space(16)}; --_head: calc(22 / 16); }
  :host([size="sm"]) { --_pad: ${space(12)}; --_head: 1.4; }
  :host([size="lg"]) { --_pad: ${space(24)}; --_head: calc(25 / 18); }
  :host([hidden]) { display: none; }
  .card {
    flex: 1; min-width: 0; display: flex; flex-wrap: wrap; box-sizing: border-box; overflow: clip;
    border: 0 solid var(--forgo-card-border, ${panel.border}); ${edge(panel)} border-radius: ${RADIUS};
    background: ${panel.finish}, var(--forgo-card-bg, ${panel.bg}); box-shadow: var(--forgo-card-shadow, ${panel.shadow});
    transition: border-color var(--forgo-transition, 150ms ease), box-shadow var(--forgo-transition, 150ms ease), transform var(--forgo-transition, 150ms ease);
  }
  :host([variant="soft"]) .card { border-color: transparent; background: ${panel.finish}, var(--forgo-card-bg, ${panel.surface}); }
  :host([variant="outline"]) .card { background: var(--forgo-card-bg, transparent); box-shadow: none; }
  :host(${MEANT}) .card { border-color: var(--forgo-card-border, ${own.edge}); }
  :host([variant="soft"]${MEANT}) .card { border-color: transparent; background: ${panel.finish}, linear-gradient(${own.soft}, ${own.soft}), var(--forgo-card-bg, ${panel.surface}); }
  :host([variant="ghost"]) .card { border: 0; background: none; box-shadow: none; overflow: visible; }
  .media { flex: 1 1 100%; min-width: 0; display: flex; }
  .media ::slotted(*) { display: block; width: 100%; min-width: 0; height: var(--forgo-card-media-h, auto); object-fit: cover; }
  :host([variant="ghost"]) .media { border-radius: ${RADIUS}; overflow: clip; }
  .main {
    flex: 1 1 100%; min-width: 0; display: flex; flex-direction: column; gap: var(--forgo-card-gap, ${space(10)}); box-sizing: border-box;
    padding: var(--forgo-card-pad, ${panelPad('var(--_pad)', RADIUS)});
  }
  :host([variant="ghost"]) .main { padding-inline: var(--forgo-card-pad, 0px); }
  /* beside each other while both have room */
  :host(:is([media-position="start"], [media-position="end"])) .media { flex: 1 1 var(--forgo-card-media-width, 8rem); }
  :host(:is([media-position="start"], [media-position="end"])) .media ::slotted(*) { height: 100%; }
  :host(:is([media-position="start"], [media-position="end"])) .main { flex: 2 1 12rem; }
  :host(:is([media-position="end"], [media-position="bottom"])) .media { order: 1; }
  /* what doesn't fit beside a heading goes under it: words are never broken to make room */
  .header { display: flex; flex-wrap: wrap; align-items: first baseline; gap: ${space(6)} ${space(12)}; }
  .heading { flex: 1 1 7rem; min-width: 0; overflow-wrap: break-word; ${type('subheading', 'round(var(--_size-text, 0.875rem) * 1.143, 1px)', 'var(--_head)')} color: var(--forgo-card-fg, var(--forgo-fg, light-dark(#18181b, #fafafa))); }
  .heading ::slotted(:is(h1, h2, h3, h4, h5, h6)) { margin: 0; font: inherit; letter-spacing: inherit; color: inherit; }
  .heading ::slotted(a) { color: inherit !important; text-decoration: none !important; }
  .heading ::slotted(a:focus-visible) { outline: none !important; }
  .actions { flex: 0 1 auto; min-width: 0; display: flex; align-items: first baseline; gap: ${space(4)}; margin-block: calc(-1 * ${space(3)}); }
  .body { flex: 1 1 auto; min-width: 0; color: var(--forgo-card-body-fg, var(--forgo-fg-2, light-dark(#52525b, #a1a1aa))); line-height: var(--_size-line, 1.6); overflow-wrap: break-word; }
  .footer { display: flex; flex-wrap: wrap; align-items: center; gap: ${space(8)}; padding-block-start: ${space(4)}; color: var(--forgo-fg-muted, light-dark(#66666f, #8a8a94)); }
  :host([variant="soft"]${MEANT}) .footer { color: var(--forgo-fg-2, light-dark(#52525b, #a1a1aa)); }      /* the muted one is too faint on a tint */
  :host(:not(:state(slot-media))) .media, :host(:not(:state(slot-default))) .body, :host(:not(:state(slot-footer))) .footer, :host(:not(:state(slot-actions))) .actions { display: none; }
  :host(:not([heading]):not(:state(slot-header)):not(:state(slot-actions))) .header { display: none; }
  :host(:not([heading]):not(:state(slot-header)):not(:state(slot-actions)):not(:state(slot-default)):not(:state(slot-footer))) .main { display: none; }

  :host([linked]) { cursor: pointer; }
  :host([linked]:hover) .card { border-color: var(--forgo-card-border-hover, ${borderHover}); box-shadow: var(--forgo-card-shadow-hover, var(--forgo-card-shadow, ${panel.shadow})); }
  :host([linked]${MEANT}:hover) .card { border-color: var(--forgo-card-border-hover, var(--_i)); }
  :host(:state(link-focused)) .card { ${focusRing()} }
`;

const PRESSABLE = 'a[href], button, input, select, textarea, label, summary, [role="button"], [contenteditable], [tabindex]';

export class ForgoCard extends ForgoBase {
  static observedAttributes = ['heading', 'heading-level', 'linked', 'intent', 'color'];

  constructor() {
    super();
    this._internals = this.attachInternals();
    this.createShadow([look, styles]).innerHTML =
      '<div class="card" part="card"><div class="media" part="media"><slot name="media"></slot></div>' +
      '<div class="main"><div class="header" part="header"><div class="heading"><slot name="header"></slot></div><div class="actions"><slot name="actions"></slot></div></div>' +
      '<div class="body" part="body"><slot></slot></div><div class="footer" part="footer"><slot name="footer"></slot></div></div></div>';
    this._heading = this.shadowRoot.querySelector('.heading');
    this._slot = this.shadowRoot.querySelector('slot[name=header]');
    this._slot.addEventListener('slotchange', () => this._sync());
    trackSlots(this, this._internals);
    this.addEventListener('click', e => this._press(e));
    this.addEventListener('auxclick', e => { if (e.button === 1) this._press(e); });
    this.addEventListener('focusin', e => setState(this._internals, 'link-focused', this.hasAttribute('linked') && e.target === this.link && e.target.matches(':focus-visible')));
    this.addEventListener('focusout', () => setState(this._internals, 'link-focused', false));
  }

  connectedCallback() { this._sync(); }
  attributeChangedCallback() { this._sync(); }

  /** The link a `linked` card presses. */
  get link() { return this.querySelector('a[href]'); }

  _sync() {
    syncLook(this, this._internals);
    const said = this.getAttribute('heading'), slotted = this._slot.assignedNodes().length > 0, level = this.getAttribute('heading-level');
    if (!slotted && this._slot.textContent !== (said ?? '')) this._slot.textContent = said ?? '';
    /* a link on its own is the heading */
    const link = this._slot.assignedElements().length === 1 && this._slot.assignedElements()[0].localName === 'a';
    if ((said && !slotted) || link) { this._heading.setAttribute('role', 'heading'); this._heading.setAttribute('aria-level', /^[1-6]$/.test(level) ? level : '3'); }
    else for (const a of ['role', 'aria-level']) this._heading.removeAttribute(a);
  }

  _press(e) {
    const { link } = this;
    if (!this.hasAttribute('linked') || !link || e.defaultPrevented) return;
    /* its own link, a button, one of our controls: they do what they do */
    if (e.composedPath().slice(0, e.composedPath().indexOf(this)).some(n => n.matches?.(PRESSABLE))) return;
    if (!getSelection().isCollapsed) return;                // selecting text isn't pressing
    if (e.button === 1) { window.open(link.href, '_blank', 'noopener'); return; }
    link.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, composed: true, view: window, ctrlKey: e.ctrlKey, metaKey: e.metaKey, shiftKey: e.shiftKey, altKey: e.altKey }));
  }
}

customElements.define('forgo-card', ForgoCard);
