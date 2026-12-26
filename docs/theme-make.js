/**
 * theme-make.js — themes from a name. Pure: no DOM (docs only).
 *
 *   randomName(random?)      'velvet-moss-42'; from 70 up it's a bold one, with colorful backgrounds
 *   makeTheme(name)          the same name always gives the same theme:
 *     { name, colors: { bg: [light, dark], … }, radius, panel, border, density, shadow, gap, font }
 *     and `scheme: 'light' | 'dark'` for a look that only comes in one
 *   themeVars(theme)         { '--forgo-bg': 'light-dark(#…, #…)', … }
 *   themeCSS(theme)          the same as a :root rule, only what differs from the library's own
 *   blend(a, b, t)           a theme between two (colors in oklab, so no muddy grays halfway)
 *   problems(theme)          text that would be hard to read: [{ mode, what, ratio, needs }]
 *
 * A random theme isn't random everywhere. The hue, how colorful the grays are and the
 * shape are chances; lightness is nearly fixed, and nudged until text can be read.
 */
import { parse, toHex, contrast } from '../src/shared/color.js';

/* ── names and chance ───────────────────────────────────────────────── */
const FIRST = ['velvet', 'quiet', 'copper', 'electric', 'dusty', 'lunar', 'salted', 'neon', 'slow', 'paper', 'wild', 'glass', 'smoked', 'candy',
  'northern', 'static', 'golden', 'midnight', 'powder', 'burnt', 'tidal', 'sugar', 'iron', 'faded', 'ripe', 'solar', 'misty', 'loud', 'silk', 'frozen'];
const SECOND = ['moss', 'comet', 'harbor', 'peach', 'thunder', 'orchid', 'canyon', 'lagoon', 'ember', 'plum', 'static', 'meadow', 'cobalt', 'coral',
  'fog', 'saffron', 'violet', 'cactus', 'marble', 'mango', 'tundra', 'poppy', 'indigo', 'clay', 'fern', 'mirage', 'cherry', 'dune', 'jade', 'aurora'];

export function randomName(random = Math.random) {
  const pick = list => list[Math.floor(random() * list.length)];
  return `${pick(FIRST)}-${pick(SECOND)}-${Math.floor(random() * 90) + 10}`;
}

