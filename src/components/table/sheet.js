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
import { pageSheet } from '../../shared/page-sheet.js';
import { focusInside, tint } from '../../shared/look.js';
import { row } from '../../shared/kinds.js';
import { panelPad, space } from '../../shared/shape.js';

export const COLUMNS = 40;          // more than that and the rest are plain
const FG = 'var(--forgo-fg, light-dark(#18181b, #fafafa))', MUTED = 'var(--forgo-fg-muted, light-dark(#66666f, #8a8a94))';
const LINE = 'var(--forgo-table-line, var(--forgo-border, light-dark(#e0e0e4, #27272a)))', WIDTH = 'var(--forgo-border-width, 1px)';
/* see-through, unless rows pass under what stays in place: then it has to cover them */
const BG = 'var(--forgo-table-bg, var(--_bg, transparent))', HEAD = `var(--forgo-table-head-bg, ${BG})`;
const RADIUS = 'var(--forgo-table-radius, var(--forgo-radius-panel, 4px))';
export const SHADE = 'light-dark(rgb(0 0 0 / 0.16), rgb(0 0 0 / 0.6))';   // lint-ok: a shadow
const T = 'forgo-table > table', ROW = `${T} > :is(thead, tbody, tfoot) > tr`, CELL = `${ROW} > :is(th, td)`, BODY = `${T} > tbody > tr`;
const when = s => `forgo-table:where(${s}) > table`;
/* CSS says the direction of an arrow with a picture; this one takes the text's color */
const ARROW = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='2.5' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M12 5v14M6 13l6 6 6-6'/%3E%3C/svg%3E")`;
const each = f => Array.from({ length: COLUMNS }, (_, i) => f(i + 1)).join('\n');

