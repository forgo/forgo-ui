/**
 * Color math — parse, convert, format, compare. Pure except parse()'s last
 * resort for CSS names (a canvas normalizes them).
 *
 *   parse('#0af8' | 'rgb(0 170 255 / 50%)' | 'hsl(200deg 100% 50%)' | 'teal') → { r, g, b, a } | null
 *   rgbToHsv / hsvToRgb / rgbToHsl / hslToRgb      r,g,b 0–255 · h 0–360 · s,v,l 0–1 · a 0–1
 *   toHex(c) → '#00aaff' ('#00aaff80' when a < 1)   toRgbString / toHslString
 *   luminance(c), contrast(a, b) → 1–21 (WCAG), readableText(bg) → '#000000' | '#ffffff'
 *   mix(a, b, t)
 */
import { clamp } from './numeric.js';

const round = (v, d = 0) => { const p = 10 ** d; return Math.round(v * p) / p; };
const byte = v => clamp(Math.round(v), 0, 255);

function num(tok, scale = 1) {
  if (tok == null) return NaN;
  const s = String(tok).trim();
  if (s.endsWith('%')) return (parseFloat(s) / 100) * scale;
  return parseFloat(s);
}

function hue(tok) {
  const s = String(tok).trim().toLowerCase();
  const v = parseFloat(s);
  if (s.endsWith('turn')) return v * 360;
  if (s.endsWith('rad')) return (v * 180) / Math.PI;
  if (s.endsWith('grad')) return v * 0.9;
  return v;
}

const alphaOf = tok => (tok == null ? 1 : clamp(num(tok, 1), 0, 1));

/* rgb(1, 2, 3) · rgba(1,2,3,.5) · rgb(1 2 3 / 50%) → [a, b, c, alpha?] */
function args(body) {
  const [main, slashAlpha] = body.split('/');
  const parts = main.includes(',') ? main.split(',') : main.trim().split(/\s+/);
  const out = parts.map(s => s.trim()).filter(Boolean);
  if (slashAlpha != null) out[3] = slashAlpha.trim();
  return out;
}

let ctx;
function viaCanvas(str) {
  if (typeof document === 'undefined') return null;
  ctx ||= document.createElement('canvas').getContext('2d');
  if (!ctx) return null;
  ctx.fillStyle = '#010203';
  ctx.fillStyle = str;
  const got = ctx.fillStyle;
  if (got === '#010203' && !/^#?010203$/i.test(str.trim())) return null;   // rejected
  return got.startsWith('#') ? parseHex(got) : parse(got, false);
}

function parseHex(s) {
  const m = /^#?([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i.exec(s.trim());
  if (!m) return null;
  let h = m[1];
  if (h.length <= 4) h = [...h].map(c => c + c).join('');
  const n = i => parseInt(h.slice(i, i + 2), 16);
  return { r: n(0), g: n(2), b: n(4), a: h.length === 8 ? round(n(6) / 255, 3) : 1 };
}

/** @returns {{ r: number, g: number, b: number, a: number } | null} */
export function parse(input, allowNames = true) {
  if (input == null) return null;
  if (typeof input === 'object' && 'r' in input) return { r: byte(input.r), g: byte(input.g), b: byte(input.b), a: alphaOf(input.a) };
  const s = String(input).trim().toLowerCase();
  if (!s) return null;
  if (s === 'transparent') return { r: 0, g: 0, b: 0, a: 0 };
  const hex = parseHex(s);
  if (hex) return hex;
  const fn = /^(rgba?|hsla?)\(([^)]*)\)$/.exec(s);
  if (fn) {
    const a = args(fn[2]);
    if (a.length < 3 || a.length > 4) return null;
    if (fn[1].startsWith('rgb')) {
      const [r, g, b] = a.slice(0, 3).map(t => num(t, 255));
      if ([r, g, b].some(Number.isNaN)) return null;
      return { r: byte(r), g: byte(g), b: byte(b), a: alphaOf(a[3]) };
    }
    const h = hue(a[0]), sat = num(a[1], 1), l = num(a[2], 1);
    if ([h, sat, l].some(Number.isNaN)) return null;
    /* hsl components without % are still percentages (CSS Color 4) */
    const pct = (v, t) => (String(t).includes('%') ? v : v / 100);
    return { ...hslToRgb({ h, s: pct(sat, a[1]), l: pct(l, a[2]) }), a: alphaOf(a[3]) };
  }
  return allowNames ? viaCanvas(s) : null;
}

