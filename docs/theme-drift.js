/**
 * theme-drift.js — wears a theme, and drifts to the next one (docs only).
 *
 *   const drift = themeDrift(element, { every: 6000, onChange(theme) })
 *   (steps: how many times a second a fade is redrawn; every one restyles the page)
 *   drift.wear(theme, { now })    go there: a slow crossfade, or at once
 *   drift.play() / drift.pause()  a new random theme every few seconds
 *   drift.next()                  the next one now
 *
 * People who asked for less motion get no crossfade, and it never plays by itself
 * for them. It waits while the page is hidden. Slow fades, never flashes.
 */
import { surprise, themeVars, blend } from './theme-make.js';
import { FONTS, fontFaces } from './fonts.js';

/** Sets a theme's variables on an element, and removes what only the last one had. */
/* our fonts, for a theme worn without its stylesheet: a page fetches one only when something is set in it */
function bringFonts(doc) {
  if (doc.forgoFonts) return;
  doc.forgoFonts = true;
  doc.head.append(Object.assign(doc.createElement('style'), { textContent: fontFaces(Object.keys(FONTS), new URL('../theme/fonts', import.meta.url).href) }));
}

export function putOn(element, vars) {
  bringFonts(element.ownerDocument);
  if (element !== document.documentElement && !element.hasAttribute('data-theme')) element.setAttribute('data-theme', '');      // where density and text size are worked out (theme/tokens.css)
  for (const name of element.wornVars ?? []) if (!(name in vars)) element.style.removeProperty(name);
  for (const [name, value] of Object.entries(vars)) element.style.setProperty(name, value);
  element.wornVars = Object.keys(vars);
}

const FADE = 1600;
const still = matchMedia('(prefers-reduced-motion: reduce)');

export function themeDrift(element, { every = 6000, onChange = () => {}, density = true, steps = 60 } = {}) {
  let worn = null, frame = 0, timer = 0, playing = false;
  const put = theme => {
    const vars = themeVars(theme);
    if (!density) { delete vars['--forgo-density']; delete vars['--forgo-text-scale']; }      // they would move the page under someone reading it
    putOn(element, vars);
    element.style.colorScheme = theme.scheme ?? '';
    worn = theme;
  };
  const wait = () => { clearTimeout(timer); if (playing) timer = setTimeout(() => (document.hidden ? wait() : drift.next()), every); };
  const drift = {
    get theme() { return worn; },
    get playing() { return playing; },
    wear(theme, { now = false } = {}) {
      cancelAnimationFrame(frame);
      onChange(theme);
      wait();
      if (now || !worn || still.matches) { put(theme); return; }
      const from = worn, start = performance.now();
      let drawn = -1;
      const step = at => {
        const t = Math.min(1, Math.max(0, (at - start) / FADE)), n = Math.floor(t * steps * FADE / 1000);
        if (n !== drawn || t === 1) put(t === 1 ? theme : blend(from, theme, t * t * (3 - 2 * t)));
        drawn = n;
        if (t < 1) frame = requestAnimationFrame(step);
      };
      frame = requestAnimationFrame(step);
    },
    next() { drift.wear(surprise(worn ?? undefined)); },
    play() { playing = true; wait(); },
    pause() { playing = false; clearTimeout(timer); },
  };
  return drift;
}

export const prefersStill = () => still.matches;
