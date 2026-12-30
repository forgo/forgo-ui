/**
 * Kinds — the level between "everything" and "this one component". A component looks for its own
 * variable, then its kind's, then the general one:
 *
 *   --forgo-combobox-bg  →  --forgo-field-bg  →  --forgo-bg
 *
 * so a theme draws every field once, and an unusual one apart. Values are CSS text:
 *
 *   css`background: var(--forgo-combobox-bg, ${field.bg});`
 *
 *   field    what you type or pick in
 *   panel    what stands on the page: cards, dialogs, drawers, toolbars
 *   popup    what floats over it: lists, menus, calendars, popovers, and the color of dialogs and drawers
 *   row      one of a list: options, menu entries, tree items (rowStyles(…) for all of it)
 *   mark     checkbox, radio, switch
 *   track    slider, progress, meter
 *   pill     one of the things chosen in a field: multiselect, tags, creatable (select/pills.js)
 *   button   the framed ones, wherever they are; its names are forgo-button's own
 *
 *   edge(kind)               the border's width and style; the color is yours to add
 *   buttonStyles(selector)   a framed button inside another component, the same as forgo-button
 *   iconButtonStyles(sel)    a quiet one with only an icon, the same as forgo-icon-button
 *   kbdStyles(selector)      a key on the keyboard, the same as forgo-kbd
 *   fieldStyles(selector)    a small field inside another component: a box (`sel`) around an <input>;
 *                            plain: no box of its own, for the first row of a popup
 *
 * A finish is a see-through layer over whatever color is there (a gloss, a grain), so one line
 * suits every variant and meaning.
 */
import { borderHover, hover, focusColor, focusInside, focusRing, hoverBg, popupShadow, rest, soft, text } from './look.js';
import { fieldLine, lineCorner, onLine, radiusBox, space, trim, within } from './shape.js';

const BG = 'var(--forgo-bg, light-dark(#ffffff, #09090b))';
const FG = 'var(--forgo-fg, light-dark(#18181b, #fafafa))';
const FG2 = 'var(--forgo-fg-2, light-dark(#52525b, #a1a1aa))';
const SURFACE = 'var(--forgo-surface, light-dark(#f1f1f4, #1a1a1f))';
const RAISED = 'var(--forgo-surface-raised, light-dark(#e7e7ea, #232329))';
const SUNKEN = 'var(--forgo-surface-sunken, light-dark(#f9f9fb, #111113))';
const BORDER = 'var(--forgo-border, light-dark(#e0e0e4, #27272a))';
const WIDTH = 'var(--forgo-border-width, 1px)';
const CONTROL = 'var(--forgo-radius-control, 4px)', PANEL = 'var(--forgo-radius-panel, 4px)';

