/**
 * <forgo-tabs-line> — underline tabs.
 *
 * Tabs sit on a baseline rule; the active tab is marked by an accent
 * indicator. Independent of the box/folder variants (shares only
 * <forgo-tab> and ForgoTabsBase).
 *
 * Attributes: value, orientation(vertical), tab-position(top|bottom for
 * horizontal, left|right for vertical), span(fill|fit-content),
 * justify(left|right), overflow, data-color, data-size.
 */
import { css } from '../base.js';
import { ForgoTabsBase } from './tabs-base.js';

const styleSheet = css`
  :host {
    --forgo-tab-radius: 4px;
    --forgo-tab-pad-x: 14px;
    --forgo-tab-bg-selected: transparent;
    --forgo-tab-fg-selected: var(--forgo-color-fg, #fafafa);
    --forgo-tab-indicator: var(--forgo-color-accent, #6d9cff);
    --forgo-tabs-gap: 2px;
  }
  /* baseline rule under the strip (horizontal, bottom = default) */
  .tablist { border-bottom: 1px solid var(--forgo-color-border, #27272a); }
  ::slotted(forgo-tab) { margin-bottom: -1px; }
  ::slotted(forgo-tab[selected]) {
    box-shadow: inset 0 -2px 0 0 var(--forgo-tab-indicator, #6d9cff);
  }

  /* horizontal, indicator on top */
  :host([tab-position="top"]) .tablist {
    border-bottom: none;
    border-top: 1px solid var(--forgo-color-border, #27272a);
  }
  :host([tab-position="top"]) ::slotted(forgo-tab) { margin-bottom: 0; margin-top: -1px; }
  :host([tab-position="top"]) ::slotted(forgo-tab[selected]) {
    box-shadow: inset 0 2px 0 0 var(--forgo-tab-indicator, #6d9cff);
  }

  /* vertical: rule + indicator on the right (default) */
  :host([orientation="vertical"]) .tablist {
    border-bottom: none;
    border-right: 1px solid var(--forgo-color-border, #27272a);
  }
  :host([orientation="vertical"]) ::slotted(forgo-tab) {
    margin-bottom: 0;
    margin-right: -1px;
    justify-content: flex-start;
  }
  :host([orientation="vertical"]) ::slotted(forgo-tab[selected]) {
    box-shadow: inset -2px 0 0 0 var(--forgo-tab-indicator, #6d9cff);
  }
  /* vertical, indicator on the left */
  :host([orientation="vertical"][tab-position="left"]) .tablist {
    border-right: none;
    border-left: 1px solid var(--forgo-color-border, #27272a);
  }
  :host([orientation="vertical"][tab-position="left"]) ::slotted(forgo-tab) {
    margin-right: 0;
    margin-left: -1px;
  }
  :host([orientation="vertical"][tab-position="left"]) ::slotted(forgo-tab[selected]) {
    box-shadow: inset 2px 0 0 0 var(--forgo-tab-indicator, #6d9cff);
  }
`;

export class ForgoTabsLine extends ForgoTabsBase {
  static styleSheet = styleSheet;
}

customElements.define('forgo-tabs-line', ForgoTabsLine);
