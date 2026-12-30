/**
 * A single or range slider: linear or log scales, snapping, ticks and precise
 * emission control (WAI-ARIA slider / multi-thumb slider).
 *
 *   <forgo-slider aria-label="Volume" value="40" show-value></forgo-slider>
 *   <forgo-slider aria-label="Frequency" scale="log" min="1" max="1e10" tick-preset="powers" tooltip="drag"></forgo-slider>
 *   <forgo-slider aria-label="Level" ticks="0:Off,50:Half,100:Max" snap="ticks"></forgo-slider>
 *   <forgo-slider aria-label="Price" range value="20,80" min-gap="5" thumb-labels="Min price,Max price"></forgo-slider>
 *   el.formatter = v => `${v} Hz`;      // aria-valuetext, tooltip, shown value
 *
 * Keys: arrows ±1 unit (←/→ mirrored in RTL), Shift × key-step-multiplier,
 * PageUp/PageDown ±10%, Home/End; in snap/tick keyboard modes they move stop to
 * stop. Pressing a tick moves the nearest thumb there. An invalid configuration
 * (max ≤ min, log with min ≤ 0) renders disabled with [data-invalid].
 *
 * @tag forgo-slider
 * @attr {string} value - "40", or "20,80" with range.
 * @attr {number} [min=0] - Minimum.
 * @attr {number} [max=100] - Maximum.
 * @attr {number} [step=1] - Internal granularity.
 * @attr {number} output-step - Quantizes only the emitted value.
 * @attr {'linear'|'log'} [scale=linear] - Scale.
 * @attr {number} [log-base=10] - Log scale base.
 * @attr {string} snap - ticks | step | 1-2-5 | e3 | e6 | e12 | a comma list of values.
 * @attr {string} ticks - Marks, each with its own label if it has one: "0,50:Half,100" (value[:label]), or <option> children.
 * @attr {'all'|'ends'|'none'} tick-labels - Label ticks from their values (as value-text or the formatter shows them), all or the two ends; labels that would overlap are left out. Without it: only the labels written in ticks, and powers on a log scale.
 * @attr {'powers'|'decades'|'fine'|'none'} tick-preset - Log-scale ticks when none are given.
 * @attr {'change'|'release'} [emit=change] - release: input + change fire once, on release.
 * @attr {'step'|'snap'|'tick'|'output'} keyboard-mode - What arrow keys move by.
 * @attr {number} [key-step-multiplier=10] - Shift multiplier.
 * @attr {boolean} range - Two thumbs.
 * @attr {number} min-gap - Minimum distance between range thumbs.
 * @attr {string} thumb-labels - Names for range thumbs ("Minimum,Maximum").
 * @attr {boolean} vertical - Vertical layout.
 * @attr {boolean} reverse - Runs max → min.
 * @attr {'none'|'always'|'drag'|'focus'} [tooltip=none] - When a tooltip with the value shows. One that's always there has room of its own; the others float over the page.
 * @attr {'top'|'bottom'|'left'|'right'} [tooltip-placement=top] - Its side, or the opposite one where there's more room.
 * @attr {boolean} show-value - Show the value beside the track.
 * @attr {string} value-text - Template for the shown / announced value ("{value}%").
 * @attr {number} decimals - Always show this many ("99.50"); by default trailing zeros are dropped.
 * @attr {'end'|'start'|'top'|'bottom'} [value-position=end] - Where the shown value sits: beside the track, or on a line of its own above / below (taking no track width).
 * @attr {'start'|'center'|'end'|'thumb'} value-align - Alignment on its own line (top / bottom); thumb follows the thumb (the middle of a range).
 * @attr {string} value-width - A fixed width for the value beside the track (\"6ch\", \"80\" = px); by default it keeps room for the widest value.
 * @attr {string} width - Fixed overall width ("300" = px, or any CSS length); the track takes what's left.
 * @attr {boolean} no-fill - No fill between min and the thumb.
 * @attr {'sm'|'md'|'lg'} [size=md] - Thumb and track size.
 * @attr {'neutral'|'accent'|'success'|'warn'|'danger'|string} [intent=accent] - What the fill means; the theme picks the color.
 * @attr {string} color - Any CSS color for the fill instead of an intent's.
 * @attr {string} name - Form field name (range submits two entries).
 * @attr {boolean} disabled - Disabled (also via <fieldset disabled>).
 * @attr {string} error - What's wrong with it, when only you can know ("That name is taken"): shown under it, and it's invalid until you take it away.
 * @prop {string} error - The message on show, from the attribute or setError().
 * @method setError(message) - The same from a script, until clearError().
 * @prop {number|number[]} value - The value ([a, b] with range).
 * @prop {number[]} values - Always an array.
 * @prop {Function} formatter - value → string for the shown and announced value.
 * @prop {HTMLFormElement|null} form - The owning form.
 * @event input - The value is changing.
 * @event change - The value was committed.
 * @event error-change - What `error` says changed (bubbles; detail { message }).
 * @csspart error - The message.
 * @slot track - Custom track content (e.g. a gradient) behind the thumbs.
 * @csspart track - The track area.
 * @csspart rail - The rail.
 * @csspart fill - The fill.
 * @csspart thumb - Each thumb.
 * @csspart tick - Each tick.
 * @csspart tick-label - Each tick label.
 * @prop {function|null} renderTooltip - (value, { index, text }) → Node | string | null: what's in the tooltip; null is the text.
 * @csspart tooltip - The value bubble.
 * @csspart value - The shown value.
 * @cssstate ticks - Has ticks.
 * @cssstate tick-labels - Ticks have labels.
 */
