/**
 * Shape — space, corners, headings and where text sits in its line, for every component.
 * (Colors and states are shared/look.js.)
 *
 *   space(6)        6px that follows the theme's spacing and density, in whole pixels
 *   radiusBox       the corner of anything taller than one line (a text area, a calendar day,
 *                   a list row, a tooltip): --forgo-radius-box, else the control corner, at
 *                   most 12px. --forgo-radius-control may be a pill; this never is
 *   lineCorner(corner, height)   the corner of a field that a popup joins
 *   within(gap)     the corner of something `gap` inside a rounded panel, so the two run parallel
 *   around(gap)     the other way round: the corner of a box around rounded things
 *   panelPad(pad)   a panel's padding: `pad`, or more when its corner would reach the content
 *   fieldPad(height) the side padding of a one-line field: 8px, more when it's a pill
 *   headingFont     --forgo-font-heading, else the text font
 *   trim(room)      centers the letters themselves in any font: browsers center the font's own
 *                   line, and fonts disagree about where letters sit in it. `room` is kept above
 *                   and below, so the tails of g, p, y survive overflow: hidden. Without
 *                   text-box, text sits where the font puts it.
 *                   With text that ends in "…", use overflow: clip — hidden can still be scrolled
 *   centerText      the same for a box with a height of its own and only text in it (a calendar
 *                   day); not for a flex box, whose text it can't reach
 *   fieldLine(height)   the same for an <input>, which clips a trimmed line: goes on ::before of
 *                   the flex or grid box around it, an empty line as high as the box with its letters
 *                   centered; the input (${onLine}) lines up with it. Same font and size.
 *                   In a grid give the height in full: Safari can't read a percentage there
 *
 * All values are CSS text, for css`gap: ${space(6)}`.
 */
const UNIT = 'var(--forgo-space-1, 4px)';
const STEPS = { 4: 1, 8: 2, 12: 3, 16: 4, 20: 5, 24: 6, 32: 8 };      // steps the theme names

export const space = px => {
  if (!(px >= 0)) throw new Error(`shape: space(${px})`);
  return STEPS[px] > 1 ? `var(--forgo-space-${STEPS[px]}, ${px}px)` : `round(${UNIT} * ${px / 4}, 1px)`;
};

export const radiusBox = 'var(--forgo-radius-box, min(var(--forgo-radius-control, 4px), 12px))';
const PANEL = 'var(--forgo-radius-panel, 4px)';
/* a pill's corner stated as what it is, half the line: with a popup joined to one side, 999px would become the whole line */
export const lineCorner = (corner, height) => `min(${corner}, ${height} / 2)`;
export const within = (gap, corner = PANEL) => `max(0px, ${corner} - ${gap})`;
/** The corner of a box `gap` around one-line things, so it follows theirs; square stays square. */
export const around = (gap, corner = 'var(--forgo-radius-control, 4px)') => `calc(${corner} + min(${corner} * 99, ${gap}))`;
/* a corner of radius r cuts 0.293r into the box, both ways; the rest is air */
export const panelPad = (pad, corner = PANEL) => `max(${pad}, ${corner} * 0.4)`;

/* a pill's curve is deepest at the ends of the line, not in its middle: half of it is enough */
export const fieldPad = (height, corner = 'var(--forgo-radius-control, 4px)') => `max(${space(8)}, min(${corner}, ${height} / 2) * 0.6)`;

export const headingFont = 'var(--forgo-font-heading, var(--forgo-font-sans, "Inter", system-ui, -apple-system, sans-serif))';

export const TEXT_BOX = 'trim-both cap alphabetic';
export const centerText = `align-content: center; text-box: ${TEXT_BOX};`;

/* a zero-width space: a line with a baseline, and nothing in it */
export const fieldLine = height => `content: '\u200b' / ''; flex: none; width: 0; box-sizing: border-box; visibility: hidden; align-self: baseline; height: 100%; min-height: ${height}; ${centerText}`;
/* its box may stand a little past the line's, so it doesn't count toward the height */
export const onLine = 'align-self: baseline; margin-block: -3px;';

export const trim = (room = '0.35em') => `@supports (text-box: ${TEXT_BOX}) { text-box: ${TEXT_BOX}; padding-block: ${room}; }`;
