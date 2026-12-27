/**
 * A side sheet built on the native <dialog>.
 *
 *   <forgo-drawer id="settings" side="right">
 *     <span slot="header">Settings</span>
 *     …content…
 *     <div slot="footer"><forgo-button>Save</forgo-button></div>
 *   </forgo-drawer>
 *   <forgo-button commandfor="settings" command="--show">Settings</forgo-button>
 *   document.getElementById('settings').show();        // or from code
 *
 * Modal by default (showModal): top layer, the rest of the page inert and its
 * scroll locked, named by the header (or `label`). Focus moves to the content's
 * [autofocus] or first focusable (else the close button), Tab stays inside, and
 * on close focus returns to the opener. `modal="false"`
 * makes it a non-modal dialog: the page stays usable, Tab may leave, focus is
 * returned only if it was still inside, and it stacks by --forgo-drawer-z
 * within its stacking context (a modal one is always on top: that is what
 * keeps the rest of the page inert).
 *
 * The region it covers, docks in and slides within — it never needs to know
 * what owns that region:
 *   (default)       the viewport
 *   within          the box it is rendered inside: its nearest clipping or
 *                   scrolling ancestor, through slots and shadow roots (e.g.
 *                   the app-shell column whose content it is part of)
 *   within="<id>"   that element's visible box
 *   --forgo-drawer-inset-top|right|bottom|left   any region you compute in CSS
 *                   (e.g. from forgo-layout's published geometry)
 * A measured region follows its element (resize, scroll) while open; if it is
 * scrolled out of view the region is empty. Modal: outside the sheet the
 * region is dimmed and the rest of the page is not — but all of it is inert,
 * and a click anywhere outside the sheet closes it (unless persistent).
 *
 * It slides in from `side` (or `slide-from`; `none` fades), clipped to its
 * region — next to other content it appears from under that content's edge.
 * Reduced motion: no slide.
 *
 * @tag forgo-drawer
 * @attr {boolean} open - Open (reflects state; also the open property).
 * @attr {'right'|'left'|'top'|'bottom'} [side=right] - The edge it docks to.
 * @attr {string} size - Width (left / right) or height (top / bottom): a number (px) or any CSS length (e.g. "40%"); overrides --forgo-drawer-size. Never beyond the region.
 * @attr {'right'|'left'|'top'|'bottom'|'none'} slide-from - Direction it slides in from (default: its side; none = fade).
 * @attr {string} within - Confine it to a region: empty = the box it's rendered in, or an element id.
 * @attr {'true'|'false'} [modal=true] - true: the page behind can't be used, and Tab stays inside. false: the page stays usable, and Tab moves on into it.
 * @attr {string} label - Accessible name when there's no header.
 * @attr {string} [close-label=Close] - The close button's accessible name.
 * @attr {boolean} persistent - Backdrop clicks and Escape don't close it.
 * @attr {boolean} no-close-button - Hide the × button.
 * @prop {boolean} open - Open or close it.
 * @prop {string} returnValue - Set by close(returnValue).
 * @method show() - Open.
 * @method hide(returnValue) - Close, with an optional returnValue.
 * @method toggle() - Open or close.
 * @command --show - Open.
 * @command --hide - Close.
 * @command --toggle - Open or close.
 * @event open - Opened (doesn't bubble).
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
import { acceptCommands } from '../../shared/commands.js';
import { ForgoBase, css } from '../base.js';
import { renderIcon } from '../icon/registry.js';
import { tabbables, wrapTab, deepActive } from '../../shared/tabbables.js';
import { composedContains } from '../../shared/trigger.js';
import { slotHasText } from '../../shared/slots.js';
import { insetsOf, regionOf, visibleRect } from '../../shared/insets.js';
import { scrollParents } from '../../shared/positioning.js';
import { frameThrottle } from '../../shared/frame.js';
import { lockScroll } from '../../shared/scroll-lock.js';
import { cssLength } from '../../shared/css-length.js';
import { overlay, shadow } from '../../shared/look.js';
import { type } from '../../shared/type.js';
import { iconButtonStyles, panel, popup } from '../../shared/kinds.js';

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
    background: transparent; color: var(--forgo-drawer-fg, var(--forgo-fg, light-dark(#18181b, #fafafa)));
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
    background-color: var(--forgo-drawer-backdrop, ${overlay});
  }

  .sheet {
    position: absolute; box-sizing: border-box; pointer-events: auto;
    /* only the body scrolls — never the sheet itself */
    display: flex; flex-direction: column; overflow: hidden;
    background: ${panel.finish}, var(--forgo-drawer-bg, ${popup.bg});
    box-shadow: var(--forgo-drawer-shadow, ${shadow.lg});
    --_off: translateX(100%);
    transition: transform ${D}, opacity ${D};
  }
  /* docked to its side; sized by the size attribute (--_size), else --forgo-drawer-size, never beyond the region */
  :host(:not([side])) .sheet, :host([side="right"]) .sheet {
    top: 0; bottom: 0; right: 0; width: var(--_size, var(--forgo-drawer-size, min(420px, 90%))); max-width: 100%;
    border-left: var(--forgo-drawer-border-width, var(--forgo-border-width, 1px)) var(--forgo-drawer-border-style, solid) var(--forgo-drawer-border, ${panel.border});
  }
  :host([side="left"]) .sheet {
    top: 0; bottom: 0; left: 0; width: var(--_size, var(--forgo-drawer-size, min(420px, 90%))); max-width: 100%;
    border-right: var(--forgo-drawer-border-width, var(--forgo-border-width, 1px)) var(--forgo-drawer-border-style, solid) var(--forgo-drawer-border, ${panel.border}); --_off: translateX(-100%);
  }
  :host([side="top"]) .sheet {
    left: 0; right: 0; top: 0; height: var(--_size, var(--forgo-drawer-size, min(420px, 70%))); max-height: 100%;
    border-bottom: var(--forgo-drawer-border-width, var(--forgo-border-width, 1px)) var(--forgo-drawer-border-style, solid) var(--forgo-drawer-border, ${panel.border}); --_off: translateY(-100%);
  }
  :host([side="bottom"]) .sheet {
    left: 0; right: 0; bottom: 0; height: var(--_size, var(--forgo-drawer-size, min(420px, 70%))); max-height: 100%;
    border-top: var(--forgo-drawer-border-width, var(--forgo-border-width, 1px)) var(--forgo-drawer-border-style, solid) var(--forgo-drawer-border, ${panel.border}); --_off: translateY(100%);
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
  /* browsers that can't keep a closing dialog in the top layer: it stays drawn while it slides out */
  dialog.leaving { display: block; pointer-events: none; z-index: var(--forgo-drawer-z, var(--forgo-z-overlay, 9999)); }
  @media (prefers-reduced-motion: reduce) { dialog, .sheet { transition: none; } }

  .header {
    display: flex; align-items: center; gap: var(--forgo-space-2, 8px);
    padding: var(--forgo-drawer-header-pad, var(--forgo-space-4, 16px) var(--forgo-space-3, 12px) var(--forgo-space-2, 8px) var(--forgo-space-5, 20px));
    border-bottom: var(--forgo-drawer-rule, 0px) solid var(--forgo-drawer-border, ${panel.border});
  }
  .header.empty { justify-content: flex-end; }
  .title { flex: 1; min-width: 0; margin: 0; ${type('subheading')} overflow-wrap: anywhere; }
  .header.empty .title { display: none; }
  ${iconButtonStyles('.close', { glyph: '16px' })}
  :host([no-close-button]) .close { display: none; }
  .body { flex: 1; min-height: 0; overflow: auto; overscroll-behavior: contain; padding: var(--forgo-drawer-pad, var(--forgo-space-2, 8px) var(--forgo-space-5, 20px) var(--forgo-space-5, 20px)); }
  .footer {
    display: flex; flex-wrap: wrap; justify-content: flex-end; gap: var(--forgo-space-2, 8px);
    padding: var(--forgo-drawer-footer-pad, var(--forgo-space-3, 12px) var(--forgo-space-5, 20px) var(--forgo-space-4, 16px));
    border-top: var(--forgo-drawer-rule, 0px) solid var(--forgo-drawer-border, ${panel.border});
  }
  .footer.empty { display: none; }
`;

/* a closing dialog can finish its transition in the top layer */
const KEEPS_LEAVING = CSS.supports('overlay', 'auto');
const INSETS = ['--_t', '--_r', '--_b', '--_l'];

export class ForgoDrawer extends ForgoBase {
  static observedAttributes = ['open', 'label', 'within', 'close-label', 'size', 'modal'];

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
    this._header = root.querySelector('.header');
    this._footer = root.querySelector('.footer');
    this._title = root.querySelector('.title');
    this._closeBtn = root.querySelector('.close');
    this._closeBtn.innerHTML = renderIcon('x') || '×'; // tenet-ok: registry SVG / literal
    this.returnValue = '';
    this._measure = frameThrottle(() => this._placeInRegion());

    const [headerSlot, , footerSlot] = root.querySelectorAll('slot');
    headerSlot.addEventListener('slotchange', () => this._syncName());
    footerSlot.addEventListener('slotchange', () => this._footer.classList.toggle('empty', !footerSlot.assignedNodes().length));
    this._footer.classList.add('empty');

    this._closeBtn.addEventListener('click', () => this._requestClose());
    acceptCommands(this, { '--show': () => this.show(), '--hide': () => this.hide(), '--toggle': () => this.toggle() });
    /* modal Escape → the dialog's cancel event; route it through cancel / persistent */
    this._dialog.addEventListener('cancel', e => {
      e.preventDefault();
      if (!this.hasAttribute('persistent')) this._requestClose();
    });
    /* a click outside the sheet lands on the frame or the backdrop — the <dialog> itself */
    this._dialog.addEventListener('click', e => {
      if (e.target === this._dialog && !this.hasAttribute('persistent')) this._requestClose();
    });
    this._dialog.addEventListener('keydown', e => {
      if (this._modal) { wrapTab(e, this._dialog); return; }
      /* non-modal: no native cancel on Escape; Tab may leave */
      if (e.key === 'Escape' && !this.hasAttribute('persistent')) { e.preventDefault(); this._requestClose(); }
    });
    this._dialog.addEventListener('close', () => { if (this._reopened) this._reopened--; else this._afterClose(); });
  }

  connectedCallback() {
    this._syncName();
    this._syncCloseLabel();
    if (this.hasAttribute('open')) this.show();
  }

  disconnectedCallback() {
    if (this._dialog.open) this._dialog.close();
    this._release?.();
    this._release = null;
    this._watchRegion(false);
  }

  attributeChangedCallback(name) {
    if (name === 'label') { this._syncName(); return; }
    if (name === 'close-label') { this._syncCloseLabel(); return; }
    if (name === 'size') { this._syncSize(); return; }
    if (name === 'modal') { this._changeMode(); return; }
    if (name === 'within') { if (this._dialog.open) this._watchRegion(true); return; }
    if (!this.isConnected) return;
    const want = this.hasAttribute('open');
    if (want && !this._dialog.open) this.show();
    else if (!want && this._dialog.open) this.hide();
  }

  get open() { return this._dialog.open; }
  set open(v) { this.toggleAttribute('open', !!v); }

  show() {
    if (this._dialog.open) return;
    /* a <dialog> can only open in the document: remember the wish, open on connect */
    if (!this.isConnected) { this.setAttribute('open', ''); return; }
    this._opener = deepActive();
    this.returnValue = '';
    this._watchRegion(true);
    this._enter();
    if (!this.hasAttribute('open')) this.setAttribute('open', '');
    /* focus: [autofocus] in the content, else its first focusable, else the close button */
    const auto = this.querySelector('[autofocus]');
    const first = auto || tabbables(this._dialog).find(el => el !== this._closeBtn) || this._closeBtn;
    first.focus();
    this.dispatchEvent(new Event('open'));
  }

  /* blocking the page, or not */
  _enter() {
    this._modal = this.getAttribute('modal') !== 'false';
    if (this._modal) {
      this._dialog.showModal();
      this._release ??= lockScroll();   // a lock still held (close → reopen before the close event) is reused
    } else {
      this._dialog.show();
      this._release?.();
      this._release = null;
    }
  }

  /* `modal` changed while it's open: the browser has to open it anew, but to everyone else it stays open
     (each time, one close event comes later: it isn't one) */
  _changeMode() {
    if (!this._dialog.open || this._modal === (this.getAttribute('modal') !== 'false')) return;
    const at = deepActive(), inside = composedContains(this, at);
    this._reopened = (this._reopened || 0) + 1;
    this._dialog.close();
    this._enter();
    if (inside) at.focus();
    else if (this._modal) (tabbables(this._dialog)[0] || this._closeBtn).focus();
    else at?.focus?.();
  }

  hide(returnValue) {
    if (!this._dialog.open) return;
    if (returnValue !== undefined) this.returnValue = String(returnValue);
    if (!KEEPS_LEAVING) this._leave();
    this._dialog.close();
  }

  _leave() {
    const { classList } = this._dialog;
    classList.add('leaving');
    requestAnimationFrame(() => Promise.allSettled(this._sheet.getAnimations().map(a => a.finished)).then(() => classList.remove('leaving')));
  }

  toggle(force) { if (force ?? !this._dialog.open) this.show(); else this.hide(); }

  /* Escape / backdrop / close button: a cancelable cancel event first */
  _requestClose() {
    if (!this.dispatchEvent(new Event('cancel', { bubbles: true, cancelable: true }))) return;
    this.hide();
  }

  _afterClose() {
    /* the close event is async: reopened before it arrived → it's stale */
    if (this._dialog.open) return;
    this._release?.();
    this._release = null;
    this._watchRegion(false);
    if (this.hasAttribute('open')) this.removeAttribute('open');
    /* return focus to the opener (the native dialog does too, but not reliably
       across shadow roots) — non-modal: only if focus was still ours */
    const active = document.activeElement;
    const ours = this._modal || !active || active === document.body || this.contains(active);
    if (ours && this._opener?.isConnected) this._opener.focus?.();
    this._opener = null;
    this.dispatchEvent(new CustomEvent('close', { detail: { returnValue: this.returnValue } }));
  }

  _syncName() {
    const hasHeader = slotHasText(this._title.querySelector('slot'));
    this._header.classList.toggle('empty', !hasHeader);
    if (hasHeader) {
      this._dialog.setAttribute('aria-labelledby', 'title');
      this._dialog.removeAttribute('aria-label');
    } else {
      this._dialog.removeAttribute('aria-labelledby');
      this._dialog.setAttribute('aria-label', this.getAttribute('label') || 'Dialog');
    }
  }

  /* size="220" / "40%": a private variable on the sheet — the host's style stays the author's */
  _syncSize() {
    const size = cssLength(this.getAttribute('size'));
    if (size) this._sheet.style.setProperty('--_size', size);
    else this._sheet.style.removeProperty('--_size');
  }

  _syncCloseLabel() { this._closeBtn.setAttribute('aria-label', this.getAttribute('close-label') || 'Close'); }

  /* ── the region ──
     `within` (empty → the box it renders in; else an element id), measured
     while open into the frame's own style. Closing stops following but keeps
     the last region, so the sheet slides out where it is. */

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
    this._region = on ? this._regionTarget() : null;
    if (!on) return;
    if (!this._region) {
      for (const k of INSETS) this._dialog.style.removeProperty(k);
      if (!this._dialog.getAttribute('style')) this._dialog.removeAttribute('style');
      return;
    }
    this._placeInRegion();
    this._regionRO = new ResizeObserver(this._measure);
    this._regionRO.observe(this._region);
    this._regionScrollers = [...scrollParents(this._region), document];
    for (const el of this._regionScrollers) el.addEventListener('scroll', this._measure, { passive: true });
    window.addEventListener('resize', this._measure);
  }

  _placeInRegion() {
    if (!this._region?.isConnected) return;
    const { top, right, bottom, left } = insetsOf(visibleRect(this._region));
    [top, right, bottom, left].forEach((v, i) => this._dialog.style.setProperty(INSETS[i], `${v}px`));
  }
}

customElements.define('forgo-drawer', ForgoDrawer);