import { css, isDisabled, syncLabel, labelText, syncWidth } from '../base.js';
import { FormControl } from '../form-control.js';
import { readoutStyles, syncReadout, widestTexts } from '../../shared/readout.js';
import { clamp, quantize, snapEnds, snapToNearest, nearestIndex, sortedStops, nearlyEqual, decimalsOf, clean } from '../../shared/numeric.js';
import { linearScale, logScale, validateRange } from '../../shared/scale.js';
import { seriesStops, logTicks, parseStops } from '../../shared/series.js';
import { valueText } from '../../shared/format.js';
import { startDrag } from '../../shared/pointer-drag.js';
import { fromHost } from '../../shared/describe.js';
import { setState } from '../../shared/states.js';
import { isRtl } from '../../shared/dir.js';
import { readOptions, splitList } from '../../shared/options.js';
import { focusRing, intentStyles, own, rest, shadow, syncLook } from '../../shared/look.js';
import { radiusBox, space } from '../../shared/shape.js';
import { track } from '../../shared/kinds.js';
import { autoUpdate, position } from '../../shared/positioning.js';
import { setContent } from '../../shared/content.js';
import { tipColors, tipHeight, tipStyles } from '../../shared/tip.js';

const GAP = 6;            // px between a thumb and its tooltip