/* a name → a stream of numbers from 0 to 1, the same every time (FNV-1a, mulberry32) */
function chance(name) {
  let h = 2166136261;
  for (const ch of name) h = Math.imul(h ^ ch.codePointAt(0), 16777619);
  return () => {
    h = (h + 0x6D2B79F5) | 0;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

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

/* ── a theme ────────────────────────────────────────────────────────── */
export const FONTS = {
  System: 'system-ui, sans-serif',
  Rounded: 'ui-rounded, "SF Pro Rounded", "Hiragino Maru Gothic ProN", Quicksand, Nunito, system-ui, sans-serif',
  Humanist: 'Seravek, "Gill Sans Nova", Ubuntu, Calibri, "DejaVu Sans", sans-serif',
  Geometric: 'Avenir, Montserrat, Corbel, "URW Gothic", sans-serif',
  Serif: '"Iowan Old Style", "Palatino Linotype", Palatino, Georgia, serif',
  Slab: 'Rockwell, "Rockwell Nova", "Roboto Slab", "DejaVu Serif", serif',
  Mono: 'ui-monospace, "SF Mono", "Cascadia Code", Consolas, monospace',
};

export function makeTheme(name) {
  const random = chance(name);
  const pick = list => list[Math.floor(random() * list.length)];
  const between = (a, b) => a + random() * (b - a);

  const hue = between(0, 360);
  const bold = /-[7-9]\d$/.test(name);
  const tint = bold ? between(0.09, 0.17) : pick([0.006, 0.012, 0.025, 0.045, 0.07]);              // how colorful the "grays" are
  const accentHue = hue + pick([0, 25, -30, 60, 120, 150, 180, 180, 210]);
  const pop = between(0.13, 0.25);

  const light = { bg: between(0.965, 0.99), surface: 0.945, raised: 0.905, sunken: 0.975, border: 0.855 };
  if (bold) { const l0 = between(0.8, 0.9); Object.assign(light, { bg: l0, sunken: l0 + 0.05, surface: l0 + 0.03, raised: l0 - 0.05, border: l0 - 0.14 }); }
  const dark = { bg: bold ? between(0.24, 0.34) : between(0.13, 0.2) };
  Object.assign(dark, { sunken: dark.bg + 0.03, surface: dark.bg + 0.07, raised: dark.bg + 0.12, border: dark.bg + 0.19 });
  const t = tint, darkTint = bold ? t : Math.min(t, 0.05), seen = bold ? 1 : 0.4;
  const l = { bg: oklch(light.bg, t * seen, hue), surface: oklch(light.surface, t * 0.7, hue), raised: oklch(light.raised, t, hue), sunken: oklch(light.sunken, t * (bold ? 0.6 : 0.4), hue), border: oklch(light.border, t, hue) };
  const d = { bg: oklch(dark.bg, darkTint * (bold ? 1 : 0.7), hue), surface: oklch(dark.surface, darkTint, hue), raised: oklch(dark.raised, darkTint, hue), sunken: oklch(dark.sunken, darkTint * 0.8, hue), border: oklch(dark.border, darkTint, hue) };
  const onLight = [l.bg, l.surface, l.raised, l.sunken], onDark = [d.bg, d.surface, d.raised, d.sunken];
  const text = (Ll, Ld, needs) => [readable(Ll, t, hue, onLight, needs, -0.01), readable(Ld, darkTint * 0.5, hue, onDark, needs, 0.01)];
  const signal = (h, c) => [readable(0.6, c, h, [l.bg, l.sunken], 3.2, -0.01), readable(0.74, c * 0.85, h, [d.bg, d.sunken], 4.5, 0.01)];

  const radius = pick([0, 2, 4, 6, 8, 10, 14, 99]);
  return {
    name,
    colors: {
      bg: [l.bg, d.bg], surface: [l.surface, d.surface], 'surface-raised': [l.raised, d.raised], 'surface-sunken': [l.sunken, d.sunken], border: [l.border, d.border],
      fg: text(0.24, 0.96, bold ? 7 : 9), 'fg-2': text(0.43, 0.8, bold ? 5.2 : 6), 'fg-muted': text(0.52, 0.7, 4.6),
      accent: signal(accentHue, pop), success: signal(between(140, 160), 0.17), warn: signal(between(60, 78), 0.16), danger: signal(between(18, 30), 0.21),
    },
    radius, panel: Math.min(radius, 16) + pick([0, 0, 2, 4]),
    border: pick([1, 1, 1, 1, 2]), density: Math.round(between(0.95, 1.15) * 20) / 20,
    shadow: pick([0, 0.6, 1, 1, 1.6]), gap: pick([0, 0, 4, 6, 8]), font: pick(Object.keys(FONTS)),
  };
}

/** How different two looks feel: hue, brightness, corners, edges, typeface. */
export function distance(a, b) {
  const [x, y] = [a, b].map(t => [hexToOklab(t.colors.accent[1]), hexToOklab(t.colors.bg[1])]);
  const apart = i => Math.hypot(...x[i].map((v, k) => v - y[i][k]));
  return apart(0) * 3 + apart(1) * 5 + Math.min(1, Math.abs(Math.min(a.radius, 18) - Math.min(b.radius, 18)) / 12) + (a.font !== b.font ? 0.5 : 0) + Math.abs(a.border - b.border) * 0.4;
}

/** The most different of a handful of random ones: never two alike in a row. */
export function surprise(from, random = Math.random) {
  const some = Array.from({ length: 10 }, () => makeTheme(randomName(random)));
  return some.reduce((best, t) => (distance(t, from) > distance(best, from) ? t : best));
}

/** The library's own look (theme/tokens.css), to start from. */
export const PLAIN = {
  name: 'plain',
  colors: {
    bg: ['#ffffff', '#09090b'], surface: ['#f1f1f4', '#1a1a1f'], 'surface-raised': ['#e7e7ea', '#232329'], 'surface-sunken': ['#f9f9fb', '#111113'], border: ['#e0e0e4', '#27272a'],
    fg: ['#18181b', '#fafafa'], 'fg-2': ['#52525b', '#a1a1aa'], 'fg-muted': ['#66666f', '#8a8a94'],
    accent: ['#2563eb', '#6d9cff'], success: ['#16a34a', '#22c55e'], warn: ['#d97706', '#f59e0b'], danger: ['#dc2626', '#ef4444'],
  },
  radius: 4, panel: 4, border: 1, density: 1, shadow: 1, gap: 0, font: 'System',
};

/* ── out ────────────────────────────────────────────────────────────── */
const n = v => String(Math.round(v * 100) / 100);

export function themeVars(theme) {
  const vars = Object.fromEntries(Object.entries(theme.colors).map(([role, [l, d]]) => [`--forgo-${role}`, l === d ? l : `light-dark(${l}, ${d})`]));
  vars['--forgo-radius-control'] = `${n(theme.radius)}px`;
  vars['--forgo-radius-panel'] = `${n(theme.panel)}px`;
  /* what holds several lines isn't a pill */
  for (const tag of ['textarea', 'code-editor', 'file-drop']) vars[`--forgo-${tag}-radius`] = `${n(Math.min(theme.radius, 16))}px`;
  vars['--forgo-border-width'] = `${n(theme.border)}px`;
  vars['--forgo-density'] = n(theme.density);
  vars['--forgo-shadow-strength'] = n(theme.shadow);
  vars['--forgo-popup-gap'] = `${n(theme.gap)}px`;
  vars['--forgo-font-sans'] = FONTS[theme.font];
  return vars;
}

const USUAL = themeVars(PLAIN);
export function themeCSS(theme) {
  const vars = themeVars(theme);
  for (const [name, value] of Object.entries(vars)) if (USUAL[name] === value && !name.endsWith('font-sans')) delete vars[name];
  if (theme.radius <= 16) for (const tag of ['textarea', 'code-editor', 'file-drop']) delete vars[`--forgo-${tag}-radius`];
  return `/* ${theme.name} */\n:root {\n${theme.scheme ? `  color-scheme: ${theme.scheme};\n` : ''}${Object.entries(vars).map(([name, value]) => `  ${name}: ${value};`).join('\n')}\n}`;
}

export function blend(a, b, t) {
  const mix = (x, y) => x + (y - x) * t;
  const color = (x, y) => { const [p, q] = [hexToOklab(x), hexToOklab(y)]; return linearToHex(oklabToLinear(p.map((v, i) => mix(v, q[i])))); };
  /* a pill's 99 is past what can be seen: start from where it stops mattering */
  const round = (x, y) => (t >= 1 ? y : mix(Math.min(x, 18), Math.min(y, 18)));
  return {
    name: t < 0.5 ? a.name : b.name, scheme: t < 0.5 ? a.scheme : b.scheme, font: t < 0.5 ? a.font : b.font,
    colors: Object.fromEntries(Object.keys(b.colors).map(role => [role, [0, 1].map(m => color(a.colors[role][m], b.colors[role][m]))])),
    radius: round(a.radius, b.radius), panel: mix(a.panel, b.panel),
    border: mix(a.border, b.border), density: mix(a.density, b.density), shadow: mix(a.shadow, b.shadow), gap: mix(a.gap, b.gap),
  };
}

export function problems({ colors }) {
  const out = [];
  for (const [i, mode] of ['light', 'dark'].entries()) {
    const check = (text, on, needs) => { const r = ratio(colors[text][i], colors[on][i]); if (r < needs) out.push({ mode, what: `${text} on ${on}`, ratio: Math.round(r * 10) / 10, needs }); };
    for (const text of ['fg', 'fg-2', 'fg-muted']) for (const on of ['bg', 'surface', 'surface-raised', 'surface-sunken']) check(text, on, 4.5);
    check('accent', 'bg', 3);
  }
  return out;
}
