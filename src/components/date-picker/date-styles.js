/** Styles shared by the date, time and datetime pickers (one set of --forgo-date-picker-* variables). */
import { css } from '../base.js';
import { active, hover, hoverBg, line, on, popupShadow, rest, ring, soft, text, tint, tip } from '../../shared/look.js';
import { centerText, fieldLine, fieldPad, headingFont, lineCorner, onLine, panelPad, radiusBox, space, trim } from '../../shared/shape.js';
import { button, edge, field, iconButton, iconButtonStyles, popup, row } from '../../shared/kinds.js';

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
  .zone { ${trim()} flex: none; padding: 0 ${space(4)}; font-size: var(--forgo-font-size-2xs, 0.75rem); color: var(--forgo-fg-muted, light-dark(#66666f, #8a8a94)); white-space: nowrap; }
  .zone:empty { display: none; }

  button {
    display: inline-flex; align-items: center; justify-content: center; box-sizing: border-box;
    padding: 0; border: 0; background: transparent; color: var(--forgo-fg-2, light-dark(#52525b, #a1a1aa));
    cursor: pointer; border-radius: ${radiusBox}; font: inherit;
  }
  button:hover { color: var(--forgo-fg, light-dark(#18181b, #fafafa)); }
  button:focus-visible { outline: none; box-shadow: ${ring}; }
  button svg { width: 15px; height: 15px; }
  .open-btn { border-radius: var(--forgo-date-picker-radius, var(--forgo-radius-control, 4px)); flex: none; width: calc(var(--forgo-date-picker-h, var(--_size-h, 32px)) - 2px); height: 100%; }

  /* what the typed text will become */
  .preview {
    display: none; padding: ${space(4)} ${space(9)}; border: 0; white-space: nowrap; pointer-events: none;
    background: ${tip.bg}; color: ${tip.fg};
    border-radius: ${radiusBox}; font-size: var(--forgo-font-size-xs, 0.8125rem);
  }
  .preview.open { display: block; }
  .preview::after { content: '↵'; margin-inline-start: ${space(8)}; opacity: 0.6; }

  .dialog {
    display: none; z-index: var(--forgo-z-dropdown, 10000);
    background: var(--forgo-date-picker-panel-bg, ${popup.bg}); backdrop-filter: ${popup.backdrop};
    border: 0 solid var(--forgo-date-picker-panel-border, ${popup.border}); ${edge(popup)}
    border-radius: var(--forgo-radius-panel, 4px);
    box-shadow: var(--forgo-date-picker-panel-shadow, ${popupShadow});
    color: var(--forgo-fg, light-dark(#18181b, #fafafa)); font-size: var(--forgo-font-size-sm, 0.875rem);
    max-width: calc(100vw - 16px);
  }
  .dialog.open { display: flex; }
  .main { padding: var(--forgo-date-picker-panel-pad, ${panelPad(space(12))}); }
  .main[hidden], .presets[hidden], .times[hidden], .foot[hidden] { display: none; }

  .presets { display: flex; flex-direction: column; gap: 1px; padding: ${panelPad(space(8))}; border-inline-end: var(--forgo-border-width, 1px) solid var(--forgo-border, light-dark(#e0e0e4, #27272a)); }
  .presets button { display: block; text-align: start; ${centerText} height: var(--forgo-control-h-sm, 28px); padding: 0 ${space(10)}; white-space: nowrap; }
  .presets button:hover { background: var(--forgo-date-picker-bg-hover, ${row.bgHighlighted}); }

  .head { display: flex; align-items: center; justify-content: space-between; margin-bottom: ${space(8)}; }
  ${iconButtonStyles('.head :is(.prev, .next)', { size: 'var(--forgo-control-h, 32px)', glyph: '15px' })}
  .head .jump { height: var(--forgo-control-h, 32px); border-radius: ${button.radius}; }
  .head .jump:hover { background: ${iconButton.bgHover}; }
  .heading { margin: 0; font-size: inherit; font-family: ${headingFont}; font-weight: 600; }
  .heading button { display: block; ${centerText} padding: 0 ${space(10)}; font-weight: inherit; color: inherit; }
  .grids { display: flex; gap: ${space(20)}; }
  table { border-collapse: separate; border-spacing: 0 2px; }
  th {
    width: max(2.7em, var(--forgo-date-picker-day-size, var(--forgo-control-h, 32px))); height: var(--forgo-control-h-sm, 28px); padding: 0;
    font-size: var(--forgo-font-size-2xs, 0.75rem); font-weight: 500; color: var(--forgo-fg-muted, light-dark(#66666f, #8a8a94));
  }
  td { padding: 0; }
  .day {
    width: var(--forgo-date-picker-day-size, var(--forgo-control-h, 32px)); height: var(--forgo-date-picker-day-size, var(--forgo-control-h, 32px)); box-sizing: border-box;
    border-radius: var(--forgo-date-picker-day-radius, ${radiusBox}); color: var(--forgo-fg-2, light-dark(#52525b, #a1a1aa));
    font-variant-numeric: tabular-nums; text-align: center; cursor: pointer; user-select: none; ${centerText}
  }
  .wide .day { width: calc(var(--forgo-date-picker-day-size, var(--forgo-control-h, 32px)) * 7 / 3); height: calc(var(--forgo-date-picker-day-size, var(--forgo-control-h, 32px)) * 1.35); }
  .day:hover { background: var(--forgo-date-picker-bg-hover, ${hoverBg}); color: var(--forgo-fg, light-dark(#18181b, #fafafa)); }
  .day:active { background: var(--forgo-date-picker-bg-active, ${tint('accent', 'var(--forgo-active-shift, 24%)')}); }
  .day[aria-current="date"] { color: var(--forgo-date-picker-fg-today, ${text('accent')}); font-weight: 600; box-shadow: var(--forgo-date-picker-shadow-today, inset 0 0 0 1px var(--forgo-date-picker-border-today, ${line('accent')})); }
  .day.mid { background: var(--forgo-date-picker-bg-range, ${soft('accent')}); border-radius: 0; color: var(--forgo-fg, light-dark(#18181b, #fafafa)); }
  .day.edge { background: var(--forgo-date-picker-bg-selected, ${rest('accent')}); color: var(--forgo-date-picker-fg-selected, ${on('accent')}); }
  .day.edge:hover { background: var(--forgo-date-picker-bg-selected, ${hover('accent')}); }
  .day.edge:active { background: var(--forgo-date-picker-bg-selected, ${active('accent')}); }
  .day.from:not(.to) { border-start-end-radius: 0; border-end-end-radius: 0; }
  .day.to:not(.from) { border-start-start-radius: 0; border-end-start-radius: 0; }
  .day:focus-visible, .time:focus-visible { outline: none; box-shadow: var(--forgo-date-picker-focus-ring, ${ring}); position: relative; z-index: 1; }
  .day[aria-disabled="true"], .time[aria-disabled="true"] { opacity: var(--forgo-disabled-opacity, 0.5); cursor: var(--forgo-disabled-cursor, not-allowed); background: none; }

  .times { display: flex; align-items: stretch; }
  .times:not(:first-child, [hidden] + *) { border-inline-start: var(--forgo-border-width, 1px) solid var(--forgo-border, light-dark(#e0e0e4, #27272a)); }
  .times > div { display: flex; flex-direction: column; min-width: calc(var(--forgo-control-h, 32px) * 2.7); }
  .times h3 { margin: 0; padding: ${space(8)} ${space(12)} ${space(4)}; font-size: var(--forgo-font-size-xs, 0.8125rem); font-weight: 500; color: var(--forgo-fg-muted, light-dark(#66666f, #8a8a94)); }
  .list { flex: 1 1 0; min-height: calc(var(--forgo-control-h-sm, 28px) * 7.5); overflow-y: auto; overscroll-behavior: contain; padding: ${panelPad(space(6))}; scrollbar-width: thin; }
  .time {
    --_h: var(--forgo-control-h-sm, 28px); height: var(--_h); box-sizing: border-box; ${centerText} padding: 0 ${space(8)}; border-radius: ${radiusBox}; cursor: pointer; white-space: nowrap;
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
