/**
 * A modal side sheet built on the native <dialog>.
 *
 *   <forgo-drawer id="settings" side="right" label="Settings">
 *     <span slot="header">Settings</span>
 *     …content…
 *     <div slot="footer"><forgo-button>Save</forgo-button></div>
 *   </forgo-drawer>
 *   document.getElementById('settings').show();
 *
 * A real modal (showModal): top layer, the rest of the page inert, named by the
 * header (or label). Focus moves to the first focusable (or the close button),
 * Tab stays inside, and on close focus returns to the element that opened it.
 * Page scroll is locked while open.
 *
 * Inside a <forgo-layout> it can be confined to part of the app: `within="body"`
 * keeps it between the layout's header and footer, `within="main"` over the
 * main column (the rest stays visible, undimmed but inert; clicking it closes
 * the drawer). A side drawer also takes the layout's column width for that
 * side, when there is one. Both read the layout's published CSS variables —
 * no import — so a drawer outside the layout's DOM points at it with
 * `layout="<id>"`, and with no layout at all `within` is simply the viewport.
 *
 * @tag forgo-drawer
 * @attr {boolean} open - Open (reflects state).
 * @attr {'right'|'left'|'top'|'bottom'} [side=right] - Which edge it slides from.
 * @attr {'body'|'main'} within - Confine it to a forgo-layout region (default: the whole viewport).
 * @attr {string} layout - Id of the forgo-layout to confine it to when it isn't inside one.
 * @attr {string} label - Accessible name when there's no header.
 * @attr {boolean} persistent - Backdrop clicks and Escape don't close it.
 * @attr {boolean} no-close-button - Hide the × button.
 * @prop {string} returnValue - Set by close(returnValue).
 * @method show() - Open (also close(returnValue?), toggle()).
 * @event open - Opened.
 * @event close - Closed (detail { returnValue }).
 * @event cancel - Escape / backdrop / × (cancelable — preventDefault keeps it open).
 * @slot - The body.
 * @slot header - The title row (also names the dialog).
 * @slot footer - Actions at the bottom.
 * @csspart panel - The sheet.
 * @csspart header - The header row.
 * @csspart title - The title.
 * @csspart close - The × button.
 * @csspart body - The scrolling body.
 * @csspart footer - The footer row.
 */
import { ForgoBase, css } from '../base.js';
import { renderIcon } from '../icon/registry.js';
import { tabbables, wrapTab, deepActive } from '../../shared/tabbables.js';
import { slotHasText } from '../../shared/slots.js';

const LAYOUT_VARS = ['body', 'main'].flatMap(r => ['top', 'right', 'bottom', 'left'].map(e => `--forgo-layout-${r}-${e}`))
  .concat('--forgo-layout-left-size', '--forgo-layout-right-size');

