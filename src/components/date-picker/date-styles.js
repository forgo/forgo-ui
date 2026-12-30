/** Styles shared by the date, time and datetime pickers (one set of --forgo-date-picker-* variables). */
import { css } from '../base.js';
import { focusRing, hover, on, popupShadow, rest, text, tip } from '../../shared/look.js';
import { centerText, fieldLine, fieldPad, lineCorner, onLine, panelPad, radiusBox, space, trim } from '../../shared/shape.js';
import { button, edge, field, popup, row } from '../../shared/kinds.js';

const RADIUS = `var(--forgo-date-picker-radius, ${field.radius})`;
export const dateStyles = css`
  :host { display: inline-block; max-width: 100%; }
  .control {
    display: flex; align-items: center;
    height: var(--forgo-date-picker-h, var(--_size-h, 32px)); box-sizing: border-box;
    border: 0 solid var(--forgo-date-picker-border, ${field.border}); ${edge(field)}
    border-radius: ${lineCorner(RADIUS, 'var(--forgo-date-picker-h, var(--_size-h, 32px))')};
    background: var(--forgo-date-picker-bg, ${field.bg});
    box-shadow: ${field.shadow};
    transition: border-color var(--forgo-transition, 150ms ease), box-shadow var(--forgo-transition, 150ms ease);
  }
  .control:has(.field:focus-visible) { border-color: ${field.borderFocus}; box-shadow: var(--forgo-date-picker-focus-ring, ${field.ring}); }
  :host(:state(invalid)) .control { border-color: ${rest('danger')}; }
  :host(:state(invalid)) .control:not(:has(.field:focus-visible)) { box-shadow: ${field.shadowInvalid}; }

  /* as wide as the longest text its format can give: hidden lines in the same cell, measured by the browser */
  .box {
    display: grid; flex: 1; min-width: 0; height: 100%;
    color: var(--forgo-date-picker-fg, var(--forgo-fg, light-dark(#18181b, #fafafa)));
    font-family: var(--forgo-date-picker-font, var(--forgo-font-sans, "Inter", system-ui, -apple-system, sans-serif));
    font-size: var(--forgo-date-picker-font-size, var(--_size-text, 0.875rem)); font-variant-numeric: tabular-nums;
  }
  .box::after, .field { grid-area: 1 / 1; box-sizing: border-box; padding: 0 2px 0 ${fieldPad('var(--forgo-date-picker-h, var(--_size-h, 32px))', RADIUS)}; font: inherit; font-weight: normal; font-variant-numeric: inherit; }
  .box::before { grid-area: 1 / 1; ${fieldLine('calc(var(--forgo-date-picker-h, var(--_size-h, 32px)) - 2 * var(--forgo-border-width, 1px))')} height: auto; }
  .box::after { content: attr(data-reserve); white-space: pre; height: 0; overflow: hidden; visibility: hidden; padding-inline-end: ${space(4)}; }
  .field { width: 100%; min-width: 0; height: 100%; ${onLine} border: 0; outline: none; background: transparent; color: inherit; }
  .field::placeholder { color: var(--forgo-fg-muted, light-dark(#66666f, #8a8a94)); }
  .zone { ${trim()} flex: none; padding: 0 ${space(4)}; font-size: var(--_size-note, 0.8125rem); color: var(--forgo-fg-muted, light-dark(#66666f, #8a8a94)); white-space: nowrap; }
  .zone:empty { display: none; }

  button {
    display: inline-flex; align-items: center; justify-content: center; box-sizing: border-box;
    padding: 0; border: 0; background: transparent; color: var(--forgo-fg-2, light-dark(#52525b, #a1a1aa));
    cursor: pointer; border-radius: ${radiusBox}; font: inherit;
  }
  button:hover { color: var(--forgo-fg, light-dark(#18181b, #fafafa)); }
  button:focus-visible { ${focusRing()} }
  button svg { width: 15px; height: 15px; }
  .open-btn { border-radius: var(--forgo-date-picker-radius, var(--forgo-radius-control, 4px)); flex: none; width: calc(var(--forgo-date-picker-h, var(--_size-h, 32px)) - 2px); height: 100%; }

  /* what the typed text will become */
  .preview {
    display: none; padding: ${space(4)} ${space(9)}; border: 0; white-space: nowrap; pointer-events: none;
    background: ${tip.bg}; color: ${tip.fg};
    border-radius: ${radiusBox}; font-size: var(--_size-note, 0.8125rem);
  }
  .preview.open { display: block; }
  .preview::after { content: '↵'; margin-inline-start: ${space(8)}; opacity: 0.6; }

  .dialog {
    --_row: round(var(--_size-h, 32px) * 0.875, 2px);      /* a time, a preset */
    display: none; padding: 0; z-index: var(--forgo-z-dropdown, 10000);         /* the browser gives a popover some */
    background: var(--forgo-date-picker-panel-bg, ${popup.bg}); backdrop-filter: ${popup.backdrop};
    border: 0 solid var(--forgo-date-picker-panel-border, ${popup.border}); ${edge(popup)}
    border-radius: var(--forgo-radius-panel, 4px);
    box-shadow: var(--forgo-date-picker-panel-shadow, ${popupShadow});
    color: var(--forgo-fg, light-dark(#18181b, #fafafa)); font-size: var(--_size-text, 0.875rem);
    max-width: calc(100vw - 16px);
  }
  .dialog.open { display: flex; }
  .main { padding: var(--forgo-date-picker-panel-pad, ${panelPad(space(16))}); }
  .main[hidden], .presets[hidden], .times[hidden], .foot[hidden] { display: none; }

  .presets { display: flex; flex-direction: column; gap: 1px; padding: ${panelPad(space(12))}; border-inline-end: var(--forgo-border-width, 1px) solid var(--forgo-border, light-dark(#e0e0e4, #27272a)); }
  .presets button { display: block; text-align: start; ${centerText} height: var(--_row); padding: 0 ${space(10)}; white-space: nowrap; }
  .presets button:hover { background: var(--forgo-date-picker-bg-hover, ${row.bgHighlighted}); }

  .time:focus-visible { ${focusRing()} position: relative; z-index: 1; }
  .time[aria-disabled="true"] { opacity: var(--forgo-disabled-opacity, 0.5); cursor: var(--forgo-disabled-cursor, not-allowed); background: none; }

  .times { display: flex; align-items: stretch; flex: 1 0 auto; }
  .times:not(:first-child, [hidden] + *) { border-inline-start: var(--forgo-border-width, 1px) solid var(--forgo-border, light-dark(#e0e0e4, #27272a)); }
  .times > div { display: flex; flex-direction: column; flex: 1; min-width: calc(var(--_size-h, 32px) * 2.7); }
  .times > div + div { border-inline-start: var(--forgo-border-width, 1px) solid var(--forgo-border, light-dark(#e0e0e4, #27272a)); }
  /* a row of its own over what scrolls, as a list's search is */
  .times h3 { flex: none; margin: 0; height: calc(var(--_row) + ${space(4)}); box-sizing: border-box; ${centerText} padding: 0 calc(${panelPad(space(6))} + ${space(8)}); border-bottom: var(--forgo-border-width, 1px) solid var(--forgo-border, light-dark(#e0e0e4, #27272a)); font-size: var(--_size-note, 0.8125rem); font-weight: 500; color: var(--forgo-fg-muted, light-dark(#66666f, #8a8a94)); }
  .list { flex: 1 1 0; min-height: calc(var(--_row) * 7.5); overflow-y: auto; overscroll-behavior: contain; padding: ${panelPad(space(6))}; scrollbar-width: thin; }
  .time {
    height: var(--_row); box-sizing: border-box; ${centerText} padding: 0 ${space(8)}; border-radius: ${radiusBox}; cursor: pointer; white-space: nowrap;
    color: var(--forgo-fg-2, light-dark(#52525b, #a1a1aa)); font-variant-numeric: tabular-nums;
  }
  .time:hover { background: var(--forgo-date-picker-bg-hover, ${row.bgHighlighted}); color: var(--forgo-fg, light-dark(#18181b, #fafafa)); }
  .time[aria-selected="true"] { background: var(--forgo-date-picker-bg-selected, ${rest('accent')}); color: var(--forgo-date-picker-fg-selected, ${on('accent')}); }
  @media (max-width: 640px) {
    .dialog.open { flex-wrap: wrap; }
    .presets { flex-flow: row wrap; border-inline-end: 0; }
    .main, .times { flex: 1 1 100%; }
    .grids table { width: 100%; }
    .day { width: auto; }
    .times:not(:first-child, [hidden] + *) { border-inline-start: 0; border-top: var(--forgo-border-width, 1px) solid var(--forgo-border, light-dark(#e0e0e4, #27272a)); }
    .times > div { flex: 1; }
  }
`;
