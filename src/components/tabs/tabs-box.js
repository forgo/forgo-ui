/**
 * Segmented "pill" tabs inside a filled track; the active tab reads as a raised
 * pill. Same keys and API as <forgo-tabs-line>.
 *
 *   <forgo-tabs-box value="a" aria-label="View">
 *     <forgo-tab value="a">Day</forgo-tab>
 *     <forgo-tab value="b">Week</forgo-tab>
 *   </forgo-tabs-box>
 *
 * @tag forgo-tabs-box
 * @attr {string} value - The selected tab's value.
 * @attr {'horizontal'|'vertical'} [orientation=horizontal] - Layout (and arrow keys).
 * @attr {'fill'|'fit-content'} span - Tab widths: share the whole row, or only as wide as their words. In a column: the whole width, or as wide as the longest.
 * @attr {'left'|'center'|'right'} justify - Where the tabs sit in the row; where the words sit in tabs that fill it, or in a column (default: center; in a column, left).
 * @attr {'scroll'|'menu'|'scroll-menu'} [overflow=scroll] - In a row, when the tabs don't fit: scroll the strip, move them into a "⋯" menu (also with no value), or scroll with a "⋯" menu of what's out of view.
 * @attr {'neutral'|'accent'|'success'|'warn'|'danger'|string} [intent=neutral] - Colors the selected tab.
 * @attr {string} color - Any CSS color for it instead.
 * @attr {'sm'|'md'|'lg'} [size=md] - Size on the shared control scale (passed to the tabs).
 * @attr {boolean} no-tooltip - No tooltip when text is cut off.
 * @event change - Selected by the user (detail { value }).
 * @slot - The <forgo-tab>s.
 * @csspart tablist - The tab row.
 * @csspart strip - The scrolling row (when it scrolls).
 * @csspart overflow - The ⋯ button.
 * @csspart overflow-panel - The overflow menu.
 * @csspart item - Each overflow menu entry.
 */
import { css } from '../base.js';
import { ForgoTabsBase } from './tabs-base.js';
import { focusColor, shadow } from '../../shared/look.js';
import { around, radiusBox, space } from '../../shared/shape.js';

const styleSheet = css`
  :host {
    --forgo-tab-radius: var(--forgo-radius-control, 4px);
    --forgo-tab-fg: var(--forgo-fg-muted, light-dark(#66666f, #8a8a94));
    --forgo-tab-fg-hover: var(--forgo-fg-2, light-dark(#52525b, #a1a1aa));
    --forgo-tab-fg-selected: var(--_tab-on, var(--forgo-tab-track-fg-selected, var(--forgo-fg, light-dark(#18181b, #fafafa))));
    --forgo-tab-focus-selected: var(--forgo-tab-track-focus-selected, ${focusColor});
    --forgo-tab-bg-selected: var(--forgo-tab-track-bg-selected, var(--forgo-surface-sunken, light-dark(#f9f9fb, #111113)));
    --forgo-tabs-gap: 2px;
  }
  .tablist {
    background: var(--forgo-tab-track-bg, var(--forgo-surface-raised, light-dark(#e7e7ea, #232329)));
    box-shadow: var(--forgo-tab-track-shadow, none);
    /* the corners follow the tabs inside */
    border-radius: ${around(space(3))};
    padding: ${space(3)};
  }
  :host([orientation="vertical"]) { --forgo-tab-radius: ${radiusBox}; }
  :host([orientation="vertical"]) .tablist { border-radius: ${around(space(3), radiusBox)}; }
  ::slotted(forgo-tab[selected]) {
    border-radius: var(--forgo-tab-radius);
    box-shadow: var(--forgo-tab-shadow-selected, ${shadow.sm});
  }
`;

export class ForgoTabsBox extends ForgoTabsBase {
  static styleSheet = styleSheet;
}

customElements.define('forgo-tabs-box', ForgoTabsBox);