const styles = css`
  :host {
    --_thumb: var(--forgo-slider-thumb-size, 16px);
    --_track: var(--forgo-slider-track-h, 4px);
    --_accent: var(--forgo-slider-fill-bg, var(--_i));
    --_tick: var(--forgo-font-size-2xs, max(0.75rem, 12px));
    display: flex; align-items: center; gap: var(--forgo-space-3, 12px);
    width: 100%; min-width: 120px; box-sizing: border-box; touch-action: none;
  }
  :host([size="sm"]) { --_thumb: var(--forgo-slider-thumb-size, 12px); --_track: var(--forgo-slider-track-h, 3px); }
  :host([size="lg"]) { --_thumb: var(--forgo-slider-thumb-size, 22px); --_track: var(--forgo-slider-track-h, 6px); --_tick: var(--forgo-font-size-xs, max(0.8125rem, 13px)); }
  :host(:state(error)) { row-gap: 0; }
  :host(:state(invalid)) { --_accent: ${rest('danger')}; }
  :host([vertical]) .field-error { order: -1; flex: none; }
  :host([vertical]:state(error)) { flex-wrap: nowrap; }
  :host([vertical]) { width: auto; min-width: 0; flex-direction: column-reverse; height: var(--forgo-slider-length, 200px); }
  :host([data-invalid]) { opacity: var(--forgo-disabled-opacity, 0.5); }

  .track { position: relative; flex: 1; align-self: stretch; min-height: var(--_thumb); cursor: pointer; }
  :host([vertical]) .track { min-width: var(--_thumb); min-height: 0; }
  .rail {
    position: absolute; border-radius: ${track.radius}; overflow: hidden; box-shadow: ${track.shadow};
    background: var(--forgo-slider-track-bg, ${track.bg});
  }
  :host(:not([vertical])) .rail { left: 0; right: 0; top: calc(var(--_thumb) / 2 - var(--_track) / 2); height: var(--_track); }
  :host([vertical]) .rail { top: 0; bottom: 0; left: calc(var(--_thumb) / 2 - var(--_track) / 2); width: var(--_track); }
  ::slotted([slot="track"]) { position: absolute; inset: 0; }
  .fill { position: absolute; background: ${track.finish}, var(--_accent); }
  :host([no-fill]) .fill { display: none; }
  /* fill spans display positions --a..--b (0..1) along the thumb-inset length */
  :host(:not([vertical])) .fill { top: 0; bottom: 0; left: calc(var(--a, 0) * (100% - var(--_thumb)) + var(--_thumb) / 2); width: calc((var(--b, 0) - var(--a, 0)) * (100% - var(--_thumb))); }
  :host(:not([vertical])) .fill.from-start { left: 0; width: calc(var(--b, 0) * (100% - var(--_thumb)) + var(--_thumb) / 2); }
  :host(:not([vertical])) .fill.to-end { left: calc(var(--a, 0) * (100% - var(--_thumb)) + var(--_thumb) / 2); width: auto; right: 0; }
  :host([vertical]) .fill { left: 0; right: 0; bottom: calc(var(--a, 0) * (100% - var(--_thumb)) + var(--_thumb) / 2); height: calc((var(--b, 0) - var(--a, 0)) * (100% - var(--_thumb))); }
  :host([vertical]) .fill.from-start { bottom: 0; height: calc(var(--b, 0) * (100% - var(--_thumb)) + var(--_thumb) / 2); }
  :host([vertical]) .fill.to-end { bottom: calc(var(--a, 0) * (100% - var(--_thumb)) + var(--_thumb) / 2); height: auto; top: 0; }

  .thumb {
    position: absolute; z-index: 2;
    width: var(--_thumb); height: var(--_thumb); box-sizing: border-box; border-radius: var(--forgo-slider-thumb-radius, 50%);
    background: var(--forgo-slider-thumb-finish, none), var(--forgo-slider-thumb-bg, white);
    border: var(--forgo-slider-thumb-border-width, 2px) solid var(--forgo-slider-thumb-border, var(--_accent));
    box-shadow: var(--forgo-slider-thumb-shadow, ${shadow.sm});
    cursor: grab; outline: none; touch-action: none;
  }
  :host(:not([vertical])) .thumb { top: 0; left: calc(var(--p, 0) * (100% - var(--_thumb))); }
  :host([vertical]) .thumb { left: 0; bottom: calc(var(--p, 0) * (100% - var(--_thumb))); }
  .thumb:focus-visible { ${focusRing()} z-index: 3; }
  .dragging .thumb { cursor: grabbing; }

  /* looks as forgo-tooltip does (shared/tip.js). It comes and goes in the browser's top layer, so nothing around the slider cuts it off */
  .tip {
    position: fixed; inset: auto; margin: 0; pointer-events: none; white-space: nowrap; font-variant-numeric: tabular-nums;
    background: var(--forgo-slider-tooltip-bg, ${tipColors.bg}); color: var(--forgo-slider-tooltip-fg, ${tipColors.fg});
  }
  /* one that's always there is part of the page: it scrolls with it, and has room of its own. At the ends it keeps within the track */
  :host([tooltip="always"]) .tip { display: block; position: absolute; bottom: calc(100% + ${GAP}px); left: calc(var(--p, 0) * 100%); translate: calc(var(--p, 0) * -100%); box-shadow: none; }
  :host([tooltip="always"]) { --_tip: calc(${tipHeight} + ${GAP}px); }
  :host([tooltip="always"]:not([tooltip-placement="bottom"], [vertical])) { padding-block-start: var(--_tip); }
  :host([tooltip="always"][tooltip-placement="bottom"]:not([vertical])) { padding-block-end: var(--_tip); }
  :host([tooltip="always"][tooltip-placement="bottom"]) .tip { top: calc(100% + ${GAP}px); bottom: auto; }
  :host([tooltip="always"][vertical]) .tip { left: 50%; translate: -50%; }
  :host([tooltip="always"][tooltip-placement="right"]) .tip { left: calc(100% + ${GAP}px); top: 50%; bottom: auto; translate: 0 -50%; }
  :host([tooltip="always"][tooltip-placement="left"]) .tip { right: calc(100% + ${GAP}px); left: auto; top: 50%; bottom: auto; translate: 0 -50%; }

  .ticks { position: absolute; inset: 0; pointer-events: none; }
  .tick { position: absolute; pointer-events: auto; cursor: pointer; }
  :host(:not([vertical])) .tick { left: calc(var(--t) * (100% - var(--_thumb)) + var(--_thumb) / 2); top: calc(var(--_thumb) / 2 + var(--_track) / 2 + 3px); transform: translateX(-50%); }
  :host([vertical]) .tick { bottom: calc(var(--t) * (100% - var(--_thumb)) + var(--_thumb) / 2); left: calc(var(--_thumb) / 2 + var(--_track) / 2 + 3px); transform: translateY(50%); display: flex; align-items: center; }
  .mark { display: block; width: 1px; height: 5px; margin: 0 auto; background: var(--forgo-slider-tick-fg, var(--forgo-fg-muted, light-dark(#66666f, #8a8a94))); }
  :host([vertical]) .mark { width: 5px; height: 1px; margin: 0; }
  .tick.active .mark { background: var(--_accent); }
  .tick-label { display: block; margin-top: 2px; line-height: 1.3; font-size: var(--_tick); color: var(--forgo-slider-tick-fg, var(--forgo-fg-muted, light-dark(#66666f, #8a8a94))); white-space: nowrap; text-align: center; }
  :host([vertical]) .tick-label { margin: 0 0 0 ${space(4)}; }
  /* room below the track for tick marks / labels */
  :host(:state(ticks):not([vertical])) .track { padding-bottom: 10px; }
  :host(:state(tick-labels):not([vertical])) .track { padding-bottom: calc(10px + var(--_tick) * 1.3); }
  :host(:state(tick-labels)[vertical]) .track { margin-right: calc(var(--_tick) * 3.4); }

  .value { font-size: var(--_size-text, 0.875rem); color: var(--forgo-fg-2, light-dark(#52525b, #a1a1aa)); font-variant-numeric: tabular-nums; white-space: nowrap; }
  /* beside the track, the text is level with the rail, whatever hangs below it */
  :host([show-value]:not([vertical], [value-position="top"], [value-position="bottom"])) {
    align-items: flex-start; --_line: max(var(--_thumb), round(var(--_size-text, 0.875rem) * 1.4, 1px));
    .value { display: inline-grid; align-content: center; height: var(--_line); }
    .track { margin-top: calc((var(--_line) - var(--_thumb)) / 2); }
  }
  :host(:not([show-value])) .value { display: none; }
`;

