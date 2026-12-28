/**
 * Spinner — the ring that says "busy", as forgo-spinner draws it, for anything that waits.
 *
 *   spinnerStyles(selector)   CSS text: a ring in the text's color, as big as its font-size
 *   busyStyles                for a button with `loading`: what it says stays, unseen, so its width does too
 *   Busy                      the rest of that: const busy = new Busy(host, button); busy.sync()
 *                             presses do nothing (it keeps the focus), aria-busy, and screen readers hear "Loading"
 */
import { announce, liveRegion } from './announce.js';

export const spinnerStyles = sel => `
  ${sel} {
    display: inline-block; flex: none; box-sizing: border-box; width: 1em; height: 1em; border-radius: 50%;
    border: max(1.5px, 0.125em) solid color-mix(in srgb, currentColor 22%, transparent); border-block-start-color: currentColor;
    animation: forgo-spin var(--forgo-spinner-duration, 700ms) linear infinite;
  }
  @keyframes forgo-spin { to { rotate: 1turn; } }`;

export const busyStyles = `
  :host([loading]) { cursor: progress; }
  :host([loading]) :is(button, a) { position: relative; cursor: progress; }
  :host([loading]) :is(button, a) > :not(.busy) { opacity: 0; }
  .busy { position: absolute; inset: 0; margin: auto; font-size: var(--_size-glyph, 16px); }
  ${spinnerStyles('.busy')}`;

export class Busy {
  constructor(host, button) {
    Object.assign(this, { host, button });
    /* before anyone else hears of the press: no submit, no command, no handler */
    host.addEventListener('click', e => { if (host.hasAttribute('loading')) { e.preventDefault(); e.stopImmediatePropagation(); } }, true);
  }

  /** `again`: the button's inside was made anew */
  sync(again = false) {
    const on = this.host.hasAttribute('loading');
    if (again && this._ring) { this.button.append(this._ring); return; }
    if (on === !!this._ring) return;
    if (on) {
      this._ring = Object.assign(document.createElement('span'), { className: 'busy' });
      this._ring.setAttribute('aria-hidden', 'true');
      this.button.append(this._ring);
      this._live ??= liveRegion(this.host.shadowRoot);
      announce(this._live, 'Loading');
    } else { this._ring.remove(); this._ring = null; announce(this._live, ''); }
    for (const a of ['aria-busy', 'aria-disabled']) if (on) this.button.setAttribute(a, 'true'); else this.button.removeAttribute(a);
  }
}
