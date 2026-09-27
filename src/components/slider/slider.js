/**
 * <forgo-slider> — pick a number in a range (WAI-ARIA slider).
 *
 * Usage:
 *   <forgo-slider name="volume" aria-label="Volume" value="40"></forgo-slider>
 *   <forgo-slider name="opacity" min="0" max="1" step="0.05" value="0.5" value-text="{value} opacity"></forgo-slider>
 *   <forgo-slider aria-label="Zoom" min="50" max="200" step="10" value="100" value-text="{value}%" show-value></forgo-slider>
 *
 * Attributes: min (0), max (100), step (1), value, name, disabled,
 *   value-text (template for aria-valuetext / the shown value; `{value}`),
 *   show-value, aria-label
 * Properties: value (number), valueAsNumber, disabled, form
 * Events: input (while dragging / each key), change (committed: pointer
 *   release, each key)
 *
 * Keyboard: ArrowRight/ArrowUp +step, ArrowLeft/ArrowDown −step,
 * PageUp/PageDown ±10% (at least one step), Home/End → min/max.
 * Pointer: press anywhere on the track, drag the thumb. Values snap to `step`.
 * Form-associated: submits the value under `name`; form.reset() restores the
 * `value` attribute; <label for> / aria-label name the slider.
 *
 * CSS custom properties:
 *   --forgo-slider-track-h / -track-bg / -fill-bg
 *   --forgo-slider-thumb-size / -thumb-bg / -thumb-border
 *   --forgo-slider-focus-ring
 * Parts: track, fill, thumb, value
 */
import { ForgoBase, css, isDisabled, syncLabel } from '../base.js';

const styles = css`
  :host { display: flex; align-items: center; gap: var(--forgo-space-3, 12px); width: 100%; min-width: 120px; touch-action: none; }
  .track {
    position: relative; flex: 1;
    height: var(--forgo-slider-thumb-size, 16px);
    display: flex; align-items: center; cursor: pointer;
  }
  .rail {
    position: absolute; left: 0; right: 0;
    height: var(--forgo-slider-track-h, 4px); border-radius: 999px;
    background: var(--forgo-slider-track-bg, var(--forgo-color-bg-3, #232329));
    overflow: hidden;
  }
  .fill {
    height: 100%; width: calc(var(--p, 0) * 100%);
    background: var(--forgo-slider-fill-bg, var(--forgo-accent, #6d9cff));
  }
  .thumb {
    position: absolute; left: calc(var(--p, 0) * (100% - var(--forgo-slider-thumb-size, 16px)));
    width: var(--forgo-slider-thumb-size, 16px); height: var(--forgo-slider-thumb-size, 16px);
    box-sizing: border-box; border-radius: 50%;
    background: var(--forgo-slider-thumb-bg, #fff);
    border: 2px solid var(--forgo-slider-thumb-border, var(--forgo-accent, #6d9cff));
    box-shadow: 0 1px 3px rgba(0,0,0,0.4);
    cursor: grab; outline: none;
  }
  .thumb:active { cursor: grabbing; }
  .thumb:focus-visible { box-shadow: var(--forgo-slider-focus-ring, var(--forgo-ring, 0 0 0 1px #09090b, 0 0 0 3px #6d9cff)); }
  .value { min-width: 3ch; text-align: end; font-size: var(--forgo-text-sm, 0.8125rem); color: var(--forgo-text-2, #a1a1aa); font-variant-numeric: tabular-nums; }
  :host(:not([show-value])) .value { display: none; }
`;

export class ForgoSlider extends ForgoBase {
  static formAssociated = true;
  static observedAttributes = ['min', 'max', 'step', 'value', 'disabled', 'value-text', 'aria-label'];

  constructor() {
    super();
    this._internals = this.attachInternals();
    const root = this.createShadow(styles);
    root.innerHTML =
      '<div class="track" part="track"><div class="rail"><div class="fill" part="fill"></div></div>' +
      '<div class="thumb" part="thumb" role="slider" tabindex="0" aria-orientation="horizontal"></div></div>' +
      '<span class="value" part="value" aria-hidden="true"></span>';
    this._track = root.querySelector('.track');
    this._thumb = root.querySelector('.thumb');
    this._out = root.querySelector('.value');
    this._value = NaN;

    this._thumb.addEventListener('keydown', e => this._onKey(e));
    this._track.addEventListener('pointerdown', e => this._onDown(e));
  }

  connectedCallback() {
    /* the reset target: the value attribute as first seen (attributeChangedCallback
       may already have run during upgrade, so don't key this off _value) */
    if (this._default === undefined) this._default = this.getAttribute('value');
    if (Number.isNaN(this._value))
      this._value = this._snap(this._default != null ? Number(this._default) : this._defaultValue());
    this._sync();
  }