const DEFAULT_THUMB_LABELS = ['Minimum', 'Maximum'];

/* one sheet, shared by every instance */
const look = css`${intentStyles('accent')}`;
const LOOK = { intent: 'accent' };

export class ForgoSlider extends FormControl {
  static observedAttributes = ['min', 'max', 'step', 'output-step', 'scale', 'log-base', 'snap', 'ticks', 'tick-preset', 'tick-labels',
    'value', 'range', 'min-gap', 'disabled', 'vertical', 'reverse', 'value-text', 'thumb-labels', 'keyboard-mode',
    'key-step-multiplier', 'aria-label', 'value-width', 'value-position', 'show-value', 'decimals', 'width', 'intent', 'color'];

  constructor() {
    super();
    const root = this.createShadow([look, readoutStyles, tipStyles, styles]);
    root.innerHTML =
      '<div class="track" part="track"><div class="rail" part="rail"><slot name="track"></slot><div class="fill" part="fill"></div></div>' +
      '<div class="ticks" aria-hidden="true"></div></div>' +
      '<span class="value" part="value" aria-hidden="true"><span class="value-text"></span></span>';
    this._track = root.querySelector('.track');
    this._fill = root.querySelector('.fill');
    this._ticksEl = root.querySelector('.ticks');
    this._out = root.querySelector('.value');
    this._outText = root.querySelector('.value-text');
    this._thumbs = [];
    this._values = null;          // committed values (what the form sees)
    this._draft = null;           // values shown while dragging with emit=release
    this._formatter = null;
    this._track.addEventListener('pointerdown', e => this._onTrackDown(e));
    this._ticksEl.addEventListener('pointerdown', e => this._onTickDown(e));
    /* <option> tick children may change */
    this._mo = new MutationObserver(() => { this._config = null; this._render(); });
    this._ro = new ResizeObserver(() => this._thinLabels());
  }

  connectedCallback() {
    syncLook(this, this._internals, LOOK);
    if (this._default === undefined) this._default = this.getAttribute('value');
    this._syncTips();
    this._mo.observe(this, { childList: true, subtree: true, characterData: true });
    this._config = null;
    if (!this._values) this._values = this._parseValues(this._default);
    this._render();
    this._ro.observe(this._track);
  }

  disconnectedCallback() { this._mo.disconnect(); this._ro.disconnect(); this._drag?.cancel(); this._thumbs.forEach(t => this._hideTip(t)); }

  attributeChangedCallback(name, _old, val) {
    if (name === 'width') { syncWidth(this); return; }
    if (name === 'intent' || name === 'color') { syncLook(this, this._internals, LOOK); return; }
    this._config = null;
    if (name === 'value') { this._values = this._parseValues(val); this._lastEmit = null; }
    /* toggling `range` changes the thumb count: re-parse (one value → [v, max]; two → the first) */
    else if (name === 'range' && this._values) this._values = this._parseValues(this._values.join(','));
    else if (this._values) this._values = this._normalize(this._values);
    if (this.isConnected) { this._render(); this._syncTips(); }
  }

  /* ── form-associated lifecycle ── */
  formDisabledCallback() { this._render(); }
  formResetCallback() { this.clearError(); this._values = this._parseValues(this._default); this._lastEmit = null; this._render(); }
  formStateRestoreCallback(state) { this._values = this._parseValues(state); this._render(); }

  /* ── public API ── */
  get values() { return [...(this._draft || this._values || [])]; }
  get value() { const v = this.values; return this._isRange ? v : v[0]; }
  set value(v) {
    this._values = this._parseValues(Array.isArray(v) ? v.join(',') : String(v));
    this._lastEmit = null;          // an external set resets de-duplication
    this._render();
  }
  get valueAsNumber() { return this.values[0]; }
  get formatter() { return this._formatter; }
  set formatter(fn) { this._formatter = typeof fn === 'function' ? fn : null; this._render(); }
  get renderTooltip() { return this._renderTooltip ?? null; }
  set renderTooltip(fn) { this._renderTooltip = typeof fn === 'function' ? fn : null; this._render(); }
  focus(opts) { this._thumbs[0]?.focus(opts); }

  /* ── configuration (recomputed only when attributes / children change) ── */
  get _isRange() { return this.hasAttribute('range'); }

