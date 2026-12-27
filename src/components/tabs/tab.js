/**
 * One tab, shared by all three tab containers. It owns no selection logic: the
 * container manages selection, roving tabindex, keys and ARIA, and cascades its
 * look into the tab through the --forgo-tab-* variables.
 *
 *   <forgo-tabs-line value="a">
 *     <forgo-tab value="a" panel="panel-a">Overview</forgo-tab>
 *     <forgo-tab value="b"><forgo-icon slot="left" name="user"></forgo-icon>People</forgo-tab>
 *   </forgo-tabs-line>
 *
 * @tag forgo-tab
 * @attr {string} value - Identifier emitted in the container's change event.
 * @attr {string} panel - Id of the element this tab controls (becomes its tabpanel).
 * @attr {boolean} disabled - Not selectable; skipped by keys.
 * @attr {'left'|'center'|'right'} justify - Per-tab content alignment.
 * @attr {boolean} no-tooltip - No tooltip when text is cut off.
 * @slot - The label.
 * @slot left - Leading adornment.
 * @slot right - Trailing adornment.
 * @csspart label - The text.
 * @csspart tab - The tab.
 */
import { ForgoBase, css } from '../base.js';
import { uid } from '../../shared/ids.js';
import { focusColor, focusInside } from '../../shared/look.js';
import { space, trim } from '../../shared/shape.js';
import { cutTextTooltips } from '../../shared/cut-text.js';

const styles = css`
  :host {
    display: inline-flex;
    flex: var(--forgo-tab-flex, 0 0 auto);
    min-width: 0;
  }
  :host([hidden]) {
    display: none !important;
  }
  .tab {
    display: inline-flex;
    align-items: center;
    justify-content: var(--forgo-tab-justify, center);
    gap: var(--forgo-tab-gap, ${space(8)});
    flex: 1 1 auto;
    min-width: 0;
    min-height: var(--forgo-tab-h, var(--_size-h, 32px));
    padding: 0 var(--forgo-tab-pad-x, var(--_size-pad, 12px));
    box-sizing: border-box;
    border: none;
    border-radius: var(--forgo-tab-radius, 0);
    background: var(--forgo-tab-bg, transparent);
    color: var(--forgo-tab-fg, var(--forgo-fg-2, light-dark(#52525b, #a1a1aa)));
    font-size: var(--forgo-tab-font-size, var(--_size-text, 0.875rem));
    font-weight: var(--forgo-tab-weight, var(--forgo-weight-medium, 500));
    line-height: 1;
    text-transform: var(--forgo-tab-case, none); letter-spacing: var(--forgo-tab-tracking, inherit);
    cursor: pointer;
    transition: color var(--forgo-tab-transition, var(--forgo-transition, 150ms ease)),
                background var(--forgo-tab-transition, var(--forgo-transition, 150ms ease));
  }
  /* taller than the letters, or the tails of g, p, y are cut */
  .label { ${trim()} line-height: 1.4; min-width: 0; white-space: nowrap; overflow: clip; text-overflow: ellipsis; }
  :host([justify="left"]) .tab { justify-content: flex-start; }
  :host([justify="center"]) .tab { justify-content: center; }
  :host([justify="right"]) .tab { justify-content: flex-end; }
  .tab:hover {
    color: var(--forgo-tab-fg-hover, var(--forgo-fg, light-dark(#18181b, #fafafa)));
    background: var(--forgo-tab-bg-hover, transparent);
  }
  :host([selected]) .tab {
    color: var(--forgo-tab-fg-selected, var(--forgo-fg, light-dark(#18181b, #fafafa)));
    background: var(--forgo-tab-bg-selected, transparent);
  }
  :host(:focus-visible) {
    outline: none;
  }
  :host(:focus-visible) .tab {
    ${focusInside()}
    border-radius: var(--forgo-tab-radius, var(--forgo-radius-control, 4px));
  }
  :host([selected]:focus-visible) .tab { outline-color: var(--forgo-tab-focus-selected, ${focusColor}); }
  ::slotted([slot="left"]),
  ::slotted([slot="right"]) {
    display: inline-flex;
    align-items: center;
    pointer-events: none;
  }
`;


export class ForgoTab extends ForgoBase {
  constructor() {
    super();
    cutTextTooltips(this);
    const root = this.createShadow(styles);
    root.innerHTML =
      '<div class="tab" part="tab">' +
      '<slot name="left"></slot>' +
      '<span class="label" part="label"><slot></slot></span>' +
      '<slot name="right"></slot>' +
      '</div>';
  }

  static observedAttributes = ['disabled', 'value', 'panel'];

  connectedCallback() {
    if (!this.hasAttribute('role')) this.setAttribute('role', 'tab');
    if (!this.id) this.id = uid('tab');
    this._sync();
  }

  attributeChangedCallback() {
    if (!this.isConnected) return;
    this._sync();
    /* let the container re-resolve selection / roving / panels */
    this.dispatchEvent(new Event('forgo-tab-update', { bubbles: true }));
  }

  _sync() {
    if (this.hasAttribute('disabled')) this.setAttribute('aria-disabled', 'true');
    else this.removeAttribute('aria-disabled');
    const panel = this.getAttribute('panel');
    if (panel) this.setAttribute('aria-controls', panel);
    else this.removeAttribute('aria-controls');
  }

  get value() { return this.getAttribute('value') || ''; }
  set value(v) { this.setAttribute('value', v ?? ''); }
  get disabled() { return this.hasAttribute('disabled'); }
  set disabled(v) { this.toggleAttribute('disabled', !!v); }
}

customElements.define('forgo-tab', ForgoTab);
