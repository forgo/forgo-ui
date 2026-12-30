/**
 * theme-make.js — themes mixed from hand-made parts (palettes.js). Pure: no DOM (docs only).
 *
 *   mix({ palette, type, shape, density, contrast, character })   → a theme:
 *     { name, look, colors: { bg: [light, dark], … }, radius, panel, border, density, text, shadow, gap, soft, font, character, own, scheme? }
 *     own: { '--forgo-…': value }, changes to one component or one kind (tune.js), over everything else
 *     look: what it was mixed from; scheme: 'light' | 'dark' for one that only comes in one
 *   lookName(look) / lookOf(name)   'fern-editorial-pill-regular-balanced-flat', there and back
 *   surprise(from?, random?)   a mix whose parts suit each other, and unlike the one you have
 *   themeVars(theme)           { '--forgo-bg': 'light-dark(#…, #…)', … }
 *   cleanVars()                takes off what another theme's details set further out
 *   themeCSS(theme, fonts?)    the same as a :root rule, only what differs from the library's own, with its
 *                              fonts from that folder (default ../fonts, next to theme/looks)
 *   blend(a, b, t)             a theme between two (colors in oklab, so no muddy grays halfway)
 *   advice(theme)              what would look or read badly, in words: [{ say, fix: theme → theme, reading }]
 */
import { parse, toHex, contrast } from '../src/shared/color.js';
import { PALETTES, TYPES, SHAPES, DENSITIES, CONTRASTS, READY } from './palettes.js';
import { CHARACTERS } from './characters.js';
import { FONTS, fontFaces, fontStack } from './fonts.js';

/* ── oklab ──────────────────────────────────────────────────────────── */
const toLinear = v => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const toGamma = v => (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055);

function oklabToLinear([L, a, b]) {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3, m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3, s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s];
}
const linearToHex = rgb => { const [r, g, b] = rgb.map(v => toGamma(Math.min(1, Math.max(0, v))) * 255); return toHex({ r, g, b, a: 1 }); };
function hexToOklab(hex) {
  const c = parse(hex), [r, g, b] = [c.r, c.g, c.b].map(v => toLinear(v / 255));
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b), m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b), s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
}
/* lightness, colorfulness, hue → hex; as colorful as a screen can show at that lightness */
function oklch(L, C, h) {
  const at = c => oklabToLinear([L, c * Math.cos(h * Math.PI / 180), c * Math.sin(h * Math.PI / 180)]);
  let c = C;
  while (c > 0.001 && at(c).some(v => v < -0.0005 || v > 1.0005)) c *= 0.94;
  return linearToHex(at(c));
}

const ratio = (a, b) => contrast(parse(a), parse(b));
/* move lightness until it stands out enough from everything it's put on */
function readable(L, C, h, on, needs, step) {
  let hex = oklch(L, C, h);
  for (let i = 0; i < 60 && on.some(bg => ratio(hex, bg) < needs); i++) hex = oklch(L = Math.min(1, Math.max(0, L + step)), C, h);
  return hex;
}

/* ── mixing ─────────────────────────────────────────────────────────── */
export const between = (a, b, t) => { const [p, q] = [hexToOklab(a), hexToOklab(b)]; return linearToHex(oklabToLinear(p.map((v, i) => v + (q[i] - v) * t))); };
export const difference = (a, b) => { const [p, q] = [hexToOklab(a), hexToOklab(b)]; return Math.hypot(...p.map((v, i) => v - q[i])); };
const lch = hex => { const [L, a, b] = hexToOklab(hex); return [L, Math.hypot(a, b), (Math.atan2(b, a) * 180 / Math.PI + 360) % 360]; };
export const colorfulness = hex => lch(hex)[1];
export const hueOf = hex => lch(hex)[2];
/** a hex color, moved lighter or darker until it reads on all of `on` */
export function readableOn(hex, on, needs) {
  const [L, C, h] = lch(hex), step = lch(on[0])[0] > 0.5 ? -0.008 : 0.008;
  return on.every(bg => ratio(hex, bg) >= needs) ? hex : readable(L, C, h, on, needs, step);
}

