/**
 * Links of a <forgo-nav> that belong together, under a heading. With `collapsible` the heading
 * opens and closes them; the group with the current page opens by itself. Groups may hold groups.
 *
 * In a horizontal nav the heading is always a button, and the links open below it: Enter, Space
 * or ↓ opens, Escape closes, and so does following a link or going elsewhere.
 *
 * @tag forgo-nav-group
 * @attr {string} heading - Its heading.
 * @attr {boolean} collapsible - The heading opens and closes it.
 * @attr {boolean} open - Open (with collapsible).
 * @method toggle(force?) - Open, close, or flip; fires toggle.
 * @event toggle - The reader opened or closed it (bubbles; detail { open }).
 * @slot - Links and groups.
 * @csspart heading - The heading, or the button it is with collapsible.
 * @csspart items - Around the links; the panel, in a horizontal nav.
 * @cssstate below - Its links open below it (in a horizontal nav).
 */
import { ForgoBase, css } from '../base.js';
import { renderIcon } from '../icon/registry.js';
import { DismissController } from '../../shared/dismiss-controller.js';
import { FloatingController } from '../../shared/floating-controller.js';
import { nextIndex } from '../../shared/list-keys.js';
import { popupStyles } from '../../shared/popup.js';
import { setState } from '../../shared/states.js';
import { focusIsWithin, onFocusLeave } from '../../shared/trigger.js';
import { focusInside, popupShadow } from '../../shared/look.js';
import { panelPad, space, trim } from '../../shared/shape.js';
import { edge, popup, row } from '../../shared/kinds.js';
import { type } from '../../shared/type.js';
import { linkStyles } from './links.js';

const MOVE = 'var(--forgo-transition-slow, 250ms ease)';
const styles = css`
  :host { display: block; min-width: 0; }
  :host([hidden]) { display: none; }
  /* inside, where a page's reset (* { margin: 0 }) can't take it away */
  :host(:not(:first-child, [collapsible])) .group { padding-block-start: var(--forgo-nav-group-gap, ${space(16)}); }
  .heading {
    display: flex; align-items: center; gap: ${space(6)}; box-sizing: border-box; width: calc(100% - 2 * ${row.inset}); margin: 0 ${row.inset}; border: 0; background: none; text-align: start;
    padding: ${space(4)} var(--forgo-nav-link-pad, ${space(10)}); padding-inline-start: calc(var(--forgo-nav-link-pad, ${space(10)}) + var(--_in));
    ${type('label')} color: var(--forgo-nav-heading-fg, var(--forgo-fg-muted, light-dark(#66666f, #8a8a94)));
  }
  .heading > span { ${trim()} flex: 1; min-width: 0; overflow-wrap: anywhere; }
  /* one you can press is a row like the links under it */
  button.heading {
    min-height: var(--forgo-nav-link-h, var(--_nav-h, 30px)); cursor: pointer; border-radius: var(--forgo-nav-link-radius, ${row.boxRadius});
    ${type('small')} font-size: var(--forgo-nav-font-size, var(--_nav-text, var(--forgo-font-size-sm, max(0.875rem, 14px)))); line-height: 1.35; font-weight: var(--forgo-weight-medium, 500);
    color: var(--forgo-nav-heading-fg, var(--forgo-fg, light-dark(#18181b, #fafafa)));
  }
  button.heading:hover { background: var(--forgo-nav-link-bg-hover, ${row.bgHighlighted}); color: ${row.fgHighlighted}; }
  button.heading:focus-visible { ${focusInside()} }
  .heading svg { flex: none; width: 14px; height: 14px; opacity: .7; transition: transform ${MOVE}; }
  :host([open]) .heading svg { transform: rotate(180deg); }
  .heading[hidden] { display: none; }
  .items { display: grid; }
  .inner { display: flex; flex-direction: column; gap: var(--forgo-nav-gap, 1px); min-width: 0; }
  :host([collapsible]) .items { grid-template-rows: 0fr; visibility: hidden; transition: grid-template-rows ${MOVE}, visibility 0s linear ${MOVE}; }
  :host([collapsible]) .inner { min-height: 0; overflow: clip; overflow-clip-margin: 4px; }
  :host([collapsible][open]) .items { grid-template-rows: 1fr; visibility: visible; transition: grid-template-rows ${MOVE}, visibility 0s; }

  /* in a row: a button, and a panel below it */
  :host(:state(below)) { flex: none; }
  :host(:state(below)) .group { padding: 0 !important; }
  :host(:state(below)) .heading { width: auto; }
  :host(:state(below)) button.heading { font-weight: 400; color: var(--forgo-nav-link-fg, var(--forgo-fg-2, light-dark(#52525b, #a1a1aa))); }
  :host(:state(below)) button.heading:is(:hover, [aria-expanded="true"]) { color: ${row.fgHighlighted}; background: var(--forgo-nav-link-bg-hover, ${row.bgHighlighted}); }
  :host(:state(below)) button.heading.holds:not(:hover, [aria-expanded="true"]) { background: var(--forgo-nav-link-bg-selected, var(--_nav-chosen, ${row.bgChosen})); color: var(--forgo-nav-link-fg-selected, var(--_nav-chosen-fg, ${row.fgSelected})); box-shadow: var(--_nav-chosen-shadow, ${row.shadowSelected}); }
  :host(:state(below)) .items {
    display: none; visibility: visible; transition: none; min-width: 11rem; box-sizing: border-box; z-index: var(--forgo-z-dropdown, 10000); color: inherit;
    background: var(--forgo-nav-popup-bg, ${popup.bg}); backdrop-filter: ${popup.backdrop}; border: 0 solid ${popup.border}; ${edge(popup)}
    border-radius: ${popup.radius}; box-shadow: ${popupShadow}; padding: ${panelPad(space(4))};
  }
  :host(:state(below)) .items.open { display: block; }
  :host(:state(below)) .inner { overflow: visible; }
`;

