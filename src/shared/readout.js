/**
 * Readout — where a control shows its value (slider, progress, meter), the
 * same everywhere. Layout only; each component keeps its own typography.
 *
 *   value-position = end (default) | start      beside the track, inline
 *                  | top | bottom               a line of its own: takes no track width
 *   value-align    = start | center | end       along that line (top / bottom; default end)
 *                  | thumb                      follows the thumb / fill end
 *   value-width    = "6ch" | "80" | any length  a fixed inline width
 *
 * Beside the track, the readout keeps room for the widest text it can show, so
 * the track never changes size as the value does. The browser measures: every
 * candidate is a hidden line in the same cell, whatever the font or units.
 *
 * Markup: <span class="value" part="value"><span class="value-text"></span></span>
 * after the track; the host is a flex row (a column for [vertical], where
 * top / end sit above the track and bottom / start below).
 *
 *   readoutStyles                              adopt it before the component's own sheet
 *   widestTexts(texts)                         the candidates worth measuring (longest first, few)
 *   syncReadout(valueEl, host, { at, inset, reserve })
 *                                              reserve: those texts; it also remembers longer ones it's shown
 *                                               at: 0..1 along the track (for thumb
 *                                              alignment); inset: the track's end
 *                                              padding, e.g. 'var(--_thumb)'
 */
import { cssLength } from './css-length.js';
import { trim } from './shape.js';

export const readoutStyles = new CSSStyleSheet();
readoutStyles.replaceSync(`
  .value { flex: none; box-sizing: border-box; }
  .value-text { display: inline-block; white-space: nowrap; line-height: 1.4; ${trim()} }
  .value[data-reserve] { display: inline-grid; }
  .value[data-reserve]::after { content: attr(data-reserve); white-space: pre; height: 0; overflow: hidden; visibility: hidden; }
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

export function widestTexts(texts, keep = 6) {
  return [...new Set(texts)].sort((a, b) => b.length - a.length).slice(0, keep);
}

export function syncReadout(valueEl, host, { at = 0, inset = '0px', reserve } = {}) {
  const line = /^(top|bottom)$/.test(host.getAttribute('value-position') || '') && !host.hasAttribute('vertical');
  if (reserve?.length && !line && !host.hasAttribute('value-width')) {
    const text = valueEl.textContent, seen = valueEl._reserve === reserve ? valueEl._seen : '';
    if (text.length > Math.max(seen.length, reserve[0].length)) valueEl._seen = text;
    else valueEl._seen = seen;
    valueEl._reserve = reserve;
    valueEl.dataset.reserve = [...reserve, valueEl._seen].filter(Boolean).join('\n');
  } else delete valueEl.dataset.reserve;
  const width = cssLength(host.getAttribute('value-width'));
  if (width) valueEl.style.setProperty('--_vw', width);
  else valueEl.style.removeProperty('--_vw');
  valueEl.style.setProperty('--_at', String(Math.min(1, Math.max(0, at))));
  valueEl.style.setProperty('--_inset', inset);
}
