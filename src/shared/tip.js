/**
 * Tip — the look of forgo-tooltip, for anything shown as one: the tooltip itself, and
 * the tip that shows cut-off text (shared/cut-text).
 *
 *   tipStyles   adopt it, with popupStyles, and give the panel class="tip"
 */
import { popupShadow, tip } from './look.js';
import { radiusBox, space } from './shape.js';

export const tipStyles = new CSSStyleSheet();
tipStyles.replaceSync(`
  .tip {
    display: none;
    z-index: var(--forgo-z-dropdown, 10000);
    max-width: min(var(--forgo-tooltip-max-width, 280px), 100vw - 16px); width: max-content;
    padding: var(--forgo-tooltip-pad-y, ${space(5)}) var(--forgo-tooltip-pad-x, ${space(9)});
    /* inverted, so it stands out from whatever it's shown over */
    background: var(--forgo-tooltip-bg, ${tip.bg});
    border: var(--forgo-border-width, 1px) solid var(--forgo-tooltip-border, transparent);
    border-radius: var(--forgo-tooltip-radius, ${radiusBox});
    box-shadow: var(--forgo-tooltip-shadow, ${popupShadow});
    font-family: var(--forgo-font-sans, "Inter", system-ui, -apple-system, sans-serif);
    font-size: var(--forgo-tooltip-font-size, var(--forgo-font-size-xs, max(0.8125rem, 13px)));
    color: var(--forgo-tooltip-fg, ${tip.fg});
    line-height: 1.5; overflow-wrap: anywhere;
  }
  .tip.open { display: block; }
`);
