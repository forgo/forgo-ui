/**
 * Groups controls into one Tab stop; arrow keys move between them (WAI-ARIA
 * toolbar).
 *
 *   <forgo-toolbar aria-label="Formatting">
 *     <forgo-icon-button toggle icon="bold" label="Bold"></forgo-icon-button>
 *     <forgo-icon-button toggle icon="italic" label="Italic"></forgo-icon-button>
 *     <hr>
 *     <forgo-button size="sm">Publish</forgo-button>
 *   </forgo-toolbar>
 *
 * ←/→ (↑/↓ vertical; mirrored in RTL) move and wrap, Home/End jump; Tab leaves,
 * and tabbing back returns to the control last used. Disabled controls and
 * separators are skipped; a control that uses a key itself keeps it (text fields
 * keep ←/→, sliders their arrows). Name it with aria-label when a page has more
 * than one.
 *
 * @tag forgo-toolbar
 * @attr {'horizontal'|'vertical'} [orientation=horizontal] - Layout (and arrow keys).
 * @attr {'soft'|'ghost'} [variant=ghost] - soft: a filled, bordered bar.
 * @attr {'sm'|'md'|'lg'} size - Passed to unsized controls inside.
 * @slot - The controls; <hr> becomes a separator.
 * @csspart bar - The bar.
 */
import { ForgoBase, css, isDisabled, sizeInheritStyles } from '../base.js';
import { tabbables, deepActive } from '../../shared/tabbables.js';
import { composedContains, focusControl } from '../../shared/trigger.js';
import { ownsKey } from '../../shared/key-owner.js';
import { isRtl } from '../../shared/dir.js';
import { nextIndex } from '../../shared/list-keys.js';
import { around, radiusBox, space } from '../../shared/shape.js';
import { edge, panel } from '../../shared/kinds.js';

const styles = css`
  :host { display: block; max-width: 100%; }
  :host([orientation="vertical"]) { display: inline-block; }
  .bar {
    display: flex; flex-wrap: wrap; align-items: center; box-sizing: border-box;
    gap: var(--forgo-toolbar-gap, 2px);
    padding: var(--forgo-toolbar-pad, 0);
    background: var(--forgo-toolbar-bg, transparent);
    border: var(--forgo-border-width, 1px) solid var(--forgo-toolbar-border, transparent);
    border-radius: var(--forgo-toolbar-radius, ${radiusBox});
  }
  /* the corners follow the controls inside: their radius plus the space around them */
  :host([variant="soft"]) .bar {
    --_pad: var(--forgo-toolbar-pad, ${space(3)});
    padding: var(--_pad);
    background: ${panel.finish}, var(--forgo-toolbar-bg, ${panel.surface});
    border-color: var(--forgo-toolbar-border, ${panel.border}); ${edge(panel)}
    box-shadow: ${panel.shadow};
    border-radius: var(--forgo-toolbar-radius, ${around('var(--_pad)', radiusBox)});
  }
  /* one column of controls at their own width, not stretched to the widest */
  :host([orientation="vertical"]) .bar { flex-direction: column; flex-wrap: nowrap; }
  ::slotted(hr) {
    align-self: stretch; width: 1px; height: auto; margin: ${space(3)} ${space(4)} !important; border: 0 !important;
    background: var(--forgo-toolbar-sep, var(--forgo-border, light-dark(#e0e0e4, #27272a)));
  }
  :host([orientation="vertical"]) ::slotted(hr) { width: auto; height: 1px; margin: ${space(4)} ${space(3)} !important; }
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
    this.createShadow([styles, sizeInheritStyles]).innerHTML = '<div class="bar" part="bar"><slot></slot></div>';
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
    if (ownsKey(e.composedPath()[0], e.key)) return;
    const items = this.items;
    const i = items.indexOf(this._itemOf(deepActive(), items));
    const j = nextIndex(e.key, items.length, i, { orientation: this.vertical ? 'vertical' : 'horizontal', rtl: isRtl(this) });
    if (j < 0) return;
    e.preventDefault();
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