  get _cfg() {
    if (this._config) return this._config;
    const num = (a, d) => { const v = parseFloat(this.getAttribute(a)); return Number.isFinite(v) ? v : d; };
    const kind = this.getAttribute('scale') === 'log' ? 'log' : 'linear';
    const base = num('log-base', 10);
    const min = num('min', kind === 'log' ? 1 : 0);
    const max = num('max', kind === 'log' ? 1000 : 100);
    const error = validateRange(min, max, kind, base);
    const step = num('step', 1) > 0 ? num('step', 1) : 1;
    const outputStep = num('output-step', 0) > 0 ? num('output-step', 0) : 0;
    const sc = error ? linearScale(0, 1) : kind === 'log' ? logScale(min, max, base) : linearScale(min, max, step);

    /* ticks: attribute, <option> children, or a log preset */
    let ticks = parseStops(this.getAttribute('ticks'));
    if (!ticks.length) {
      ticks = readOptions(this)
        .map(o => ({ value: Number(o.value), label: o.el.getAttribute('label') || o.el.textContent.trim() || undefined }))
        .filter(t => Number.isFinite(t.value)).sort((a, b) => a.value - b.value);
    }
    /* author-given ticks drive tick-to-tick keys; auto log-preset ticks are only visual */
    const explicitTicks = ticks.length > 0;
    if (!ticks.length && kind === 'log' && !error) ticks = logTicks(min, max, this.getAttribute('tick-preset') || 'powers', base);
    ticks = error ? [] : ticks.filter(t => t.value >= min && t.value <= max);
    const labelling = this.getAttribute('tick-labels');

    /* snap stops */
    const snap = (this.getAttribute('snap') || '').trim();
    let stops = null;
    if (snap === 'ticks') stops = sortedStops(ticks.map(t => t.value));
    else if (['1-2-5', 'e3', 'e6', 'e12'].includes(snap)) stops = seriesStops(min, max, snap, base);
    else if (snap && snap !== 'step') stops = sortedStops(snap.split(',').map(Number)).filter(v => v >= min && v <= max);
    if (stops && !stops.length) stops = null;

    const labels = splitList(this.getAttribute('thumb-labels'));
    this._config = {
      kind, base, min, max, step, outputStep, sc, ticks, stops, error, labels,
      mode: this.getAttribute('keyboard-mode') || (stops ? 'snap' : explicitTicks ? 'tick' : 'step'),
      minGap: Math.max(0, num('min-gap', 0)),
      mult: num('key-step-multiplier', 10), labelling,
    };
    if (error && this._warned !== error) { this._warned = error; console.warn(`<forgo-slider>: ${error}`); }
    return this._config;
  }

  /* ── value pipeline: snap → output-step → step → exact ends ── */
  _finalize(v) {
    const c = this._cfg;
    if (c.error || !Number.isFinite(v)) return v;
    if (c.stops) v = snapToNearest(v, c.stops);
    else if (c.outputStep) v = quantize(v, c.outputStep, c.min);
    else if (c.kind === 'linear') v = quantize(v, c.step, c.min);
    else v = clean(v);
    return snapEnds(clamp(v, c.min, c.max), c.min, c.max);
  }

  _parseValues(text) {
    const c = this._cfg;
    const n = this._isRange ? 2 : 1;
    let vals = (text == null ? '' : String(text)).split(',').map(s => parseFloat(s)).filter(Number.isFinite);
    /* defaults: midpoint (single, like <input type=range>) or the full span (range) */
    if (!vals.length) vals = n === 2 ? [c.min, c.max] : [c.error ? 0 : c.sc.fromPos(0.5)];
    if (n === 2 && vals.length === 1) vals.push(c.max);
    return this._normalize(vals.slice(0, n));
  }

  _normalize(vals) {
    const c = this._cfg;
    if (c.error) return vals;
    const out = vals.map(v => this._finalize(v));
    if (out.length === 2) {
      out.sort((a, b) => a - b);
      if (out[1] - out[0] < c.minGap) out[1] = Math.min(c.max, out[0] + c.minGap);
      if (out[1] - out[0] < c.minGap) out[0] = Math.max(c.min, out[1] - c.minGap);
    }
    return out;
  }

  /* bounds for thumb i: range thumbs block each other, min-gap apart */
  _bounds(i, vals) {
    const c = this._cfg;
    if (vals.length < 2) return [c.min, c.max];
    return i === 0 ? [c.min, vals[1] - c.minGap] : [vals[0] + c.minGap, c.max];
  }

  /* move thumb i toward v; returns whether the value changed */
  _setThumb(i, v) {
    const base = this._draft || this._values;
    const [lo, hi] = this._bounds(i, base);
    const next = [...base];
    next[i] = clamp(this._finalize(v), lo, hi);
    if (nearlyEqual(next[i], base[i])) return false;
    if (this._dragging && this.getAttribute('emit') === 'release') {
      this._draft = next;               // display only; emitted on release
      this._paint();
      return true;
    }
    this._values = next;
    this._render();
    this._emit('input');
    return true;
  }

  _emit(type) {
    if (type === 'change') {
      const key = this._values.join(',');
      if (this._lastEmit === key) return;     // de-duplicate commits
      this._lastEmit = key;
    }
    this.dispatchEvent(new Event(type, { bubbles: true, composed: type === 'input' }));
  }

