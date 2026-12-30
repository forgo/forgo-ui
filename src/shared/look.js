/**
 * Look — how a color becomes hover, press, tint, border, and readable text.
 * A theme writes the colors seen at rest; everything here is derived from them
 * where it's used, so setting --forgo-accent on any element moves all of it.
 *
 *   for a fixed intent (name: neutral | accent | success | warn | danger)
 *     rest(name)  hover(name)  active(name)  soft(name)  line(name)
 *     on(name)    text on the solid color: black or white, whichever contrasts more
 *     knob(name)  a white knob on it, black on a color too light to show one
 *     text(name)  the color as text: light enough on dark, dark enough on light
 *   each can be set exactly: --forgo-<name>-hover | -active | -soft | -border | -fg | -text
 *
 *   madeFrom(color)  { soft, text } of any color
 *   tint(name, '30%')   hoverBg  borderHover  overlay  shadow.sm|md|lg
 *   focusRing()    declarations for :focus-visible: a line around it, a little way off
 *   focusInside()  the same just inside its edge, for rows and whatever a scrolling box would cut
 *   focusLine      for a thing that is a line (a divider): a thicker one
 *   focusColor     the color of all three. A theme, or any element, sets --forgo-focus-color | -width | -offset
 *   popupShadow   tip.bg  tip.fg   syntax(role)
 *
 *   for a host with intent / color / variant attributes
 *     intentStyles(fallback)   adopt it: gives the host --_i (its color), --_i-text (as text)
 *     own.hover | active | soft | line | on      the same derivations, of --_i
 *     own.edge                 a border that has to show the color by itself, where line only finishes a tint
 *     variantStyles(fallback)  adopt it after: --_v-bg --_v-fg --_v-bd (fill, text, border), which
 *                              follow :hover and being held (heldByKey for Space) ({ interactive: false }: they don't); set --_v-edge for a resting border
 *     syncLook(host, internals, { variant, intent })   call on connect and on changes:
 *       custom states for the effective variant and intent (`:state(ghost)` also
 *       matches a default), and the `color` attribute (any CSS color)
 *
 * All values are CSS text, for css`…${hover('accent')}…`.
 */
import { setState } from './states.js';

export const INTENTS = ['neutral', 'accent', 'success', 'warn', 'danger'];
export const VARIANTS = ['solid', 'soft', 'outline', 'ghost'];

const FG = 'var(--forgo-fg, light-dark(#18181b, #fafafa))';
const BG = 'var(--forgo-bg, light-dark(#ffffff, #09090b))';
const RAISED = 'var(--forgo-surface-raised, light-dark(#e7e7ea, #232329))';
const BORDER = 'var(--forgo-border, light-dark(#e0e0e4, #27272a))';
const REST = {
  neutral: 'var(--forgo-fg-2, light-dark(#52525b, #a1a1aa))',
  accent: 'var(--forgo-accent, light-dark(#2563eb, #6d9cff))',
  success: 'var(--forgo-success, light-dark(#16a34a, #22c55e))',
  warn: 'var(--forgo-warn, light-dark(#d97706, #f59e0b))',
  danger: 'var(--forgo-danger, light-dark(#dc2626, #ef4444))',
};
const HOVER_SHIFT = 'var(--forgo-hover-shift, 12%)';
const ACTIVE_SHIFT = 'var(--forgo-active-shift, 24%)';
const SOFT = 'var(--forgo-soft-strength, 10%)';

/* ── the formulas ────────────────────────────────────────────────────── */
const darker = (c, by) => `color-mix(in oklab, black ${by}, ${c})`;
const see = (c, by) => `color-mix(in srgb, ${c} ${by}, transparent)`;
/* black and white contrast equally at luminance 0.179, which is lab lightness 49.4;
   the multiplier pushes either side to the end of the scale */
const readable = c => `lab(from ${c} calc((49.4 - l) * 99999) 0 0 / 1)`;
/* a see-through color is judged over the page: near white or near black */
const readableOver = c => `light-dark(lab(from ${c} calc((49.4 - (l * alpha + 100 * (1 - alpha))) * 99999) 0 0 / 1), lab(from ${c} calc((49.4 - l * alpha) * 99999) 0 0 / 1))`;
const asText = c => `light-dark(oklch(from ${c} min(l, 0.47) c h), oklch(from ${c} max(l, 0.72) c h))`;

/** The same from any color, as CSS text: a tint of it, and it as readable text. */
export const madeFrom = c => ({ soft: see(c, SOFT), text: asText(c) });

