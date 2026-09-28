/**
 * A side sheet built on the native <dialog>.
 *
 *   <forgo-drawer id="settings" side="right" label="Settings">
 *     <span slot="header">Settings</span>
 *     …content…
 *     <div slot="footer"><forgo-button>Save</forgo-button></div>
 *   </forgo-drawer>
 *   document.getElementById('settings').show();
 *
 * Modal by default (showModal): top layer, the rest of the page inert, named
 * by the header (or label). Focus moves to the first focusable (or the close
 * button), Tab stays inside, and on close focus returns to the opener. Page
 * scroll is locked while open. `modal="false"` makes it a non-modal dialog:
 * the page stays usable, Tab may leave, it layers by --forgo-drawer-z.
 *
 * Where it lives — the region it covers, docks in and slides within:
 * - by default, the viewport;
 * - `within`: the box it is rendered inside — its nearest clipping / scrolling
 *   ancestor (through slots and shadow roots), e.g. the main column of an app
 *   shell when the drawer is part of that column's content;
 * - `within="<id>"`: that element's visible box;
 * - or any region you compute: --forgo-drawer-inset-top / -right / -bottom / -left.
 * It measures the region itself while open, so it needs to know nothing about
 * what owns it. Outside the sheet, the region is dimmed (modal); the rest of
 * the page is not, but is still inert, and clicking anywhere outside the sheet
 * closes it (unless persistent).
 *
 * It slides in from `side` (or `slide-from`), clipped to its region — so in a
 * region next to other content it appears from under that content's edge.
 *
 * @tag forgo-drawer
 * @attr {boolean} open - Open (reflects state).
 * @attr {'right'|'left'|'top'|'bottom'} [side=right] - The edge it docks to.
 * @attr {'right'|'left'|'top'|'bottom'|'none'} slide-from - Direction it slides in from (default: its side; none = fade).
 * @attr {string} within - Confine it to a region: empty = the box it's rendered in, or an element id.
 * @attr {'true'|'false'} [modal=true] - "false": a non-modal dialog (page stays usable, no backdrop).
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
 * @csspart frame - The region it covers (transparent; clips the slide).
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
import { insetsOf, regionOf, visibleRect } from '../../shared/insets.js';
import { scrollParents } from '../../shared/positioning.js';
import { frameThrottle } from '../../shared/frame.js';

const D = 'var(--forgo-drawer-transition, var(--forgo-transition-slow, 250ms ease))';
const styles = css`
  :host { display: contents; }
  /* the frame is the region (viewport, a measured element, or the inset
     variables); it is transparent — the sheet docks in it. Modal: a click on
     it (or the backdrop) is a click outside the sheet. Non-modal: clicks pass
     through to the page. */
  dialog {
    --_t: var(--forgo-drawer-inset-top, 0px); --_r: var(--forgo-drawer-inset-right, 0px);
    --_b: var(--forgo-drawer-inset-bottom, 0px); --_l: var(--forgo-drawer-inset-left, 0px);
    position: fixed; inset: var(--_t) var(--_r) var(--_b) var(--_l);
    width: auto; height: auto; max-width: none; max-height: none;
    margin: 0; padding: 0; border: 0; box-sizing: border-box;
    background: transparent; color: var(--forgo-drawer-fg, var(--forgo-text, #fafafa));
    overflow: clip;
    transition: display ${D} allow-discrete, overlay ${D} allow-discrete;
  }
  dialog:not([open]) { display: none; }
  dialog[open] { display: block; }
  /* non-modal: not in the top layer — it layers like any fixed element */
  :host([modal="false"]) dialog { z-index: var(--forgo-drawer-z, var(--forgo-z-overlay, 9999)); pointer-events: none; }
  /* modal: dim the region only; the transparent border still catches clicks outside it */
  dialog::backdrop {
    box-sizing: border-box; inset: 0; border-style: solid; border-color: transparent;
    border-width: var(--_t) var(--_r) var(--_b) var(--_l); background-clip: padding-box;
    background-color: var(--forgo-drawer-backdrop, var(--forgo-overlay-bg, rgba(0, 0, 0, 0.6)));
  }

  .sheet {
    position: absolute; box-sizing: border-box; pointer-events: auto;
    /* only the body scrolls — never the sheet itself */
    display: flex; flex-direction: column; overflow: hidden;
    background: var(--forgo-drawer-bg, var(--forgo-surface-sunken, #111113));
    box-shadow: var(--forgo-drawer-shadow, var(--forgo-shadow-lg, 0 4px 12px rgba(0, 0, 0, 0.5)));
    --_off: translateX(100%);
    transition: transform ${D}, opacity ${D};
  }
  /* docked to its side; sized by --forgo-drawer-size, never beyond the region */
  :host(:not([side])) .sheet, :host([side="right"]) .sheet {
    top: 0; bottom: 0; right: 0; width: var(--forgo-drawer-size, min(420px, 90%)); max-width: 100%;
    border-left: 1px solid var(--forgo-drawer-border, var(--forgo-border, #27272a));
  }
  :host([side="left"]) .sheet {
    top: 0; bottom: 0; left: 0; width: var(--forgo-drawer-size, min(420px, 90%)); max-width: 100%;
    border-right: 1px solid var(--forgo-drawer-border, var(--forgo-border, #27272a)); --_off: translateX(-100%);
  }
  :host([side="top"]) .sheet {
    left: 0; right: 0; top: 0; height: var(--forgo-drawer-size, min(420px, 70%)); max-height: 100%;
    border-bottom: 1px solid var(--forgo-drawer-border, var(--forgo-border, #27272a)); --_off: translateY(-100%);
  }
  :host([side="bottom"]) .sheet {
    left: 0; right: 0; bottom: 0; height: var(--forgo-drawer-size, min(420px, 70%)); max-height: 100%;
    border-top: 1px solid var(--forgo-drawer-border, var(--forgo-border, #27272a)); --_off: translateY(100%);
  }
  /* slide-from overrides the direction (the frame clips it to the region) */
  :host([slide-from="right"]) .sheet { --_off: translateX(100%); }
  :host([slide-from="left"]) .sheet { --_off: translateX(-100%); }
  :host([slide-from="top"]) .sheet { --_off: translateY(-100%); }
  :host([slide-from="bottom"]) .sheet { --_off: translateY(100%); }
  :host([slide-from="none"]) .sheet { --_off: none; }
  @starting-style { dialog[open] .sheet { transform: var(--_off); } }
  dialog:not([open]) .sheet { transform: var(--_off); }
  @starting-style { :host([slide-from="none"]) dialog[open] .sheet { opacity: 0; } }
  :host([slide-from="none"]) dialog:not([open]) .sheet { opacity: 0; }
  @media (prefers-reduced-motion: reduce) { dialog, .sheet { transition: none; } }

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
  static observedAttributes = ['open', 'label', 'within'];

  constructor() {
    super();
    const root = this.createShadow(styles);
    root.innerHTML =
      '<dialog part="frame" aria-labelledby="title"><div class="sheet" part="panel">' +
        '<div class="header" part="header">' +
          '<h2 class="title" id="title" part="title"><slot name="header"></slot></h2>' +
          '<button class="close" part="close" type="button" aria-label="Close"></button>' +
        '</div>' +
        '<div class="body" part="body"><slot></slot></div>' +
        '<div class="footer" part="footer"><slot name="footer"></slot></div>' +
      '</div></dialog>';
    this._dialog = root.querySelector('dialog');
    this._sheet = root.querySelector('.sheet');
    this._measure = frameThrottle(() => this._placeInRegion());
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
    /* a click outside the sheet lands on the frame / backdrop (the <dialog> itself) */
    this._dialog.addEventListener('click', e => {
      if (e.target === this._dialog && !this.hasAttribute('persistent')) this._requestClose();
    });
    this._dialog.addEventListener('keydown', e => {
      if (this._modal) { wrapTab(e, this._dialog); return; }
      /* non-modal: no native cancel on Escape — do it here; Tab may leave */
      if (e.key === 'Escape' && !this.hasAttribute('persistent')) { e.preventDefault(); this._requestClose(); }
    });
    this._dialog.addEventListener('close', () => this._afterClose());
  }

  connectedCallback() { this._syncName(); if (this.hasAttribute('open')) this.show(); }
  disconnectedCallback() { if (this._dialog.open) this._dialog.close(); this._unlockScroll(); this._watchRegion(false); }

  attributeChangedCallback(name) {
    if (name === 'label') { this._syncName(); return; }
    if (name === 'within') { if (this._dialog.open) this._watchRegion(true); return; }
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
    this._modal = this.getAttribute('modal') !== 'false';
    this._watchRegion(true);
    if (this._modal) { this._dialog.showModal(); this._lockScroll(); } else this._dialog.show();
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
    this._watchRegion(false);
    if (this.hasAttribute('open')) this.removeAttribute('open');
    /* return focus to the opener (the native dialog does this too, but not
       reliably across shadow roots) — non-modal: only if focus was still ours */
    const ours = this._modal || !document.activeElement || document.activeElement === document.body || this.contains(document.activeElement);
    if (ours && this._opener?.isConnected && this._opener.focus) this._opener.focus();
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

  /* the region: `within` (empty → the box it renders in; else an element id).
     Measured while open and written to the frame's own style — the drawer
     needs to know nothing about what owns the region. */
  _regionTarget() {
    if (!this.hasAttribute('within')) return null;
    const id = this.getAttribute('within').trim();
    if (!id) return regionOf(this);
    return this.getRootNode().getElementById?.(id) || document.getElementById(id);
  }

  _watchRegion(on) {
    this._regionRO?.disconnect();
    this._regionRO = null;
    for (const el of this._regionScrollers || []) el.removeEventListener('scroll', this._measure);
    this._regionScrollers = null;
    window.removeEventListener('resize', this._measure);
    this._measure.cancel();
    /* closing: stop following, but keep the last region — the sheet slides
       out where it is (clearing now would jump the frame to the viewport
       mid-transition) */
    if (!on) { this._region = null; return; }
    const target = this._regionTarget();
    this._region = target;
    if (!target) { for (const k of ['--_t', '--_r', '--_b', '--_l']) this._dialog.style.removeProperty(k); if (!this._dialog.getAttribute('style')) this._dialog.removeAttribute('style'); return; }
    this._placeInRegion();
    this._regionRO = new ResizeObserver(this._measure);
    this._regionRO.observe(target);
    this._regionScrollers = [...scrollParents(target), document];
    for (const el of this._regionScrollers) el.addEventListener('scroll', this._measure, { passive: true });
    window.addEventListener('resize', this._measure);
  }

  _placeInRegion() {
    if (!this._region?.isConnected) return;
    const ins = insetsOf(visibleRect(this._region));
    for (const [k, v] of [['--_t', ins.top], ['--_r', ins.right], ['--_b', ins.bottom], ['--_l', ins.left]]) this._dialog.style.setProperty(k, `${v}px`);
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
