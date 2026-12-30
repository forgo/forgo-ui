/**
 * color-panel — the color family's shared engine: the picker UI used inline
 * by <forgo-color-picker> and in the popup of <forgo-color-swatch> (like the
 * select family's listbox.js).
 *
 *   colorPanelStyles                         styles for the panel markup, as large as the host's size
 *   new ColorPanel(container, { host, onInput(hex), onChange(hex) })   host: fires copy / copy-error
 *     .set(value)                            show a color (any CSS color)
 *     .configure({ alpha, palette, eyedropper, format, disabled })
 *     .hex                                   current value ('#rrggbb' / '#rrggbbaa')
 *     .focus()                               focus the saturation area
 *
 * Parts: a saturation/brightness area (a 2D slider: ← → saturation,
 * ↑ ↓ brightness, Shift ×10), hue and opacity channels (APG sliders via
 * shared/range-keys, dragged via shared/pointer-drag), a preview, text
 * inputs for HEX / RGB / HSL (a button cycles the format, another copies the color as
 * it's written there; a whole color pasted into any of them is understood), an optional
 * palette (a radio group: shared/radio-keys) and an eyedropper: the browser's own where
 * there is one (Chrome, Edge), else the system's color window, which has one on a Mac. Hue survives greys and black (HSV is the source of truth).
 * `input` fires while a color changes, `change` when it's committed (release,
 * each key, an entered value, a palette pick).
 */
import { css } from '../base.js';
import { renderIcon } from '../icon/registry.js';
import { parse, rgbToHsv, hsvToRgb, rgbToHsl, hslToRgb, toHex, toRgbString } from '../../shared/color.js';
import { copyWithFeedback } from '../../shared/clipboard.js';
import { clamp } from '../../shared/numeric.js';
import { startDrag } from '../../shared/pointer-drag.js';
import { rangeKey, sliderKeys } from '../../shared/range-keys.js';
import { nextIndex } from '../../shared/list-keys.js';
import { isRtl } from '../../shared/dir.js';
import { focusRing, text } from '../../shared/look.js';
import { buttonStyles, fieldStyles, iconButtonStyles } from '../../shared/kinds.js';
import { radiusBox, space } from '../../shared/shape.js';