export const field = {
  bg: `var(--forgo-field-bg, ${BG})`,
  border: `var(--forgo-field-border, ${BORDER})`,
  borderFocus: `var(--forgo-field-border-focus, ${focusColor})`,
  borderWidth: `var(--forgo-field-border-width, ${WIDTH})`,
  radius: `var(--forgo-field-radius, ${CONTROL})`,
  boxRadius: `var(--forgo-field-radius, ${radiusBox})`,          // more than a line high
  shadow: 'var(--forgo-field-shadow, none)',
  ring: `var(--forgo-field-ring, 0 0 0 1px ${focusColor})`,          // with its border: one line, 2px
  shadowInvalid: 'var(--forgo-field-shadow-invalid, var(--forgo-field-shadow, none))',
  ringInvalid: `var(--forgo-field-ring-invalid, 0 0 0 1px ${rest('danger')})`,
};
export const panel = {
  bg: `var(--forgo-panel-bg, ${SUNKEN})`,
  border: `var(--forgo-panel-border, ${BORDER})`,
  borderWidth: `var(--forgo-panel-border-width, ${WIDTH})`,
  borderStyle: 'var(--forgo-panel-border-style, solid)',
  surface: `var(--forgo-panel-bg, ${SURFACE})`,          // a bar of controls: a step stronger
  page: `var(--forgo-panel-bg, ${BG})`,                  // code: the page's own color unless panels have one
  clear: 'var(--forgo-panel-bg, transparent)',           // only outlined, unless panels have a color
  finish: 'var(--forgo-panel-finish, none)',
  shadow: 'var(--forgo-panel-shadow, none)',
};
export const popup = {
  bg: `var(--forgo-popup-bg, ${SUNKEN})`,
  border: `var(--forgo-popup-border, ${BORDER})`,
  borderWidth: `var(--forgo-popup-border-width, ${WIDTH})`,
  borderStyle: 'var(--forgo-popup-border-style, solid)',
  radius: PANEL,
  shadow: popupShadow,
  backdrop: 'var(--forgo-popup-backdrop, none)',
};
const FOCUS_SELECTED = `var(--forgo-row-focus-selected, ${focusColor})`;
export const row = {
  bgHighlighted: `var(--forgo-row-bg-highlighted, ${RAISED})`,
  fgHighlighted: `var(--forgo-row-fg-highlighted, ${FG})`,
  bgSelected: `var(--forgo-row-bg-selected, transparent)`,
  bgChosen: `var(--forgo-row-bg-selected, ${soft('accent')})`,     // where being chosen always showed as a fill
  fgSelected: `var(--forgo-row-fg-selected, ${FG})`,
  shadow: 'var(--forgo-row-shadow, none)',
  shadowSelected: 'var(--forgo-row-shadow-selected, var(--forgo-row-shadow, none))',
  /* on a chosen row filled with the accent, an accent line can't be seen: such a theme names another */
  focus: focusInside(),
  focusSelected: focusInside({ color: FOCUS_SELECTED }),
  focusSelectedColor: FOCUS_SELECTED,
  radius: 'var(--forgo-row-radius, 0px)',
  boxRadius: `var(--forgo-row-radius, ${radiusBox})`,     // rows that were always rounded
  inset: 'var(--forgo-row-inset, 0px)',
};
export const mark = {
  bg: 'var(--forgo-mark-bg, transparent)',
  bgChecked: `var(--forgo-mark-bg-checked, ${rest('accent')})`,
  border: `var(--forgo-mark-border, var(--forgo-fg-muted, light-dark(#66666f, #8a8a94)))`,
  borderWidth: 'var(--forgo-mark-border-width, 1.5px)',
  bgCheckedHover: `var(--forgo-mark-bg-checked, ${hover('accent')})`,
  radius: `var(--forgo-mark-radius, ${CONTROL})`,
  shadow: 'var(--forgo-mark-shadow, none)',
  shadowChecked: 'var(--forgo-mark-shadow-checked, var(--forgo-mark-shadow, none))',
};
export const track = {
  bg: `var(--forgo-track-bg, ${RAISED})`,
  radius: 'var(--forgo-track-radius, 999px)',
  shadow: 'var(--forgo-track-shadow, none)',
  finish: 'var(--forgo-track-finish, none)',
};

export const pill = {
  bg: `var(--forgo-pill-bg, ${soft('accent')})`,
  fg: `var(--forgo-pill-fg, ${text('accent')})`,
  border: 'var(--forgo-pill-border, transparent)',
  borderWidth: 'var(--forgo-pill-border-width, 0px)',
  radius: `var(--forgo-pill-radius, ${within('1px', `var(--_combo-radius, ${field.radius})`)})`,          // parallel to its field's corner
  weight: 'var(--forgo-pill-weight, var(--forgo-weight-medium, 500))',
};