  /* the longest texts across the range: sampled once per configuration */
  _widest() {
    const c = this._cfg, key = [this._formatter, this.getAttribute('value-text'), this.getAttribute('decimals'), this._isRange];
    if (this._reserve && this._reserveFor.c === c && key.every((k, i) => k === this._reserveFor.key[i])) return this._reserve;
    const texts = c.error ? [] : Array.from({ length: 65 }, (_, i) => this._text(this._finalize(c.sc.fromPos(i / 64))));
    this._reserveFor = { c, key };
    return (this._reserve = widestTexts(this._isRange ? texts.map(t => `${t} – ${t}`) : texts));
  }

  _text(v) {
    if (this._formatter) return String(this._formatter(v));
    const c = this._cfg;
    const decimals = this.hasAttribute('decimals') ? Math.min(20, Math.max(0, parseInt(this.getAttribute('decimals'), 10) || 0)) : null;
    const shown = decimals != null ? v.toFixed(decimals) : c.kind === 'log' ? +v.toPrecision(4) : +v.toFixed(decimalsOf(c.outputStep || c.step));
    const tpl = this.getAttribute('value-text');
    return tpl ? valueText(tpl, shown) : String(shown);
  }

  /* runs max → min along the physical axis: `reverse`, mirrored again for a
     horizontal slider in RTL (min sits at the inline start) */
  _flip() {
    return this.hasAttribute('reverse') !== (!this.hasAttribute('vertical') && isRtl(this));
  }

  /* display position (0..1 along the visual axis) */
  _disp(v) {
    const p = this._cfg.sc.toPos(v);
    return this._flip() ? 1 - p : p;
  }

  /* ── rendering ── */
  _render() {
    if (!this._values) return;
    const c = this._cfg;
    this.toggleAttribute('data-invalid', !!c.error);
    const n = this._values.length;
    while (this._thumbs.length < n) this._thumbs.push(this._makeThumb(this._thumbs.length));
    while (this._thumbs.length > n) this._thumbs.pop().remove();
    this._renderTicks();
    this._paint();
    /* form value: one entry per thumb */
    if (n === 2) {
      const fd = new FormData();
      const name = this.getAttribute('name') || '';
      for (const v of this._values) fd.append(name, String(v));
      this._internals.setFormValue(fd, this._values.join(','));
    } else {
      this._internals.setFormValue(String(this._values[0]), String(this._values[0]));
    }
  }

  _makeThumb(i) {
    const t = document.createElement('div');
    t.className = 'thumb';
    t.setAttribute('part', 'thumb');
    t.setAttribute('role', 'slider');
    t.dataset.index = i;
    const tip = document.createElement('span');
    tip.className = 'tip';
    tip.setAttribute('part', 'tooltip');
    tip.setAttribute('aria-hidden', 'true');
    t.appendChild(tip);
    for (const type of ['focus', 'blur']) t.addEventListener(type, () => this._syncTips());
    t.addEventListener('keydown', e => this._onKey(e, i));
    t.addEventListener('pointerdown', e => this._onThumbDown(e, i));
    this._track.appendChild(t);
    return t;
  }

  /* hot path: CSS variables + ARIA + text only — no layout-dependent work */
  _paint() {
    const c = this._cfg;
    const vals = this.values;
    const disabled = isDisabled(this) || !!c.error;
    const reverse = this._flip();
    const pos = vals.map(v => this._disp(v));
    this._fill.classList.toggle('from-start', vals.length === 1 && !reverse);
    this._fill.classList.toggle('to-end', vals.length === 1 && reverse);
    const [a, b] = vals.length === 2 ? [Math.min(...pos), Math.max(...pos)] : reverse ? [pos[0], 1] : [0, pos[0]];
    this._fill.style.setProperty('--a', String(a));
    this._fill.style.setProperty('--b', String(b));
    const hostLabel = labelText(this, this._internals);
    vals.forEach((v, i) => {
      const t = this._thumbs[i];
      const [lo, hi] = this._bounds(i, vals);
      t.style.setProperty('--p', String(pos[i]));
      t.setAttribute('aria-valuemin', String(lo));
      t.setAttribute('aria-valuemax', String(hi));
      t.setAttribute('aria-valuenow', String(v));
      t.setAttribute('aria-valuetext', this._text(v));
      t.setAttribute('aria-orientation', this.hasAttribute('vertical') ? 'vertical' : 'horizontal');
      t.tabIndex = disabled ? -1 : 0;
      if (disabled) t.setAttribute('aria-disabled', 'true'); else t.removeAttribute('aria-disabled');
      const tip = t.firstChild, own = this._renderTooltip?.(v, { index: i, text: this._text(v) });
      if (!setContent(tip, own)) tip.textContent = this._text(v);
      t.follow?.();
      if (vals.length === 2) {
        const own = DEFAULT_THUMB_LABELS[i];
        t.setAttribute('aria-label', c.labels[i] || (hostLabel ? `${hostLabel} ${own.toLowerCase()}` : own));
      }
    });
    if (vals.length === 1) syncLabel(this, this._internals, this._thumbs[0]); else fromHost(this, this._internals, ...this._thumbs);
    this._outText.textContent = vals.map(v => this._text(v)).join(' – ');
    syncReadout(this._out, this, { at: vals.length === 2 ? (pos[0] + pos[1]) / 2 : pos[0], inset: 'var(--_thumb)', reserve: this.hasAttribute('show-value') ? this._widest() : null });
    for (const el of this._ticksEl.children) {
      const tv = Number(el.dataset.value);
      el.classList.toggle('active', vals.length === 2 ? tv >= vals[0] && tv <= vals[1] : tv <= vals[0]);
    }
  }

