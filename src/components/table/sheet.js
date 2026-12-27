/**
 * sheet.js — how forgo-table dresses the <table> in it (table family only). The table is yours, in
 * the page, so this goes into the page (shared/page-sheet.js). Every selector goes from forgo-table
 * down by single steps to its own table, rows and cells: nothing in a cell is touched. They weigh
 * no more than the element names in them, so a reset like td { padding: 0 } loses and any class of
 * yours wins.
 *
 * What a column needs (its side, whether it shows, its name on a card) comes from variables that
 * the component sets on itself, by number: --_a3 is the third column's side. So no cell needs an
 * attribute, and rows you add later are right at once.
 */
import { matchColors } from '../../shared/match.js';
import { pageSheet } from '../../shared/page-sheet.js';
import { focusInside, focusLine, focusRing, hoverBg, on, rest, tint } from '../../shared/look.js';
import { mark, panel, row } from '../../shared/kinds.js';
import { panelPad, radiusBox, space } from '../../shared/shape.js';

export const COLUMNS = 40;          // more than that and the rest are plain
const FG = 'var(--forgo-fg, light-dark(#18181b, #fafafa))', MUTED = 'var(--forgo-fg-muted, light-dark(#66666f, #8a8a94))';
const LINE = 'var(--forgo-table-line, var(--forgo-border, light-dark(#e0e0e4, #27272a)))', WIDTH = 'var(--forgo-border-width, 1px)';
/* The table's color is painted once, by the frame behind the cells: a look may have see-through panels, and twice would be
   another color. Only cells that others pass under paint it again, over the page's own, so nothing shows through. */
const BG = 'var(--forgo-table-bg, var(--_bg, transparent))', BASE = 'var(--_base, transparent)', SOLID = `linear-gradient(${BG} 0 0), var(--forgo-bg, light-dark(#ffffff, #09090b))`;
const RADIUS = 'var(--forgo-table-radius, var(--forgo-radius-panel, 4px))';
export const SHADE = 'light-dark(rgb(0 0 0 / 0.16), rgb(0 0 0 / 0.6))';   // lint-ok: a shadow
const T = 'forgo-table > table', ROW = `${T} > :is(thead, tbody, tfoot) > tr`, CELL = `${ROW} > :is(th, td)`, BODY = `${T} > tbody > tr`;
const when = s => `forgo-table:where(${s}) > table`;
/* CSS says the direction of an arrow with a picture; this one takes the text's color */
const ARROW = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='2.5' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M12 5v14M6 13l6 6 6-6'/%3E%3C/svg%3E")`;
const mask = d => `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='STROKE' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='${d}'/%3E%3C/svg%3E")`.replace('STROKE', '2.5');
const CHECK = mask('M20 6 9 17l-5-5'), DASH = mask('M5 12h14'), CHEVRON = mask('m9 18 6-6-6-6'), FUNNEL = mask('M3 5h18l-7 8.5V20l-4-2v-4.5Z'), PENCIL = mask('M17 3a2.8 2.8 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z');
/** A checkbox or radio of the browser's own, in the theme's marks. */
export const checkStyles = sel => `
  ${sel} { appearance: none; flex: none; display: inline-grid; place-items: center; box-sizing: border-box; width: 16px; height: 16px; margin: 0; border: ${mark.borderWidth} solid ${mark.border}; border-radius: min(${mark.radius}, 5px); background: ${mark.bg}; box-shadow: ${mark.shadow}; cursor: pointer; }
  ${sel}[type="radio"] { border-radius: 50%; }
  ${sel}:is(:checked, :indeterminate) { background: ${mark.bgChecked}; border-color: ${mark.bgChecked}; box-shadow: ${mark.shadowChecked}; }
  ${sel}::after { content: ""; width: 12px; height: 12px; background: ${on('accent')}; mask: ${CHECK} center / contain no-repeat; opacity: 0; }
  ${sel}[type="radio"]::after { width: 6px; height: 6px; border-radius: 50%; mask: none; }
  ${sel}:is(:checked, :indeterminate)::after { opacity: 1; }
  ${sel}:indeterminate:not([type="radio"])::after { mask-image: ${DASH}; }
  ${sel}:focus-visible { ${focusRing()} }
  ${sel}:disabled { opacity: var(--forgo-disabled-opacity, 0.5); cursor: var(--forgo-disabled-cursor, not-allowed); }`;
