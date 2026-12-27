/**
 * The way back up: where this page sits.
 *
 *   <forgo-breadcrumbs>
 *     <a href="/">Home</a>
 *     <a href="/recipes">Recipes</a>
 *     <span>Sourdough</span>
 *   </forgo-breadcrumbs>
 *
 * The links are yours, in the page: they work before any script. The last one is the page you're
 * on (it gets aria-current="page" unless you mark one). Where there isn't room for all of them,
 * the middle ones move into a menu behind "…"; the first and the last stay. Where even that doesn't
 * fit, there's one link: back to the page above.
 *
 * @tag forgo-breadcrumbs
 * @attr {string} separator - Text between them ("/") instead of an arrow.
 * @attr {'sm'|'md'|'lg'} [size=md] - The size of the text.
 * @slot - Your links, then the page itself.
 * @csspart list - The row.
 * @csspart separator - What's between two.
 * @csspart more - The "…" button.
 * @csspart panel - Its menu.
 * @csspart item - An entry of that menu.
 * @cssstate back - No room: only the link to the page above.
 */
import { ForgoBase, css, syncLabel } from '../base.js';
import { renderIcon } from '../icon/registry.js';
import { DismissController } from '../../shared/dismiss-controller.js';
import { FloatingController } from '../../shared/floating-controller.js';
import { MenuPanel, menuPanelStyles } from '../../shared/menu-panel.js';
import { popupStyles } from '../../shared/popup.js';
import { setState } from '../../shared/states.js';
import { focusRing } from '../../shared/look.js';
import { iconButtonStyles } from '../../shared/kinds.js';
import { space, trim } from '../../shared/shape.js';

const FG = 'var(--forgo-fg, light-dark(#18181b, #fafafa))';
const styles = css`
  :host { display: block; min-width: 0; font-size: var(--forgo-breadcrumbs-font-size, var(--_size-text, 0.875rem)); }
  :host { --_gap: ${space(6)}; --_row: var(--forgo-control-h-xs, 22px); }
  :host([size="sm"]) { --_size-text: var(--forgo-font-size-2xs, 0.75rem); --_gap: ${space(3)}; }
  :host([size="lg"]) { --_gap: ${space(9)}; --_row: var(--forgo-control-h-sm, 28px); }
  :host([hidden]) { display: none; }
  ol { display: flex; align-items: center; margin: 0; padding: 0; list-style: none; min-width: 0; min-height: var(--_row); white-space: nowrap; }
  li { display: flex; align-items: center; flex: none; min-width: 0; }
  li:last-child { flex: 0 1 auto; }
  li[hidden] { display: none; }
  .sep { display: inline-flex; flex: none; margin-inline: var(--forgo-breadcrumbs-gap, var(--_gap)); color: var(--forgo-breadcrumbs-separator-fg, var(--forgo-fg-muted, light-dark(#66666f, #8a8a94))); }
  .sep svg { width: 1em; height: 1em; }
  :host(:dir(rtl)) .sep svg { scale: -1 1; }
  li:last-child .sep { display: none; }
  /* in your page, any rule of yours for links would beat these: hence the !important ones */
  ::slotted(*) { display: block; line-height: 1.5; border-radius: 2px; }
  ::slotted(a) { color: var(--forgo-breadcrumbs-fg, var(--forgo-fg-2, light-dark(#52525b, #a1a1aa))) !important; text-decoration: none !important; }
  ::slotted(a:hover) { color: var(--forgo-breadcrumbs-fg-hover, ${FG}) !important; text-decoration: underline !important; text-underline-offset: 0.2em; }
  ::slotted(a:focus-visible) { ${focusRing({ important: true })} }
  ::slotted([aria-current="page"]) { color: var(--forgo-breadcrumbs-fg-current, ${FG}) !important; font-weight: var(--forgo-weight-medium, 500); }
  /* only the way back */
  .up { display: none; flex: none; margin-inline-end: ${space(3)}; color: var(--forgo-breadcrumbs-separator-fg, var(--forgo-fg-muted, light-dark(#66666f, #8a8a94))); }
  .up svg { width: 1em; height: 1em; }
  :host(:dir(rtl)) .up svg { scale: -1 1; }
  :host(:state(back)) :is(li:not(.above), .sep) { display: none; }
  :host(:state(back)) .up { display: inline-flex; }
  :host(:state(back)) .above { flex: 0 1 auto; }
  :host(:state(back)) .above slot { display: block; min-width: 0; overflow: clip; text-overflow: ellipsis; overflow-clip-margin: 4px; }
  :host(:state(back)) .above ::slotted(*) { overflow: hidden; text-overflow: ellipsis; }
  .last slot { display: block; min-width: 0; overflow: clip; text-overflow: ellipsis; overflow-clip-margin: 4px; }
  .last ::slotted(*) { overflow: hidden; text-overflow: ellipsis; }
  ${iconButtonStyles('.more', { size: 'var(--_row)' })}
  .more { font-size: 1.1em; line-height: 1; letter-spacing: 0; }
`;

export class ForgoBreadcrumbs extends ForgoBase {
  static observedAttributes = ['separator', 'size', 'aria-label'];