  attributeChangedCallback(name, _old, val) {
    if (name === 'value' && val != null) this._value = this._snap(Number(val));
    else if (!Number.isNaN(this._value)) this._value = this._snap(this._value);   // min/max/step changed
    if (this.isConnected) this._sync();
  }

  /* ── form-associated lifecycle ── */
  formDisabledCallback() { this._sync(); }
  formResetCallback() { this._value = this._snap(this._default != null ? Number(this._default) : this._defaultValue()); this._sync(); }
  formStateRestoreCallback(state) { this._value = this._snap(Number(state)); this._sync(); }

  /* ── range math ── */
  get _min() { const v = parseFloat(this.getAttribute('min')); return Number.isFinite(v) ? v : 0; }
  get _max() { const v = parseFloat(this.getAttribute('max')); return Number.isFinite(v) && v > this._min ? v : this._min + 100; }
  get _step() { const v = parseFloat(this.getAttribute('step')); return Number.isFinite(v) && v > 0 ? v : 1; }
  _defaultValue() { return this._min + (this._max - this._min) / 2; }   // native range default: the midpoint
  _decimals() { const s = String(this._step); return s.includes('.') ? s.split('.')[1].length : 0; }
  _snap(v) {
    if (!Number.isFinite(v)) v = this._defaultValue();
    const { _min: min, _max: max, _step: step } = this;
    const snapped = min + Math.round((v - min) / step) * step;
    return Number(Math.min(max, Math.max(min, snapped)).toFixed(this._decimals()));   // no float drift
  }

  _set(v, { input = true, change = false } = {}) {
    const next = this._snap(v);
    if (next === this._value) return;
    this._value = next;
    this._sync();
    if (input) this.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
    if (change) this.dispatchEvent(new Event('change', { bubbles: true }));
  }

  _text(v) {
    const tpl = this.getAttribute('value-text');
    const n = v.toFixed(this._decimals());
    return tpl ? tpl.replaceAll('{value}', n) : n;
  }

  _sync() {
    const v = this._value;
    const { _min: min, _max: max } = this;
    this._track.style.setProperty('--p', String((v - min) / (max - min)));   // inside the shadow root: no host styles
    this._thumb.setAttribute('aria-valuemin', String(min));
    this._thumb.setAttribute('aria-valuemax', String(max));
    this._thumb.setAttribute('aria-valuenow', String(v));
    if (this.hasAttribute('value-text')) this._thumb.setAttribute('aria-valuetext', this._text(v));
    else this._thumb.removeAttribute('aria-valuetext');
    this._out.textContent = this._text(v);
    const disabled = isDisabled(this);
    this._thumb.tabIndex = disabled ? -1 : 0;
    if (disabled) this._thumb.setAttribute('aria-disabled', 'true');
    else this._thumb.removeAttribute('aria-disabled');
    syncLabel(this, this._internals, this._thumb);
    this._internals.setFormValue(String(v), String(v));
  }

  _onKey(e) {
    if (isDisabled(this)) return;
    const { _min: min, _max: max, _step: step } = this;
    const big = Math.max(step, Math.round((max - min) / 10 / step) * step);
    const v = this._value;
    const next = {
      ArrowRight: v + step, ArrowUp: v + step, ArrowLeft: v - step, ArrowDown: v - step,
      PageUp: v + big, PageDown: v - big, Home: min, End: max,
    }[e.key];
    if (next === undefined) return;
    e.preventDefault();
    this._set(next, { input: true, change: true });
  }

  _fromPointer(clientX) {
    const r = this._track.getBoundingClientRect();
    const thumb = this._thumb.getBoundingClientRect().width;
    const p = Math.min(1, Math.max(0, (clientX - r.left - thumb / 2) / (r.width - thumb)));
    return this._min + p * (this._max - this._min);
  }

  /* Drag via window listeners (works for trusted and synthetic input alike). */
  _onDown(e) {
    if (isDisabled(this) || e.button !== 0) return;
    e.preventDefault();
    this._thumb.focus();
    const start = this._value;
    this._set(this._fromPointer(e.clientX));
    const move = ev => this._set(this._fromPointer(ev.clientX));
    const up = () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      if (this._value !== start) this.dispatchEvent(new Event('change', { bubbles: true }));
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
  }

  get value() { return this._value; }
  set value(v) { this._value = this._snap(Number(v)); this._sync(); }
  get valueAsNumber() { return this._value; }
  get disabled() { return this.hasAttribute('disabled'); }
  set disabled(v) { this.toggleAttribute('disabled', !!v); }
  get form() { return this._internals.form; }
  focus(opts) { this._thumb.focus(opts); }
}

customElements.define('forgo-slider', ForgoSlider);
