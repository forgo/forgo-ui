/**
 * Readout — where a control shows its value (slider, progress, meter), the
 * same everywhere. Layout only; each component keeps its own typography.
 *
 *   value-position = end (default) | start      beside the track, inline
 *                  | top | bottom               a line of its own: takes no track width
 *   value-align    = start | center | end       along that line (top / bottom; default end)
 *                  | thumb                      follows the thumb / fill end
 *   value-width    = "6ch" | "80" | any length  a fixed inline width, so the track
 *                                               never changes size as the text does
 *
 * Markup: <span class="value" part="value"><span class="value-text"></span></span>
 * after the track; the host is a flex row (a column for [vertical], where
 * top / end sit above the track and bottom / start below).
 *
 *   readoutStyles                              adopt it before the component's own sheet
 *   syncReadout(valueEl, host, { at, inset })  at: 0..1 along the track (for thumb
 *                                              alignment); inset: the track's end
 *                                              padding, e.g. 'var(--_thumb)'
 */
import { cssLength } from './css-length.js';

export const readoutStyles = new CSSStyleSheet();
readoutStyles.replaceSync(`
  .value { flex: none; box-sizing: border-box; }
  .value-text { display: inline-block; white-space: nowrap; }
  /* beside the track */
  :host(:not([value-position])) .value, :host([value-position="end"]) .value { text-align: end; min-width: 3ch; }
  :host([value-position="start"]) .value { order: -1; text-align: start; min-width: 3ch; }
  :host([value-width]) .value { width: var(--_vw); min-width: 0; overflow: hidden; }
  /* on a line of its own */
  :host(:not([vertical]):is([value-position="top"], [value-position="bottom"])) { flex-wrap: wrap; row-gap: var(--forgo-space-1, 4px); }
  :host(:not([vertical]):is([value-position="top"], [value-position="bottom"])) .value { flex: 0 0 100%; width: auto; text-align: end; }
  :host(:not([vertical])[value-position="top"]) .value { order: -1; }
  :host(:not([vertical])[value-align="start"]) .value { text-align: start; }
  :host(:not([vertical])[value-align="center"]) .value { text-align: center; }
  :host(:not([vertical])[value-align="end"]) .value { text-align: end; }
  /* anchored to the thumb / fill end (the text centred on it) */
  :host(:not([vertical])[value-align="thumb"]) .value { text-align: left; }
  :host(:not([vertical])[value-align="thumb"]) .value-text {
    position: relative; transform: translateX(-50%);
    left: calc(var(--_at, 0) * (100% - var(--_inset, 0px)) + var(--_inset, 0px) / 2);
  }
  /* vertical: top / end above the track, bottom / start below */
  :host([vertical]) .value { text-align: center; }
  :host([vertical]:is([value-position="bottom"], [value-position="start"])) .value { order: -1; }
`);

export function syncReadout(valueEl, host, { at = 0, inset = '0px' } = {}) {
  const width = cssLength(host.getAttribute('value-width'));
  if (width) valueEl.style.setProperty('--_vw', width);
  else valueEl.style.removeProperty('--_vw');
  valueEl.style.setProperty('--_at', String(Math.min(1, Math.max(0, at))));
  valueEl.style.setProperty('--_inset', inset);
}
