/**
 * Pages of a long list.
 *
 *   <forgo-pagination pages="20" page="3" link="/orders?page={page}"></forgo-pagination>
 *   <forgo-pagination total="240" page-size="25"></forgo-pagination>
 *
 * With `link`, every page is a real link: it can be opened in a new tab, bookmarked and found by
 * search engines. Without it they're buttons, and you listen for `change`.
 *
 * The number of places stays the same from page to page, so "next" doesn't move from under the
 * pointer, and focus stays on what you pressed. Where it's narrow, "3 of 20" takes the place of
 * the numbers.
 *
 * @tag forgo-pagination
 * @attr {number} [page=1] - The page you're on.
 * @attr {number} pages - How many there are.
 * @attr {number} total - Or: how many things there are…
 * @attr {number} [page-size=20] - …and how many go on a page.
 * @attr {string} link - The address of a page, with {page} where its number goes.
 * @attr {number} [siblings=1] - How many pages to show on each side of the current one.
 * @attr {'sm'|'md'|'lg'} [size=md] - Size on the shared control scale.
 * @attr {boolean} disabled - Can't be used, while a page loads say.
 * @prop {number} page - The page you're on.
 * @prop {number} pages - How many there are.
 * @event change - Another page was chosen (bubbles). Read `page`. With `link` too: preventDefault() keeps the browser from following it.
 * @csspart nav - The landmark.
 * @csspart page - Each number.
 * @csspart previous - The arrow back.
 * @csspart next - The arrow on.
 * @csspart where - "3 of 20", where it's narrow.
 */
import { ForgoBase, css, isDisabled, syncLabel } from '../base.js';
import { renderIcon } from '../icon/registry.js';
import { pageWindow } from '../../shared/page-window.js';
import { focusRing, hoverBg } from '../../shared/look.js';
import { button, row } from '../../shared/kinds.js';
import { TEXT_BOX, space } from '../../shared/shape.js';

const H = 'var(--forgo-pagination-h, var(--_size-h, 32px))', FG = 'var(--forgo-fg, light-dark(#18181b, #fafafa))';
const styles = css`
  /* as wide as there's room: what's narrow is measured from it */
  :host { display: block; container-type: inline-size; contain-intrinsic-inline-size: 26rem; width: 100%; min-width: 0; font-size: var(--forgo-pagination-font-size, var(--_size-text, 0.875rem)); }
  :host([hidden]) { display: none; }
  nav { display: flex; align-items: center; justify-content: var(--forgo-pagination-align, center); gap: var(--forgo-pagination-gap, ${space(2)}); }
  .to, .gap { display: grid; place-items: center; box-sizing: border-box; flex: none; min-width: ${H}; height: ${H}; font-variant-numeric: tabular-nums; line-height: 1; }
  .to {
    padding: 0 ${space(6)}; margin: 0; border: 0; border-radius: var(--forgo-pagination-radius, ${button.radius}); background: none; font: inherit; font-variant-numeric: tabular-nums; line-height: 1; text-decoration: none; cursor: pointer;
    color: var(--forgo-pagination-fg, var(--forgo-fg-2, light-dark(#52525b, #a1a1aa))); transition: background-color var(--forgo-transition, 150ms ease), color var(--forgo-transition, 150ms ease);
  }
  .to > span, .gap > span { text-box: ${TEXT_BOX}; }
  .to:hover { background: var(--forgo-pagination-bg-hover, ${hoverBg}); color: ${FG}; }
  .to[aria-current] { background: var(--forgo-pagination-bg-selected, ${row.bgChosen}); color: var(--forgo-pagination-fg-selected, ${row.fgSelected}); box-shadow: ${row.shadowSelected}; font-weight: var(--forgo-weight-medium, 500); }
  .to:focus-visible { ${focusRing()} }
  .to[aria-disabled="true"] { opacity: var(--forgo-disabled-opacity, 0.5); cursor: var(--forgo-disabled-cursor, not-allowed); background: none; }
  .to svg { display: block; width: var(--_size-glyph, 16px); height: var(--_size-glyph, 16px); }
  :host(:dir(rtl)) .arrow svg { scale: -1 1; }
  .gap { color: var(--forgo-fg-muted, light-dark(#66666f, #8a8a94)); }
  .where { display: none; padding-inline: ${space(8)}; color: var(--forgo-fg-2, light-dark(#52525b, #a1a1aa)); font-variant-numeric: tabular-nums; white-space: nowrap; }
  @container (max-width: 24rem) { .number, .gap { display: none; } .where { display: block; } }
`;

export class ForgoPagination extends ForgoBase {
  static observedAttributes = ['page', 'pages', 'total', 'page-size', 'link', 'siblings', 'disabled', 'aria-label'];