export const colorPanelStyles = css`
  .cp {
    display: flex; flex-direction: column; gap: ${space(10)}; box-sizing: border-box;
    /* everything in it follows the host's size: fields a step below a control's height, the rest in proportion */
    --_row: round(var(--_size-h, 32px) * 0.875, 2px);
    width: var(--forgo-color-picker-width, max(var(--_size-h, 32px) * 8, 18.2em));      /* four numbers of three digits fit, and two buttons */
    font-size: var(--_size-text, 0.875rem); color: var(--forgo-fg-2, light-dark(#52525b, #a1a1aa));
    --_checker: repeating-conic-gradient(#8884 0 25%, transparent 0 50%) 0 0 / 10px 10px;   /* lint-ok: transparency checker */
  }
  .area {
    position: relative; height: var(--forgo-color-picker-area-h, round(var(--_size-h, 32px) * 4.7, 2px)); outline: none; touch-action: none; cursor: crosshair;
    /* every corner is a color: no theme rounds it */
    background: linear-gradient(to top, #000, transparent), linear-gradient(to right, #fff, transparent), hsl(var(--_h) 100% 50%);   /* lint-ok: the HSV plane itself */
  }
  .area:focus-visible { ${focusRing()} }
  .thumb {
    position: absolute; width: 14px; height: 14px; box-sizing: border-box; border-radius: 50%; pointer-events: none;
    border: 2px solid #fff; box-shadow: 0 0 0 1px #0006, inset 0 0 0 1px #0006; translate: -50% -50%;   /* lint-ok: a thumb visible on any color */
    background: var(--_c);
  }
  /* where a browser's own color window opens from */
  .eyedrop-box { position: relative; display: contents; }
  .eyedrop-box:has(.eyedrop:not([hidden])) { display: flex; }
  .native { position: absolute; inset: 0; width: 100%; height: 100%; padding: 0; border: 0; opacity: 0; pointer-events: none; }
  .eyedrop[hidden] + .native { display: none; }
  .row { display: flex; align-items: center; gap: ${space(10)}; }
  .preview {
    flex-shrink: 0; width: var(--_row); height: var(--_row); border-radius: 50%;
    background: linear-gradient(var(--_c), var(--_c)), var(--_checker);
    box-shadow: inset 0 0 0 1px #8885;   /* lint-ok: hairline on any color */
  }
  .channels { flex: 1; display: flex; flex-direction: column; gap: ${space(8)}; min-width: 0; }
  .channel { position: relative; height: 10px; border-radius: 999px; outline: none; touch-action: none; cursor: pointer; }
  .channel:focus-visible { ${focusRing()} }
  .channel .thumb { top: 50%; background: var(--_c); }
  .hue { background: linear-gradient(to right, #f00, #ff0, #0f0, #0ff, #00f, #f0f, #f00); }   /* lint-ok: the hue spectrum */
  .hue .thumb { background: hsl(var(--_h) 100% 50%); }   /* lint-ok: the hue itself */
  .alpha { background: linear-gradient(to right, transparent, var(--_opaque)), var(--_checker); }
  .cp:not(.with-alpha) .alpha, .cp:not(.with-alpha) .a-field { display: none; }
  ${iconButtonStyles('.icon-btn', { size: 'var(--_row)', glyph: 'var(--_size-text, 0.875rem)' })}
  .inputs { display: flex; gap: ${space(4)}; align-items: flex-end; }
  ${buttonStyles('.model', { height: 'var(--_row)', size: 'var(--_size-text, 0.875rem)' })}
  .model { min-width: calc(5ch + 2 * ${space(8)}); }
  .field { flex: 1; min-width: 0; }
  .field[hidden] { display: none; }
  ${fieldStyles('.field-box', { height: 'var(--_row)', size: 'var(--_size-text, 0.875rem)', pad: space(3), align: 'center' })}
  .field-box { font-variant-numeric: tabular-nums; }
  .field.hex { flex: 3; }
  .copy.done { color: ${text('success')}; }
  .palette { display: flex; flex-wrap: wrap; gap: ${space(6)}; }
  .palette:empty { display: none; }
  .swatch {
    width: round(var(--_size-h, 32px) * 0.7, 2px); height: round(var(--_size-h, 32px) * 0.7, 2px); padding: 0; border: 0; border-radius: min(${radiusBox}, 6px); cursor: pointer;
    background: linear-gradient(var(--_s), var(--_s)), var(--_checker); box-shadow: inset 0 0 0 1px #8885;   /* lint-ok: hairline on any color */
  }
  .swatch[aria-checked="true"] { box-shadow: 0 0 0 2px var(--forgo-surface-sunken, light-dark(#f9f9fb, #111113)), 0 0 0 4px var(--forgo-fg, light-dark(#18181b, #fafafa)); }
  .swatch:focus-visible { ${focusRing()} box-shadow: inset 0 0 0 1px #8885; }   /* lint-ok: hairline on any color */
  .cp.disabled { opacity: var(--forgo-disabled-opacity, 0.5); pointer-events: none; }
`;