export function rgbToHsv({ r, g, b, a = 1 }) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
  let h = 0;
  if (d) {
    if (max === r) h = ((g - b) / d) % 6;
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h *= 60;
    if (h < 0) h += 360;
  }
  return { h, s: max ? d / max : 0, v: max, a };
}

export function hsvToRgb({ h, s, v, a = 1 }) {
  h = (((h % 360) + 360) % 360) / 60;
  const c = v * s, x = c * (1 - Math.abs((h % 2) - 1)), m = v - c;
  const [r, g, b] = h < 1 ? [c, x, 0] : h < 2 ? [x, c, 0] : h < 3 ? [0, c, x] : h < 4 ? [0, x, c] : h < 5 ? [x, 0, c] : [c, 0, x];
  return { r: byte((r + m) * 255), g: byte((g + m) * 255), b: byte((b + m) * 255), a };
}

export function rgbToHsl({ r, g, b, a = 1 }) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
  const l = (max + min) / 2;
  const s = d ? d / (1 - Math.abs(2 * l - 1)) : 0;
  const { h } = rgbToHsv({ r: r * 255, g: g * 255, b: b * 255 });
  return { h, s, l, a };
}

export function hslToRgb({ h, s, l, a = 1 }) {
  const v = l + s * Math.min(l, 1 - l);
  return hsvToRgb({ h, s: v ? 2 * (1 - l / v) : 0, v, a });
}

const hex2 = v => byte(v).toString(16).padStart(2, '0');

/** '#rrggbb', or '#rrggbbaa' when alpha < 1 (or `alpha: true`). */
export function toHex(c, { alpha } = {}) {
  const withA = alpha ?? c.a < 1;
  return `#${hex2(c.r)}${hex2(c.g)}${hex2(c.b)}${withA ? hex2(Math.round((c.a ?? 1) * 255)) : ''}`;
}

export function toRgbString(c) {
  const base = `${byte(c.r)} ${byte(c.g)} ${byte(c.b)}`;
  return c.a < 1 ? `rgb(${base} / ${round(c.a * 100)}%)` : `rgb(${base})`;
}

export function toHslString(c) {
  const { h, s, l } = rgbToHsl(c);
  const base = `${round(h)} ${round(s * 100)}% ${round(l * 100)}%`;
  return c.a < 1 ? `hsl(${base} / ${round(c.a * 100)}%)` : `hsl(${base})`;
}

/** WCAG relative luminance (alpha ignored). */
export function luminance({ r, g, b }) {
  const lin = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

/** WCAG contrast ratio, 1–21. */
export function contrast(a, b) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return round((hi + 0.05) / (lo + 0.05), 2);
}

/** Black or white — whichever reads better on `bg`. */
export function readableText(bg) {
  const black = { r: 0, g: 0, b: 0 }, white = { r: 255, g: 255, b: 255 };
  return contrast(bg, black) >= contrast(bg, white) ? '#000000' : '#ffffff';
}

/** Linear mix in sRGB: t = 0 → a, 1 → b. */
export function mix(a, b, t = 0.5) {
  const l = (x, y) => x + (y - x) * t;
  return { r: byte(l(a.r, b.r)), g: byte(l(a.g, b.g)), b: byte(l(a.b, b.b)), a: round(l(a.a ?? 1, b.a ?? 1), 3) };
}