/* ── fixed intents ───────────────────────────────────────────────────── */
const known = name => { if (!REST[name]) throw new Error(`look: unknown intent "${name}"`); return REST[name]; };
export const rest = name => known(name);
export const hover = name => `var(--forgo-${name}-hover, ${darker(known(name), HOVER_SHIFT)})`;
export const active = name => `var(--forgo-${name}-active, ${darker(known(name), ACTIVE_SHIFT)})`;
export const soft = name => `var(--forgo-${name}-soft, ${see(known(name), SOFT)})`;
export const line = name => `var(--forgo-${name}-border, ${see(known(name), '25%')})`;
export const on = name => `var(--forgo-${name}-fg, ${readable(known(name))})`;
/** a white knob on the solid color, black once the color is nearly white itself */
export const knob = name => `lab(from ${known(name)} calc((78 - l) * 99999) 0 0 / 1)`;
export const text = name => `var(--forgo-${name}-text, ${name === 'neutral' ? known(name) : asText(known(name))})`;

/** An intent's color at any strength: tint('accent', '30%'). */
export const tint = (name, by) => see(known(name), by);

/* ── shared effects ──────────────────────────────────────────────────── */
/* Focus: one line, never two, drawn by the browser as an outline: it follows the corners, shows what's
   behind it in its gap, leaves the thing's own shadow alone, and stays in high-contrast modes. */
export const focusColor = `var(--forgo-focus-color, ${REST.accent})`;
const FOCUS_WIDTH = 'var(--forgo-focus-width, 2px)';
const outline = (color, offset, end) => `outline: ${FOCUS_WIDTH} solid ${color}${end}; outline-offset: ${offset}${end};`;
export const focusRing = ({ important = false } = {}) => outline(focusColor, 'var(--forgo-focus-offset, 2px)', important ? ' !important' : '');
export const focusInside = ({ color = focusColor, important = false } = {}) => outline(color, `calc(-1 * ${FOCUS_WIDTH})`, important ? ' !important' : '');
export const focusLine = `background: ${focusColor}; box-shadow: 0 0 0 1px ${focusColor}; outline: 1px solid transparent;`;
export const hoverBg = `var(--forgo-hover-bg, ${RAISED})`;
export const borderHover = `var(--forgo-border-hover, color-mix(in oklab, ${BORDER} 80%, ${FG}))`;
export const overlay = 'var(--forgo-overlay-bg, light-dark(rgb(24 24 27 / 0.35), rgb(0 0 0 / 0.6)))';
/* a tooltip inverts the page, so it stands out from whatever it's shown over */
/* what names a field, wherever it stands: forgo-form-field's label, a file drop's title */
export const fieldLabel = { fg: `var(--forgo-field-label-fg, ${FG})`, weight: 'var(--forgo-field-label-weight, var(--forgo-weight-medium, 500))' };
/* and what's wrong with it */
export const fieldError = `var(--forgo-field-error-fg, ${text('danger')})`;
export const tip = { bg: `var(--forgo-tip-bg, ${FG})`, fg: `var(--forgo-tip-fg, ${BG})` };
const shade = (box, light, dark) => `${box} light-dark(rgb(24 24 27 / calc(var(--forgo-shadow-strength, 1) * ${light})), rgb(0 0 0 / calc(var(--forgo-shadow-strength, 1) * ${dark})))`;
export const shadow = {
  sm: `var(--forgo-shadow-sm, ${shade('0 1px 2px', 0.08, 0.4)})`,
  md: `var(--forgo-shadow-md, ${shade('0 2px 8px', 0.1, 0.45)})`,
  lg: `var(--forgo-shadow-lg, ${shade('0 4px 12px', 0.14, 0.5)})`,
};

/* popups: dropped away from the anchor and pulled in, so it has faded out by the edge that faces it */
const drop = (y, blur, spread) => `0 calc(var(--_drop, 1) * ${y}px) ${blur}px ${spread}px`;
export const popupShadow = `var(--forgo-popup-shadow, ${shade(drop(12, 24, -8), 0.2, 0.7)}, ${shade(drop(3, 8, -3), 0.12, 0.5)})`;

/* ── code: forgo-rust's roles, one palette for every code component ──── */
const VIOLET = 'light-dark(#7c3aed, #a78bfa)';
const SYNTAX = {
  keyword: text('danger'), fn: text('accent'), tag: text('accent'), type: VIOLET, attr: VIOLET, property: VIOLET,
  string: text('success'), number: text('warn'), entity: text('warn'),
  comment: 'var(--forgo-fg-muted, light-dark(#66666f, #8a8a94))', punct: 'var(--forgo-fg-muted, light-dark(#66666f, #8a8a94))',
};
export const SYNTAX_ROLES = Object.keys(SYNTAX);
export const syntax = role => `var(--forgo-syntax-${role}, ${SYNTAX[role]})`;
/** `.tok-<role> { color: … }` for every role. */
export const syntaxStyles = SYNTAX_ROLES.map(r => `.tok-${r} { color: ${syntax(r)};${r === 'comment' ? ' font-style: italic;' : ''} }`).join('\n');

/* ── a host's own color ──────────────────────────────────────────────── */
export const own = {
  hover: `var(--_i-hover, ${darker('var(--_i)', HOVER_SHIFT)})`,
  active: `var(--_i-active, ${darker('var(--_i)', ACTIVE_SHIFT)})`,
  soft: `var(--_i-soft, ${see('var(--_i)', SOFT)})`,
  line: `var(--_i-line, ${see('var(--_i)', '25%')})`,
  edge: see('var(--_i)', '45%'),
  on: `var(--_i-on, ${readable('var(--_i)')})`,
};