/* success, warning and danger keep their meaning but give way to the accent: the usual hues if those are clear
   of it and of each other, else the clearest three. Steps in hue, then a little lighter or darker */
const SIGNALS = { success: [150, 163, 138], warn: [72, 85, 62], danger: [25, 14, 34, 4] };
const CLEAR = 0.105;
function signalsFor(accent, on, dark, C) {
  const strong = Math.min(0.2, 0.14 + C), needs = dark ? 4.5 : 3.2, at = { success: dark ? 0.75 : 0.53, warn: dark ? 0.75 : 0.58, danger: dark ? 0.75 : 0.53 };      // on a light page, dark enough for white text
  const [success, warn, danger] = Object.entries(SIGNALS).map(([role, hues]) => [0, dark ? -0.06 : -0.08, 0.07].flatMap(shift =>
    hues.map(h => readable(at[role] + shift, role === 'danger' ? strong + 0.03 : strong, h, on, needs, dark ? 0.01 : -0.01))));
  let best = null;
  for (const s of success) for (const d of danger) for (const w of warn) {
    const least = Math.min(difference(s, accent), difference(w, accent), difference(d, accent), difference(s, w), difference(w, d));
    if (least >= CLEAR) return { success: s, warn: w, danger: d };
    if (!best || least > best.least) best = { least, success: s, warn: w, danger: d };
  }
  return best;
}

function shades([page, ink, accent], dark, c) {
  const C = colorfulness(page);
  const bg = page, at = t => between(page, ink, t);
  /* panels: a step up from a dark page, whiter than a light one */
  const sunken = dark ? at(0.035) : between(page, '#ffffff', C > 0.05 ? 0.4 : 0.55);
  const surface = at(dark ? 0.09 : 0.045), raised = at(dark ? 0.15 : 0.1);
  const all = [bg, surface, raised, sunken];
  const text = (t, needs) => readableOn(between(ink, page, t), all, needs);
  const fill = readableOn(accent, [bg, sunken], c.needs === 7 ? 4.5 : 3.2);
  const { success, warn, danger } = signalsFor(fill, [bg, sunken], dark, C);
  return {
    bg, surface, 'surface-raised': raised, 'surface-sunken': sunken, border: at(c.edge + (dark ? 0.06 : 0)),
    fg: readableOn(ink, all, 7), 'fg-2': text(c.quiet, Math.max(c.needs, 5.2)), 'fg-muted': text(c.muted, c.needs),
    accent: fill, success, warn, danger,
  };
}

const PARTS = { palette: PALETTES, type: TYPES, shape: SHAPES, density: DENSITIES, contrast: CONTRASTS, character: CHARACTERS };
const DEFAULTS = { palette: 'Graphite', type: 'System', shape: 'soft', density: 'regular', contrast: 'balanced', character: 'Plain' };

export const lookName = look => Object.keys(PARTS).map(part => look[part].toLowerCase()).join('-');
/** null when a word in it isn't a part */
export function lookOf(name) {
  const words = String(name).toLowerCase().split('-'), look = {};
  for (const [i, [part, all]] of Object.entries(PARTS).entries()) {
    const found = Object.keys(all).find(key => key.toLowerCase() === words[i]);
    if (words[i] && !found) return null;
    look[part] = found ?? DEFAULTS[part];
  }
  return look;
}

export function mix(choice) {
  const { own = {}, ...parts } = choice, look = { ...DEFAULTS, ...parts }, { light, dark } = PALETTES[look.palette], c = CONTRASTS[look.contrast];
  const [l, d] = [shades(light, false, c), shades(dark, true, c)];
  const { density, text } = DENSITIES[look.density];
  return {
    name: `${look.palette}, ${look.type.toLowerCase()}, ${look.shape}${look.character === 'Plain' ? '' : `, ${look.character.toLowerCase()}`}`, look,
    colors: Object.fromEntries(Object.keys(l).map(role => [role, [l[role], d[role]]])),
    ...SHAPES[look.shape], density, text, soft: c.soft, font: look.type, character: look.character, own: { ...own },
  };
}