/* ── buttons ─────────────────────────────────────────────────────────── */
export const button = {
  radius: `var(--forgo-button-radius, ${CONTROL})`,
  borderWidth: `var(--forgo-button-border-width, ${WIDTH})`,
  weight: 'var(--forgo-button-weight, var(--forgo-weight-medium, 500))',
  /* one with no variant and no intent */
  plainBg: `var(--forgo-button-plain-bg, ${SURFACE})`,
  plainBgHover: 'var(--forgo-button-plain-bg-hover',               // open: what it falls back to differs
  plainBorder: `var(--forgo-button-plain-border, ${BORDER})`,
  finish: 'var(--forgo-button-finish, none)',
  finishActive: 'var(--forgo-button-finish-active, var(--forgo-button-finish, none))',
  shadow: 'var(--forgo-button-shadow, none)',
  shadowHover: 'var(--forgo-button-shadow-hover, var(--forgo-button-shadow, none))',
  shadowActive: 'var(--forgo-button-shadow-active, var(--forgo-button-shadow, none))',
  press: 'var(--forgo-button-press, none)',
};
export const iconButton = {
  radius: `var(--forgo-icon-button-radius, ${button.radius})`,
  bgHover: `var(--forgo-icon-button-bg-hover, ${hoverBg})`,
};
/* how its words are set */
export const buttonText = `text-transform: var(--forgo-button-case, none); letter-spacing: var(--forgo-button-tracking, inherit);`;
export const scaled = size => `max(12px, ${size} * var(--forgo-button-text-scale, 1))`;

const SM = 'var(--forgo-control-h-sm, 28px)';
const states = (sel, name) => `${sel}:${name}:not(:disabled)`;

export const buttonStyles = (sel, { height = SM, size = 'var(--forgo-font-size-xs, max(0.8125rem, 13px))', pad = space(8) } = {}) => `
  ${sel} {
    display: inline-flex; align-items: center; justify-content: center; gap: ${space(6)}; flex: none; box-sizing: border-box; min-height: ${height}; padding: 0 ${pad}; margin: 0;
    border: 0 solid ${button.plainBorder}; border-width: ${button.borderWidth}; border-radius: ${button.radius};
    background: ${button.finish}, ${button.plainBg}; color: ${FG}; box-shadow: ${button.shadow};
    font-family: inherit; font-size: ${scaled(size)}; font-weight: ${button.weight}; line-height: 1; ${buttonText} white-space: nowrap; cursor: pointer;
    transition: background-color var(--forgo-transition, 150ms ease), border-color var(--forgo-transition, 150ms ease), box-shadow var(--forgo-transition, 150ms ease);
  }
  ${sel} > span { ${trim()} line-height: 1.4; }
  ${states(sel, 'hover')} { background: ${button.finish}, ${button.plainBgHover}, ${hoverBg}); border-color: ${`var(--forgo-button-plain-border-hover, ${borderHover})`}; box-shadow: ${button.shadowHover}; }
  ${states(sel, 'active')} { background: ${button.finishActive}, ${button.plainBgHover}, ${hoverBg}); box-shadow: ${button.shadowActive}; transform: ${button.press}; }
  ${sel}:focus-visible { ${focusRing()} }
  ${sel}[hidden] { display: none; }
  ${sel} svg { width: 14px; height: 14px; flex: none; }`;

export const iconButtonStyles = (sel, { size = SM, glyph = '14px', color = FG2 } = {}) => `
  ${sel} {
    display: inline-flex; align-items: center; justify-content: center; flex: none; box-sizing: border-box; width: ${size}; height: ${size}; padding: 0; margin: 0; border: 0;
    border-radius: ${iconButton.radius}; background: transparent; color: ${color}; cursor: pointer; line-height: 0;
    transition: background-color var(--forgo-transition, 150ms ease), color var(--forgo-transition, 150ms ease);
  }
  ${states(sel, 'hover')} { background: ${iconButton.bgHover}; color: var(--forgo-icon-button-fg-hover, ${FG}); }
  ${states(sel, 'active')} { background: var(--forgo-icon-button-bg-active, ${hoverBg}); transform: ${button.press}; }
  ${sel}:focus-visible { ${focusRing()} }
  ${sel}[hidden] { display: none; }
  ${sel} svg { width: ${glyph}; height: ${glyph}; }`;

