/**
 * <forgo-tab> — a single tab, shared by all three tab containers
 * (<forgo-tabs-line>, <forgo-tabs-box>, <forgo-tabs-folder>).
 *
 * A tab is a presentation primitive: it owns no selection logic of its
 * own. Its parent container manages selection, roving tabindex, keyboard
 * navigation and ARIA wiring, and cascades the container's look into the
 * tab through the shared --forgo-tab-* custom properties (which inherit
 * across the light-DOM boundary from the container host).
 *
 * Three slots — left / default (label) / right — mirror <forgo-button>.
 *
 * Public CSS custom-property surface (set by the container, overridable):
 *   --forgo-tab-h            — min height.
 *   --forgo-tab-pad-x        — horizontal padding.
 *   --forgo-tab-gap          — gap between slots and label.
 *   --forgo-tab-radius       — corner radius.
 *   --forgo-tab-text         — label font size.
 *   --forgo-tab-weight       — label weight.
 *   --forgo-tab-justify      — content alignment (flex-start|center|flex-end).
 *   --forgo-tab-fg / -fg-hover / -fg-selected   — text colors.
 *   --forgo-tab-bg / -bg-hover / -bg-selected   — backgrounds.
 *   --forgo-tab-focus-ring   — focus-visible ring.
 *   --forgo-tab-transition   — transition timing.
 *
 * Attributes:
 *   value     — required identifier emitted in the container's change event.
 *   disabled  — boolean. Not selectable; skipped by keyboard nav; aria-disabled.
 *   panel     — id of the element this tab controls (same document/shadow tree).
 *               The container makes it role=tabpanel, labelled by this tab, and
 *               shows it only while the tab is selected.
 *   justify   — left | center | right. Per-tab override of the container's
 *               justify cascade.
 *
 * State attributes (managed by the container — do not set by hand):
 *   selected  — reflects the active tab.
 */
import { ForgoBase, css } from '../base.js';
import { uid } from '../../shared/ids.js';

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
    gap: var(--forgo-tab-gap, 8px);
    flex: 1 1 auto;
    min-width: 0;
    min-height: var(--forgo-tab-h, var(--_size-h, 28px));
    padding: 0 var(--forgo-tab-pad-x, var(--_size-pad, 12px));
    box-sizing: border-box;
    border: none;
    border-radius: var(--forgo-tab-radius, 0);
    background: var(--forgo-tab-bg, transparent);
    color: var(--forgo-tab-fg, var(--forgo-text-2, #a1a1aa));
    font-size: var(--forgo-tab-text, var(--_size-text, 0.8125rem));
    font-weight: var(--forgo-tab-weight, var(--forgo-weight-medium, 500));
    line-height: 1;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    cursor: pointer;
    transition: color var(--forgo-tab-transition, var(--forgo-transition, 150ms ease)),
                background var(--forgo-tab-transition, var(--forgo-transition, 150ms ease));
  }
  :host([justify="left"]) .tab { justify-content: flex-start; }
  :host([justify="center"]) .tab { justify-content: center; }
  :host([justify="right"]) .tab { justify-content: flex-end; }
  .tab:hover {
    color: var(--forgo-tab-fg-hover, var(--forgo-text, #fafafa));
    background: var(--forgo-tab-bg-hover, transparent);
  }
  :host([selected]) .tab {
    color: var(--forgo-tab-fg-selected, var(--forgo-text, #fafafa));
    background: var(--forgo-tab-bg-selected, transparent);
  }
  :host(:focus-visible) {
    outline: none;
  }
  :host(:focus-visible) .tab {
    box-shadow: var(--forgo-tab-focus-ring,
      var(--forgo-ring, 0 0 0 1px #09090b, 0 0 0 3px #6d9cff));
    border-radius: var(--forgo-tab-radius, var(--forgo-radius-control, 4px));
  }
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
    const root = this.createShadow(styles);
    root.innerHTML =
      '<div class="tab" part="tab">' +
      '<slot name="left"></slot>' +
      '<slot></slot>' +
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
  get disabled() { return this.hasAttribute('disabled'); }
  set disabled(v) { this.toggleAttribute('disabled', !!v); }
}

customElements.define('forgo-tab', ForgoTab);
