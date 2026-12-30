/**
 * Flags of countries, from the fonts people already have: nothing to download.
 *
 *   flagOf('GB')     → '🇬🇧', or '' for what isn't two letters
 *   flagsShow()      → can this browser draw them? Windows has no flags in its fonts, and shows two letters
 *   flagMark('GB')   → a <span> with the flag, or with the letters in a small box where flags can't be drawn.
 *                      Decoration (aria-hidden): the country's name belongs next to it, or in the control's name.
 *                      Adopt flagStyles
 */
import { space } from './shape.js';

export const flagOf = country => (/^[A-Z]{2}$/.test(country ?? '') ? String.fromCodePoint(...[...country].map(c => c.charCodeAt(0) + 0x1f1a5)) : '');

const FONTS = '"Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", "Twemoji Mozilla", sans-serif';
let shows = null, middle = 37.5;                     // how far a flag's middle is above the line it stands on, in a font of 100
/* a font with flags draws the pair as one picture, narrower than its two letters apart */
export function flagsShow() {
  if (shows !== null) return shows;
  const pen = document.createElement('canvas').getContext('2d');
  if (!pen) return (shows = false);
  pen.font = `100px ${FONTS}`;
  const [g, b] = [...flagOf('GB')];
  middle = middleOf(pen, g + b) ?? middle;
  return (shows = pen.measureText(g + b).width < (pen.measureText(g).width + pen.measureText(b).width) * 0.9);
}

/* browsers disagree about how high an emoji is, so look at one. One that hides its pixels, for privacy, fills the whole picture: no answer */
function middleOf(pen, flag) {
  const { canvas } = pen, { font } = pen, size = canvas.width = canvas.height = 200;
  pen.font = font;                                        // resizing resets it
  pen.fillText(flag, 40, 140);
  const dots = pen.getImageData(0, 0, size, size).data;
  let top = size, bottom = -1;
  for (let i = 3; i < dots.length; i += 4) if (dots[i] > 60) { const y = Math.floor(i / 4 / size); top = Math.min(top, y); bottom = y; }
  return top > 0 && bottom > top && bottom < size - 1 ? 140 - (top + bottom + 1) / 2 : null;
}

export function flagMark(country, { flags = flagsShow() } = {}) {
  const mark = document.createElement('span');
  mark.className = flags ? 'flag' : 'flag letters';
  mark.setAttribute('aria-hidden', 'true');
  mark.dataset.country = country;
  if (flags) mark.append(drawn(flagOf(country))); else mark.textContent = country;
  return mark;
}
/* Flags are all fine detail, so the browser draws them, at the size they're seen: scaling a picture of one loses it. As text on a line
   one would stand up to a pixel off, as lines start on whole pixels; in an svg it's placed by its own middle. */
const SVG = 'http://www.w3.org/2000/svg';
function drawn(flag) {
  const svg = document.createElementNS(SVG, 'svg'), text = document.createElementNS(SVG, 'text');
  svg.setAttribute('viewBox', '0 0 100 100');
  for (const [name, value] of Object.entries({ x: 50, y: 50 + middle, 'text-anchor': 'middle', 'font-size': 100, 'font-family': FONTS })) text.setAttribute(name, value);
  text.textContent = flag;
  svg.append(text);
  return svg;
}

export const flagStyles = new CSSStyleSheet();
flagStyles.replaceSync(`
  .flag {
    flex: none; display: inline-flex; align-items: center; justify-content: center; min-width: 1.2em; line-height: 1;
    /* an even number of pixels: anything between is blurred, or off the middle */
    font-size: 1.4em; font-size: round(1.4em, 2px);
  }
  .flag svg { display: block; width: 1em; height: 1em; overflow: visible; }
  .flag.letters {
    box-sizing: border-box; min-width: 2.1em; padding: ${space(2)} ${space(3)}; font-family: inherit; font-size: max(12px, 0.8em); font-weight: 600; letter-spacing: 0.02em;
    color: var(--forgo-fg-2, light-dark(#52525b, #a1a1aa)); background: var(--forgo-surface, light-dark(#f1f1f4, #1a1a1f)); border-radius: min(var(--forgo-radius-control, 4px), 4px);
  }
`);
