/**
 * count.js — a count as it's shown and as it's said, for badges and indicators.
 *
 *   countOf('7')         → 7       countOf(null), countOf('soon') → null
 *   countText(120, 99)   → '99+'   countText(7) → '7'   countText(null) → ''
 *   countSaid(120, 'unread messages') → '120 unread messages'
 *   centerInk(element)   → place()   keeps digits in the middle by what's drawn of them; call place() when they change
 */
import { TEXT_BOX } from './shape.js';

export function countOf(value) {
  if (value == null || String(value).trim() === '') return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

export function countText(count, max) {
  if (count == null) return '';
  const most = Number(max);
  return most > 0 && count > most ? `${most}+` : String(count);
}

export const countSaid = (count, label) => [count, label].filter(part => part != null && part !== '').join(' ');

/* Some fonts (Georgia) have digits that stand on the line like small letters, or hang below it. In the middle of a small round
   thing that shows, so there it's the ink that's centered, not the line. A new font or size changes the element's size. */
let pen;
export function centerInk(el) {
  const trimmed = CSS.supports('text-box', TEXT_BOX);
  const place = () => {
    const text = el.textContent.trim();
    let by = 0;
    if (/^[\d.,+\u2212-]+$/.test(text)) {
      const { fontStyle, fontWeight, fontSize, fontFamily } = getComputedStyle(el);
      pen ??= document.createElement('canvas').getContext('2d');
      pen.font = `${fontStyle} ${fontWeight} ${fontSize} ${fontFamily}`;
      const digits = pen.measureText(text.replace(/\D/g, '') || text), line = pen.measureText('H');
      const middle = trimmed ? line.actualBoundingBoxAscent / 2 : (line.fontBoundingBoxAscent - line.fontBoundingBoxDescent) / 2;
      by = (digits.actualBoundingBoxAscent - digits.actualBoundingBoxDescent) / 2 - middle;
    }
    const to = Math.abs(by) < 0.4 ? '' : `0 ${by.toFixed(2)}px`;
    if (el.style.translate !== to) el.style.translate = to;
  };
  new ResizeObserver(place).observe(el);
  return place;
}
