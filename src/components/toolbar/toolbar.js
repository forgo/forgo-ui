/**
 * <forgo-toolbar> — groups controls into one Tab stop; arrow keys move
 * between them (WAI-ARIA APG toolbar).
 *
 * Usage:
 *   <forgo-toolbar aria-label="Formatting">
 *     <forgo-icon-button icon="bold" label="Bold"></forgo-icon-button>
 *     <forgo-icon-button icon="italic" label="Italic"></forgo-icon-button>
 *     <hr>
 *     <forgo-button data-size="sm">Publish</forgo-button>
 *   </forgo-toolbar>
 *
 * Attributes: orientation (horizontal | vertical), aria-label / aria-labelledby
 *   (required when a page has more than one toolbar), data-variant (surface)
 * Slots: default (controls; <hr> becomes a separator)
 *
 * Keyboard: ← → (↑ ↓ when vertical; mirrored in RTL) move between controls
 *   and wrap, Home/End go to the first/last. Tab leaves the toolbar; tabbing
 *   back in returns to the control last used. Disabled controls and
 *   separators are skipped. A control that uses a key itself keeps it
 *   (shared/key-owner): text fields keep ← → Home End, sliders and segmented
 *   controls keep their arrows.
 *
 * Tab stops are managed by redirecting focus, not by rewriting tabindex, so
 * slotted forgo components (whose focusable control lives in their own
 * shadow root) work unchanged.
 *
 * CSS custom properties: --forgo-toolbar-gap / -pad / -bg / -border / -radius / -sep
 * Parts: none (the host is the toolbar)
 */
import { ForgoBase, css, isDisabled } from '../base.js';
import { tabbables, deepActive } from '../../shared/tabbables.js';
import { composedContains, focusControl } from '../../shared/trigger.js';
import { ownsKey } from '../../shared/key-owner.js';
import { isRtl } from '../../shared/dir.js';

const styles = css`
  :host {
    display: flex; flex-wrap: wrap; align-items: center; box-sizing: border-box;
    gap: var(--forgo-toolbar-gap, var(--forgo-space-1, 4px));
    padding: var(--forgo-toolbar-pad, 0);
    background: var(--forgo-toolbar-bg, transparent);
    border: 1px solid var(--forgo-toolbar-border, transparent);
    border-radius: var(--forgo-toolbar-radius, var(--forgo-radius-control, 4px));
  }
  :host([data-variant="surface"]) {
    padding: var(--forgo-toolbar-pad, 4px);
    background: var(--forgo-toolbar-bg, var(--forgo-surface-2, #18181b));
    border-color: var(--forgo-toolbar-border, var(--forgo-border, #27272a));
  }
  :host([orientation="vertical"]) { display: inline-flex; flex-direction: column; align-items: stretch; }
  ::slotted(hr) {
    align-self: stretch; width: 1px; height: auto; margin: 2px var(--forgo-space-1, 4px); border: 0;
    background: var(--forgo-toolbar-sep, var(--forgo-border-hover, #3f3f46));
  }
  :host([orientation="vertical"]) ::slotted(hr) { width: auto; height: 1px; margin: var(--forgo-space-1, 4px) 2px; }
`;

/* Was the latest input a Tab press? Only Tab entry is redirected to the
   remembered control — clicks and programmatic focus land where aimed. */
let viaTab = false;
addEventListener('keydown', e => { viaTab = e.key === 'Tab'; }, true);
addEventListener('pointerdown', () => { viaTab = false; }, true);

export class ForgoToolbar extends ForgoBase {
  static observedAttributes = ['orientation'];

  constructor() {
    super();
    this._internals = this.attachInternals();
    this._internals.role = 'toolbar';
    this.createShadow(styles).innerHTML = '<slot></slot>';
    this._slot = this.shadowRoot.querySelector('slot');
    this._slot.addEventListener('slotchange', () => this._syncSeparators());
    this.addEventListener('keydown', e => this._onKey(e));
    this.addEventListener('focusin', e => this._onFocusIn(e));
  }

  connectedCallback() { this._syncOrientation(); }
  attributeChangedCallback() { this._syncOrientation(); this._syncSeparators(); }

  get vertical() { return this.getAttribute('orientation') === 'vertical'; }

  /** Focusable controls in order (separators and disabled controls skipped). */
  get items() {
    return this._slot.assignedElements({ flatten: true })
      .filter(el => el.localName !== 'hr' && el.getAttribute('role') !== 'separator' && !isDisabled(el));
  }

  _syncOrientation() { this._internals.ariaOrientation = this.vertical ? 'vertical' : 'horizontal'; }

  /* a separator runs across the toolbar's axis */
  _syncSeparators() {
    for (const hr of this._slot.assignedElements()) {
      if (hr.localName === 'hr') hr.setAttribute('aria-orientation', this.vertical ? 'horizontal' : 'vertical');
    }
  }

  _itemOf(node, items = this.items) { return items.find(it => composedContains(it, node)); }

  _onKey(e) {
    if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === 'Tab') { this._tabOut(e.shiftKey); return; }
    const rtl = !this.vertical && isRtl(this);
    const next = this.vertical ? 'ArrowDown' : rtl ? 'ArrowLeft' : 'ArrowRight';
    const prev = this.vertical ? 'ArrowUp' : rtl ? 'ArrowRight' : 'ArrowLeft';
    if (![next, prev, 'Home', 'End'].includes(e.key) || ownsKey(e.composedPath()[0], e.key)) return;
    const items = this.items;
    if (!items.length) return;
    e.preventDefault();
    const i = items.indexOf(this._itemOf(deepActive(), items));
    const n = items.length;
    const j = e.key === 'Home' ? 0 : e.key === 'End' ? n - 1 : (i + (e.key === next ? 1 : -1) + n) % n;
    focusControl(items[j]);
  }

  /* Park focus on the edge tabbable and let the browser's own Tab carry on
     past the toolbar — correct even at the page edges. */
  _tabOut(back) {
    const inside = tabbables(this);
    const edge = back ? inside[0] : inside[inside.length - 1];
    if (!edge || edge === deepActive()) return;
    this._leaving = true;
    edge.focus();
    this._leaving = false;
  }

  _onFocusIn(e) {
    if (this._leaving) return;
    const items = this.items;
    const item = this._itemOf(e.composedPath()[0], items);
    const entering = !e.relatedTarget || !composedContains(this, e.relatedTarget);
    if (entering && viaTab) {
      const home = items.includes(this._last) ? this._last : items[0];
      if (home && home !== item) { focusControl(home); return; }
    }
    if (item) this._last = item;
  }
}

customElements.define('forgo-toolbar', ForgoToolbar);