  /* ── the tooltip ── */
  _syncTips() {
    const mode = this.getAttribute('tooltip'), dragging = this._track.classList.contains('dragging');
    for (const t of this._thumbs) {
      const held = dragging && t.classList.contains('active');
      if ((mode === 'drag' && held) || (mode === 'focus' && (held || t.matches(':focus-visible')))) this._showTip(t); else this._hideTip(t);
    }
  }

  _showTip(t) {
    if (t.follow) return;
    const tip = t.firstChild;
    if (tip.showPopover) { tip.setAttribute('popover', 'manual'); tip.showPopover(); }
    tip.classList.add('open');
    t.follow = () => {
      const at = position(t, tip, { placement: this.getAttribute('tooltip-placement') || 'top', offset: GAP });
      tip.style.left = `${at.x}px`;
      tip.style.top = `${at.y}px`;
    };
    t.follow();
    t.unfollow = autoUpdate(t, tip, t.follow, { onHide: () => this._hideTip(t) });
  }

  _hideTip(t) {
    if (!t.follow) return;
    const tip = t.firstChild;
    t.unfollow();
    t.follow = t.unfollow = null;
    tip.classList.remove('open');
    if (tip.hasAttribute('popover')) { if (tip.matches(':popover-open')) tip.hidePopover(); tip.removeAttribute('popover'); }
    tip.style.left = tip.style.top = '';
  }

  /* ticks are laid out only when the configuration changes */
  _renderTicks() {
    const c = this._cfg;
    const labelOf = (t, i) => (c.labelling === 'none' ? '' : t.label || (c.labelling === 'all' || (c.labelling === 'ends' && (i === 0 || i === c.ticks.length - 1)) ? this._text(t.value) : ''));
    const labels = c.ticks.map(labelOf);
    const key = JSON.stringify([c.ticks, labels, c.kind, c.min, c.max, c.base, this._flip()]);
    if (key === this._ticksKey) return;
    this._ticksKey = key;
    this._ticksEl.textContent = '';
    let labelled = false;
    for (const [i, t] of c.ticks.entries()) {
      const el = document.createElement('span');
      el.className = 'tick';
      el.setAttribute('part', 'tick');
      el.dataset.value = t.value;
      el.style.setProperty('--t', String(this._disp(t.value)));
      const mark = document.createElement('span');
      mark.className = 'mark';
      el.appendChild(mark);
      if (labels[i]) {
        labelled = true;
        const label = document.createElement('span');
        label.className = 'tick-label';
        label.setAttribute('part', 'tick-label');
        label.textContent = labels[i];
        el.appendChild(label);
      }
      this._ticksEl.appendChild(el);
    }
    /* custom states (no classes sprouted on the author's element) */
    setState(this._internals, 'ticks', c.ticks.length > 0);
    setState(this._internals, 'tick-labels', labelled);
    this._thinLabels();
  }

  /* hide labels that would run into one already shown; the two ends come first */
  _thinLabels() {
    const all = [...this._ticksEl.querySelectorAll('.tick-label')];
    if (all.length < 2) return;
    const vertical = this.hasAttribute('vertical');
    const boxes = new Map(all.map(l => { const b = l.getBoundingClientRect(); return [l, vertical ? [b.top, b.bottom] : [b.left - 3, b.right + 3]]; }));
    const kept = [];
    for (const l of [all[0], all.at(-1), ...all.slice(1, -1)]) {
      const [a, b] = boxes.get(l), clear = kept.every(([c, d]) => b <= c || a >= d);
      if (clear) kept.push([a, b]);
      l.style.visibility = clear ? '' : 'hidden';
    }
  }

  /* ── pointer ── */
  /* client point → value; the rect is read fresh (scrolling mid-drag is fine) */
  _valueAt(clientX, clientY) {
    const c = this._cfg;
    const r = this._track.getBoundingClientRect();
    const t = this._thumbs[0]?.getBoundingClientRect() || { width: 16, height: 16 };
    const vertical = this.hasAttribute('vertical');
    const rail = vertical ? r.height - (parseFloat(getComputedStyle(this._track).paddingBottom) || 0) : r.width;
    const len = vertical ? r.height - t.height : rail - t.width;
    let p = vertical ? (r.bottom - clientY - t.height / 2) / len : (clientX - r.left - t.width / 2) / len;
    p = clamp(len > 0 ? p : 0, 0, 1);
    if (this._flip()) p = 1 - p;
    if (c.kind === 'log') p = quantize(p, c.sc.step);     // log detents in position space
    return c.sc.fromPos(p);
  }

