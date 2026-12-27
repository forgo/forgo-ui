/**
 * Links of a <forgo-nav> that belong together, under a heading. With `collapsible` the heading
 * opens and closes them; the group with the current page opens by itself. Groups may hold groups.
 *
 * @tag forgo-nav-group
 * @attr {string} heading - Its heading.
 * @attr {boolean} collapsible - The heading opens and closes it.
 * @attr {boolean} open - Open (with collapsible).
 * @method toggle(force?) - Open, close, or flip; fires toggle.
 * @event toggle - The reader opened or closed it (bubbles; detail { open }).
 * @slot - Links and groups.
 * @csspart heading - The heading, or the button it is with collapsible.
 * @csspart items - Around the links.
 */
import { ForgoBase, css } from '../base.js';
import { renderIcon } from '../icon/registry.js';
import { focusIsWithin } from '../../shared/trigger.js';
import { ring } from '../../shared/look.js';
import { space, trim } from '../../shared/shape.js';
import { row } from '../../shared/kinds.js';
import { type } from '../../shared/type.js';
import { linkStyles } from './links.js';

const MOVE = 'var(--forgo-transition-slow, 250ms ease)';
const styles = css`
  :host { display: block; min-width: 0; }
  :host([hidden]) { display: none; }
  :host(:not(:first-child)) { margin-block-start: var(--forgo-nav-group-gap, ${space(16)}); }
  :host([collapsible]:not(:first-child)) { margin-block-start: var(--forgo-nav-gap, 1px); }
  .heading {
    display: flex; align-items: center; gap: ${space(6)}; box-sizing: border-box; width: 100%; margin: 0; border: 0; background: none; text-align: start;
    padding: ${space(4)} var(--forgo-nav-link-pad, ${space(10)}); padding-inline-start: calc(var(--forgo-nav-link-pad, ${space(10)}) + var(--_in));
    ${type('label')} color: var(--forgo-nav-heading-fg, var(--forgo-fg-muted, light-dark(#66666f, #8a8a94)));
  }
  .heading > span { ${trim()} flex: 1; min-width: 0; overflow-wrap: anywhere; }
  /* one you can press is a row like the links under it */
  button.heading {
    min-height: var(--forgo-nav-link-h, var(--_nav-h, 30px)); cursor: pointer; border-radius: var(--forgo-nav-link-radius, ${row.boxRadius});
    ${type('small')} font-size: var(--forgo-nav-font-size, var(--_nav-text, var(--forgo-font-size-sm, 0.875rem))); line-height: 1.35; font-weight: var(--forgo-weight-medium, 500);
    color: var(--forgo-nav-heading-fg, var(--forgo-fg, light-dark(#18181b, #fafafa)));
  }
  button.heading:hover { background: var(--forgo-nav-link-bg-hover, ${row.bgHighlighted}); color: ${row.fgHighlighted}; }
  button.heading:focus-visible { outline: none; box-shadow: var(--forgo-nav-focus-ring, ${ring}); }
  .heading svg { flex: none; width: 14px; height: 14px; opacity: .7; transition: transform ${MOVE}; }
  :host([open]) .heading svg { transform: rotate(180deg); }
  .heading[hidden] { display: none; }
  .items { display: grid; }
  .inner { display: flex; flex-direction: column; gap: var(--forgo-nav-gap, 1px); min-width: 0; }
  :host([collapsible]) .items { grid-template-rows: 0fr; visibility: hidden; transition: grid-template-rows ${MOVE}, visibility 0s linear ${MOVE}; }
  :host([collapsible]) .inner { min-height: 0; overflow: clip; overflow-clip-margin: 4px; }
  :host([collapsible][open]) .items { grid-template-rows: 1fr; visibility: visible; transition: grid-template-rows ${MOVE}, visibility 0s; }
`;

export class ForgoNavGroup extends ForgoBase {
  static observedAttributes = ['heading', 'collapsible', 'open'];

  constructor() {
    super();
    this.createShadow([linkStyles, styles]).innerHTML = '<div class="group"><div class="items" part="items" role="group"><div class="inner"><slot></slot></div></div></div>';
    this._items = this.shadowRoot.querySelector('.items');
  }

  connectedCallback() {
    let deep = 0;
    for (let g = this.parentElement?.closest('forgo-nav-group'); g; g = g.parentElement?.closest('forgo-nav-group')) deep++;
    this.shadowRoot.firstElementChild.style.setProperty('--_in', `${deep * 12}px`);
    this._items.style.setProperty('--_nav-in', `${(deep + (this.hasAttribute('collapsible') ? 1 : 0)) * 12}px`);
    this._sync();
  }
  attributeChangedCallback() { if (this._items && this.isConnected) this._sync(); }

  get open() { return this.hasAttribute('open'); }
  set open(v) { this.toggleAttribute('open', !!v); }

  _sync() {
    const folds = this.hasAttribute('collapsible'), said = this.getAttribute('heading') || '';
    if (!this._heading || (this._heading.localName === 'button') !== folds) {
      const h = document.createElement(folds ? 'button' : 'div');
      h.className = 'heading';
      h.id = 'heading';
      h.setAttribute('part', 'heading');
      h.append(document.createElement('span'));
      if (folds) { h.type = 'button'; h.insertAdjacentHTML('beforeend', renderIcon('chevron-down')); h.addEventListener('click', () => this.toggle(undefined, true)); } // tenet-ok: registry SVG
      if (this._heading) this._heading.replaceWith(h); else this._items.before(h);
      this._heading = h;
      this._items.id = 'items';
      this._items.setAttribute('aria-labelledby', 'heading');
    }
    this._heading.firstChild.textContent = said;
    this._heading.hidden = !said && !folds;
    if (folds) { this._heading.setAttribute('aria-expanded', String(this.open)); this._heading.setAttribute('aria-controls', 'items'); }
    this._items.inert = folds && !this.open;
  }

  toggle(force, user = false) {
    const next = force === undefined ? !this.open : !!force;
    if (next === this.open || !this.hasAttribute('collapsible')) return;
    if (!next && focusIsWithin(this._items)) this._heading.focus();
    this.open = next;
    if (user) this.dispatchEvent(new CustomEvent('toggle', { bubbles: true, detail: { open: next } }));
  }
}

customElements.define('forgo-nav-group', ForgoNavGroup);