export const dressTable = pageSheet(`
  ${T} { width: 100%; margin: 0; border-collapse: separate; border-spacing: 0; color: var(--forgo-table-fg, ${FG}); font-size: var(--forgo-table-font-size, var(--_text, 0.875rem)); line-height: 1.45; }
  ${T} > caption { caption-side: top; padding: 0 0 ${space(10)}; text-align: start; font-weight: var(--forgo-weight-strong, 600); color: ${FG}; }
  ${CELL} { --_end: var(--forgo-table-pad-x, var(--_x)); box-sizing: border-box; padding-block: var(--forgo-table-pad-y, var(--_y)); padding-inline: var(--forgo-table-pad-x, var(--_x)) calc(var(--_end) + var(--_lack, 0px)); text-align: start; vertical-align: baseline; border: 0 solid ${LINE}; background: ${BG}; }
  ${BODY} > td { min-width: 6ch; }
  ${T} > thead > tr > th { vertical-align: bottom; background: ${HEAD}; color: var(--forgo-table-head-fg, ${MUTED}); font-size: var(--forgo-table-head-font-size, max(12px, 0.94em)); font-weight: var(--forgo-table-head-weight, var(--forgo-weight-strong, 600));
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

  ${when('[lines="none"]')} > :is(thead, tbody, tfoot) > tr > :is(th, td) { border-width: 0; }
  ${when('[lines="grid"]')} > :is(thead, tbody, tfoot) > tr > :is(th, td) + :is(th, td) { border-inline-start-width: ${WIDTH}; }

  /* a color over the cell's own, so a column that stays in place keeps covering what goes under it */
  ${when('[striped]')} > tbody > tr:nth-child(even of :not([hidden])) > :is(th, td) { background: linear-gradient(var(--_tint) 0 0), ${BG}; --_tint: var(--forgo-table-stripe-bg, ${tint('neutral', '7%')}); }
  ${when('[hover]')} > tbody > tr:hover > :is(th, td) { background: linear-gradient(${row.bgHighlighted} 0 0), ${BG}; }

  /* in a frame everything stands off from it, by more where its corners are round */
  ${when('[variant="outline"], [variant="soft"]')} > caption { padding: ${panelPad('var(--_y)', RADIUS)} ${panelPad('var(--_x)', RADIUS)}; }
  ${when('[variant="outline"], [variant="soft"]')} > :is(thead, tbody, tfoot) > tr > :is(th, td):where(:first-child), ${when('[variant="outline"], [variant="soft"]')} > thead > tr > th:first-child > .forgo-sort { padding-inline-start: ${panelPad('var(--_x)', RADIUS)}; }
  ${when('[variant="outline"], [variant="soft"]')} > :is(thead, tbody, tfoot) > tr > :is(th, td):where(:last-child) { --_end: ${panelPad('var(--_x)', RADIUS)}; }

  /* flush with the text around it, where nothing shows an edge */
  ${when(':not([variant="outline"], [variant="soft"], [striped], [hover], [lines="grid"])')} > :is(thead, tbody, tfoot) > tr > :is(th, td):where(:first-child) { padding-inline-start: 0; }
  ${when(':not([variant="outline"], [variant="soft"], [striped], [hover], [lines="grid"])')} > :is(thead, tbody, tfoot) > tr > :is(th, td):where(:last-child) { --_end: 0px; }

  ${when('[sticky]:not([sticky="column"])')} > thead { position: sticky; inset-block-start: var(--forgo-table-sticky-top, 0px); z-index: 3; }
  ${when('[sticky]:not([sticky="column"])')} > tfoot { position: sticky; inset-block-end: 0; z-index: 3; }
  ${when('[sticky="column"], [sticky="both"]')} > :is(thead, tbody, tfoot) > tr > :is(th, td):where(:first-child) { position: sticky; inset-inline-start: 0; z-index: 2; }
  ${when(':is([sticky="column"], [sticky="both"]):state(scrolled)')} > :is(thead, tbody, tfoot) > tr > :is(th, td):where(:first-child) { box-shadow: 1px 0 0 ${LINE}, 6px 0 8px -6px ${SHADE}; clip-path: inset(0 -10px 0 0); }
  ${when(':is([sticky="column"], [sticky="both"]):state(scrolled):dir(rtl)')} > :is(thead, tbody, tfoot) > tr > :is(th, td):where(:first-child) { box-shadow: -1px 0 0 ${LINE}, -6px 0 8px -6px ${SHADE}; clip-path: inset(0 0 0 -10px); }

  /* a heading that sorts is a button that fills its cell */
  ${T} > thead > tr > th:has(> .forgo-sort) { padding: 0; }
  ${T} > thead > tr > th > .forgo-sort {
    display: flex; align-items: flex-end; gap: ${space(4)}; box-sizing: border-box; width: 100%; height: 100%; margin: 0; padding: var(--forgo-table-pad-y, var(--_y)) var(--forgo-table-pad-x, var(--_x)); border: 0; border-radius: 0; background: none; color: inherit;
    font: inherit; letter-spacing: inherit; text-transform: inherit; text-align: inherit; white-space: inherit; cursor: pointer; justify-content: var(--_j, flex-start);
  }
  ${T} > thead > tr > th:last-child > .forgo-sort { padding-inline-end: var(--_end); }
  ${each(n => `${T} > thead > tr > th:nth-child(${n}) > .forgo-sort { --_j: var(--_j${n}); flex-direction: var(--_f${n}, row); }`)}
  ${T} > thead > tr > th > .forgo-sort::after { content: ""; flex: none; width: 1em; height: 1em; margin-block-end: 0.2em; background: currentColor; mask: ${ARROW} center / contain no-repeat; opacity: 0; transition: opacity var(--forgo-transition, 150ms ease), rotate var(--forgo-transition, 150ms ease); }
  ${T} > thead > tr > th > .forgo-sort:hover { color: ${FG}; }
  ${T} > thead > tr > th > .forgo-sort:is(:hover, :focus-visible)::after { opacity: 0.45; }
  ${T} > thead > tr > th > .forgo-sort:focus-visible { ${focusInside()} }
  ${T} > thead > tr > th:is([aria-sort="ascending"], [aria-sort="descending"]) { color: var(--forgo-table-head-fg-sorted, ${FG}); }
  ${T} > thead > tr > th:is([aria-sort="ascending"], [aria-sort="descending"]) > .forgo-sort::after { opacity: 1; }
  ${T} > thead > tr > th[aria-sort="ascending"] > .forgo-sort::after { rotate: 180deg; }
  ${when(':not([variant="outline"], [variant="soft"], [striped], [hover], [lines="grid"])')} > thead > tr > th:first-child > .forgo-sort { padding-inline-start: 0; }

  /* rows that stand for the ones still to come */
  ${T} > tbody.forgo-wait > tr > td > i { display: block; width: var(--_long, 70%); height: 0.72em; margin-block: 0.36em; border-radius: 0.36em; background: ${tint('neutral', '22%')}; animation: forgo-wait 1.6s ease-in-out infinite; }
  @keyframes forgo-wait { 50% { opacity: 0.5; } }
  ${when('[loading]')} > tbody:not(.forgo-wait) { opacity: 0.55; transition: opacity var(--forgo-transition, 150ms ease); }

  /* no room: each row a card, its cells under each other with their column's name before them */
  ${when(':state(cards)')}, ${when(':state(cards)')} > :is(tbody, tfoot), ${when(':state(cards)')} > caption { display: block; }
  ${when(':state(cards)')} > thead { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
  ${when(':state(cards)')} > :is(tbody, tfoot) > tr { display: block; padding: var(--forgo-table-pad-y, var(--_y)) var(--forgo-table-pad-x, var(--_x)); margin-block-end: ${space(10)}; border: ${WIDTH} solid ${LINE}; border-radius: var(--forgo-table-radius, var(--forgo-radius-panel, 4px)); background: ${BG}; }
  ${when(':state(cards)')} > :is(tbody, tfoot) > tr > :is(th, td) { position: static; display: grid; grid-template-columns: minmax(6em, 38%) minmax(0, 1fr); column-gap: ${space(12)}; padding: ${space(4)} 0; border-width: 0; background: none; text-align: start; white-space: normal; box-shadow: none; }
  ${when(':state(cards)')} > :is(tbody, tfoot) > tr > :is(th, td)::before { color: ${MUTED}; font-weight: 400; }
  ${when(':state(cards)')} > :is(tbody, tfoot) > tr > :is(th, td):where(:first-child) { display: block; font-weight: var(--forgo-weight-strong, 600); color: ${FG}; }
  ${each(n => `${when(':state(cards)')} > tbody > tr > :is(th, td):where(:nth-child(${n + 1}))::before { content: var(--_h${n + 1}, ""); }`)}

  @media print {
    ${T} > thead { display: table-header-group; }
    ${T} > :is(thead, tfoot), ${ROW} > :is(th, td) { position: static !important; box-shadow: none !important; }
    ${ROW} { break-inside: avoid; }
    ${T} > thead > tr > th > .forgo-sort::after { display: none; }
  }
  @media (prefers-reduced-motion: reduce) { ${T} > tbody.forgo-wait > tr > td > i { animation: none; } }
`);