/** How different two themes feel: hue, brightness, corners, edges, typeface. */
export function distance(a, b) {
  const [x, y] = [a, b].map(t => [hexToOklab(t.colors.accent[1]), hexToOklab(t.colors.bg[1]), hexToOklab(t.colors.bg[0])]);
  const apart = i => Math.hypot(...x[i].map((v, k) => v - y[i][k]));
  return apart(0) * 3 + apart(1) * 5 + apart(2) * 5 + Math.min(1, Math.abs(Math.min(a.radius, 18) - Math.min(b.radius, 18)) / 12) + (a.font !== b.font ? 0.5 : 0) + (a.character !== b.character ? 0.6 : 0);
}

/** Does a character suit the rest of a look? */
export function suits(character, { palette, type, shape, contrast }) {
  const c = CHARACTERS[character];
  return c.shapes.includes(shape) && c.contrasts.includes(contrast) && c.moods.includes(PALETTES[palette].mood) && (!c.types || c.types.includes(type));
}

/** Only parts that suit each other. `keep`: parts of the look you have that must stay. */
export function surprise(from = PLAIN, random = Math.random, keep = {}) {
  const pick = list => list[Math.floor(random() * list.length)];
  const some = Array.from({ length: 8 }, () => {
    const palette = keep.palette ?? pick(Object.keys(PALETTES)), { types, shapes, contrasts } = PALETTES[palette];
    const look = { palette, type: keep.type ?? pick(types), shape: keep.shape ?? pick(shapes), contrast: keep.contrast ?? pick(contrasts), density: keep.density ?? pick(['compact', 'regular', 'regular', 'roomy']) };
    return mix({ ...look, character: keep.character ?? pick(Object.keys(CHARACTERS).filter(name => suits(name, look))) });
  });
  /* unlike this one, but not the most unlike: that would keep going from one extreme to the other */
  const other = some.filter(t => t.look.palette !== from.look?.palette || keep.palette);
  return other.find(t => distance(t, from) > 1.1) ?? other.reduce((best, t) => (distance(t, from) > distance(best, from) ? t : best), some[0]);
}

/** The library's own look (theme/tokens.css), to start from. */
export const PLAIN = {
  name: 'Plain',
  colors: {
    bg: ['#ffffff', '#09090b'], surface: ['#f1f1f4', '#1a1a1f'], 'surface-raised': ['#e7e7ea', '#232329'], 'surface-sunken': ['#f9f9fb', '#111113'], border: ['#e0e0e4', '#27272a'],
    fg: ['#18181b', '#fafafa'], 'fg-2': ['#52525b', '#a1a1aa'], 'fg-muted': ['#66666f', '#8a8a94'],
    accent: ['#2563eb', '#6d9cff'], success: ['#16a34a', '#22c55e'], warn: ['#d97706', '#f59e0b'], danger: ['#dc2626', '#ef4444'],
  },
  radius: 4, panel: 4, border: 1, density: 1, text: 1, shadow: 1, gap: 0, soft: 10, font: 'System', character: 'Plain', own: {},
};

/* ── out ────────────────────────────────────────────────────────────── */
/* one of our fonts by name, or a CSS list as it is */
const stack = font => (FONTS[font] ? fontStack(font) : font);
const fontsOf = theme => { const { sans, heading, mono } = TYPES[theme.font]; return [sans, heading, mono].filter(f => FONTS[f]); };

const n = v => String(Math.round(v * 1000) / 1000);

/** Its character's own variables: the details, one component at a time. */
export function detailVars(theme) {
  const [light, dark] = theme.colors.accent.map(c => (ratio(c, '#ffffff') >= ratio(c, '#000000') ? '#ffffff' : '#000000'));
  return CHARACTERS[theme.character ?? 'Plain'].vars({ ...theme, on: light === dark ? light : `light-dark(${light}, ${dark})` });
}

/** Everything any character or ready-made look sets, taken off: for a theme worn inside a page that wears another. */
export const cleanVars = () => Object.fromEntries([...Object.values(CHARACTERS).flatMap(c => Object.keys(c.vars({ on: '' }))), ...Object.values(READY).flatMap(r => Object.keys(r.own ?? {}))].map(name => [name, 'initial']));

