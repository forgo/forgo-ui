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
 * @attr {'fill'|'fit-content'} span - Tab widths.
 * @attr {'left'|'right'} justify - Align the tabs.
 * @attr {boolean} overflow - Tabs that don't fit move into a ⋯ menu.
 * @attr {'accent'|'success'|'warn'|'danger'|'confidential'} data-color - Selected color (theme/vocabulary.css).
 * @attr {'sm'|'md'|'lg'} [data-size=md] - Size on the shared control scale (passed to the tabs).
 * @event change - Selected by the user (detail { value }).
 * @slot - The <forgo-tab>s.
 * @csspart tablist - The tab row.
 * @csspart overflow - The ⋯ button.
 * @csspart overflow-panel - The overflow menu.
 * @csspart item - Each overflow menu entry.
 */
import { css } from '../base.js';
import { ForgoTabsBase } from './tabs-base.js';

const styleSheet = css`
  :host {
    --forgo-tab-radius: 5px;
    --forgo-tab-fg: var(--forgo-text-muted, #71717a);
    --forgo-tab-fg-hover: var(--forgo-text-2, #a1a1aa);
    --forgo-tab-fg-selected: var(--forgo-text, #fafafa);
    --forgo-tab-bg-selected: var(--forgo-tab-track-active, var(--forgo-surface-sunken, #111113));
    --forgo-tabs-gap: 2px;
  }
  .tablist {
    background: var(--forgo-surface-2, #232329);
    border-radius: var(--forgo-radius-sm, 4px);
    padding: 3px;
  }
  :host([orientation="vertical"]) .tablist { padding: 3px; }
  ::slotted(forgo-tab[selected]) {
    box-shadow: var(--forgo-tab-shadow-selected, var(--forgo-shadow-sm, 0 1px 2px rgba(0, 0, 0, 0.4)));
  }
`;

export class ForgoTabsBox extends ForgoTabsBase {
  static styleSheet = styleSheet;
}

customElements.define('forgo-tabs-box', ForgoTabsBox);