  constructor() {
    super();
    this.createShadow(styles).innerHTML = '<nav part="nav"></nav>';
    this._nav = this.shadowRoot.firstElementChild;
    this._made = new Map();                       // what's shown, by name, so an element (and the focus on it) lives on
    this._nav.addEventListener('click', e => this._press(e));
  }

  connectedCallback() { this._sync(); }
  attributeChangedCallback() { if (this.isConnected) this._sync(); }

  _number(name, or) { const n = Math.floor(Number(this.getAttribute(name) ?? NaN)); return Number.isFinite(n) ? n : or; }
  get pages() { return Math.max(1, this.hasAttribute('pages') ? this._number('pages', 1) : Math.ceil(this._number('total', 0) / Math.max(1, this._number('page-size', 20)))); }
  set pages(v) { this.setAttribute('pages', String(v)); }
  get page() { return Math.min(this.pages, Math.max(1, this._number('page', 1))); }
  set page(v) { this.setAttribute('page', String(v)); }

  _address(n) { const link = this.getAttribute('link'); return link?.replaceAll('{page}', String(n)) ?? null; }

  _press(e) {
    const to = e.target.closest('.to');
    if (!to) return;
    if (to.getAttribute('aria-disabled') === 'true') { e.preventDefault(); return; }
    const n = Number(to.dataset.page), linked = to.localName === 'a';
    if (linked && (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey)) return;             // a tab of its own: this one stays
    if (n === this.page) { if (!linked) e.preventDefault(); return; }
    const was = this.page;
    this.page = n;
    if (!this.dispatchEvent(new Event('change', { bubbles: true, cancelable: linked }))) e.preventDefault();
    else if (linked) this.page = was;                                                     // the browser goes there; if it can't, nothing has moved
  }

  _one(name, n, { label, content, className, off }) {
    const href = this._address(n), kind = href == null ? 'button' : 'a';
    let el = this._made.get(name);
    if (!el || el.localName !== kind) { el = document.createElement(kind); el.append(document.createElement('span')); this._made.set(name, el); }
    if (kind === 'a') { if (off) el.removeAttribute('href'); else el.setAttribute('href', href); if (off) { el.setAttribute('role', 'link'); el.tabIndex = 0; } else { el.removeAttribute('role'); el.removeAttribute('tabindex'); } } else el.type = 'button';
    el.className = `to ${className}`;
    el.dataset.page = String(n);
    el.setAttribute('aria-label', label);
    if (off) el.setAttribute('aria-disabled', 'true'); else el.removeAttribute('aria-disabled');
    const inside = el.firstChild;
    if (inside._content !== content) { inside._content = content; if (/^\d+$/.test(content)) inside.textContent = content; else inside.innerHTML = renderIcon(content); } // tenet-ok: registry SVG
    return el;
  }

  _sync() {
    const { page, pages } = this, off = isDisabled(this), focused = this.shadowRoot.activeElement;
    /* not `disabled`: an arrow that comes to its end keeps the focus */
    const back = this._one('back', Math.max(1, page - 1), { label: 'Previous page', content: 'chevron-left', className: 'arrow', off: off || page <= 1 });
    const on = this._one('on', Math.min(pages, page + 1), { label: 'Next page', content: 'chevron-right', className: 'arrow', off: off || page >= pages });
    back.setAttribute('part', 'previous');
    on.setAttribute('part', 'next');
    let gaps = 0;
    const numbers = pageWindow(page, pages, this._number('siblings', 1)).map(n => {
      if (n == null) {
        const g = this._made.get(`gap${++gaps}`) ?? document.createElement('span');
        if (!g.firstChild) { g.className = 'gap'; g.setAttribute('aria-hidden', 'true'); g.append(Object.assign(document.createElement('span'), { textContent: '…' })); this._made.set(`gap${gaps}`, g); }
        return g;
      }
      const el = this._one(`page${n}`, n, { label: `Page ${n}`, content: String(n), className: 'number', off });
      el.setAttribute('part', 'page');
      if (n === page) el.setAttribute('aria-current', 'page'); else el.removeAttribute('aria-current');
      return el;
    });
    const where = this._where ??= Object.assign(document.createElement('span'), { className: 'where' });
    where.setAttribute('part', 'where');
    where.textContent = `${page} of ${pages}`;
    /* moved only when it must be: a moved element loses the focus */
    const want = [back, ...numbers, where, on];
    for (const el of [...this._nav.children]) if (!want.includes(el)) el.remove();
    want.forEach((el, i) => { if (this._nav.children[i] !== el) this._nav.insertBefore(el, this._nav.children[i] ?? null); });
    if (focused && this.shadowRoot.activeElement !== focused) (focused.isConnected ? focused : this._made.get(`page${page}`))?.focus({ preventScroll: true });
    syncLabel(this, null, this._nav, { fallback: 'Pages' });
  }
}

customElements.define('forgo-pagination', ForgoPagination);
