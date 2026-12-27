/**
 * measure.js — how well what's on screen can be read: colors as the browser paints them, through
 * every see-through layer, gradient and shadow root. The studio's warnings and the tests that hold
 * every look to its promises measure with the same code (docs only).
 *
 *   paint([color, …])      the colors laid over each other → [r, g, b]
 *   ratio(a, b)            contrast of two painted colors, 1–21
 *   texts(root)            every element with words of its own that can be seen, inside components too
 *   readsAt(element)       the least contrast of its words with anything behind them
 *   nameOf(element)        for a message: "Save" in forgo-button
 */
const pen = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d', { willReadFrequently: true });
export const paint = layers => { pen.clearRect(0, 0, 1, 1); for (const c of layers) { pen.fillStyle = c; pen.fillRect(0, 0, 1, 1); } return [...pen.getImageData(0, 0, 1, 1).data].slice(0, 3); };
const lum = rgb => { const [r, g, b] = rgb.map(v => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
export const ratio = (a, b) => { const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x); return (hi + 0.05) / (lo + 0.05); };
const up = n => n.assignedSlot || n.parentElement || n.getRootNode().host || null;

/* a top-to-bottom gradient's color at a height (0..1): the browser paints it, one pixel wide */
function gradientAt(image, f, height) {
  const g = pen.canvas.ownerDocument.createElement('canvas').getContext('2d'), stops = splitTop(image.slice(image.indexOf('(') + 1, image.lastIndexOf(')')));
  g.canvas.width = 1; g.canvas.height = 100;
  const line = g.createLinearGradient(0, 0, 0, 100), at = stops.map(s => { const [, v, unit] = /\s([\d.]+)(%|px)$/.exec(s) ?? []; return Math.min(1, v / (unit === 'px' ? height : 100)); });
  if (Number.isNaN(at[0])) at[0] = 0;
  if (Number.isNaN(at.at(-1))) at[at.length - 1] = 1;
  if (at.some(Number.isNaN)) return null;
  stops.forEach((s, i) => line.addColorStop(at[i], s.replace(/\s[\d.]+(%|px)$/, '')));
  g.fillStyle = line;
  g.fillRect(0, 0, 1, 100);
  const [r, gr, b, a] = g.getImageData(0, Math.min(99, Math.max(0, Math.round(f * 100))), 1, 1).data;
  return `rgb(${r} ${gr} ${b} / ${a / 255})`;
}
function splitTop(s) { const out = ['']; let depth = 0; for (const ch of s) { if (ch === '(') depth++; if (ch === ')') depth--; if (ch === ',' && !depth) out.push(''); else out[out.length - 1] += ch; } return out.map(x => x.trim()); }
/* everything painted behind an element's letters, itself included */
function behind(el) {
  const box = el.getBoundingClientRect(), tall = parseFloat(getComputedStyle(el).fontSize) * 0.4, middle = (box.top + box.bottom) / 2;
  let stacks = [[]];
  const chain = [];
  for (let n = el; n; n = up(n)) chain.push(n);
  for (const n of chain.reverse()) {
    const s = getComputedStyle(n);
    if (s.display === 'contents') continue;
    stacks = stacks.map(st => [...st, s.backgroundColor]);
    if (s.backgroundImage.includes('linear-gradient(') && !s.backgroundImage.includes('repeating') && !s.backgroundImage.includes('conic')) {
      const r = n.getBoundingClientRect();
      for (const layer of splitTop(s.backgroundImage).filter(l => l.startsWith('linear-gradient(')).reverse()) {
        const seen = [-tall, 0, tall].map(d => gradientAt(layer, (middle + d - r.top) / (r.height || 1), r.height)).filter(Boolean);
        if (seen.length) stacks = stacks.flatMap(st => [...new Set(seen)].map(c => [...st, c])).slice(0, 27);
      }
    }
  }
  return stacks;
}
export const readsAt = el => Math.min(...behind(el).map(st => ratio(paint(st), paint([...st, getComputedStyle(el).color]))));

export function* texts(root) {
  const todo = [root];
  while (todo.length) {
    const el = todo.pop();
    if (/^(STYLE|SCRIPT|OPTION|OPTGROUP|svg)$/.test(el.tagName)) continue;
    if (!(el.checkVisibility?.({ visibilityProperty: true, opacityProperty: true }) ?? true)) continue;
    const s = getComputedStyle(el);
    if (el.classList?.contains('sr') || el.matches('[disabled], :disabled, [aria-disabled="true"]')) continue;
    if ([...el.childNodes].some(n => n.nodeType === 3 && n.data.trim()) && s.display !== 'none') yield el;
    todo.push(...(el.shadowRoot?.children ?? []), ...el.children);
  }
}
export const nameOf = el => `"${el.textContent.trim().slice(0, 18)}" in ${el.getRootNode().host?.localName ?? ''} ${el.localName}.${String(el.className).split(' ')[0]}`;
