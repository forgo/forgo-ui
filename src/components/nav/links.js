/** links.js — how a link of yours looks in forgo-nav and forgo-nav-group (nav family only). */
import { css } from '../base.js';
import { focusInside } from '../../shared/look.js';
import { centerText, space } from '../../shared/shape.js';
import { row } from '../../shared/kinds.js';

const FG2 = 'var(--forgo-fg-2, light-dark(#52525b, #a1a1aa))';
/* The links are in your page, where any rule of yours for <a>, or a reset, beats a component's: these few say they're important.
   Their look is still all variables. */
export const linkStyles = css`
  ::slotted(a) {
    display: flex !important; align-items: center; gap: ${space(8)}; box-sizing: border-box; min-width: 0; min-height: var(--forgo-nav-link-h, var(--_nav-h, 30px));
    padding: ${space(4)} var(--forgo-nav-link-pad, ${space(10)}) !important; padding-inline-start: calc(var(--forgo-nav-link-pad, ${space(10)}) + var(--_nav-in, 0px)) !important;
    margin: 0 ${row.inset} !important; border-radius: var(--forgo-nav-link-radius, ${row.boxRadius}); box-shadow: ${row.shadow};
    color: var(--forgo-nav-link-fg, ${FG2}) !important; text-decoration: none !important; font-size: var(--forgo-nav-font-size, var(--_nav-text, var(--forgo-font-size-sm, max(0.875rem, 14px)))); line-height: 1.35;
    overflow-wrap: anywhere; transition: background-color var(--forgo-transition, 150ms ease), color var(--forgo-transition, 150ms ease);
  }
  /* nothing but words: the letters themselves are centered */
  ::slotted(a:not(:has(*))) { display: block !important; ${centerText} }
  ::slotted(a:hover) { background: var(--forgo-nav-link-bg-hover, var(--_nav-hover, ${row.bgHighlighted})); color: var(--forgo-nav-link-fg-hover, var(--_nav-hover-fg, ${row.fgHighlighted})) !important; }
  ::slotted(a:is([aria-current="page"], [aria-current="location"], [aria-current="true"])) {
    background: var(--forgo-nav-link-bg-selected, var(--_nav-chosen, ${row.bgChosen})); box-shadow: var(--_nav-chosen-shadow, ${row.shadowSelected});
    color: var(--forgo-nav-link-fg-selected, var(--_nav-chosen-fg, ${row.fgSelected})) !important; font-weight: var(--forgo-nav-link-weight-selected, var(--forgo-weight-medium, 500));
  }
  ::slotted(a:focus-visible) { ${focusInside({ important: true })} }
  ::slotted(a[aria-current]:focus-visible) { ${focusInside({ color: row.focusSelectedColor, important: true })} }
`;