export function themeVars(theme) {
  return { ...baseVars(theme), ...detailVars(theme), ...theme.own };
}
const MONO = '"SF Mono", "Cascadia Code", "Fira Code", ui-monospace, monospace';      // theme/tokens.css
function baseVars(theme) {
  const vars = Object.fromEntries(Object.entries(theme.colors).map(([role, [l, d]]) => [`--forgo-${role}`, l === d ? l : `light-dark(${l}, ${d})`]));
  const type = TYPES[theme.font];
  return Object.assign(vars, {
    '--forgo-radius-control': `${n(theme.radius)}px`, '--forgo-radius-panel': `${n(theme.panel)}px`, '--forgo-border-width': `${n(theme.border)}px`,
    '--forgo-density': n(theme.density), '--forgo-text-scale': n(theme.text * (type.text ?? 1)),
    '--forgo-shadow-strength': n(theme.shadow), '--forgo-popup-gap': `${n(theme.gap)}px`, '--forgo-soft-strength': `${n(theme.soft)}%`,
    '--forgo-font-sans': stack(type.sans), '--forgo-font-heading': stack(type.heading ?? type.sans), '--forgo-font-mono': type.mono ? stack(type.mono) : MONO, '--forgo-tracking': type.tracking ?? 'normal',
  });
}

const USUAL = themeVars(PLAIN);
/* the steps density and text scale lead to (theme/tokens.css), so a look needs no other file */
const SPACES = { 'space-1': 4, 'space-2': 8, 'space-3': 12, 'space-4': 16, 'space-5': 20, 'space-6': 24, 'space-8': 32, 'control-h-xs': 22, 'control-h-sm': 28, 'control-h': 32, 'control-h-lg': 40 };
const TEXTS = { '2xs': 0.75, xs: 0.8125, sm: 0.875, base: 1, lg: 1.25, xl: 1.75 };
function sizeVars(theme) {
  const text = theme.text * (TYPES[theme.font].text ?? 1), out = {};
  if (theme.density !== 1) for (const [name, px] of Object.entries(SPACES)) out[`--forgo-${name}`] = name === 'space-1' ? `calc(${px}px * var(--forgo-density, 1))` : `round(${px}px * var(--forgo-density, 1), ${name.startsWith('control') ? 2 : 1}px)`;
  if (text !== 1) for (const [name, rem] of Object.entries(TEXTS)) out[`--forgo-font-size-${name}`] = `max(12px, round(max(${rem}rem, ${rem * 16}px) * var(--forgo-text-scale, 1), 1px))`;
  return out;
}
const line = ([name, value]) => `  ${name}: ${value};`;
export function themeCSS(theme, fonts = '../fonts') {
  const vars = baseVars(theme), own = theme.own ?? {}, mine = Object.entries(own), details = Object.entries(detailVars(theme)).filter(([name]) => !(name in own));
  const used = JSON.stringify([details, mine]);                  // what a detail refers to must be there, standing alone
  if (vars['--forgo-font-heading'] === vars['--forgo-font-sans']) delete vars['--forgo-font-heading'];
  for (const [name, value] of Object.entries(vars)) if (USUAL[name] === value && !name.endsWith('font-sans') && !used.includes(`${name})`)) delete vars[name];
  Object.assign(vars, sizeVars(theme));
  const faces = fontFaces(fontsOf(theme), fonts);
  return `/* ${theme.name} */\n:root {\n${theme.scheme ? `  color-scheme: ${theme.scheme};\n` : ''}${Object.entries(vars).map(line).join('\n')}${details.length ? `\n\n  /* details: ${theme.character.toLowerCase()} */\n${details.map(line).join('\n')}` : ''}${mine.length ? `\n\n  /* and these, one by one */\n${mine.map(line).join('\n')}` : ''}\n}${faces ? `\n\n/* its fonts: copy theme/fonts too, and point these at it */\n${faces}` : ''}`;
}

