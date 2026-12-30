/**
 * File-folder tabs: the active tab joins a content surface; `separator` draws the
 * rail the tabs hang from. Always fit-content. Same keys and API as
 * <forgo-tabs-line>.
 *
 *   <forgo-tabs-folder value="a" separator aria-label="Files">
 *     <forgo-tab value="a">index.html</forgo-tab>
 *     <forgo-tab value="b">app.js</forgo-tab>
 *   </forgo-tabs-folder>
 *
 * @tag forgo-tabs-folder
 * @attr {string} value - The selected tab's value.
 * @attr {'horizontal'|'vertical'} [orientation=horizontal] - Layout (and arrow keys).
 * @attr {'fill'|'fit-content'} span - Tab widths: share the whole row, or only as wide as their words. In a column: the whole width, or as wide as the longest.
 * @attr {'left'|'center'|'right'} justify - Where the tabs sit in the row; where the words sit in tabs that fill it, or in a column (default: center; in a column, left).
 * @attr {'scroll'|'menu'|'scroll-menu'} [overflow=scroll] - In a row, when the tabs don't fit: scroll the strip, move them into a "⋯" menu (also with no value), or scroll with a "⋯" menu of what's out of view.
 * @attr {'neutral'|'accent'|'success'|'warn'|'danger'|string} [intent=neutral] - Colors the selected tab.
 * @attr {string} color - Any CSS color for it instead.
 * @attr {'sm'|'md'|'lg'} [size=md] - Size on the shared control scale (passed to the tabs).
 * @event change - Selected by the user (detail { value }).
 * @slot - The <forgo-tab>s.
 * @csspart tablist - The tab row.
 * @csspart strip - The scrolling row (when it scrolls).
 * @csspart overflow - The ⋯ button.
 * @csspart overflow-panel - The overflow menu.
 * @csspart item - Each overflow menu entry.
 * @attr {'top'|'bottom'|'left'|'right'} tab-position - Which side of the content the tabs sit on: top (the default) or bottom in a row, left (the default) or right in a column. One from the other axis means the default.
 * @attr {boolean} separator - Draw the rail.
 * @attr {boolean} no-tooltip - No tooltip when text is cut off.
 */
import { css } from '../base.js';
import { ForgoTabsBase } from './tabs-base.js';
import { radiusBox } from '../../shared/shape.js';

const styleSheet = css`
  :host {
    --_r: calc(${radiusBox} + 2px);
    --forgo-tab-radius: var(--_r) var(--_r) 0 0;
    --forgo-tab-fg-selected: var(--_tab-on, var(--forgo-fg, light-dark(#18181b, #fafafa)));
    --forgo-tab-bg-selected: var(--forgo-tab-surface, var(--forgo-surface-sunken, light-dark(#f9f9fb, #111113)));
    --forgo-tabs-gap: 3px;
  }
  .tablist { align-items: flex-end; }
  :host([separator]) .tablist {
    border-bottom: var(--forgo-border-width, 1px) solid var(--forgo-border, light-dark(#e0e0e4, #27272a));
  }
  ::slotted(forgo-tab) {
    border-radius: var(--forgo-tab-radius);
    border: var(--forgo-border-width, 1px) solid transparent;
    border-bottom: none;
    margin-bottom: -1px !important;
  }
  ::slotted(forgo-tab[selected]) {
    border-color: var(--forgo-border, light-dark(#e0e0e4, #27272a));
  }

  .strip { --_pull-end: 1px; }
  :host([tab-position="bottom"]:not([orientation="vertical"])) .strip { --_pull-end: 0px; --_pull-start: 1px; }

  /* horizontal, tabs hang from a top rail */
  :host([tab-position="bottom"]:not([orientation="vertical"])) { --forgo-tab-radius: 0 0 var(--_r) var(--_r); }
  :host([tab-position="bottom"]:not([orientation="vertical"])) .tablist { align-items: flex-start; }
  :host([tab-position="bottom"][separator]:not([orientation="vertical"])) .tablist {
    border-bottom: none;
    border-top: var(--forgo-border-width, 1px) solid var(--forgo-border, light-dark(#e0e0e4, #27272a));
  }
  :host([tab-position="bottom"]:not([orientation="vertical"])) ::slotted(forgo-tab) {
    border: var(--forgo-border-width, 1px) solid transparent;
    border-top: none;
    margin-bottom: 0 !important;
    margin-top: -1px !important;
  }
  :host([tab-position="bottom"]:not([orientation="vertical"])) ::slotted(forgo-tab[selected]) {
    border-color: var(--forgo-border, light-dark(#e0e0e4, #27272a));
  }

  /* vertical: folder tabs on the left rail (default) */
  :host([orientation="vertical"]) { --forgo-tab-radius: var(--_r) 0 0 var(--_r); }
  :host([orientation="vertical"]) .tablist { align-items: stretch; }
  :host([orientation="vertical"][separator]) .tablist {
    border-bottom: none;
    border-right: var(--forgo-border-width, 1px) solid var(--forgo-border, light-dark(#e0e0e4, #27272a));
  }
  :host([orientation="vertical"]) ::slotted(forgo-tab) {
    border: var(--forgo-border-width, 1px) solid transparent;
    border-right: none;
    margin-bottom: 0 !important;
    margin-right: -1px !important;
    justify-content: flex-start;
  }
  :host([orientation="vertical"]) ::slotted(forgo-tab[selected]) { border-block-color: var(--forgo-border, light-dark(#e0e0e4, #27272a)); border-left-color: var(--forgo-border, light-dark(#e0e0e4, #27272a)); }
  :host([orientation="vertical"][tab-position="right"]) { --forgo-tab-radius: 0 var(--_r) var(--_r) 0; }
  :host([orientation="vertical"][tab-position="right"][separator]) .tablist {
    border-right: none;
    border-left: var(--forgo-border-width, 1px) solid var(--forgo-border, light-dark(#e0e0e4, #27272a));
  }
  :host([orientation="vertical"][tab-position="right"]) ::slotted(forgo-tab) {
    border-right: var(--forgo-border-width, 1px) solid transparent;
    border-left: none;
    margin-right: 0 !important;
    margin-left: -1px !important;
  }
  :host([orientation="vertical"][tab-position="right"]) ::slotted(forgo-tab[selected]) { border-right-color: var(--forgo-border, light-dark(#e0e0e4, #27272a)); }
`;

export class ForgoTabsFolder extends ForgoTabsBase {
  static styleSheet = styleSheet;
}

customElements.define('forgo-tabs-folder', ForgoTabsFolder);