const FORMATS = ['hex', 'rgb', 'hsl'];
/* [format, key, accessible name] — 'a' shows in every format when alpha is on */
const FIELDS = [
  ['hex', 'hex', 'Hex color'],
  ['rgb', 'r', 'Red'], ['rgb', 'g', 'Green'], ['rgb', 'b', 'Blue'],
  ['hsl', 'h', 'Hue degrees'], ['hsl', 's', 'Saturation percent'], ['hsl', 'l', 'Lightness percent'],
  ['a', 'a', 'Opacity percent'],
];
/* can this browser read a color off the screen? */
const samples = () => typeof window !== 'undefined' && 'EyeDropper' in window;
/* "#369", "rgb(…)", "teal": a color by itself, not one number of it */
const wholeColor = text => (/^\s*[#a-z]/i.test(text) && (text.includes('#') || text.includes('(') || !/^\s*[0-9a-f]+\s*$/i.test(text)) ? parse(text.trim()) : null);
const pct = v => `${Math.round(v * 100)}%`;

export class ColorPanel {
  constructor(container, { host, onInput, onChange } = {}) {
    this._host = host;
    this._onInput = onInput;
    this._onChange = onChange;
    this.hsv = { h: 0, s: 0, v: 0 };
    this.alpha = 1;
    this.format = 'hex';
    this.withAlpha = false;
    this.palette = [];
    const root = document.createElement('div');
    root.className = 'cp';
    root.setAttribute('part', 'picker');
    root.innerHTML = `
      <div class="area" part="area" role="slider" tabindex="0" aria-roledescription="2D slider" aria-label="Saturation and brightness" aria-valuemin="0" aria-valuemax="100"><div class="thumb"></div></div>
      <div class="row">
        <span class="eyedrop-box"><button type="button" class="icon-btn eyedrop" part="eyedropper" hidden></button><input class="native" type="color" tabindex="-1" aria-hidden="true"></span>
        <div class="preview" part="preview"></div>
        <div class="channels">
          <div class="channel hue" part="hue" role="slider" tabindex="0" aria-label="Hue" aria-valuemin="0" aria-valuemax="360"><div class="thumb"></div></div>
          <div class="channel alpha" part="alpha" role="slider" tabindex="0" aria-label="Opacity" aria-valuemin="0" aria-valuemax="100"><div class="thumb"></div></div>
        </div>
      </div>
      <div class="inputs" part="inputs">
        <button type="button" class="model" part="format"><span></span></button>
      </div>
      <div class="palette" part="palette" role="radiogroup" aria-label="Palette"></div>
      <span class="sr" role="status"></span>`;
    container.appendChild(root);
    this.root = root;
    const $ = s => root.querySelector(s);
    for (const [f, k, label] of FIELDS) {
      const field = document.createElement('label');
      field.className = `field ${f === 'hex' ? 'hex' : f === 'a' ? 'a-field' : ''}`;
      if (f !== 'a') field.dataset.f = f;
      const input = document.createElement('input');
      input.dataset.k = k;
      input.setAttribute('aria-label', label);
      input.autocomplete = 'off';
      if (f === 'hex') input.spellcheck = false; else input.inputMode = 'numeric';
      const box = document.createElement('span');
      box.className = 'field-box';
      box.append(input);
      field.appendChild(box);
      $('.inputs').appendChild(field);
    }
    this._copy = document.createElement('button');
    this._copy.type = 'button';
    this._copy.className = 'icon-btn copy';
    this._copy.setAttribute('part', 'copy');
    this._showCopied(false);
    $('.inputs').append(this._copy);
    this._live = $('[role=status]');
    this._native = $('.native');
    this._area = $('.area');
    this._hue = $('.hue');
    this._alpha = $('.alpha');
    this._model = $('.model');
    this._eyedrop = $('.eyedrop');
    this._palette = $('.palette');
    this._inputs = [...root.querySelectorAll('input[data-k]')];
    this._eyedrop.innerHTML = renderIcon('pipette'); // tenet-ok: registry SVG

    this._bindArea();
    this._bindChannel(this._hue, { max: 360, step: 1, big: 15, get: () => this.hsv.h, set: h => { this.hsv = { ...this.hsv, h }; } });
    this._bindChannel(this._alpha, { max: 100, step: 1, big: 10, get: () => Math.round(this.alpha * 100), set: a => { this.alpha = a / 100; } });
    this._model.addEventListener('click', () => { this.format = FORMATS[(FORMATS.indexOf(this.format) + 1) % FORMATS.length]; this._render(); });
    for (const input of this._inputs) {
      input.addEventListener('change', () => this._fromInput(input));
      input.addEventListener('keydown', e => { if (e.key === 'Enter') this._fromInput(input); });
      input.addEventListener('paste', e => {
        const c = wholeColor(e.clipboardData?.getData('text') ?? '');
        if (c) { e.preventDefault(); this._take(c); }
      });
    }
    this._eyedrop.addEventListener('click', () => this._pickFromScreen());
    this._native.addEventListener('input', () => { if (this.set({ ...parse(this._native.value), a: this.alpha })) this._emit(false); });
    this._native.addEventListener('change', () => this._onChange?.(this.hex));
    this._copy.addEventListener('click', () => copyWithFeedback(this._host ?? this.root, this.text, { live: this._live, setDone: on => this._showCopied(on), copied: `Copied ${this.text}` }));
    this._palette.addEventListener('keydown', e => this._paletteKey(e));
    this._render();
  }

  get hex() { return toHex({ ...hsvToRgb(this.hsv), a: this.alpha }, { alpha: this.withAlpha && this.alpha < 1 }); }

  /** The color as it's written in the format shown. */
  get text() {
    const c = { ...hsvToRgb(this.hsv), a: this.alpha };
    if (this.format === 'hex') return this.hex;
    if (this.format === 'rgb') return toRgbString(c);
    const { h, s, l } = rgbToHsl(c), whole = `${Math.round(h)} ${pct(s)} ${pct(l)}`;
    return c.a < 1 ? `hsl(${whole} / ${pct(c.a)})` : `hsl(${whole})`;
  }

  _showCopied(on) {
    this._copy.innerHTML = renderIcon(on ? 'check' : 'copy'); // tenet-ok: registry SVG
    this._copy.classList.toggle('done', on);
  }

  focus(opts) { this._area.focus(opts); }

  /** Show a color without firing events. Keeps the hue for greys. */
  set(value) {
    const c = parse(value);
    if (!c) return false;
    const hsv = rgbToHsv(c);
    if (hsv.s === 0 || hsv.v === 0) hsv.h = this.hsv.h;
    if (hsv.v === 0) hsv.s = this.hsv.s;
    if (toHex(hsvToRgb(hsv)) !== toHex(hsvToRgb(this.hsv)) || c.a !== this.alpha) {
      this.hsv = { h: hsv.h, s: hsv.s, v: hsv.v };
      this.alpha = this.withAlpha ? c.a : 1;
    }
    this._render();
    return true;
  }

  configure({ alpha = false, palette = [], eyedropper = false, format, disabled = false } = {}) {
    this.withAlpha = alpha;
    if (!alpha) this.alpha = 1;
    this.palette = palette;
    this._eyedrop.hidden = !(eyedropper && (samples() || this._native.type === 'color'));
    this._eyedrop.setAttribute('aria-label', samples() ? 'Pick a color from the screen' : 'Open the system color picker');
    if (format && FORMATS.includes(format)) this.format = format;
    this.root.classList.toggle('disabled', disabled);
    for (const el of [this._area, this._hue, this._alpha]) {
      el.tabIndex = disabled ? -1 : 0;
      if (disabled) el.setAttribute('aria-disabled', 'true'); else el.removeAttribute('aria-disabled');
    }
    for (const el of [...this._inputs, this._model, this._eyedrop, this._copy, this._native]) el.disabled = disabled;
    this._buildPalette();
    this._render();
  }

  /* ── input ── */

  _emit(commit) {
    this._render();
    this._onInput?.(this.hex);
    if (commit) this._onChange?.(this.hex);
  }

  _bindArea() {
    const area = this._area;
    area.addEventListener('pointerdown', e => {
      if (e.button !== 0 || this.root.classList.contains('disabled')) return;
      e.preventDefault();
      area.focus();
      startDrag(e, {
        surface: area,
        onMove: ({ fx, fy }) => { this.hsv = { ...this.hsv, s: fx, v: 1 - fy }; this._emit(false); },
        onEnd: ({ cancelled }) => { if (!cancelled) this._onChange?.(this.hex); },
      });
    });
    area.addEventListener('keydown', e => {
      const pctOf = v => Math.round(v * 100);
      const opts = { min: 0, max: 100, step: 1, big: 10 };
      let { s, v } = this.hsv;
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') s = rangeKey(e, pctOf(s), { ...opts, inc: ['ArrowRight'], dec: ['ArrowLeft'] }) / 100;
      else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') v = rangeKey(e, pctOf(v), { ...opts, inc: ['ArrowUp'], dec: ['ArrowDown'] }) / 100;
      else return;
      e.preventDefault();
      this.hsv = { ...this.hsv, s, v };
      this._emit(true);
    });
  }

  _bindChannel(el, { max, step, big, get, set }) {
    el.addEventListener('pointerdown', e => {
      if (e.button !== 0 || this.root.classList.contains('disabled')) return;
      e.preventDefault();
      el.focus();
      startDrag(e, {
        surface: el,
        onMove: ({ fx }) => { set(Math.round(fx * max)); this._emit(false); },
        onEnd: ({ cancelled }) => { if (!cancelled) this._onChange?.(this.hex); },
      });
    });
    el.addEventListener('keydown', e => {
      const next = rangeKey(e, get(), { min: 0, max, step, big, ...sliderKeys() });   /* spectra don't mirror in RTL */
      if (next == null) return;
      e.preventDefault();
      set(next);
      this._emit(true);
    });
  }

  _fromInput(input) {
    const k = input.dataset.k;
    const val = input.value.trim();
    const rgb = hsvToRgb(this.hsv);
    let next = null;
    const whole = wholeColor(val);
    if (whole && k !== 'hex') { this._take(whole); return; }
    if (k === 'hex') next = whole ?? parse(`#${val}`);
    else if (k === 'a') { const n = parseFloat(val); if (Number.isFinite(n)) next = { ...rgb, a: clamp(n, 0, 100) / 100 }; }
    else if ('rgb'.includes(k)) { const n = parseFloat(val); if (Number.isFinite(n)) next = { ...rgb, [k]: clamp(Math.round(n), 0, 255) }; }
    else {
      const hsl = rgbToHsl(rgb);
      const n = parseFloat(val);
      if (Number.isFinite(n)) {
        if (k === 'h') hsl.h = ((n % 360) + 360) % 360; else hsl[k] = clamp(n, 0, 100) / 100;
        next = hslToRgb(hsl);
        if (k === 'h') { this.hsv = { ...rgbToHsv(next), h: hsl.h }; this._emit(true); this._render(true); return; }
      }
    }
    if (next) {
      const before = this.hex;
      const a = k === 'a' || (k === 'hex' && this.withAlpha) ? next.a ?? 1 : this.alpha;
      this.set({ ...next, a: this.withAlpha ? a : 1 });
      if (this.hex !== before) this._emit(true);
    }
    this._render(true);                                      // normalized — or reverted when invalid
  }

  /* a color from outside, opacity included when there's a channel for it */
  _take(c) {
    const before = this.hex;
    this.set({ ...c, a: this.withAlpha ? c.a ?? 1 : 1 });
    if (this.hex !== before) this._emit(true);
    this._render(true);
  }

  async _pickFromScreen() {
    if (!samples()) {
      this._native.value = toHex(hsvToRgb(this.hsv), { alpha: false });
      try { this._native.showPicker(); } catch { this._native.click(); }
      return;
    }
    try {
      const { sRGBHex } = await new window.EyeDropper().open();
      if (this.set(sRGBHex)) this._emit(true);
    } catch { /* cancelled */ }
  }

  _buildPalette() {
    this._palette.textContent = '';
    for (const { value, label } of this.palette) {
      const c = parse(value);
      if (!c) continue;
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'swatch';
      b.setAttribute('role', 'radio');
      b.setAttribute('aria-label', label || toHex(c));
      b.title = label || toHex(c);
      b.dataset.hex = toHex(c, { alpha: c.a < 1 });
      b.style.setProperty('--_s', b.dataset.hex);
      b.addEventListener('click', () => { if (this.set(b.dataset.hex)) this._emit(true); });
      this._palette.appendChild(b);
    }
  }

  _paletteKey(e) {
    const items = [...this._palette.children];
    const i = nextIndex(e.key, items.length, items.indexOf(e.target), { rtl: isRtl(this.root) });
    if (i < 0) return;
    e.preventDefault();
    items[i].focus();
    items[i].click();                                        // radios select on arrow
  }

  /* ── output ── */

  /** @param {boolean} [inputs] also rewrite a focused text input */
  _render(inputs = false) {
    const { h, s, v } = this.hsv;
    const rgb = hsvToRgb(this.hsv);
    const opaque = toHex(rgb, { alpha: false });
    const hex = this.hex;
    const r = this.root;
    r.classList.toggle('with-alpha', this.withAlpha);
    r.style.setProperty('--_h', String(Math.round(h)));
    r.style.setProperty('--_c', hex);
    r.style.setProperty('--_opaque', opaque);
    const place = (el, x, y) => { const t = el.querySelector('.thumb'); t.style.left = `${x * 100}%`; if (y != null) t.style.top = `${y * 100}%`; };
    place(this._area, s, 1 - v);
    place(this._hue, h / 360);
    place(this._alpha, this.alpha);
    /* one number for AT that requires it; the valuetext carries both axes */
    this._area.setAttribute('aria-valuenow', String(Math.round(s * 100)));
    this._area.setAttribute('aria-valuetext', `Saturation ${pct(s)}, brightness ${pct(v)}`);
    this._hue.setAttribute('aria-valuenow', String(Math.round(h)));
    this._hue.setAttribute('aria-valuetext', `${Math.round(h)} degrees`);
    this._alpha.setAttribute('aria-valuenow', String(Math.round(this.alpha * 100)));
    this._alpha.setAttribute('aria-valuetext', pct(this.alpha));

    this._copy.setAttribute('aria-label', `Copy ${this.text}`);
    this._model.firstChild.textContent = this.format.toUpperCase();
    this._model.setAttribute('aria-label', `Color format: ${this.format.toUpperCase()}. Change format`);
    for (const f of r.querySelectorAll('.field[data-f]')) f.hidden = f.dataset.f !== this.format;
    const hsl = rgbToHsl(rgb);
    const values = {
      hex: hex.slice(1), r: rgb.r, g: rgb.g, b: rgb.b,
      h: Math.round(h), s: Math.round(hsl.s * 100), l: Math.round(hsl.l * 100), a: Math.round(this.alpha * 100),
    };
    for (const input of this._inputs) {
      if (!inputs && input.matches(':focus')) continue;      // don't rewrite what's being typed
      input.value = String(values[input.dataset.k]);
    }
    const items = [...this._palette.children];
    const current = hex.toLowerCase();
    let tabbed = false;
    for (const b of items) {
      const on = b.dataset.hex === current;
      b.setAttribute('aria-checked', String(on));
      b.tabIndex = on ? 0 : -1;
      tabbed ||= on;
    }
    if (!tabbed && items[0]) items[0].tabIndex = 0;
  }
}
