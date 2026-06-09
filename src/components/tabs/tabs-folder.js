/**
 * <forgo-tabs-folder> — file-folder tabs.
 *
 * The active tab joins a content surface like a folder file tab; an
 * optional `separator` draws the rail the tabs hang from. Always
 * fit-content (no span). Independent of the line/box variants (shares
 * only <forgo-tab> and ForgoTabsBase).
 *
 * Attributes: value, orientation(vertical), tab-position(top|bottom for
 * horizontal, left|right for vertical), justify(left|right), separator,
 * overflow, data-color, data-size.
 */
import { css } from '../base.js';
import { ForgoTabsBase } from './tabs-base.js';

const styleSheet = css`
  :host {
    --forgo-tab-radius: 6px 6px 0 0;
    --forgo-tab-pad-x: 14px;
    --forgo-tab-fg-selected: var(--forgo-color-fg, #fafafa);
    --forgo-tab-bg-selected: var(--forgo-tab-surface, var(--forgo-color-bg-1, #111113));
    --forgo-tabs-gap: 3px;
  }
  .tablist { align-items: flex-end; }
  :host([separator]) .tablist {
    border-bottom: 1px solid var(--forgo-color-border, #27272a);
  }
  ::slotted(forgo-tab) {
    border: 1px solid transparent;
    border-bottom: none;
    margin-bottom: -1px;
  }
  ::slotted(forgo-tab[selected]) {
    border-color: var(--forgo-color-border, #27272a);
  }

  /* horizontal, tabs hang from a top rail */
  :host([tab-position="bottom"]) { --forgo-tab-radius: 0 0 6px 6px; }
  :host([tab-position="bottom"]) .tablist { align-items: flex-start; }
  :host([tab-position="bottom"][separator]) .tablist {
    border-bottom: none;
    border-top: 1px solid var(--forgo-color-border, #27272a);
  }
  :host([tab-position="bottom"]) ::slotted(forgo-tab) {
    border: 1px solid transparent;
    border-top: none;
    margin-bottom: 0;
    margin-top: -1px;
  }
  :host([tab-position="bottom"]) ::slotted(forgo-tab[selected]) {
    border-color: var(--forgo-color-border, #27272a);
  }

  /* vertical: folder tabs on the left rail (default) */
  :host([orientation="vertical"]) { --forgo-tab-radius: 6px 0 0 6px; }
  :host([orientation="vertical"]) .tablist { align-items: stretch; }
  :host([orientation="vertical"][separator]) .tablist {
    border-bottom: none;
    border-right: 1px solid var(--forgo-color-border, #27272a);
  }
  :host([orientation="vertical"]) ::slotted(forgo-tab) {
    border: 1px solid transparent;
    border-right: none;
    margin-bottom: 0;
    margin-right: -1px;
    justify-content: flex-start;
  }
  :host([orientation="vertical"][tab-position="right"]) { --forgo-tab-radius: 0 6px 6px 0; }
  :host([orientation="vertical"][tab-position="right"][separator]) .tablist {
    border-right: none;
    border-left: 1px solid var(--forgo-color-border, #27272a);
  }
  :host([orientation="vertical"][tab-position="right"]) ::slotted(forgo-tab) {
    border-right: 1px solid transparent;
    border-left: none;
    margin-right: 0;
    margin-left: -1px;
  }
`;

export class ForgoTabsFolder extends ForgoTabsBase {
  static styleSheet = styleSheet;
}

customElements.define('forgo-tabs-folder', ForgoTabsFolder);