const styles = css`
  :host { display: contents; }
  /* the region it lives in: the viewport, or a forgo-layout region (see within) */
  dialog { --_t: 0px; --_r: 0px; --_b: 0px; --_l: 0px; }
  :host([within="body"]) dialog {
    --_t: var(--forgo-layout-body-top, 0px); --_r: var(--forgo-layout-body-right, 0px);
    --_b: var(--forgo-layout-body-bottom, 0px); --_l: var(--forgo-layout-body-left, 0px);
  }
  :host([within="main"]) dialog {
    --_t: var(--forgo-layout-main-top, 0px); --_r: var(--forgo-layout-main-right, 0px);
    --_b: var(--forgo-layout-main-bottom, 0px); --_l: var(--forgo-layout-main-left, 0px);
  }
  dialog {
    position: fixed; margin: 0; padding: 0; border: 0; max-width: none; max-height: none;
    box-sizing: border-box;
    /* only the body scrolls — never the sheet itself */
    display: flex; flex-direction: column; overflow: hidden;
    background: var(--forgo-drawer-bg, var(--forgo-surface-sunken, #111113));
    color: var(--forgo-drawer-fg, var(--forgo-text, #fafafa));
    box-shadow: var(--forgo-drawer-shadow, var(--forgo-shadow-lg, 0 4px 12px rgba(0, 0, 0, 0.5)));
    transition: transform var(--forgo-drawer-transition, var(--forgo-transition-slow, 250ms ease)), opacity var(--forgo-drawer-transition, var(--forgo-transition-slow, 250ms ease)),
                overlay var(--forgo-drawer-transition, var(--forgo-transition-slow, 250ms ease)) allow-discrete, display var(--forgo-drawer-transition, var(--forgo-transition-slow, 250ms ease)) allow-discrete;
  }
  dialog:not([open]) { display: none; }
  /* the dimming covers the region only; the transparent border still catches clicks outside it */
  dialog::backdrop {
    box-sizing: border-box; inset: 0; border-style: solid; border-color: transparent;
    border-width: var(--_t) var(--_r) var(--_b) var(--_l); background-clip: padding-box;
    background-color: var(--forgo-drawer-backdrop, var(--forgo-overlay-bg, rgba(0, 0, 0, 0.6)));
  }

  /* size: --forgo-drawer-size, else the layout's column for that side, else a default — never beyond the region */
  :host(:not([side])) dialog, :host([side="right"]) dialog {
    inset: var(--_t) var(--_r) var(--_b) auto; height: auto;
    width: var(--forgo-drawer-size, var(--forgo-layout-right-size, min(420px, 90vw)));
    max-width: calc(100vw - var(--_l) - var(--_r));
    border-left: 1px solid var(--forgo-drawer-border, var(--forgo-border, #27272a));
  }
  :host([side="left"]) dialog {
    inset: var(--_t) auto var(--_b) var(--_l); height: auto;
    width: var(--forgo-drawer-size, var(--forgo-layout-left-size, min(420px, 90vw)));
    max-width: calc(100vw - var(--_l) - var(--_r));
    border-right: 1px solid var(--forgo-drawer-border, var(--forgo-border, #27272a));
  }
  :host([side="top"]) dialog {
    inset: var(--_t) var(--_r) auto var(--_l); width: auto;
    height: var(--forgo-drawer-size, min(420px, 70dvh));
    max-height: calc(100dvh - var(--_t) - var(--_b));
    border-bottom: 1px solid var(--forgo-drawer-border, var(--forgo-border, #27272a));
  }
  :host([side="bottom"]) dialog {
    inset: auto var(--_r) var(--_b) var(--_l); width: auto;
    height: var(--forgo-drawer-size, min(420px, 70dvh));
    max-height: calc(100dvh - var(--_t) - var(--_b));
    border-top: 1px solid var(--forgo-drawer-border, var(--forgo-border, #27272a));
  }

  /* slide in from the chosen side, and back out */
  @starting-style {
    :host(:not([side])) dialog[open], :host([side="right"]) dialog[open] { transform: translateX(100%); }
    :host([side="left"]) dialog[open] { transform: translateX(-100%); }
    :host([side="top"]) dialog[open] { transform: translateY(-100%); }
    :host([side="bottom"]) dialog[open] { transform: translateY(100%); }
  }
  :host(:not([side])) dialog:not([open]), :host([side="right"]) dialog:not([open]) { transform: translateX(100%); }
  :host([side="left"]) dialog:not([open]) { transform: translateX(-100%); }
  :host([side="top"]) dialog:not([open]) { transform: translateY(-100%); }
  :host([side="bottom"]) dialog:not([open]) { transform: translateY(100%); }
  /* inside a region, slide from its edge rather than the screen's */
  :host([within]) dialog { clip-path: inset(0); }
  @media (prefers-reduced-motion: reduce) { dialog { transition: none; } }

  .header {
    display: flex; align-items: center; gap: var(--forgo-space-2, 8px);
    padding: var(--forgo-space-3, 12px) var(--forgo-space-4, 16px);
    border-bottom: 1px solid var(--forgo-drawer-border, var(--forgo-border, #27272a));
  }
  .header.empty { justify-content: flex-end; }
  .title { flex: 1; margin: 0; font-size: var(--forgo-text-base, 0.875rem); font-weight: 600; }
  .header.empty .title { display: none; }
  .close {
    display: inline-flex; align-items: center; justify-content: center;
    width: 28px; height: 28px; padding: 0; border: 0; border-radius: var(--forgo-radius-control, 4px);
    background: transparent; color: var(--forgo-text-2, #a1a1aa); cursor: pointer;
  }
  .close:hover { background: var(--forgo-surface-2, #232329); color: var(--forgo-text, #fafafa); }
  .close:focus-visible { outline: none; box-shadow: var(--forgo-ring, 0 0 0 1px #09090b, 0 0 0 3px #6d9cff); }
  .close svg { width: 16px; height: 16px; }
  :host([no-close-button]) .close { display: none; }
  .body { flex: 1; min-height: 0; overflow: auto; overscroll-behavior: contain; padding: var(--forgo-drawer-pad, var(--forgo-space-4, 16px)); }
  .footer { padding: var(--forgo-space-3, 12px) var(--forgo-space-4, 16px); border-top: 1px solid var(--forgo-drawer-border, var(--forgo-border, #27272a)); }
  .footer.empty { display: none; }
`;

