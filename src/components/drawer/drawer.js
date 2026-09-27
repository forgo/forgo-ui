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
 * @tag forgo-drawer
 * @attr {boolean} open - Open (reflects state).
 * @attr {'right'|'left'|'top'|'bottom'} [side=right] - Which edge it slides from.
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

const styles = css`
  :host { display: contents; }
  dialog {
    position: fixed; margin: 0; padding: 0; border: 0; max-width: none; max-height: none;
    box-sizing: border-box;
    display: flex; flex-direction: column;
    background: var(--forgo-drawer-bg, var(--forgo-surface-sunken, #111113));
    color: var(--forgo-drawer-fg, var(--forgo-text, #fafafa));
    box-shadow: var(--forgo-drawer-shadow, var(--forgo-shadow-lg, 0 4px 12px rgba(0, 0, 0, 0.5)));
    transition: transform var(--forgo-drawer-transition, var(--forgo-transition-slow, 250ms ease)), opacity var(--forgo-drawer-transition, var(--forgo-transition-slow, 250ms ease)),
                overlay var(--forgo-drawer-transition, var(--forgo-transition-slow, 250ms ease)) allow-discrete, display var(--forgo-drawer-transition, var(--forgo-transition-slow, 250ms ease)) allow-discrete;
  }
  dialog:not([open]) { display: none; }
  dialog::backdrop { background: var(--forgo-drawer-backdrop, var(--forgo-overlay-bg, rgba(0, 0, 0, 0.6))); }

  :host(:not([side])) dialog, :host([side="right"]) dialog { inset: 0 0 0 auto; width: var(--forgo-drawer-size, min(420px, 90vw)); height: 100%; border-left: 1px solid var(--forgo-drawer-border, var(--forgo-border, #27272a)); }
  :host([side="left"]) dialog { inset: 0 auto 0 0; width: var(--forgo-drawer-size, min(420px, 90vw)); height: 100%; border-right: 1px solid var(--forgo-drawer-border, var(--forgo-border, #27272a)); }
  :host([side="top"]) dialog { inset: 0 0 auto 0; width: 100%; height: var(--forgo-drawer-size, min(420px, 70vh)); border-bottom: 1px solid var(--forgo-drawer-border, var(--forgo-border, #27272a)); }
  :host([side="bottom"]) dialog { inset: auto 0 0 0; width: 100%; height: var(--forgo-drawer-size, min(420px, 70vh)); border-top: 1px solid var(--forgo-drawer-border, var(--forgo-border, #27272a)); }

  /* slide in from the chosen side */
  @starting-style {
    :host(:not([side])) dialog[open], :host([side="right"]) dialog[open] { transform: translateX(100%); }
    :host([side="left"]) dialog[open] { transform: translateX(-100%); }
    :host([side="top"]) dialog[open] { transform: translateY(-100%); }
    :host([side="bottom"]) dialog[open] { transform: translateY(100%); }
  }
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
  .body { flex: 1; overflow: auto; padding: var(--forgo-drawer-pad, var(--forgo-space-4, 16px)); }
  .footer { padding: var(--forgo-space-3, 12px) var(--forgo-space-4, 16px); border-top: 1px solid var(--forgo-drawer-border, var(--forgo-border, #27272a)); }
  .footer.empty { display: none; }
`;

export class ForgoDrawer extends ForgoBase {
  static observedAttributes = ['open', 'label'];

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
  disconnectedCallback() { if (this._dialog.open) this._dialog.close(); this._unlockScroll(); }

  attributeChangedCallback(name) {
    if (name === 'label') { this._syncName(); return; }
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

  _lockScroll() {
    if (this._scrollLocked) return;
    this._scrollLocked = true;
    const html = document.documentElement;
    this._prevOverflow = html.style.overflow;
    html.style.overflow = 'hidden';
  }

  _unlockScroll() {
    if (!this._scrollLocked) return;
    this._scrollLocked = false;
    document.documentElement.style.overflow = this._prevOverflow || '';
  }
}

customElements.define('forgo-drawer', ForgoDrawer);
