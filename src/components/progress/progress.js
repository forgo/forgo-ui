/**
 * <forgo-progress> (task progress) and <forgo-meter> (a scalar gauge).
 *
 *   <forgo-progress aria-label="Uploading" value="40"></forgo-progress>
 *   <forgo-progress aria-label="Loading" indeterminate></forgo-progress>
 *   <forgo-meter aria-label="Disk" value="0.82" show-value
 *     levels="value < 0.6: success; 0.6 <= value < 0.85: warn; value >= 0.85: danger"></forgo-meter>
 *
 * Levels color, label and name the gauge by its value — as rules, composed in
 * order, the later winning property by property:
 *   color-scale="success, warn, danger"      a continuous color along the range
 *                                            (mixed by the browser: color-mix in oklch)
 *   levels="cond: color; …"                   conditions as CSS range queries on
 *                                            value / percent / ratio ("60 <= value < 85")
 *   <forgo-level when color label name>      the same as child elements, with labels
 *                                            (announced: "92% — Critical") and names
 *                                            (:state(level-<name>) for CSS)
 *   el.levels = [{ when, color, label, name } | { test: ctx => bool, … }]
 *   el.levelFor = ({ value, min, max, ratio, percent }) => ({ color, label, name })
 *                                            last and strongest: any generator you like
 * A levelchange event fires when the resolved level changes. Colors are library
 * names (neutral, accent, success, warn, danger) or any CSS color.
 *
 * Both are named by aria-label / <label for>. The indeterminate bar animates only
 * when motion is allowed.
 */
import { ForgoBase, css, syncLabel, syncWidth } from '../base.js';
import { readoutStyles, syncReadout, widestTexts } from '../../shared/readout.js';
import { clamp } from '../../shared/numeric.js';
import { valueText } from '../../shared/format.js';
import { setState } from '../../shared/states.js';
import { parseRange } from '../../shared/range-query.js';
import { themeColor, colorScale } from '../../shared/color-scale.js';
import './level.js';
import { INTENTS, rest, text } from '../../shared/look.js';
import { track } from '../../shared/kinds.js';

const styles = css`
  :host { display: flex; align-items: center; gap: var(--forgo-space-3, 12px); width: 100%; }
  .track {
    position: relative; flex: 1; overflow: hidden;
    height: var(--forgo-progress-h, 6px); border-radius: var(--forgo-progress-radius, ${track.radius}); box-shadow: ${track.shadow};
    background: var(--forgo-progress-track-bg, ${track.bg});
  }
  .fill {
    height: 100%; width: calc(var(--f, 0) * 100%); border-radius: inherit;
    /* a level's color (set per value) wins over the theme default */
    background: ${track.finish}, var(--_level, var(--forgo-progress-fill-bg, ${rest('accent')}));
    transition: width var(--forgo-transition, 150ms ease), background-color var(--forgo-transition, 150ms ease);
  }
  :host(:state(indeterminate)) .fill { width: 35%; position: absolute; animation: slide 1.4s ease-in-out infinite; }
  @keyframes slide { from { left: -35%; } to { left: 100%; } }
  @media (prefers-reduced-motion: reduce) {
    :host(:state(indeterminate)) .fill { animation: none; left: 0; width: 100%; opacity: 0.5; }
    .fill { transition: none; }
  }
  .value { font-size: var(--forgo-font-size-sm, 0.875rem); color: var(--forgo-fg-2, light-dark(#52525b, #a1a1aa)); font-variant-numeric: tabular-nums; white-space: nowrap; }
  :host(:not([show-value])) .value { display: none; }
`;

const num = (el, a, d) => { const v = parseFloat(el.getAttribute(a)); return Number.isFinite(v) ? v : d; };

const LEVEL_ATTRS = ['when', 'intent', 'color', 'label', 'name'];
const stateName = n => String(n ?? '').trim().toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-+|-+$/g, '');

/* "cond: color; cond: color" → rules */
function parseLevels(text) {
  return String(text ?? '').split(';').map(part => {
    const at = part.indexOf(':');
    if (at < 0) return null;
    const range = parseRange(part.slice(0, at));
    const color = part.slice(at + 1).trim();
    return range ? { test: range.test, ...(INTENTS.includes(color) ? { intent: color, name: color } : { color, name: null }) } : null;
  }).filter(Boolean);
}

/* a rule from an object ({ when | test, intent, color, label, name }) or a <forgo-level> */
function toRule({ when, test, intent, color, label, name }) {
  const t = typeof test === 'function' ? test : when == null || when === '' ? () => true : parseRange(when)?.test;
  return t ? { test: t, intent, color, label, name } : null;
}

class ForgoGauge extends ForgoBase {
  static observedAttributes = ['value', 'min', 'max', 'indeterminate', 'value-text', 'aria-label', 'levels', 'color-scale', 'value-width', 'width'];