const intentVars = (name, base) => {
  const plain = name === 'neutral';
  return `--_i: ${base}; --_i-hover: var(--forgo-${name}-hover); --_i-active: var(--forgo-${name}-active); --_i-on: var(--forgo-${name}-fg);
    --_i-soft: var(--forgo-${name}-soft${plain ? `, ${RAISED}` : ''}); --_i-line: var(--forgo-${name}-border${plain ? `, ${BORDER}` : ''});
    --_i-text: var(--forgo-${name}-text, ${plain ? FG : asText('var(--_i)')});`;
};

/** An app's own intent is any other word: [intent="vip"] { --forgo-intent: #7c3aed }. */
export function intentStyles(fallback = 'neutral') {
  const custom = `:host([intent]:not(${INTENTS.map(n => `[intent="${n}"]`).join(', ')}))`;
  return [
    `:host { ${intentVars(fallback, REST[fallback])} }`,
    ...INTENTS.map(n => `:host([intent="${n}"]) { ${intentVars(n, REST[n])} }`),
    `${custom} { ${intentVars('intent', `var(--forgo-intent, ${REST.neutral})`)} }`,
  ].join('\n');
}

/* held with the mouse, or with Space (states.js heldByKey) */
export const HELD = ':is(:active, :state(held))';

export function variantStyles(fallback, { interactive = true } = {}) {
  /* state: '' | ':hover' | HELD. Only a hovered or held component pays for
     that state's colors: nothing about it exists the rest of the time. */
  const live = state => (state ? `${state}:not([disabled], :disabled)` : '');      // a disabled host never reacts
  const when = (v, state = '') => (v === fallback
    ? `:host([variant="${v}"]${live(state)}), :host(:not([variant])${live(state)})` : `:host([variant="${v}"]${live(state)})`);
  const moved = (state, shift, exact, solid) => `
  :host(${live(state)}) {
    --_v-bg: var(${exact}, ${see('var(--_i)', shift)});
    --_v-fg: var(${exact}-fg, color-mix(in oklab, ${FG} min(100%, ${shift} * 2), var(--_i-text)));
    ${exact}-fg: ${readableOver(`var(${exact})`)};
  }
  :host(:not([variant="solid"])${live(state)}) { --_v-bd: var(${exact}, var(--_v-edge, transparent)); }
  ${when('soft', state)} { --_v-bg: var(${exact}, ${see('var(--_i)', `calc(${SOFT} + ${shift})`)}); }
  ${when('solid', state)} { --_v-bg: ${solid}; --_v-fg: var(--_i-on, ${readableOver('var(--_v-bg)')}); --_v-bd: var(--_v-bg); }`;
  return `
  :host { --_v-bg: transparent; --_v-fg: var(--_i-text); --_v-bd: var(--_v-edge, transparent); }
  ${when('soft')} { --_v-bg: ${own.soft}; }
  ${when('outline')} { --_v-edge: ${own.edge}; }
  ${when('solid')} { --_v-bg: var(--_i); --_v-fg: ${own.on}; --_v-bd: var(--_i); }
  ${!interactive ? '' : `${moved(':hover', HOVER_SHIFT, '--_i-hover', own.hover)}
  ${moved(HELD, ACTIVE_SHIFT, '--_i-active', own.active)}`}`;
}

/* ── states and the color attribute ──────────────────────────────────── */
const stateName = n => String(n).trim().toLowerCase().replace(/[^a-z0-9-]+/g, '-');

export function syncLook(host, internals, { variant, intent = 'neutral' } = {}) {
  if (!host.isConnected) return;      // once, on connect — not for each attribute on the way there
  const next = [variant && (host.getAttribute('variant') || variant), host.getAttribute('intent') || intent].filter(Boolean).map(stateName);
  const prev = host._lookStates || [];
  for (const s of prev) if (!next.includes(s)) setState(internals, s, false);
  for (const s of next) if (!prev.includes(s)) setState(internals, s, true);
  host._lookStates = next;

  /* a sheet of its own, so the page's style attribute is never touched */
  const color = host.getAttribute('color');
  const valid = color && CSS.supports('color', color);
  if (valid || host._colorSheet) {
    if (!host._colorSheet) {
      host._colorSheet = new CSSStyleSheet();
      host.shadowRoot.adoptedStyleSheets = [...host.shadowRoot.adoptedStyleSheets, host._colorSheet];
    }
    host._colorSheet.replaceSync(valid
      ? `:host([color][color]) { --_i: ${color}; --_i-text: ${asText('var(--_i)')}; --_i-hover: initial; --_i-active: initial; --_i-soft: initial; --_i-line: initial; --_i-on: initial; }` : '');
  }
}