export class ForgoDrawer extends ForgoBase {
  static observedAttributes = ['open', 'label', 'layout'];

  constructor() {
    super();
    const root = this.createShadow(styles);
    root.innerHTML =
      '<dialog part="panel" aria-labelledby="title">' +
        '<div class="header" part="header">' +
          '<h2 class="title" id="title" part="title"><slot name="header"></slot></h2>' +
          '<button class="close" part="close" type="button" aria-label="Close"></button>' +
        '</div>' +
        '<div class="body" part="body"><slot></slot></div>' +
        '<div class="footer" part="footer"><slot name="footer"></slot></div>' +
      '</dialog>';
    this._dialog = root.querySelector('dialog');
    this._title = root.querySelector('.title');
    this._closeBtn = root.querySelector('.close');
    this._closeBtn.innerHTML = renderIcon('x') || '×'; // tenet-ok: registry SVG / literal
    this.returnValue = '';

    const [headerSlot, , footerSlot] = root.querySelectorAll('slot');
    headerSlot.addEventListener('slotchange', () => this._syncName());
    footerSlot.addEventListener('slotchange', () => {
      root.querySelector('.footer').classList.toggle('empty', !footerSlot.assignedNodes().length);
    });
    root.querySelector('.footer').classList.add('empty');

    this._closeBtn.addEventListener('click', () => this._requestClose());
    /* Escape → the dialog's cancel event; route it through our cancel/persistent logic */
    this._dialog.addEventListener('cancel', e => {
      e.preventDefault();
      if (!this.hasAttribute('persistent')) this._requestClose();
    });
    /* backdrop click: the click lands on the <dialog> itself, outside its box */
    this._dialog.addEventListener('click', e => {
      if (e.target !== this._dialog) return;
      const r = this._dialog.getBoundingClientRect();
      const inside = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
      if (!inside && !this.hasAttribute('persistent')) this._requestClose();
    });
    this._dialog.addEventListener('keydown', e => wrapTab(e, this._dialog));
    this._dialog.addEventListener('close', () => this._afterClose());
  }

  connectedCallback() { this._syncName(); if (this.hasAttribute('open')) this.show(); }
  disconnectedCallback() { if (this._dialog.open) this._dialog.close(); this._unlockScroll(); this._followLayout(false); }

  attributeChangedCallback(name) {
    if (name === 'label') { this._syncName(); return; }
    if (name === 'layout') { if (this._dialog.open) this._followLayout(true); return; }
    if (!this.isConnected) return;
    const want = this.hasAttribute('open');
    if (want && !this._dialog.open) this.show();
    else if (!want && this._dialog.open) this.close();
  }