  constructor() {
    super();
    this._internals = this.attachInternals();
    const root = this.createShadow([readoutStyles, styles]);
    root.innerHTML = '<div class="track" part="track"><div class="fill" part="fill"></div></div>' +
      '<span class="value" part="value" aria-hidden="true"><span class="value-text"></span></span>';
    this._bar = root.querySelector('.track');
    this._fill = root.querySelector('.fill');
    this._out = root.querySelector('.value');
    this._outText = root.querySelector('.value-text');
    this._bar.setAttribute('role', this.constructor.role);
    this._levels = [];
    this._levelFor = null;
    this._level = null;
    /* <forgo-level> children are live: added, removed or edited → re-resolve */
    this._mo = new MutationObserver(() => this._sync());
  }

  connectedCallback() {
    this._mo.observe(this, { childList: true, subtree: true, attributes: true, attributeFilter: LEVEL_ATTRS });
    this._sync();
  }
  disconnectedCallback() { this._mo.disconnect(); }
  attributeChangedCallback(name) { if (name === 'width') syncWidth(this); this._sync(); }

  get value() { return num(this, 'value', NaN); }
  set value(v) { if (v == null) this.removeAttribute('value'); else this.setAttribute('value', String(v)); }

  /** Level rules from code: [{ when | test, intent | color, label, name }]. */
  get levels() { return this._levels; }
  set levels(list) { this._levels = Array.isArray(list) ? list : []; this._sync(); }

  /** ({ value, min, max, ratio, percent }) → { color, label, name } | null — applied last. */
  get levelFor() { return this._levelFor; }
  set levelFor(fn) { this._levelFor = typeof fn === 'function' ? fn : null; this._sync(); }

  /** The resolved level: { color, label, name } (nulls when nothing applies). */
  get level() { return { ...(this._level || { color: null, label: null, name: null }) }; }

  _widest(min, max) {
    const key = `${min},${max},${this.getAttribute('value-text')}`;
    if (key !== this._reserveKey) {
      this._reserveKey = key;
      this._reserve = widestTexts(Array.from({ length: 21 }, (_, i) => this._text(+(min + ((max - min) * i) / 20).toPrecision(4), min, max)));
    }
    return this._reserve;
  }

  _text(value, min, max) {
    const pct = Math.round(((value - min) / (max - min)) * 100);
    const tpl = this.getAttribute('value-text');
    return tpl ? valueText(tpl, value, { max, min, percent: pct }) : `${pct}%`;
  }

  /* color-scale, then levels="…", then <forgo-level>s, then .levels, then levelFor —
     each applicable one sets what it has; later wins */
  _resolve(value, min, max) {
    const ratio = max > min ? (value - min) / (max - min) : 0;
    const ctx = { value, min, max, ratio, percent: ratio * 100 };
    const out = { color: null, label: null, name: null };
    const merge = r => {
      if (!r) return;
      if (r.intent) out.color = themeColor(r.intent) ?? out.color;
      if (r.color && !INTENTS.includes(r.color)) out.color = themeColor(r.color) ?? out.color;
      if (r.label != null && r.label !== '') out.label = String(r.label);
      if (r.name != null && r.name !== '') out.name = stateName(r.name);
    };
    const scale = this.getAttribute('color-scale');
    if (scale) out.color = colorScale(scale)(ratio);
    const rules = [
      ...parseLevels(this.getAttribute('levels')),
      ...[...this.querySelectorAll(':scope > forgo-level')].map(el => toRule(Object.fromEntries(LEVEL_ATTRS.map(a => [a, el.getAttribute(a)])))),
      ...this._levels.map(toRule),
    ].filter(Boolean);
    for (const r of rules) if (r.test(ctx)) merge(r);
    if (this._levelFor) merge(this._levelFor(ctx));
    return out;
  }

  _applyLevel(level) {
    const prev = this._level;
    if (level.color) this._fill.style.setProperty('--_level', level.color);
    else this._fill.style.removeProperty('--_level');
    if (prev?.name && prev.name !== level.name) setState(this._internals, `level-${prev.name}`, false);
    if (level.name) setState(this._internals, `level-${level.name}`, true);
    this._level = level;
    const changed = prev && (prev.color !== level.color || prev.label !== level.label || prev.name !== level.name);
    if (changed) this.dispatchEvent(new CustomEvent('levelchange', { bubbles: true, detail: { ...level, previous: prev } }));
  }

  _announce(text, level) { return level?.label ? `${text} — ${level.label}` : text; }
}