export class ForgoNavGroup extends ForgoBase {
  static observedAttributes = ['heading', 'collapsible', 'open'];

  constructor() {
    super();
    this._internals = this.attachInternals();
    this.createShadow([popupStyles, linkStyles, styles]).innerHTML = '<div class="group"><div class="items" part="items" role="group"><div class="inner"><slot></slot></div></div></div>';
    this._items = this.shadowRoot.querySelector('.items');
    this.addEventListener('click', e => { if (this.below && e.target.closest?.('a[href]')) this.toggle(false, true); });
    this.addEventListener('keydown', e => this._onKey(e));
    onFocusLeave(this, () => { if (this.below) this.toggle(false, true); });
  }

  connectedCallback() {
    this.arrange();
    let deep = 0;
    for (let g = this.parentElement?.closest('forgo-nav-group'); g; g = g.parentElement?.closest('forgo-nav-group')) deep++;
    this.shadowRoot.firstElementChild.style.setProperty('--_in', `${deep * 12}px`);
    this._items.style.setProperty('--_nav-in', `${(deep + (this.hasAttribute('collapsible') && !this.below ? 1 : 0)) * 12}px`);
    this._sync();
  }
  disconnectedCallback() { this._panel(false); }
  attributeChangedCallback() { if (this._items && this.isConnected) this._sync(); }

  get open() { return this.hasAttribute('open'); }
  set open(v) { this.toggleAttribute('open', !!v); }

  /** The nav says: look where you are, and whether the current link is yours. */
  arrange() {
    this._holds = !!this.querySelector('a[aria-current]:not([aria-current="false"])');
    const nav = this.parentElement?.closest('forgo-nav, forgo-nav-group'), below = nav?.localName === 'forgo-nav' && nav.getAttribute('orientation') === 'horizontal';
    if (below !== !!this.below) {
      this._panel(false);
      this.below = below;
      setState(this._internals, 'below', below);
      if (below) this.removeAttribute('open'); else this._items.removeAttribute('popover');
    }
    if (this.isConnected) this._sync();
  }

  /* the panel below, shown or not */
  _panel(open) {
    if (!open && !this._floating?.isOpen) return;
    this._floating ||= new FloatingController(this._heading, this._items, { topLayer: true, placement: 'bottom-start', gap: 'var(--forgo-nav-popup-gap, var(--forgo-popup-gap, 4px))', onHide: () => this.toggle(false, true) });
    this._dismiss ||= new DismissController({ isInside: t => this.contains(t), onDismiss: () => this.toggle(false, true) });
    if (open === this._floating.isOpen) return;
    if (open) { this._floating.open(); this._dismiss.enable(); } else { this._floating.close(); this._dismiss.disable(); }
  }

  _onKey(e) {
    if (!this.below || !/^Arrow(Up|Down)$/.test(e.key)) return;
    const links = [...this.querySelectorAll('a[href]')].filter(a => this.open ? a.checkVisibility() : true);
    e.preventDefault();
    if (!this.open) this.toggle(true, true);
    links[Math.max(0, nextIndex(e.key, links.length, links.indexOf(document.activeElement), { orientation: 'vertical' }))]?.focus();
  }

  _sync() {
    const folds = this.hasAttribute('collapsible') || !!this.below, said = this.getAttribute('heading') || '';
    if (!this._heading || (this._heading.localName === 'button') !== folds) {
      const h = document.createElement(folds ? 'button' : 'div');
      h.className = 'heading';
      h.id = 'heading';
      h.setAttribute('part', 'heading');
      h.append(document.createElement('span'));
      if (folds) { h.type = 'button'; h.insertAdjacentHTML('beforeend', renderIcon('chevron-down')); h.addEventListener('click', () => this.toggle(undefined, true)); } // tenet-ok: registry SVG
      this._floating = null;
      if (this._heading) this._heading.replaceWith(h); else this._items.before(h);
      this._heading = h;
      this._items.id = 'items';
      this._items.setAttribute('aria-labelledby', 'heading');
    }
    this._heading.firstChild.textContent = said;
    this._heading.hidden = !said && !folds;
    if (folds) { this._heading.setAttribute('aria-expanded', String(this.open)); this._heading.setAttribute('aria-controls', 'items'); }
    this._heading.classList.toggle('holds', !!this._holds);
    this._items.inert = folds && !this.open;
    if (this.below) this._panel(this.open);
  }

  toggle(force, user = false) {
    const next = force === undefined ? !this.open : !!force;
    if (next === this.open || !(this.hasAttribute('collapsible') || this.below)) return;
    if (!next && focusIsWithin(this._items)) this._heading.focus();
    this.open = next;
    if (user) this.dispatchEvent(new CustomEvent('toggle', { bubbles: true, detail: { open: next } }));
  }
}

customElements.define('forgo-nav-group', ForgoNavGroup);