/* ── fields ──────────────────────────────────────────────────────────── */
export const fieldStyles = (sel, { height = SM, size = 'var(--forgo-font-size-sm, max(0.875rem, 14px))', pad = space(8), align = 'start', plain = false } = {}) => `
  ${sel} {
    display: flex; box-sizing: border-box; min-width: 0; height: ${height}; font-size: ${size}; cursor: text;
    ${plain ? `color: ${FG};` : `border: 0 solid ${field.border}; border-width: ${field.borderWidth}; border-radius: ${lineCorner(field.radius, height)};
    background: ${field.bg}; color: ${FG}; box-shadow: ${field.shadow};`}
    transition: border-color var(--forgo-transition, 150ms ease), box-shadow var(--forgo-transition, 150ms ease);
  }
  ${sel}::before { ${fieldLine('0')} }
  ${sel} > input {
    ${onLine} flex: 1; min-width: 0; width: 100%; height: 100%; box-sizing: border-box; padding: 0 ${pad}; border: 0; outline: none; background: none;
    color: inherit; font: inherit; font-weight: normal; text-align: ${align}; text-overflow: ellipsis;
  }
  ${sel} > input::placeholder { color: var(--forgo-fg-muted, light-dark(#66666f, #8a8a94)); }
  ${plain ? '' : `${sel}:has(:focus-visible) { border-color: ${field.borderFocus}; box-shadow: ${field.ring}; }`}`;

/* ── a key on the keyboard: forgo-kbd, and <kbd> in prose and hints ───── */
export const kbdStyles = sel => `
  ${sel} {
    display: inline-block; box-sizing: border-box; min-width: 1.65em; padding: 0.1em 0.4em; text-align: center; white-space: nowrap; vertical-align: baseline;
    font-family: var(--forgo-kbd-font, var(--forgo-font-sans, "Inter", system-ui, -apple-system, sans-serif)); font-size: max(12px, 0.8em); font-weight: 500; line-height: min(1.45em, var(--_key-room, 99px) - 0.2em - 2 * max(1px, ${WIDTH})); letter-spacing: normal; text-transform: none;
    color: var(--forgo-kbd-fg, ${FG2}); background: var(--forgo-kbd-bg, ${SURFACE});
    border: 0 solid var(--forgo-kbd-border, ${BORDER}); border-width: max(1px, ${WIDTH}); border-radius: var(--forgo-kbd-radius, min(${CONTROL}, 6px)); box-shadow: var(--forgo-kbd-shadow, 0 1px 0 var(--forgo-kbd-border, ${BORDER}));
  }`;

/* ── edges and rows ──────────────────────────────────────────────────── */
export const edge = kind => `border-width: ${kind.borderWidth}; border-style: ${kind.borderStyle ?? 'solid'};`;

/** On a box around any field: the field gives up its frame, because what it stands in is the frame (a table's cell). */
export const bareField = `--forgo-field-border-width: 0px; --forgo-field-bg: transparent; --forgo-field-radius: 0px; --forgo-field-shadow: none; --forgo-field-ring: 0 0 0 0 transparent; --forgo-field-ring-invalid: 0 0 0 0 transparent; --forgo-field-shadow-invalid: none;`;

/** What a row looks like, highlighted and chosen; layout and rest colors stay the component's. */
export const rowStyles = (sel, { highlighted, selected, hover = true }) => `
  ${sel} { border-radius: ${row.radius}; margin-inline: ${row.inset}; box-shadow: ${row.shadow}; }
  ${hover ? `${sel}:hover, ` : ''}${highlighted} { background: ${row.bgHighlighted}; color: ${row.fgHighlighted}; }
  ${selected} { color: ${row.fgSelected}; box-shadow: ${row.shadowSelected}; }
  ${selected}:not(${highlighted}${hover ? ', :hover' : ''}) { background: ${row.bgSelected}; }
  ${selected}:is(${highlighted}${hover ? ', :hover' : ''}) { background: var(--forgo-row-bg-selected-highlighted, var(--forgo-row-bg-selected, ${row.bgHighlighted})); }`;