  constructor() {
    super();
    /* each of yours gets a place of its own in the list */
    const root = this.createShadow([popupStyles, menuPanelStyles, styles], { slotAssignment: 'manual' });
    root.innerHTML = '<nav><ol part="list"></ol></nav><div class="panel" part="panel" role="menu"></div>';
    this._internals = this.attachInternals();
    this._nav = root.firstElementChild;
    this._list = root.querySelector('ol');
    this._panel = root.querySelector('.panel');
    this._panel.setAttribute('aria-label', 'Pages in between');
    this._moreItem = document.createElement('li');
    this._moreItem.innerHTML = '<button class="more" part="more" type="button" aria-haspopup="menu" aria-expanded="false" aria-label="Show the pages in between"></button>';
    this._more = this._moreItem.firstChild;
    this._more.innerHTML = renderIcon('dots-vertical'); // tenet-ok: registry SVG
    this._more.firstElementChild?.style.setProperty('rotate', '90deg');
    this._floating = new FloatingController(this._more, this._panel, { topLayer: true, placement: 'bottom-start', gap: 'var(--forgo-menu-popup-gap, var(--forgo-popup-gap, 4px))', onHide: () => this._close() });
    this._dismiss = new DismissController({ isInside: t => t === this || root.contains(t), onDismiss: () => this._close(), escape: false });
    this._menu = new MenuPanel(this._panel, { onActivate: link => { this._close(); link.click(); }, onClose: () => { this._close(); this._more.focus(); } });
    this._more.addEventListener('click', () => (this._floating.isOpen ? this._close() : this._open()));
    this._watch = new MutationObserver(() => this._build());
    this._size = new ResizeObserver(() => this._fit());
  }

  connectedCallback() { this._watch.observe(this, { childList: true, characterData: true, subtree: true }); this._size.observe(this); this._build(); }
  disconnectedCallback() { this._watch.disconnect(); this._size.disconnect(); this._close(); }
  attributeChangedCallback() { if (this.isConnected) this._build(); }

  _separator() {
    const s = document.createElement('span'), text = this.getAttribute('separator');
    s.className = 'sep';
    s.setAttribute('part', 'separator');
    s.setAttribute('aria-hidden', 'true');
    if (text) s.textContent = text; else s.innerHTML = renderIcon('chevron-right'); // tenet-ok: registry SVG
    return s;
  }

  _build() {
    const all = [...this.children], last = all.at(-1);
    if (last && !all.some(c => c.hasAttribute('aria-current'))) { this._marked = last; last.setAttribute('aria-current', 'page'); }
    if (this._marked && this._marked !== last) { this._marked.removeAttribute('aria-current'); this._marked = null; if (last && !all.some(c => c.hasAttribute('aria-current'))) { this._marked = last; last.setAttribute('aria-current', 'page'); } }
    this._items = all.map(child => {
      const li = document.createElement('li'), slot = document.createElement('slot');
      if (child === last) li.className = 'last';
      if (child === all.at(-2)) {
        const up = document.createElement('span');
        li.className = 'above';
        up.className = 'up';
        up.setAttribute('aria-hidden', 'true');
        up.innerHTML = renderIcon('chevron-left'); // tenet-ok: registry SVG
        li.append(up);
      }
      li.append(slot, this._separator());
      return [li, slot, child];
    });
    this._moreItem.querySelector('.sep')?.remove();
    this._moreItem.append(this._separator());
    const lis = this._items.map(([li]) => li);
    this._list.replaceChildren(...lis.slice(0, 1), this._moreItem, ...lis.slice(1));
    for (const [, slot, child] of this._items) slot.assign(child);
    syncLabel(this, null, this._nav, { fallback: 'Breadcrumbs' });
    this._fit();
  }

  /* the middle ones leave from the front until the rest fit */
  _fit() {
    if (!this._items || !this.clientWidth) return;
    const middle = this._items.slice(1, -1), inside = this.shadowRoot.activeElement === this._more;
    for (const [li] of middle) li.hidden = false;
    this._moreItem.hidden = true;
    setState(this._internals, 'back', false);
    const over = () => this._list.scrollWidth > this._list.clientWidth + 1 || this._cut();
    let n = 0;
    while (n < middle.length && over()) { middle[n++][0].hidden = true; this._moreItem.hidden = false; }
    const last = this._items.at(-1)?.[2], em = parseFloat(getComputedStyle(this).fontSize);
    if (n === middle.length && this._items.length > 1 && over() && last.clientWidth < 5 * em) {      // a name of four letters and "…" tells nobody anything
      for (const [li] of middle) li.hidden = false;
      this._moreItem.hidden = true;
      setState(this._internals, 'back', true);
      n = 0;
    }
    this._away = middle.slice(0, n).map(([, , child]) => child);
    if (!n) { this._close(); if (inside) this._items[0]?.[2].focus?.(); }
  }
  /* is the page's own name being cut while there's still something to put away? */
  _cut() { const last = this._items.at(-1)?.[2]; return !!last && last.scrollWidth > last.clientWidth + 1; }

  _open() {
    this._menu.build(this._away);
    this._floating.open();
    this._dismiss.enable();
    this._more.setAttribute('aria-expanded', 'true');
    this._menu.start();
  }
  _close() {
    if (!this._floating.isOpen) return;
    this._menu.stop();
    this._floating.close();
    this._dismiss.disable();
    this._more.setAttribute('aria-expanded', 'false');
  }
}

customElements.define('forgo-breadcrumbs', ForgoBreadcrumbs);