  _nearestThumb(v) {
    const vals = this.values;
    if (vals.length < 2) return 0;
    const d0 = Math.abs(this._disp(vals[0]) - this._disp(v)), d1 = Math.abs(this._disp(vals[1]) - this._disp(v));
    if (Math.abs(d0 - d1) < 1e-9) return v > vals[1] ? 1 : 0;
    return d0 < d1 ? 0 : 1;
  }

  _beginDrag(e, i, offset) {
    e.preventDefault();
    this._thumbs[i].focus();
    this._dragging = true;
    this._setDragClass(i, true);
    const start = [...this._values];
    this._drag = startDrag(null, {
      surface: this._track,
      offset,
      onMove: p => this._setThumb(i, this._valueAt(p.x, p.y)),
      onEnd: ({ cancelled }) => {
        this._dragging = false;
        this._drag = null;
        this._setDragClass(i, false);
        if (cancelled) { this._draft = null; this._values = start; this._render(); return; }
        if (this._draft) { this._values = this._draft; this._draft = null; this._render(); }
        if (this._values.join(',') !== start.join(',')) {
          if (this.getAttribute('emit') === 'release') this.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
          this._emit('change');
        }
      },
    });
  }

  _setDragClass(i, on) {
    this._track.classList.toggle('dragging', on);
    this._thumbs.forEach((t, k) => t.classList.toggle('active', on && k === i));
    this._syncTips();
  }

  _canInteract(e) { return !isDisabled(this) && !this._cfg.error && e.button === 0; }

  _onThumbDown(e, i) {
    e.stopPropagation();
    if (!this._canInteract(e)) return;
    /* keep the grab offset: pressing off-center doesn't jump the thumb */
    const r = this._thumbs[i].getBoundingClientRect();
    this._beginDrag(e, i, { x: e.clientX - (r.left + r.width / 2), y: e.clientY - (r.top + r.height / 2) });
  }

  _onTrackDown(e) {
    if (!this._canInteract(e)) return;
    const v = this._valueAt(e.clientX, e.clientY);
    const i = this._nearestThumb(v);
    this._beginDrag(e, i, null);
    this._setThumb(i, v);
  }

  _onTickDown(e) {
    const tick = e.target.closest('.tick');
    if (!tick || !this._canInteract(e)) return;
    e.preventDefault();
    e.stopPropagation();
    const v = Number(tick.dataset.value);
    const i = this._nearestThumb(v);
    this._thumbs[i].focus();
    if (this._setThumb(i, v)) this._emit('change');
  }

  /* ── keyboard ── */
  _onKey(e, i) {
    if (isDisabled(this) || this._cfg.error) return;
    const c = this._cfg;
    const vals = this.values;
    const v = vals[i];
    const arrow = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key];
    const page = e.key === 'PageUp' ? 1 : e.key === 'PageDown' ? -1 : 0;
    let next;
    if (e.key === 'Home') next = this._bounds(i, vals)[0];
    else if (e.key === 'End') next = this._bounds(i, vals)[1];
    else if (arrow || page) {
      /* reverse (and RTL) flip ← → so they follow the visual direction;
         ↑ ↓ always mean more / less */
      const horizontalArrow = e.key === 'ArrowLeft' || e.key === 'ArrowRight';
      const flipArrow = horizontalArrow ? this._flip() : this.hasAttribute('reverse');
      const dir = (arrow || page) * (arrow && flipArrow ? -1 : 1);
      const units = page ? 0 : (e.shiftKey ? c.mult : 1);
      const stops = c.mode === 'snap' ? c.stops : c.mode === 'tick' ? c.ticks.map(t => t.value) : null;
      if (stops?.length) {
        /* stop to stop (page: ~10% of the stops) */
        const k = page ? Math.max(1, Math.round(stops.length / 10)) : units;
        const idx = nearestIndex(v, stops);
        const on = nearlyEqual(stops[idx], v);
        const from = on ? idx : dir > 0 ? (stops[idx] > v ? idx - 1 : idx) : (stops[idx] < v ? idx + 1 : idx);
        next = stops[clamp(from + dir * k, 0, stops.length - 1)];
      } else if (c.mode === 'output' && c.outputStep) {
        next = v + dir * (page ? Math.max(c.outputStep, (c.max - c.min) / 10) : units * c.outputStep);
      } else if (c.kind === 'log') {
        next = c.sc.fromPos(c.sc.toPos(v) + dir * (page ? 0.1 : units * c.sc.step));
      } else {
        next = v + dir * (page ? Math.max(c.step, quantize((c.max - c.min) / 10, c.step)) : units * c.step);
      }
    } else return;
    e.preventDefault();
    if (this._setThumb(i, next)) this._emit('change');
  }
}

customElements.define('forgo-slider', ForgoSlider);