/**
 * Task progress (role=progressbar).
 *
 * @tag forgo-progress
 * @attr {number} value - Progress (none = indeterminate).
 * @attr {number} [max=100] - Maximum.
 * @attr {boolean} indeterminate - Unknown progress.
 * @attr {string} value-text - Template: {value}, {max}, {percent}.
 * @attr {boolean} show-value - Show the value text.
 * @attr {'end'|'start'|'top'|'bottom'} [value-position=end] - Where the shown value sits: beside the track, or on a line of its own above / below (taking no track width).
 * @attr {'start'|'center'|'end'|'thumb'} value-align - Alignment on its own line (top / bottom); thumb follows the fill end.
 * @attr {string} value-width - A fixed width for the value beside the track (\"6ch\", \"80\" = px); by default it keeps room for the widest value.
 * @attr {string} width - Fixed overall width ("300" = px, or any CSS length); the track takes what's left.
 * @attr {string} levels - Level rules: "percent = 100: success" (see forgo-level).
 * @attr {string} color-scale - A continuous fill color along the range: "accent, success".
 * @prop {Array} levels - Level rules from code: [{ when | test, intent | color, label, name }].
 * @prop {Function|null} levelFor - ({ value, min, max, ratio, percent }) → { intent | color, label, name }: applied last.
 * @prop {Object} level - The resolved level { color, label, name }.
 * @event levelchange - The resolved level changed (detail { color, label, name, previous }).
 * @csspart track - The track.
 * @csspart fill - The fill.
 * @csspart value - The value text.
 */
export class ForgoProgress extends ForgoGauge {
  static role = 'progressbar';

  _sync() {
    const max = num(this, 'max', 100) > 0 ? num(this, 'max', 100) : 100;
    const raw = num(this, 'value', NaN);
    const indeterminate = this.hasAttribute('indeterminate') || !Number.isFinite(raw);
    const v = clamp(Number.isFinite(raw) ? raw : 0, 0, max);
    setState(this._internals, 'indeterminate', indeterminate);
    this._bar.setAttribute('aria-valuemin', '0');
    this._bar.setAttribute('aria-valuemax', String(max));
    if (indeterminate) {
      this._bar.removeAttribute('aria-valuenow');
      this._bar.removeAttribute('aria-valuetext');
      this._outText.textContent = '';
      this._applyLevel({ color: null, label: null, name: null });
    } else {
      this._bar.setAttribute('aria-valuenow', String(v));
      const level = this._resolve(v, 0, max);
      const text = this._text(v, 0, max);
      this._bar.setAttribute('aria-valuetext', this._announce(text, level));
      this._outText.textContent = text;
      this._applyLevel(level);
    }
    this._fill.style.setProperty('--f', String(indeterminate ? 0 : v / max));
    syncReadout(this._out, this, { at: indeterminate ? 0 : v / max, reserve: this._widest(0, max) });
    syncLabel(this, this._internals, this._bar);
  }
}

/**
 * A scalar gauge (role=meter), colored / labelled / named by level rules.
 *
 * @tag forgo-meter
 * @attr {number} value - The value.
 * @attr {number} [min=0] - Minimum.
 * @attr {number} [max=1] - Maximum.
 * @attr {string} value-text - Template: {value}, {max}, {percent}.
 * @attr {boolean} show-value - Show the value text.
 * @attr {'end'|'start'|'top'|'bottom'} [value-position=end] - Where the shown value sits: beside the track, or on a line of its own above / below (taking no track width).
 * @attr {'start'|'center'|'end'|'thumb'} value-align - Alignment on its own line (top / bottom); thumb follows the fill end.
 * @attr {string} value-width - A fixed width for the value beside the track (\"6ch\", \"80\" = px); by default it keeps room for the widest value.
 * @attr {string} width - Fixed overall width ("300" = px, or any CSS length); the track takes what's left.
 * @attr {string} levels - Level rules: "value < 0.6: success; 0.6 <= value < 0.85: warn; value >= 0.85: danger".
 * @attr {string} color-scale - A continuous fill color along the range: "success, warn, danger" (stops may carry positions: "success, warn 70%, danger").
 * @prop {Array} levels - Level rules from code: [{ when | test, intent | color, label, name }].
 * @prop {Function|null} levelFor - ({ value, min, max, ratio, percent }) → { intent | color, label, name }: applied last.
 * @prop {Object} level - The resolved level { color, label, name }.
 * @event levelchange - The resolved level changed (detail { color, label, name, previous }).
 * @csspart track - The track.
 * @csspart fill - The fill.
 * @csspart value - The value text.
 */
export class ForgoMeter extends ForgoGauge {
  static role = 'meter';

  _sync() {
    const min = num(this, 'min', 0);
    const max = num(this, 'max', 1) > min ? num(this, 'max', 1) : min + 1;
    const v = clamp(num(this, 'value', min), min, max);
    this._bar.setAttribute('aria-valuemin', String(min));
    this._bar.setAttribute('aria-valuemax', String(max));
    this._bar.setAttribute('aria-valuenow', String(v));
    const level = this._resolve(v, min, max);
    const text = this._text(v, min, max);
    this._bar.setAttribute('aria-valuetext', this._announce(text, level));
    this._outText.textContent = text;
    this._applyLevel(level);
    this._fill.style.setProperty('--f', String((v - min) / (max - min)));
    syncReadout(this._out, this, { at: (v - min) / (max - min), reserve: this._widest(min, max) });
    syncLabel(this, this._internals, this._bar);
  }
}

customElements.define('forgo-progress', ForgoProgress);
customElements.define('forgo-meter', ForgoMeter);
