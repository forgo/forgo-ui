/**
 * Links to pages, or to the parts of this one.
 *
 *   <forgo-nav aria-label="Docs" follow="page">
 *     <a href="/start">Getting started</a>
 *     <forgo-nav-group heading="Form">
 *       <a href="/button">Button</a>
 *       <a href="/input">Input</a>
 *     </forgo-nav-group>
 *   </forgo-nav>
 *
 *   <forgo-nav aria-label="On this page" follow="section" variant="ghost">
 *     <a href="#install">Install</a> <a href="#use">Use it</a>
 *   </forgo-nav>
 *
 * The links are yours, in the page: they work before any script, your router and the
 * browser's own menu see ordinary links, and search engines follow them.
 *
 * The current link is the one with aria-current. Either you write it (your server knows which
 * page it's sending), or `follow` keeps it right for you:
 *   follow="page"      compares each link with the address bar. For links to other pages
 *   follow="section"   watches the scrolling. For links to parts of this page (#install)
 *
 * With orientation="horizontal", a group is a button that opens its links below it. When the
 * nav fills a list that scrolls, the current link is brought into view.
 *
 * @tag forgo-nav
 * @attr {'page'|'section'} follow - Keeps the current link right by itself. page: the one that leads to the address you're at. section: the one to the part being read. With none, it's the one you gave aria-current.
 * @attr {'soft'|'ghost'} [variant=soft] - How the current one shows: a filled row, or only its text.
 * @attr {'vertical'|'horizontal'} [orientation=vertical] - A column, or a row with groups that open below it.
 * @attr {'sm'|'md'|'lg'} [size=md] - The height and text of its rows.
 * @prop {HTMLAnchorElement|null} currentLink - The current one.
 * @event current-change - The current link changed (detail { link }).
 * @slot - Your links and <forgo-nav-group>s.
 * @csspart nav - The navigation landmark.
 */
import { ForgoBase, css, syncLabel } from '../base.js';
import { revealIn } from '../../shared/scroll.js';
import { scrollerOf, watchReading } from '../../shared/reading.js';
import { text } from '../../shared/look.js';
import { space } from '../../shared/shape.js';
import { linkStyles } from './links.js';

const styles = css`
  :host { display: block; min-width: 0; }
  :host([hidden]) { display: none; }
  :host([size="sm"]) { --_nav-h: 26px; --_nav-text: var(--forgo-font-size-xs, max(0.8125rem, 13px)); }
  :host([size="lg"]) { --_nav-h: 36px; --_nav-text: var(--forgo-font-size-base, max(1rem, 16px)); }
  :host([variant="ghost"]) { --_nav-hover: transparent; --_nav-hover-fg: var(--forgo-fg, light-dark(#18181b, #fafafa)); --_nav-chosen: transparent; --_nav-chosen-shadow: none; --_nav-chosen-fg: ${text('accent')}; }
  nav { display: flex; flex-direction: column; gap: var(--forgo-nav-gap, 1px); }
  :host([orientation="horizontal"]) nav { flex-direction: row; flex-wrap: wrap; align-items: center; gap: var(--forgo-nav-gap, ${space(4)}); }
`;

/* /docs, /docs/ and /docs/index.html are one page */
const page = url => { const u = new URL(url, document.baseURI); return u.origin + u.pathname.replace(/index\.html$/, '').replace(/\/$/, '') + u.search; };

export class ForgoNav extends ForgoBase {
  static observedAttributes = ['follow', 'orientation', 'aria-label'];

  constructor() {
    super();
    this.createShadow([linkStyles, styles]).innerHTML = '<nav part="nav"><slot></slot></nav>';
    this._nav = this.shadowRoot.firstElementChild;
    this._watch = new MutationObserver(all => { if (all.some(m => m.type === 'childList' || m.attributeName === 'href')) this._sync(); else this._moved(); });
    this.addEventListener('click', e => {
      const link = e.target.closest?.('a[href]');
      if (link && this._reading && this._section(link)) this._reading.hold(this._section(link));
    });
  }

  connectedCallback() {
    this._off = new AbortController();
    const on = { signal: this._off.signal }, again = () => { if (this.getAttribute('follow') === 'page') this._sync(); };
    addEventListener('popstate', again, on);
    addEventListener('hashchange', again, on);
    globalThis.navigation?.addEventListener('currententrychange', again, on);         // an app's own pushState
    this._watch.observe(this, { childList: true, subtree: true, attributes: true, attributeFilter: ['href', 'aria-current'] });
    this._label();
    this._sync();
  }

  disconnectedCallback() { this._off.abort(); this._watch.disconnect(); this._reading?.stop(); this._reading = null; }
  attributeChangedCallback(name) { if (this.isConnected) { if (name === 'aria-label') this._label(); else this._sync(); } }

  get links() { return [...this.querySelectorAll('a[href]')]; }
  get currentLink() { return this.links.find(a => a.hasAttribute('aria-current') && a.getAttribute('aria-current') !== 'false') || null; }

  _label() { syncLabel(this, null, this._nav); }

  _sync() {
    if (!this.isConnected) return;
    const follow = this.getAttribute('follow'), spy = follow === 'section';
    for (const g of this.querySelectorAll('forgo-nav-group')) g.arrange?.();
    if (!spy) { this._reading?.stop(); this._reading = null; }
    if (spy) {
      this._reading ||= watchReading(() => this.links.map(a => this._section(a)).filter(Boolean), section => this._mark(this.links.find(a => this._section(a) === section), 'location'));
      this._reading.update();
    } else if (follow === 'page') {
      this._mark(this._linkTo(location.href), 'page');
    }
    this._moved();
  }

  /* the same page and the same part of it, else the page itself */
  _linkTo(url) {
    const here = page(url), { hash } = new URL(url, document.baseURI), same = this.links.filter(a => page(a.href) === here);
    return same.find(a => a.hash === hash) || same.find(a => !a.hash) || null;
  }

  _section(link) {
    const id = decodeURIComponent(link.hash.slice(1));
    return id && page(link.href) === page(location.href) ? this.getRootNode().getElementById?.(id) || document.getElementById(id) : null;
  }

  _mark(link, how) {
    for (const a of this.links) if (a !== link && a.hasAttribute('aria-current')) a.removeAttribute('aria-current');
    if (link && link.getAttribute('aria-current') !== how) link.setAttribute('aria-current', how);
  }

  /* a new current one: its groups open, it's in view, and you hear of it */
  _moved() {
    const link = this.currentLink;
    if (link === this._last) return;
    const first = this._last === undefined;
    this._last = link;
    for (const g of this.querySelectorAll('forgo-nav-group')) {
      g.arrange?.();
      if (link && g.contains(link) && g.hasAttribute('collapsible') && !g.below) g.setAttribute('open', '');
    }
    const scroller = link && scrollerOf(this);
    /* only a list of its own: one that stands among other things mustn't move them */
    if (link && scroller !== document.scrollingElement) requestAnimationFrame(() => { if (link.isConnected && this.offsetHeight > scroller.scrollHeight * 0.6) revealIn(scroller, link, { pad: 24 }); });
    if (!first) this.dispatchEvent(new CustomEvent('current-change', { detail: { link } }));
  }
}

customElements.define('forgo-nav', ForgoNav);