const each = f => Array.from({ length: COLUMNS }, (_, i) => f(i + 1)).join('\n');

export const dressTable = pageSheet(`
  ${T} { width: 100%; margin: 0; border-collapse: separate; border-spacing: 0; color: var(--forgo-table-fg, ${FG}); font-size: var(--forgo-table-font-size, var(--_text, 0.875rem)); line-height: 1.45; }
  ${T} > caption { caption-side: top; padding: 0 0 ${space(10)}; text-align: start; font-weight: var(--forgo-weight-strong, 600); color: ${FG}; }
  ${CELL} { --_base: transparent; --_start: var(--forgo-table-pad-x, var(--_x)); --_end: var(--forgo-table-pad-x, var(--_x)); box-sizing: border-box; padding-block: var(--forgo-table-pad-y, var(--_y)); padding-inline: var(--_start) calc(var(--_end) + var(--_lack, 0px)); text-align: start; vertical-align: baseline; border: 0 solid ${LINE}; background: ${BASE}; }
  ${BODY} > td { min-width: 6ch; }
  ${T} > thead > tr > th { vertical-align: bottom; background: linear-gradient(var(--forgo-table-head-bg, transparent) 0 0), ${BASE}; color: var(--forgo-table-head-fg, ${MUTED}); font-size: var(--forgo-table-head-font-size, max(12px, 0.94em)); font-weight: var(--forgo-table-head-weight, var(--forgo-weight-strong, 600));
    text-transform: var(--forgo-table-head-case, none); letter-spacing: var(--forgo-table-head-tracking, normal); white-space: nowrap; border-block-end-width: ${WIDTH}; }
  ${BODY} > th { font-weight: var(--forgo-weight-medium, 500); }
  ${BODY} > :is(th, td) { border-block-end-width: ${WIDTH}; }
  ${T} > tbody:is(:last-child, :has(+ tfoot)) > tr:last-child > :is(th, td) { border-block-end-width: 0; }
  ${T} > tbody + tbody > tr:first-child > :is(th, td) { border-block-start-width: ${WIDTH}; }
  ${T} > tfoot > tr > :is(th, td) { font-weight: var(--forgo-weight-strong, 600); border-block-start-width: ${WIDTH}; }
  ${T} > tfoot > tr + tr > :is(th, td) { border-block-start-width: 0; }

  /* numbers line up digit under digit, and at the end of their column */
  ${each(n => `${ROW} > :is(th, td):where(:nth-child(${n})) { text-align: var(--_a${n}, start); font-variant-numeric: var(--_n${n}, normal); white-space: var(--_w${n}, normal); display: var(--_d${n}, table-cell); }`)}
  ${T} > thead > tr > th { white-space: nowrap; }
  ${when('[one-line]')} > :is(tbody, tfoot) > tr > :is(th, td) { white-space: nowrap; }

  ${when('[lines="none"]')} > :is(thead, tbody, tfoot) > tr > :is(th, td) { border-width: 0; }
  ${when('[lines="grid"]')} > :is(thead, tbody, tfoot) > tr > :is(th, td) + :is(th, td) { border-inline-start-width: ${WIDTH}; }

  /* a color over the cell's own, so a column that stays in place keeps covering what goes under it */
  ${when('[striped]')} > tbody > tr:nth-child(even of :not([hidden], .forgo-detail, .forgo-group)) > :is(th, td) { background: linear-gradient(var(--_tint) 0 0), ${BASE}; --_tint: var(--forgo-table-stripe-bg, ${tint('neutral', '7%')}); }
  ${when('[hover]')} > tbody > tr:hover > :is(th, td) { background: linear-gradient(${row.bgHighlighted} 0 0), ${BASE}; }

  /* in a frame everything stands off from it, by more where its corners are round */
  ${when('[variant="outline"], [variant="soft"]')} > caption { padding: ${panelPad('var(--_y)', RADIUS)} ${panelPad('var(--_x)', RADIUS)}; }
  ${when('[variant="outline"], [variant="soft"]')} > :is(thead, tbody, tfoot) > tr > :is(th, td):where(:first-child) { --_start: ${panelPad('var(--_x)', RADIUS)}; }
  ${when('[variant="outline"], [variant="soft"]')} > :is(thead, tbody, tfoot) > tr > :is(th, td):where(:last-child) { --_end: ${panelPad('var(--_x)', RADIUS)}; }

  /* the cells in the frame's corners are as round as it is, so a color or a focus line on them isn't cut off */
  ${when('[variant="outline"]')} { --_r: max(0px, ${RADIUS} - ${panel.borderWidth}); }
  ${when('[variant="soft"]')} { --_r: ${RADIUS}; }
  ${each(n => `${ROW} > :is(th, td):where(:nth-child(${n})) { --_first: var(--_cs${n}, 0); --_last: var(--_ce${n}, 0); }`)}
  ${when('[variant="outline"], [variant="soft"]')}:where(:not(:has(> caption))) > thead > tr:where(:first-child) > :is(th, td) { border-start-start-radius: calc(var(--_r) * var(--_first)); border-start-end-radius: calc(var(--_r) * var(--_last)); }
  ${when('[variant="outline"], [variant="soft"]')} > :is(tbody, tfoot):where(:nth-last-child(1 of :is(tbody, tfoot))) > tr:where(:nth-last-child(1 of :not([hidden]))) > :is(th, td) { border-end-start-radius: calc(var(--_r) * var(--_first)); border-end-end-radius: calc(var(--_r) * var(--_last)); }

  /* flush with the text around it, where nothing shows an edge */
  ${when(':not([variant="outline"], [variant="soft"], [striped], [hover], [lines="grid"])')} > :is(thead, tbody, tfoot) > tr > :is(th, td):where(:first-child) { --_start: 0px; }
  ${when(':not([variant="outline"], [variant="soft"], [striped], [hover], [lines="grid"])')} > :is(thead, tbody, tfoot) > tr > :is(th, td):where(:last-child) { --_end: 0px; }

  ${when('[sticky]:not([sticky="column"])')} > thead { position: sticky; inset-block-start: var(--forgo-table-sticky-top, 0px); z-index: 3; }
  ${when('[sticky]:not([sticky="column"])')} > tfoot { position: sticky; inset-block-end: 0; z-index: 3; }
  ${when('[sticky]:not([sticky="column"])')} > :is(thead, tfoot) > tr > :is(th, td) { --_base: ${SOLID}; }
  ${when('[sticky="column"], [sticky="both"]')} > :is(thead, tbody, tfoot) > tr > :is(th, td):where(:first-child, .forgo-lead + *) { --_base: ${SOLID}; }
  ${when('[sticky="column"], [sticky="both"]')} > :is(thead, tbody, tfoot) > tr > :is(th, td):where(:first-child) { position: sticky; inset-inline-start: 0; z-index: 2; }
  ${when(':is([sticky="column"], [sticky="both"]):state(scrolled)')} > :is(thead, tbody, tfoot) > tr > :is(th, td):where(:first-child) { box-shadow: 1px 0 0 ${LINE}, 6px 0 8px -6px ${SHADE}; clip-path: inset(0 -10px 0 0); }
  ${when(':is([sticky="column"], [sticky="both"]):state(scrolled):dir(rtl)')} > :is(thead, tbody, tfoot) > tr > :is(th, td):where(:first-child) { box-shadow: -1px 0 0 ${LINE}, -6px 0 8px -6px ${SHADE}; clip-path: inset(0 0 0 -10px); }

  /* a heading that sorts is a button that fills its cell */
  ${T} > thead > tr > th:has(> .forgo-sort) { padding: 0; }
  ${T} > thead > tr > th > .forgo-sort {
    display: flex; align-items: flex-end; gap: ${space(4)}; box-sizing: border-box; width: 100%; height: 100%; margin: 0; padding-block: var(--forgo-table-pad-y, var(--_y)); padding-inline: var(--_start) var(--_end); border: 0; border-radius: inherit; background: none; color: inherit;
    font: inherit; letter-spacing: inherit; text-transform: inherit; text-align: inherit; white-space: inherit; cursor: pointer; justify-content: var(--_j, flex-start);
  }
  ${each(n => `${T} > thead > tr > th:nth-child(${n}) > .forgo-sort { --_j: var(--_j${n}); flex-direction: var(--_f${n}, row); }`)}
  ${T} > thead > tr > th > .forgo-sort::after { content: ""; flex: none; width: 1em; height: 1em; margin-block-end: 0.2em; background: currentColor; mask: ${ARROW} center / contain no-repeat; opacity: 0; transition: opacity var(--forgo-transition, 150ms ease), rotate var(--forgo-transition, 150ms ease); }
  ${T} > thead > tr > th > .forgo-sort:hover { color: ${FG}; }
  ${T} > thead > tr > th > .forgo-sort:is(:hover, :focus-visible)::after { opacity: 0.45; }
  ${T} > thead > tr > th > .forgo-sort:focus-visible { ${focusInside()} }
  ${T} > thead > tr > th:is([aria-sort="ascending"], [aria-sort="descending"]) { color: var(--forgo-table-head-fg-sorted, ${FG}); }
  ${T} > thead > tr > th:is([aria-sort="ascending"], [aria-sort="descending"]) > .forgo-sort::after { opacity: 1; }
  ${T} > thead > tr > th[aria-sort="ascending"] > .forgo-sort::after { rotate: 180deg; }

  ${CELL}[hidden] { display: none; }
  ${ROW}[hidden] { display: none; }

  /* filters, widths and moving columns */
  ${T} > thead > tr > th > .forgo-name, ${T} > thead > tr > th > .forgo-sort > .forgo-name { display: block; min-width: 0; overflow: clip; text-overflow: ellipsis; }
  ${T} > thead > tr > th:has(> .forgo-filter) > .forgo-name { display: inline-block; max-width: calc(100% - var(--_beside)); vertical-align: middle; }
  ${T} > thead > tr > th:has(> .forgo-filter) { --_beside: 25px; }
  ${T} > thead > tr > th:has(> .forgo-filter):has(> .forgo-size) { --_beside: 29px; }
  ${T} > thead > tr > th:has(> .forgo-filter) > .forgo-sort { display: inline-flex; width: auto; max-width: calc(100% - var(--_start) - var(--_beside)); padding-inline: 0; margin-inline-start: var(--_start); vertical-align: bottom; }
  ${T} > thead > tr > th > .forgo-filter + .forgo-sort { max-width: calc(100% - var(--_end) - var(--_beside)); margin-inline: 0 var(--_end); }
  ${T} > thead > tr > th > .forgo-filter { display: inline-grid; place-items: center; box-sizing: border-box; width: 22px; height: 22px; margin: 0 2px calc(var(--forgo-table-pad-y, var(--_y)) - 2px); padding: 0; border: 0; border-radius: ${radiusBox}; background: none; color: inherit; vertical-align: bottom; cursor: pointer; }
  ${T} > thead > tr > th:has(> .forgo-size) > .forgo-filter { margin-inline-end: 6px; }
  ${T} > thead > tr > th:not(:has(> .forgo-sort)) > .forgo-filter { margin-block: -3px; vertical-align: middle; }
  ${T} > thead > tr > th > .forgo-filter::after { content: ""; width: 13px; height: 13px; background: currentColor; mask: ${FUNNEL} center / contain no-repeat; opacity: 0.55; }
  ${T} > thead > tr > th > .forgo-filter:is(:hover, [aria-expanded="true"]) { background: ${hoverBg}; color: ${FG}; }
  ${T} > thead > tr > th > .forgo-filter.forgo-on { color: ${rest('accent')}; }
  ${T} > thead > tr > th > .forgo-filter.forgo-on::after { opacity: 1; background: linear-gradient(currentColor 0 0); mask-image: ${FUNNEL}; }
  ${T} > thead > tr > th > .forgo-filter:focus-visible { ${focusRing()} outline-offset: 0; }
  ${T} > thead > tr > th:has(> .forgo-size) { position: relative; }
  ${T} > thead > tr > th > .forgo-size { position: absolute; inset-block: 0; inset-inline-end: calc(-6px * (1 - var(--_last, 0))); z-index: 1; width: 12px; cursor: col-resize; touch-action: none; }
  /* nothing of its own where there's a line between the columns already; else a short one, to be found by */
  ${T} > thead > tr > th > .forgo-size::after { content: ""; position: absolute; inset-block: 25%; inset-inline-start: calc(6px + 5px * var(--_last, 0)); width: ${WIDTH}; background: ${LINE}; }
  ${when('[lines="grid"]')} > thead > tr > th > .forgo-size::after { background: none; }
  ${T} > thead > tr > th > .forgo-size:is(:hover, .forgo-on)::after { inset-block: 0; inset-inline-start: calc(5px + 4px * var(--_last, 0)); width: calc(${WIDTH} + 1px); background: ${rest('accent')}; }
  ${T} > thead > tr > th > .forgo-size:focus-visible { outline: none; }
  ${T} > thead > tr > th > .forgo-size:focus-visible::after { inset-block: 0; width: 1px; ${focusLine} }
  ${T} > thead > tr > th.forgo-moving { opacity: 0.5; }
  ${when(':state(sized)')} { table-layout: fixed; width: max(100%, var(--_sum, 0px)); }
  ${when(':state(sized)')} > :is(thead, tbody, tfoot) > tr > :is(th, td) { min-width: 0; overflow: clip; text-overflow: ellipsis; }
  ${when(':state(sized)')} > thead > tr > th:has(> .forgo-name, > .forgo-sort), ${when(':state(sized)')} > tbody > tr > td.forgo-editing { overflow: visible; }
  ${when(':state(sized)')} > thead > tr > th:not(:has(> .forgo-name, > .forgo-sort)) { overflow-clip-margin: 7px; }
  ${each(n => `${when(':state(sized)')} > thead > tr > :is(th, td):nth-child(${n}) { width: var(--_s${n}, auto); }`)}

  /* only the rows in view are here: one empty row stands for all above, one for all below */
  ${BODY}.forgo-space > td { height: 0; padding: 0; border: 0; background: none; }

  /* a heading for the rows under it */
  ${BODY}.forgo-group > :is(th, td) { font-weight: var(--forgo-weight-strong, 600); color: ${FG}; background: linear-gradient(${tint('neutral', '9%')} 0 0), ${BASE}; }
  ${BODY}.forgo-group > :is(th, td) > .forgo-fold { display: inline-flex; align-items: baseline; gap: ${space(6)}; margin: 0; padding: 0; border: 0; border-radius: 2px; background: none; color: inherit; font: inherit; letter-spacing: inherit; text-align: start; cursor: pointer; }
  ${BODY}.forgo-group > :is(th, td) > .forgo-fold::before { content: ""; flex: none; align-self: center; width: 14px; height: 14px; background: currentColor; mask: ${CHEVRON} center / contain no-repeat; transition: rotate var(--forgo-transition, 150ms ease); }
  ${BODY}.forgo-group > :is(th, td) > .forgo-fold:dir(rtl)::before { rotate: 180deg; }
  ${BODY}.forgo-group > :is(th, td) > .forgo-fold[aria-expanded="true"]::before { rotate: 90deg; }
  ${BODY}.forgo-group > :is(th, td) > .forgo-fold:focus-visible { ${focusRing()} }
  ${BODY}.forgo-group > :is(th, td) > .forgo-many { margin-inline-start: ${space(8)}; font-weight: 400; color: ${MUTED}; }

  /* the cell in front: a box to choose the row, an arrow to open it */
  ${ROW} > .forgo-lead { width: 1px; white-space: nowrap; min-width: 0; padding-inline-end: ${space(4)}; vertical-align: middle; }
  ${when(':state(sized)')} > thead > tr > .forgo-lead { width: var(--_lead, 40px); }
  ${ROW} > .forgo-lead > :is(input, button) { vertical-align: middle; }
  ${ROW} > .forgo-lead > :is(input, button) + :is(input, button) { margin-inline-start: ${space(4)}; }
  ${checkStyles(`${ROW} > .forgo-lead > input`)}
  ${ROW} > .forgo-lead > :is(.forgo-open, .forgo-pencil) { display: inline-grid; place-items: center; width: 22px; height: 22px; padding: 0; border: 0; border-radius: ${radiusBox}; background: none; color: ${MUTED}; cursor: pointer; }
  ${ROW} > .forgo-lead > .forgo-open::after { content: ""; width: 14px; height: 14px; background: currentColor; mask: ${CHEVRON} center / contain no-repeat; transition: rotate var(--forgo-transition, 150ms ease); }
  ${ROW} > .forgo-lead > .forgo-pencil::after { content: ""; width: 14px; height: 14px; background: currentColor; mask: ${PENCIL} center / contain no-repeat; }
  ${ROW} > .forgo-lead > .forgo-open:dir(rtl)::after { rotate: 180deg; }
  ${ROW} > .forgo-lead > .forgo-open[aria-expanded="true"]::after { rotate: 90deg; }
  ${ROW} > .forgo-lead > :is(.forgo-open, .forgo-pencil):hover { background: ${hoverBg}; color: ${FG}; }
  ${ROW} > .forgo-lead > :is(.forgo-open, .forgo-pencil):focus-visible { ${focusRing()} outline-offset: 0; }
  ${BODY}:has(> .forgo-lead > input:checked) > :is(th, td) { background: linear-gradient(${row.bgChosen} 0 0), ${BASE}; }
  ${BODY}.forgo-detail > td { padding-block-start: ${space(4)}; padding-block-end: ${space(16)}; white-space: normal; text-align: start; display: table-cell; }
  ${BODY}:has(+ .forgo-detail:not([hidden])) > :is(th, td) { border-block-end-width: 0; }
  ${when('[sticky="column"], [sticky="both"]')} > :is(thead, tbody, tfoot) > tr > .forgo-lead + :is(th, td) { position: sticky; inset-inline-start: var(--_lead, 40px); z-index: 2; }

  /* rows that stand for the ones still to come */
  ${T} > tbody.forgo-wait > tr > td > i { display: block; width: var(--_long, 70%); height: 0.72em; margin-block: 0.36em; border-radius: 0.36em; background: ${tint('neutral', '22%')}; animation: forgo-wait 1.6s ease-in-out infinite; }
  @keyframes forgo-wait { 50% { opacity: 0.5; } }
  ${when(':state(busy)')} > tbody:not(.forgo-wait) { opacity: 0.55; transition: opacity var(--forgo-transition, 150ms ease); }

  /* no room: each row a card, its cells under each other with their column's name before them */
  ${when(':state(cards)')}, ${when(':state(cards)')} > :is(tbody, tfoot), ${when(':state(cards)')} > caption { display: block; }
  ${when(':state(cards)')} > thead { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
  ${when(':state(cards)')} > :is(tbody, tfoot) > tr { display: block; padding: var(--forgo-table-pad-y, var(--_y)) var(--forgo-table-pad-x, var(--_x)); margin-block-end: ${space(10)}; border: ${WIDTH} solid ${LINE}; border-radius: var(--forgo-table-radius, var(--forgo-radius-panel, 4px)); background: ${BG}; }
  ${when(':state(cards)')} > :is(tbody, tfoot) > tr > :is(th, td) { position: static; display: grid; grid-template-columns: minmax(6em, 38%) minmax(0, 1fr); column-gap: ${space(12)}; padding: ${space(4)} 0; border-width: 0; background: none; text-align: start; white-space: normal; box-shadow: none; }
  ${when(':state(cards)')} > :is(tbody, tfoot) > tr > :is(th, td)::before { color: ${MUTED}; font-weight: 400; }
  ${when(':state(cards)')} > :is(tbody, tfoot) > tr > :is(th, td):where(:first-child) { display: block; font-weight: var(--forgo-weight-strong, 600); color: ${FG}; }
  ${when(':state(cards)')} > tbody > tr { position: relative; }
  ${when(':state(cards)')} > :is(tbody, tfoot) > tr > .forgo-lead { position: absolute; inset-block-start: ${space(6)}; inset-inline-end: ${space(8)}; width: auto; z-index: 1; }
  ${when(':state(cards)')} > :is(tbody, tfoot) > tr > .forgo-lead + :is(th, td) { display: block; font-weight: var(--forgo-weight-strong, 600); color: ${FG}; padding-inline-end: 60px; }
  ${when(':state(cards)')} > tbody > tr > .forgo-lead + :is(th, td)::before { content: none; }
  ${when(':state(cards)')} > tbody > tr[hidden] { display: none; }
  ${each(n => `${when(':state(cards)')} > tbody > tr:not(.forgo-detail) > :is(th, td):where(:nth-child(${n + 1})):not(.forgo-lead + *)::before { content: var(--_h${n + 1}, ""); }`)}

  ${T} ::highlight(forgo-found) { ${matchColors} }

  @media print {
    ${T} > thead { display: table-header-group; }
    ${T} > :is(thead, tfoot), ${ROW} > :is(th, td) { position: static !important; box-shadow: none !important; }
    ${ROW} { break-inside: avoid; }
    ${T} > thead > tr > th > .forgo-sort::after { display: none; }
  }
  @media (prefers-reduced-motion: reduce) { ${T} > tbody.forgo-wait > tr > td > i { animation: none; } }
`);
