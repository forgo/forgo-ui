/**
 * <forgo-progress> and <forgo-meter> — task progress and a scalar gauge.
 *
 * Usage:
 *   <forgo-progress aria-label="Uploading" value="40"></forgo-progress>
 *   <forgo-progress aria-label="Loading" indeterminate></forgo-progress>
 *   <forgo-progress aria-label="Copying" value="3" max="12" value-text="{value} of {max} files" show-value></forgo-progress>
 *   <forgo-meter aria-label="Disk usage" value="0.82" low="0.6" high="0.8" optimum="0.2" show-value value-text="{percent}%"></forgo-meter>
 *
 * <forgo-progress>: role=progressbar. value, max (100), indeterminate (or no
 *   value), value-text template ({value}, {max}, {percent}), show-value.
 * <forgo-meter>: role=meter. value, min (0), max (1), low, high, optimum —
 *   the HTML <meter> region rules pick optimum / sub-optimum / even-less-good
 *   colors; value-text, show-value.
 *
 * Both are named by aria-label / <label for> (syncLabel). The indeterminate
 * bar animates only when motion is allowed.
 *
 * CSS custom properties: --forgo-progress-h / -track-bg / -fill-bg / -radius,
 *   --forgo-meter-good / -ok / -bad
 * Parts: track, fill, value
 */
import { ForgoBase, css, syncLabel } from '../base.js';
import { clamp } from '../../shared/numeric.js';
import { valueText } from '../../shared/format.js';

const styles = css`
  :host { display: flex; align-items: center; gap: var(--forgo-space-3, 12px); width: 100%; }
  .track {
    position: relative; flex: 1; overflow: hidden;
    height: var(--forgo-progress-h, 6px); border-radius: var(--forgo-progress-radius, 999px);
    background: var(--forgo-progress-track-bg, var(--forgo-color-bg-3, #232329));
  }
  .fill {
    height: 100%; width: calc(var(--f, 0) * 100%); border-radius: inherit;
    background: var(--forgo-progress-fill-bg, var(--forgo-accent, #6d9cff));
    transition: width var(--forgo-transition, 150ms ease);
  }
  :host(:state(indeterminate)) .fill { width: 35%; position: absolute; animation: slide 1.4s ease-in-out infinite; }
  @keyframes slide { from { left: -35%; } to { left: 100%; } }
  @media (prefers-reduced-motion: reduce) {
    :host(:state(indeterminate)) .fill { animation: none; left: 0; width: 100%; opacity: 0.5; }
    .fill { transition: none; }
  }
  :host(:state(good)) .fill { background: var(--forgo-meter-good, var(--forgo-color-success, #22c55e)); }
  :host(:state(ok)) .fill { background: var(--forgo-meter-ok, var(--forgo-color-warn, #f59e0b)); }
  :host(:state(bad)) .fill { background: var(--forgo-meter-bad, var(--forgo-color-danger, #ef4444)); }
  .value { min-width: 3ch; text-align: end; font-size: var(--forgo-text-sm, 0.8125rem); color: var(--forgo-text-2, #a1a1aa); font-variant-numeric: tabular-nums; white-space: nowrap; }
  :host(:not([show-value])) .value { display: none; }
`;

const num = (el, a, d) => { const v = parseFloat(el.getAttribute(a)); return Number.isFinite(v) ? v : d; };

class ForgoGauge extends ForgoBase {
  static observedAttributes = ['value', 'min', 'max', 'low', 'high', 'optimum', 'indeterminate', 'value-text', 'aria-label'];

  constructor() {
    super();
    this._internals = this.attachInternals();
    const root = this.createShadow(styles);
    root.innerHTML = '<div class="track" part="track"><div class="fill" part="fill"></div></div><span class="value" part="value" aria-hidden="true"></span>';
    this._bar = root.querySelector('.track');
    this._fill = root.querySelector('.fill');
    this._out = root.querySelector('.value');
    this._bar.setAttribute('role', this.constructor.role);
  }

  connectedCallback() { this._sync(); }
  attributeChangedCallback() { this._sync(); }

  _state(name, on) { try { this._internals.states[on ? 'add' : 'delete'](name); } catch { /* unsupported */ } }

  _text(value, min, max) {
    const pct = Math.round(((value - min) / (max - min)) * 100);
    const tpl = this.getAttribute('value-text');
    return tpl ? valueText(tpl, value, { max, min, percent: pct }) : `${pct}%`;
  }

  get value() { return num(this, 'value', NaN); }
  set value(v) { if (v == null) this.removeAttribute('value'); else this.setAttribute('value', String(v)); }
}

export class ForgoProgress extends ForgoGauge {
  static role = 'progressbar';

  _sync() {
    const max = num(this, 'max', 100) > 0 ? num(this, 'max', 100) : 100;
    const raw = num(this, 'value', NaN);
    const indeterminate = this.hasAttribute('indeterminate') || !Number.isFinite(raw);
    const v = clamp(Number.isFinite(raw) ? raw : 0, 0, max);
    this._state('indeterminate', indeterminate);
    this._bar.setAttribute('aria-valuemin', '0');
    this._bar.setAttribute('aria-valuemax', String(max));
    if (indeterminate) {
      this._bar.removeAttribute('aria-valuenow');
      this._bar.removeAttribute('aria-valuetext');
      this._out.textContent = '';
    } else {
      this._bar.setAttribute('aria-valuenow', String(v));
      const text = this._text(v, 0, max);
      this._bar.setAttribute('aria-valuetext', text);
      this._out.textContent = text;
    }
    this._fill.style.setProperty('--f', String(indeterminate ? 0 : v / max));
    syncLabel(this, this._internals, this._bar);
  }
}

export class ForgoMeter extends ForgoGauge {
  static role = 'meter';

  _sync() {
    const min = num(this, 'min', 0);
    const max = num(this, 'max', 1) > min ? num(this, 'max', 1) : min + 1;
    const v = clamp(num(this, 'value', min), min, max);
    /* HTML <meter> boundaries */
    const low = clamp(num(this, 'low', min), min, max);
    const high = clamp(num(this, 'high', max), low, max);
    const optimum = clamp(num(this, 'optimum', (min + max) / 2), min, max);
    const region = x => (x < low ? 0 : x > high ? 2 : 1);   // 0 low, 1 middle, 2 high
    const ro = region(optimum), rv = region(v);
    const dist = Math.abs(ro - rv);
    const regionOf = ro === 1 ? (rv === 1 ? 'good' : 'ok') : dist === 0 ? 'good' : dist === 1 ? 'ok' : 'bad';
    for (const r of ['good', 'ok', 'bad']) this._state(r, r === regionOf);
    this._bar.setAttribute('aria-valuemin', String(min));
    this._bar.setAttribute('aria-valuemax', String(max));
    this._bar.setAttribute('aria-valuenow', String(v));
    const text = this._text(v, min, max);
    this._bar.setAttribute('aria-valuetext', text);
    this._out.textContent = text;
    this._fill.style.setProperty('--f', String((v - min) / (max - min)));
    syncLabel(this, this._internals, this._bar);
  }
}

customElements.define('forgo-progress', ForgoProgress);
customElements.define('forgo-meter', ForgoMeter);
