/**
 * Underline tabs: tabs sit on a baseline rule, the active one marked by an
 * indicator. ←/→ (↑/↓ vertical; mirrored in RTL), Home/End; one Tab stop.
 *
 *   <forgo-tabs-line value="a" aria-label="Sections">
 *     <forgo-tab value="a" panel="pa">Overview</forgo-tab>
 *     <forgo-tab value="b" panel="pb">Activity</forgo-tab>
 *   </forgo-tabs-line>
 *
 * @tag forgo-tabs-line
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
 * @attr {'top'|'bottom'|'left'|'right'} tab-position - Which edge of the tabs the line runs along: top or bottom (the default) in a row, left or right (the default) in a column. One from the other axis means the default.
 * @attr {number} line-width - Baseline thickness in px (sets --forgo-tabs-line-width).
 * @attr {boolean} no-tooltip - No tooltip when text is cut off.
 */
import { css } from '../base.js';
import { ForgoTabsBase } from './tabs-base.js';
import { rest } from '../../shared/look.js';
import { radiusBox } from '../../shared/shape.js';

const styleSheet = css`
  :host {
    --forgo-tab-radius: ${radiusBox};
    --forgo-tab-bg-selected: transparent;
    --forgo-tab-fg-selected: var(--_tab-on, var(--forgo-fg, light-dark(#18181b, #fafafa)));
    --forgo-tab-indicator: var(--_tab-on, var(--forgo-tabs-line-indicator, ${rest('accent')}));
    --forgo-tabs-gap: 2px;
    /* private: rule + indicator thickness */
    --_lw: var(--forgo-tabs-line-width, 1px);
    --_iw: var(--forgo-tab-indicator-size, max(2px, var(--_lw)));
  }
  /* baseline rule under the strip (horizontal, bottom = default) */
  .tablist { border-bottom: var(--_lw) solid var(--forgo-border, light-dark(#e0e0e4, #27272a)); }
  ::slotted(forgo-tab) { margin-bottom: calc(-1 * var(--_lw)) !important; }
  ::slotted(forgo-tab[selected]) {
    box-shadow: inset 0 calc(-1 * var(--_iw)) 0 0 var(--forgo-tab-indicator, ${rest('accent')});
  }

  .strip { --_pull-end: var(--_lw); }
  :host([tab-position="top"]:not([orientation="vertical"])) .strip { --_pull-end: 0px; --_pull-start: var(--_lw); }

  /* horizontal, indicator on top */
  :host([tab-position="top"]:not([orientation="vertical"])) .tablist {
    border-bottom: none;
    border-top: var(--_lw) solid var(--forgo-border, light-dark(#e0e0e4, #27272a));
  }
  :host([tab-position="top"]:not([orientation="vertical"])) ::slotted(forgo-tab) { margin-bottom: 0 !important; margin-top: calc(-1 * var(--_lw)) !important; }
  :host([tab-position="top"]:not([orientation="vertical"])) ::slotted(forgo-tab[selected]) {
    box-shadow: inset 0 var(--_iw) 0 0 var(--forgo-tab-indicator, ${rest('accent')});
  }

  /* vertical: rule + indicator on the right (default) */
  :host([orientation="vertical"]) .tablist {
    border-bottom: none;
    border-right: var(--_lw) solid var(--forgo-border, light-dark(#e0e0e4, #27272a));
  }
  :host([orientation="vertical"]) ::slotted(forgo-tab) {
    margin-bottom: 0 !important;
    margin-right: calc(-1 * var(--_lw)) !important;
    justify-content: flex-start;
  }
  :host([orientation="vertical"]) ::slotted(forgo-tab[selected]) {
    box-shadow: inset calc(-1 * var(--_iw)) 0 0 0 var(--forgo-tab-indicator, ${rest('accent')});
  }
  /* vertical, indicator on the left */
  :host([orientation="vertical"][tab-position="left"]) .tablist {
    border-right: none;
    border-left: var(--_lw) solid var(--forgo-border, light-dark(#e0e0e4, #27272a));
  }
  :host([orientation="vertical"][tab-position="left"]) ::slotted(forgo-tab) {
    margin-right: 0 !important;
    margin-left: calc(-1 * var(--_lw)) !important;
  }
  :host([orientation="vertical"][tab-position="left"]) ::slotted(forgo-tab[selected]) {
    box-shadow: inset var(--_iw) 0 0 0 var(--forgo-tab-indicator, ${rest('accent')});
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
