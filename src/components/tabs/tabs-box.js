/**
 * <forgo-tabs-box> — segmented "pill" tabs inside a filled track.
 *
 * The active tab reads as a raised pill. Symmetric — no tab-position.
 * Independent of the line/folder variants (shares only <forgo-tab> and
 * ForgoTabsBase).
 *
 * Attributes: value, orientation(vertical), span(fill|fit-content),
 * justify(left|right), overflow, data-color, data-size.
 */
import { css } from '../base.js';
import { ForgoTabsBase } from './tabs-base.js';

const styleSheet = css`
  :host {
    --forgo-tab-radius: 5px;
    --forgo-tab-pad-x: 12px;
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