export function blend(a, b, t) {
  const go = (x, y) => x + (y - x) * t;
  /* a pill's 99 is past what can be seen: start from where it stops mattering */
  const round = (x, y) => (t >= 1 ? y : go(Math.min(x, 18), Math.min(y, 18)));
  const near = t < 0.5 ? a : b;
  return {
    name: near.name, look: near.look, scheme: near.scheme, font: near.font, character: near.character, own: near.own,
    colors: Object.fromEntries(Object.keys(b.colors).map(role => [role, [0, 1].map(m => between(a.colors[role][m], b.colors[role][m], t))])),
    radius: round(a.radius, b.radius), ...Object.fromEntries(['panel', 'border', 'density', 'text', 'shadow', 'gap', 'soft'].map(key => [key, go(a[key], b[key])])),
  };
}

/* ── advice ─────────────────────────────────────────────────────────── */
const WORDS = {
  bg: 'the page', surface: 'controls', 'surface-raised': 'highlighted rows', 'surface-sunken': 'panels', border: 'Borders',
  fg: 'Text', 'fg-2': 'Quieter text', 'fg-muted': 'Hints', accent: 'The accent', success: 'success', warn: 'warning', danger: 'danger',
};
const BEHIND = ['bg', 'surface', 'surface-raised', 'surface-sunken'];

export function advice(theme) {
  const out = [], { colors } = theme, modes = ['light', 'dark'].filter(m => !theme.scheme || theme.scheme === m);
  const paint = (role, i, hex) => t => ({ ...t, colors: { ...t.colors, [role]: t.colors[role].map((was, k) => (k === i ? hex : was)) } });
  for (const mode of modes) {
    const i = mode === 'light' ? 0 : 1, of = role => colors[role][i];
    for (const [role, needs] of [['fg', 4.5], ['fg-2', 4.5], ['fg-muted', 4.5]]) {
      const worst = BEHIND.filter(on => ratio(of(role), of(on)) < needs).sort((a, b) => ratio(of(role), of(a)) - ratio(of(role), of(b)))[0];
      if (worst) out.push({ reading: true, say: `${WORDS[role]} ${role === 'fg-muted' ? 'are' : 'is'} hard to read on ${WORDS[worst]} in ${mode}`, fix: paint(role, i, bestOn(of(role), BEHIND.map(of), needs + 0.1)) });
    }
    if (ratio(of('accent'), of('bg')) < 3) out.push({ reading: true, say: `The accent hardly shows on the page in ${mode}`, fix: paint('accent', i, bestOn(of('accent'), [of('bg'), of('surface-sunken')], 3.2)) });
    for (const role of ['success', 'warn', 'danger']) {
      if (difference(of('accent'), of(role)) >= 0.06) continue;
      const other = SIGNALS[role].map(h => { const [L, C] = lch(of(role)); return oklch(L, C, h); }).sort((a, b) => difference(b, of('accent')) - difference(a, of('accent')))[0];
      const far = difference(other, of('accent')) >= 0.06;
      out.push({ say: `The accent looks like ${WORDS[role]} in ${mode}`, fix: far ? paint(role, i, other) : null });
    }
  }
  if (theme.panel < Math.min(theme.radius, 12) - 4) out.push({ say: 'Panels are squarer than what’s in them', fix: t => ({ ...t, panel: Math.min(t.radius, 16) + 2 }) });
  if (28 * theme.density < 24) out.push({ say: 'Small controls are hard to hit with a finger', fix: t => ({ ...t, density: 0.875 }) });
  return out;
}
/* the way that works: a page in the middle may need text to go lighter, or darker */
function bestOn(hex, on, needs) {
  const [L, C, h] = lch(hex), ways = [-0.01, 0.01].map(step => readable(L, C, h, on, needs, step));
  const worst = c => Math.min(...on.map(bg => ratio(c, bg)));
  return ways.sort((a, b) => (worst(b) >= needs) - (worst(a) >= needs) || (worst(a) >= needs ? difference(a, hex) - difference(b, hex) : worst(b) - worst(a)))[0];
}
