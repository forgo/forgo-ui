/**
 * <forgo-tabs-line> — underline tabs.
 *
 * Tabs sit on a baseline rule; the active tab is marked by an accent
 * indicator. Independent of the box/folder variants (shares only
 * <forgo-tab> and ForgoTabsBase).
 *
 * Attributes: value, orientation(vertical), tab-position(top|bottom for
 * horizontal, left|right for vertical), span(fill|fit-content),
 * justify(left|right), overflow, line-width, data-color, data-size.
 *
 * Line thickness:
 *   --forgo-tabs-line-width  baseline rule thickness (default 1px). The
 *                            indicator is max(2px, line width) so it always
 *                            covers the rule.
 *   line-width="<n>"         shortcut: sets --forgo-tabs-line-width to <n>px
 *                            inline. Whole pixels ("3" or "3px"); anything
 *                            else is ignored and the default applies.
 */
import { css } from '../base.js';
import { ForgoTabsBase } from './tabs-base.js';

const styleSheet = css`
  :host {
    --forgo-tab-radius: 4px;
    --forgo-tab-pad-x: 14px;
    --forgo-tab-bg-selected: transparent;
    --forgo-tab-fg-selected: var(--forgo-text, #fafafa);
    --forgo-tab-indicator: var(--forgo-accent, #6d9cff);
    --forgo-tabs-gap: 2px;
    /* private: rule + indicator thickness */
    --_lw: var(--forgo-tabs-line-width, 1px);
    --_iw: max(2px, var(--_lw));
  }
  /* baseline rule under the strip (horizontal, bottom = default) */
  .tablist { border-bottom: var(--_lw) solid var(--forgo-border, #27272a); }
  ::slotted(forgo-tab) { margin-bottom: calc(-1 * var(--_lw)); }
  ::slotted(forgo-tab[selected]) {
    box-shadow: inset 0 calc(-1 * var(--_iw)) 0 0 var(--forgo-tab-indicator, var(--forgo-accent, #6d9cff));
  }

  /* horizontal, indicator on top */
  :host([tab-position="top"]) .tablist {
    border-bottom: none;
    border-top: var(--_lw) solid var(--forgo-border, #27272a);
  }
  :host([tab-position="top"]) ::slotted(forgo-tab) { margin-bottom: 0; margin-top: calc(-1 * var(--_lw)); }
  :host([tab-position="top"]) ::slotted(forgo-tab[selected]) {
    box-shadow: inset 0 var(--_iw) 0 0 var(--forgo-tab-indicator, var(--forgo-accent, #6d9cff));
  }

  /* vertical: rule + indicator on the right (default) */
  :host([orientation="vertical"]) .tablist {
    border-bottom: none;
    border-right: var(--_lw) solid var(--forgo-border, #27272a);
  }
  :host([orientation="vertical"]) ::slotted(forgo-tab) {
    margin-bottom: 0;
    margin-right: calc(-1 * var(--_lw));
    justify-content: flex-start;
  }
  :host([orientation="vertical"]) ::slotted(forgo-tab[selected]) {
    box-shadow: inset calc(-1 * var(--_iw)) 0 0 0 var(--forgo-tab-indicator, var(--forgo-accent, #6d9cff));
  }
  /* vertical, indicator on the left */
  :host([orientation="vertical"][tab-position="left"]) .tablist {
    border-right: none;
    border-left: var(--_lw) solid var(--forgo-border, #27272a);
  }
  :host([orientation="vertical"][tab-position="left"]) ::slotted(forgo-tab) {
    margin-right: 0;
    margin-left: calc(-1 * var(--_lw));
  }
  :host([orientation="vertical"][tab-position="left"]) ::slotted(forgo-tab[selected]) {
    box-shadow: inset var(--_iw) 0 0 0 var(--forgo-tab-indicator, var(--forgo-accent, #6d9cff));
  }
`;

export class ForgoTabsLine extends ForgoTabsBase {
  static styleSheet = styleSheet;

  static get observedAttributes() {
    return [...super.observedAttributes, 'line-width'];
  }

  attributeChangedCallback(name, oldVal, newVal) {
    if (name === 'line-width') {
      this._applyLineWidth(newVal);
      return;
    }
    super.attributeChangedCallback(name, oldVal, newVal);
  }

  /* Whole pixels only: browsers snap borders to device pixels, so a
     fractional rule would misalign with the tabs' negative overlap. */
  _applyLineWidth(v) {
    const m = v == null ? null : /^\s*(\d{1,3})(?:px)?\s*$/.exec(v);
    if (m) {
      this.style.setProperty('--forgo-tabs-line-width', `${Number(m[1])}px`);
    } else {
      this.style.removeProperty('--forgo-tabs-line-width');
    }
  }
}

customElements.define('forgo-tabs-line', ForgoTabsLine);