  get open() { return this._dialog.open; }

  show() {
    if (this._dialog.open) return;
    this._opener = deepActive();
    this.returnValue = '';
    this._followLayout(true);
    this._dialog.showModal();
    this._lockScroll();
    if (!this.hasAttribute('open')) this.setAttribute('open', '');
    /* focus: first focusable in the content, else the close button */
    const first = tabbables(this._dialog).find(el => el !== this._closeBtn) || this._closeBtn;
    first.focus();
    this.dispatchEvent(new Event('open', { bubbles: true }));
  }

  close(returnValue) {
    if (!this._dialog.open) return;
    if (returnValue !== undefined) this.returnValue = String(returnValue);
    this._dialog.close();
  }

  toggle() { this._dialog.open ? this.close() : this.show(); }

  /* Escape / backdrop / close button: cancelable, and blocked by `persistent` for Escape+backdrop. */
  _requestClose() {
    const ev = new Event('cancel', { bubbles: true, cancelable: true });
    if (!this.dispatchEvent(ev)) return;
    this.close();
  }

  _afterClose() {
    this._unlockScroll();
    this._followLayout(false);
    if (this.hasAttribute('open')) this.removeAttribute('open');
    /* return focus to the opener (the native dialog does this too, but not
       reliably across shadow roots) */
    if (this._opener?.isConnected && this._opener.focus) this._opener.focus();
    this._opener = null;
    this.dispatchEvent(new CustomEvent('close', { bubbles: true, detail: { returnValue: this.returnValue } }));
  }

  _syncName() {
    const slot = this._title.querySelector('slot');
    const hasHeader = slotHasText(slot);
    this.shadowRoot.querySelector('.header').classList.toggle('empty', !hasHeader);
    if (hasHeader) {
      this._dialog.setAttribute('aria-labelledby', 'title');
      this._dialog.removeAttribute('aria-label');
    } else {
      this._dialog.removeAttribute('aria-labelledby');
      this._dialog.setAttribute('aria-label', this.getAttribute('label') || 'Dialog');
    }
  }

  /* layout="id": a drawer outside the layout's DOM copies its published
     variables while open (inside it, they're simply inherited) */
  _followLayout(on) {
    this._layoutRO?.disconnect();
    this._layoutRO = null;
    if (this._onLayoutChange) window.removeEventListener('resize', this._onLayoutChange);
    const id = this.getAttribute('layout');
    const layout = on && id ? document.getElementById(id) : null;
    if (!layout) { this._dialog.removeAttribute('style'); return; }
    this._onLayoutChange = () => requestAnimationFrame(() => {
      const cs = getComputedStyle(layout);
      for (const name of LAYOUT_VARS) {
        const v = cs.getPropertyValue(name).trim();
        if (v) this._dialog.style.setProperty(name, v); else this._dialog.style.removeProperty(name);
      }
    });
    this._onLayoutChange();
    this._layoutRO = new ResizeObserver(this._onLayoutChange);
    this._layoutRO.observe(layout);
    window.addEventListener('resize', this._onLayoutChange);
  }

  /* lock the page's scroll; keep its scrollbar's room so nothing shifts sideways */
  _lockScroll() {
    if (this._scrollLocked) return;
    this._scrollLocked = true;
    const html = document.documentElement;
    this._prevOverflow = html.style.overflow;
    this._prevGutter = html.style.scrollbarGutter;
    if (html.scrollHeight > html.clientHeight) html.style.scrollbarGutter = 'stable';
    html.style.overflow = 'hidden';
  }

  _unlockScroll() {
    if (!this._scrollLocked) return;
    this._scrollLocked = false;
    const html = document.documentElement;
    html.style.overflow = this._prevOverflow || '';
    html.style.scrollbarGutter = this._prevGutter || '';
    if (!html.getAttribute('style')) html.removeAttribute('style');
  }
}

customElements.define('forgo-drawer', ForgoDrawer);
