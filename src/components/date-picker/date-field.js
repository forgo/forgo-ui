/**
 * DateField — the engine behind <forgo-date-picker>, <forgo-time-picker> and
 * <forgo-datetime-picker>. Not an element itself: each sets `static kind`.
 *
 * The value is always ISO 8601, whatever is shown; a range is an ISO interval
 * ("2026-10-01/2026-10-07"). A datetime is an instant: written in UTC, shown
 * in `time-zone`.
 *
 * Typing is the fast way in: anything shared/date-parse understands ("oct 1",
 * "+3d", "tomorrow 2pm", a pasted timestamp) shows what it will become, and
 * Enter or leaving the field accepts it. ↑ / ↓ change the part under the caret; ← / → go from part
 * to part once one is selected, as it is after ↑ / ↓ and on tabbing in.
 */
import { FormControl, isDisabled, syncLabel, implicitSubmit, syncWidth } from '../base.js';
import { renderIcon } from '../icon/registry.js';
import { FloatingController } from '../../shared/floating-controller.js';
import { DismissController } from '../../shared/dismiss-controller.js';
import { wrapTab } from '../../shared/tabbables.js';
import { uid } from '../../shared/ids.js';
import { isRtl } from '../../shared/dir.js';
import { revealIn } from '../../shared/scroll.js';
import { nextIndex } from '../../shared/list-keys.js';
import { Typeahead } from '../../shared/typeahead.js';
import { openAttribute, openOnConnect, popupStyles } from '../../shared/popup.js';
import { GRANULARITIES, addDays, addMonths, atLeast, civil, compare, daysInMonth, formatISO, nowIn, parseISO, sameDay, step, toCivil, toInstant, truncate, validZone, weekday, zoneLabel } from '../../shared/datetime.js';
import { dateOrder, formatDate, segmentAt, segments, widestDates, knownLocale } from '../../shared/date-format.js';
import { parseLoose, splitRange } from '../../shared/date-parse.js';
import { dateStyles } from './date-styles.js';

const JOIN = ' – ';
const FINEST = { date: 'day', time: 'nanosecond', datetime: 'nanosecond' };
const COARSEST = { date: 'year', time: 'minute', datetime: 'minute' };
const USUAL = { date: 'day', time: 'minute', datetime: 'minute' };
const NOUN = { date: ['date', 'dates'], time: ['time', 'times'], datetime: ['date and time', 'dates and times'] };
const dayOf = c => civil({ y: c.y, mo: c.mo, d: c.d });
const key = c => formatISO(c, 'date');

/* the built-in shortcuts: label → what to type (a function gets today) */
const PRESETS = {
  date: { Today: 'today', Tomorrow: 'tomorrow', 'In a week': '+1w' },
  time: { Now: 'now' },
  datetime: { Now: 'now', 'In an hour': '+1h', 'Tomorrow, 9:00': 'tomorrow 9:00' },
  dateRange: {
    Today: 'today .. today', Yesterday: 'yesterday .. yesterday', 'Last 7 days': '-6d .. today', 'Last 30 days': '-29d .. today',
    'This month': t => [{ ...t, d: 1 }, { ...t, d: daysInMonth(t.y, t.mo) }],
    'Last month': t => { const m = addMonths({ ...t, d: 1 }, -1); return [m, { ...m, d: daysInMonth(m.y, m.mo) }]; },
  },
  timeRange: {},
  datetimeRange: { 'Last hour': '-1h .. now', 'Last 24 hours': '-24h .. now', 'Last 7 days': '-7d .. now' },
};

export const DATE_ATTRS = ['value', 'min', 'max', 'format', 'granularity', 'range', 'presets', 'locale', 'placeholder', 'width', 'required', 'disabled', 'open', 'aria-label'];

export class DateField extends FormControl {
  constructor() {
    super();
    const root = this.createShadow([popupStyles, dateStyles]);
    const id = uid('dp');
    root.innerHTML = // tenet-ok: static template; only the internal id is interpolated
      `<div class="control" part="control">` +
        `<span class="box"><input class="field" part="field" type="text" size="1" autocomplete="off" spellcheck="false" aria-describedby="${id}-fmt"></span>` +
        `<span class="zone" part="zone"></span>` +
        `<button class="open-btn" part="button" type="button" aria-haspopup="dialog" aria-expanded="false"></button>` +
      `</div>` +
      `<span class="sr" id="${id}-fmt"></span><span class="sr live" role="status"></span>` +
      `<div class="preview" part="preview" aria-hidden="true"></div>` +
      `<div class="dialog joins-field" part="dialog" role="dialog" aria-modal="true" aria-labelledby="${id}-heading">` +
        `<div class="presets" part="presets" role="group" aria-label="Shortcuts" hidden></div>` +
        `<div class="main">` +
          `<div class="head">` +
            `<button class="prev" part="prev" type="button"></button>` +
            `<h2 class="heading" part="heading" id="${id}-heading" aria-live="polite"><button class="jump" type="button"></button></h2>` +
            `<button class="next" part="next" type="button"></button>` +
          `</div>` +
          `<div class="grids"></div>` +
        `</div>` +
        `<div class="times" part="times" hidden></div>` +
      `</div>`;
    const q = s => root.querySelector(s);
    this._control = q('.control'); this._box = q('.box'); this._field = q('.field'); this._zoneEl = q('.zone'); this._btn = q('.open-btn');
    this._desc = q('.sr'); this._live = q('.live'); this._previewEl = q('.preview'); this._dialog = q('.dialog');
    this._presetsEl = q('.presets'); this._main = q('.main'); this._jump = q('.jump'); this._heading = q('.heading'); this._grids = q('.grids'); this._times = q('.times');
    this._btn.innerHTML = renderIcon(this.constructor.kind === 'time' ? 'clock' : 'calendar'); // tenet-ok: registry SVG
    q('.prev').innerHTML = renderIcon('chevron-left'); // tenet-ok: registry SVG
    q('.next').innerHTML = renderIcon('chevron-right'); // tenet-ok: registry SVG
    this._sel = [null, null];
    this._text = '';
    this._typed = new Typeahead({ timeout: 900, cycle: false });
    this._opener = this._btn;

    this._floating = new FloatingController(this._control, this._dialog, {
      host: this, box: this._control, topLayer: true, placement: 'bottom-start', restoreFocus: false,
      gap: 'var(--forgo-date-picker-popup-gap, var(--forgo-popup-gap, 0px))',
      onHide: () => this.hide({ restoreFocus: false }),
    });
    this._dismiss = new DismissController({ isInside: t => t === this || root.contains(t), onDismiss: () => this.hide({ restoreFocus: false }), escape: false });
    this._hint = new FloatingController(this._control, this._previewEl, { topLayer: true, placement: 'bottom-start', join: false, gap: '4px', restoreFocus: false });

    this._field.addEventListener('input', () => this._onType());
    this._field.addEventListener('blur', () => this._commit());
    this._field.addEventListener('keydown', e => this._onFieldKey(e));
    this._btn.addEventListener('click', () => this.toggle());
    this._btn.addEventListener('keydown', e => { if (e.key === 'ArrowDown' && !this.open) { e.preventDefault(); this.show(); } });
    q('.prev').addEventListener('click', () => this._page(-1));
    q('.next').addEventListener('click', () => this._page(1));
    this._jump.addEventListener('click', () => this._zoomOut());
    this._dialog.addEventListener('keydown', e => {
      if (e.key === 'Escape' || (e.key === 'ArrowUp' && e.altKey)) { e.preventDefault(); e.stopPropagation(); this.hide(); } else wrapTab(e, this._dialog);
    });
    this._grids.addEventListener('keydown', e => { if (!e.defaultPrevented && !e.altKey) this._onGridKey(e); });
    this._grids.addEventListener('click', e => { const c = this._cellAt(e); if (c) this._pick(c); });
    for (const type of ['pointerover', 'focusin']) this._grids.addEventListener(type, e => { const c = this._cellAt(e); if (c && this._from) this._paintRange(this._from, c); });
    this._times.addEventListener('click', e => { const t = e.target.closest('.time'); if (t && t.getAttribute('aria-disabled') !== 'true') this._pickTime(+t.parentElement.dataset.end, t.dataset.time); });
    this._times.addEventListener('keydown', e => this._onTimeKey(e));
    this._presetsEl.addEventListener('click', e => { const b = e.target.closest('button'); if (b) this._usePreset(b.textContent); });
  }

  /* ── lifecycle ── */
  connectedCallback() {
    if (!this._built) {
      this._built = true;
      this._default = this.getAttribute('value') || '';
      this._syncConfig();
      this._setValue(this._default);
      this._replayEarly();
      this._committed = this.value;
    }
    this._syncConfig();
    openOnConnect(this);
  }

  disconnectedCallback() { this._hint.close(); this.hide({ restoreFocus: false }); }

  attributeChangedCallback(name, _old, val) {
    if (name === 'width') { syncWidth(this); return; }
    if (!this._built || openAttribute(this, name)) return;
    if (name === 'value') { this._setValue(val || ''); return; }
    /* what's chosen stays the same moment while how it's shown changes */
    const iso = this.value;
    this._syncConfig();
    if (iso) this._setValue(iso); else this._sync();
    if (this.open) this._renderPanel();
  }

  formDisabledCallback() { this._syncConfig(); }
  formResetCallback() { this._setValue(this._default || ''); this._committed = this.value; }
  formStateRestoreCallback(state) { if (typeof state === 'string') this._setValue(state); }

  /* ── configuration, read once per change ── */
  _syncConfig() {
    const { kind } = this.constructor;
    const g = this.getAttribute('granularity');
    const granularity = GRANULARITIES.includes(g) && atLeast(g, COARSEST[kind]) && atLeast(FINEST[kind], g) ? g : USUAL[kind];
    let zone = kind === 'datetime' ? this.getAttribute('time-zone') || 'UTC' : 'local';
    if (zone !== 'none' && !validZone(zone)) { console.warn(`<${this.localName}>: unknown time zone "${zone}"`); zone = 'UTC'; }
    const locale = knownLocale(this.getAttribute('locale')) || knownLocale(document.documentElement.lang) || navigator.language || 'en-US';
    const format = this.getAttribute('format') || '';
    const range = this.hasAttribute('range');
    this._cfg = { kind, granularity, zone, locale, format, range, days: kind !== 'time', clock: kind !== 'date', opts: { locale, kind, granularity } };
    this._cfg.min = this._readISO(this.getAttribute('min'));
    this._cfg.max = this._readISO(this.getAttribute('max'));

    const disabled = isDisabled(this);
    this._field.disabled = this._btn.disabled = disabled;
    if (disabled) this.hide({ restoreFocus: false });
    const example = this._show(civil({ y: 2026, mo: 3, d: 1, h: 14, mi: 30 }));
    const iso = !format && kind === 'date' && granularity === 'day';
    this._desc.textContent = iso ? 'Format: year-month-day, like 2026-03-01' : `For example, ${example}${range ? ' – …' : ''}`;
    this._hintText = iso ? 'YYYY-MM-DD' : example;
    this._field.placeholder = this.getAttribute('placeholder') ?? (iso && !range ? 'YYYY-MM-DD' : '');
    const wide = widestDates(format, this._cfg.opts);
    this._box.dataset.reserve = (range ? wide.map(t => t + JOIN + t) : wide).join('\n');
    this._syncRequired(this._field);
    syncLabel(this, this._internals, this._field);
    this._sync();
  }

  get _today() { return dayOf(this._now()); }
  _now() { return nowIn(this._cfg.zone === 'none' ? 'local' : this._cfg.zone); }
  _show(c) { return formatDate(c, this._cfg.format, this._cfg.opts); }
  _display() { const [a, b] = this._sel; return !a ? '' : this._cfg.range ? (b ? this._show(a) + JOIN + this._show(b) : '') : this._show(a); }

  /* an ISO text (an offset or Z makes it a moment, moved into the shown zone) → civil */
  _toShown(c) {
    if (!c) return null;
    const { kind, zone, granularity } = this._cfg;
    if (kind === 'datetime' && c.offset != null && zone !== 'none') {
      const utc = toInstant(c, 'UTC');
      c = toCivil({ sec: utc.sec - c.offset * 60, ns: utc.ns }, zone);
    }
    return truncate(civil({ y: c.y, mo: c.mo, d: c.d, h: c.h, mi: c.mi, s: c.s, ns: c.ns }), granularity === 'day' ? 'day' : granularity);
  }
  _readISO(text) { return text ? this._toShown(parseISO(text)) : null; }
  _iso(c) {
    const { kind, granularity, zone } = this._cfg;
    if (kind !== 'datetime' || zone === 'none') return formatISO(c, kind, granularity);
    return `${formatISO(toCivil(toInstant(c, zone), 'UTC'), kind, granularity)}Z`;
  }

  /* what's typed → [start, end] | null */
  _read(text) {
    const { kind, locale, format, range } = this._cfg;
    if (text === this._display() && this._sel[0]) return this._sel;
    const now = this._now(), order = dateOrder(format, locale);
    const one = t => this._toShown(parseLoose(t, { kind, now, order, locale }));
    if (!range) { const c = one(text); return c && [c, null]; }
    const halves = splitRange(text);
    const pair = halves && halves.map(one);
    return pair && pair[0] && pair[1] ? this._order(pair) : null;
  }
  /* a time range may cross midnight; dates can't run backwards */
  _order([a, b]) { return this._cfg.kind !== 'time' && b && compare(a, b) > 0 ? [b, a] : [a, b]; }

  /* ── public API ── */
  get value() {
    const [a, b] = this._sel;
    if (!a || (this._cfg.range && !b)) return '';
    return this._cfg.range ? `${this._iso(a)}/${this._iso(b)}` : this._iso(a);
  }
  set value(v) { if (this._early('value', v)) return; this._setValue(v ?? ''); }
  /** The two ends of a range, as ISO ('' when empty). */
  get start() { return this._sel[0] ? this._iso(this._sel[0]) : ''; }
  get end() { return this._sel[1] ? this._iso(this._sel[1]) : ''; }
  get valueAsDate() {
    const [a] = this._sel, { kind, zone } = this._cfg || {};
    if (!a || kind === 'time') return null;
    if (kind === 'date') return new Date(a.y, a.mo - 1, a.d);
    const { sec, ns } = toInstant(a, zone === 'none' ? 'local' : zone);
    return new Date(sec * 1000 + Math.floor(ns / 1e6));
  }
  set valueAsDate(d) {
    if (this._early('valueAsDate', d)) return;
    if (!d) { this._setValue(''); return; }
    if (this._cfg.zone === 'none') { this._setValue(formatISO(toCivil({ sec: Math.floor(d / 1000), ns: (((d % 1000) + 1000) % 1000) * 1e6 }, 'local'), 'datetime', 'millisecond')); return; }
    this._setValue(this._cfg.kind === 'date' ? key({ y: d.getFullYear(), mo: d.getMonth() + 1, d: d.getDate() }) : d.toISOString());
  }
  /** (isoDate) → true when that day can't be chosen. */
  get disabledDate() { return this._disabledDate || null; }
  set disabledDate(fn) { this._disabledDate = typeof fn === 'function' ? fn : null; if (this._built) { this._sync(); if (this.open) this._renderPanel(); } }
  /** Shortcuts from code: [{ label, value }] — value: text it could be typed as, or () → text. */
  get presets() { return this._presets || null; }
  set presets(list) { this._presets = Array.isArray(list) ? list : null; if (this.open) this._renderPanel(); }
  focus(opts) { this._field.focus(opts); }

  show() {
    if (!this._built || isDisabled(this) || this.open) return;
    this._hint.close();
    this._from = null;
    this._opener = this.shadowRoot.activeElement === this._field ? this._field : this._btn;      // where closing goes back to
    const { granularity, days } = this._cfg;
    this._view = !days ? null : granularity === 'year' ? 'years' : granularity === 'month' ? 'months' : 'days';
    this._focus = this._clamp(dayOf(this._sel[0] || this._today));
    this._anchor = this._focus;
    this._renderPanel();
    this._floating.open();
    this._dismiss.enable();
    this._btn.setAttribute('aria-expanded', 'true');
    this._scrollTimes();
    if (days) this._focusCell(); else this._focusTime(0);
  }

  /** @param {{ restoreFocus?: boolean }} [opts] */
  hide({ restoreFocus = true } = {}) {
    if (!this.open) return;
    this._floating.close();
    this._dismiss.disable();
    this._btn.setAttribute('aria-expanded', 'false');
    this._from = null;
    if (this._cfg.range && !this._sel[0] !== !this._sel[1]) this._sel = [null, null];      // half a range isn't one
    if (restoreFocus) this._opener.focus();
    this._commit();
  }

  /* ── value and validity ── */
  _setValue(text) {
    const t = String(text).trim();
    const halves = this._cfg.range ? t.split('/') : [t];
    const read = halves.map(h => this._readISO(h));
    const ok = t && read.every(Boolean) && read.length === (this._cfg.range ? 2 : 1);
    this._sel = ok ? this._order([read[0], read[1] ?? null]) : [null, null];
    this._text = this._field.value = ok ? this._display() : t;
    this._sync();
    if (this.open) { this._focus = this._clamp(dayOf(this._sel[0] || this._focus)); this._renderPanel(); }
  }

  _choose(sel) {
    this._sel = this._order(sel);
    this._text = this._field.value = this._display();
    this._sync();
  }

  _blocked(c) {
    const { min, max, kind } = this._cfg;
    return !!((min && compare(c, min) < 0) || (max && compare(c, max) > 0) || (kind !== 'time' && this._disabledDate?.(key(c))));
  }
  _clamp(c) {
    const { min, max } = this._cfg;
    if (min && compare(c, dayOf(min)) < 0) return dayOf(min);
    return max && compare(c, dayOf(max)) > 0 ? dayOf(max) : c;
  }

  _sync() {
    if (!this._cfg) return;
    const { kind, range, min, max, zone, locale } = this._cfg;
    const text = this._text.trim(), [a, b] = this._sel, chosen = a && (!range || b) ? [a, b].filter(Boolean) : [];
    this._internals.setFormValue(this.value, this.value || text);
    const noun = NOUN[kind][range ? 1 : 0], an = range ? '' : 'a ';
    let flags = {}, msg = '';
    if (!text && this.required) [flags, msg] = [{ valueMissing: true }, `Please enter ${an}${noun}.`];
    else if (text && !chosen.length) [flags, msg] = [{ badInput: true }, range ? `Enter two ${noun}, like ${this._hintText} – ${this._hintText}.` : `Enter ${an}${noun} as ${this._hintText}.`];
    else if (min && chosen.some(c => compare(c, min) < 0)) [flags, msg] = [{ rangeUnderflow: true }, `Choose ${this._show(min)} or later.`];
    else if (max && chosen.some(c => compare(c, max) > 0)) [flags, msg] = [{ rangeOverflow: true }, `Choose ${this._show(max)} or earlier.`];
    else if (chosen.some(c => this._blocked(c))) [flags, msg] = [{ customError: true }, `That ${NOUN[kind][0]} isn’t available.`];
    this._applyValidity(flags, msg, this._field);
    const full = chosen.map(c => this._words(c)).join(' to ');
    this._btn.setAttribute('aria-label', full ? `Change ${noun}, ${full}` : `Choose ${noun}`);
    this._zoneEl.textContent = kind === 'datetime' && zone !== 'none' ? zoneLabel(toInstant(a || this._now(), zone), zone, locale) : '';
    this._zoneEl.title = kind === 'datetime' && zone !== 'none' ? (zone === 'local' ? Intl.DateTimeFormat().resolvedOptions().timeZone : zone) : '';
  }

  /* spelled out, for screen readers and the preview */
  _words(c) {
    const { kind, granularity, locale } = this._cfg;
    if (kind === 'date') return formatDate(c, granularity === 'day' ? 'full' : granularity === 'month' ? 'MMMM yyyy' : 'yyyy', { locale });
    const time = formatDate(c, granularity === 'minute' ? 'short' : '', { locale, kind: 'time', granularity });
    return kind === 'time' ? time : `${formatDate(c, 'full', { locale })}, ${time}`;
  }

  /* ── typing ── */
  _onType() {
    this._text = this._field.value;
    const sel = this._read(this._text.trim());
    this._sel = sel || [null, null];
    this._sync();
    const clear = sel && this._display() !== this._text.trim();
    if (clear && !this.open) {
      const words = sel.filter(Boolean).map(c => this._words(c)).join(JOIN);
      this._previewEl.textContent = this._live.textContent = words;
      if (this._hint.isOpen) this._hint.reposition(); else this._hint.open();
    } else { this._hint.close(); this._live.textContent = ''; }
    if (this.open && sel) { this._focus = this._anchor = this._clamp(dayOf(sel[0])); this._renderPanel(); }
  }

  /* accept what's there: written the standard way, one change event */
  _commit() {
    this._hint.close();
    if (this._sel[0] && this._display()) this._text = this._field.value = this._display();
    this._sync();
    this._commitChange(this.value);
  }

  _onFieldKey(e) {
    if (e.key === 'Enter' && !e.isComposing) {
      const wasPreview = this._hint.isOpen;
      this._commit();
      if (wasPreview) e.preventDefault(); else implicitSubmit(this._internals);      // the first Enter accepts, the next submits
    } else if (e.key === 'Escape' && (this._hint.isOpen || this.open)) {
      e.preventDefault();
      e.stopPropagation();
      this._hint.close();
      this.hide({ restoreFocus: false });
    } else if (e.key === 'ArrowDown' && e.altKey) {
      e.preventDefault();
      this.show();
    } else if ((e.key === 'ArrowUp' || e.key === 'ArrowDown') && !e.metaKey && !e.ctrlKey && !e.altKey) this._nudge(e, e.key === 'ArrowUp' ? 1 : -1);
    else if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && !e.metaKey && !e.ctrlKey && !e.altKey && !e.shiftKey) this._toPart(e, e.key === 'ArrowRight' ? 1 : -1);
  }

  /* the text's parts, both ends of a range in one list */
  _parts() {
    const { format, opts, range } = this._cfg, out = [];
    if (!this._sel[0] || this._field.value !== this._display()) return out;
    let at = 0;
    for (const which of range ? [0, 1] : [0]) {
      for (const s of segments(this._sel[which], format, opts)) { if (s.unit) out.push({ which, unit: s.unit, start: at, end: at + s.text.length }); at += s.text.length; }
      at += JOIN.length;
    }
    return out;
  }
  _allSelected() { const f = this._field; return f.value !== '' && f.selectionStart === 0 && f.selectionEnd === f.value.length; }

  /* ← / →: with a part selected, the next one; with all of it (as after Tab), the first or the last.
     With a plain caret they move it, as in any field */
  _toPart(e, by) {
    const parts = this._parts().filter(p => p.unit !== 'weekday'), f = this._field;
    const at = parts.findIndex(p => p.start === f.selectionStart && p.end === f.selectionEnd);
    if (parts.length < 2 || (at < 0 && !this._allSelected())) return;
    const next = parts[at < 0 ? (by > 0 ? 0 : parts.length - 1) : at + by];
    e.preventDefault();
    if (next) f.setSelectionRange(next.start, next.end);
  }

  /* ↑ / ↓: the part of the text the caret is in, one up or down */
  _nudge(e, by) {
    const { format, opts, granularity } = this._cfg;
    if (this._text.trim() && !this._sel[0]) return;
    e.preventDefault();
    /* the day, or the hour: what people mean before they've pointed at a part */
    const usual = () => { const u = this._cfg.kind === 'time' ? 'hour' : granularity === 'day' || this._cfg.clock ? 'day' : granularity; return this._parts().find(p => p.unit === u); };
    const input = () => this.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
    if (!this._sel[0]) {                                  // empty: now is the start, not a step from it
      const now = truncate(this._now(), granularity);
      this._choose(this._cfg.range ? [now, now] : [now, null]);
      const part = usual();
      if (part) this._field.setSelectionRange(part.start, part.end);
      input();
      return;
    }
    if (this._field.value !== this._display()) this._commit();
    if (this._allSelected()) { const part = usual(); if (part) this._field.setSelectionRange(part.start, part.end); }
    let caret = this._field.selectionStart, which = 0, base = 0;
    if (this._cfg.range) { const len = this._show(this._sel[0]).length; if (caret > len + 1) { which = 1; base = len + JOIN.length; } }
    const hit = segmentAt(segments(this._sel[which], format, opts), caret - base);
    if (!hit) return;
    let unit = hit.unit === 'weekday' ? 'day' : hit.unit, n = by;
    if (unit === 'dayPeriod') [unit, n] = ['hour', by * 12];
    /* in a fraction, the digit before the caret */
    if (unit === 'millisecond' || unit === 'nanosecond') { const digits = Math.max(1, Math.min(caret - base - hit.start, hit.text.length)); [unit, n] = ['nanosecond', by * 10 ** (9 - digits)]; }
    const next = [...this._sel];
    next[which] = step(next[which], unit, n * (e.shiftKey ? 10 : 1));
    const { min, max } = this._cfg;
    if (min && compare(next[which], min) < 0) next[which] = min;
    if (max && compare(next[which], max) > 0) next[which] = max;
    this._choose(next);
    const again = segmentAt(segments(this._sel[which], format, opts), Math.min(caret - base, hit.start + 1)) || hit;
    if (which) base = this._show(this._sel[0]).length + JOIN.length;
    if (hit.unit === 'nanosecond' || hit.unit === 'millisecond') this._field.setSelectionRange(caret, caret);
    else this._field.setSelectionRange(base + again.start, base + again.end);
    input();
  }

  /* ── the panel ── */
  _renderPanel() {
    const { days, clock, range } = this._cfg;
    this._renderPresets();
    this._main.hidden = !days;
    if (days) this._renderGrids();
    this._times.hidden = !clock;
    if (clock) this._renderTimes();
    if (!days) { this._dialog.removeAttribute('aria-labelledby'); this._dialog.setAttribute('aria-label', range ? 'Choose times' : 'Choose a time'); }
  }

  _presetList() {
    if (this._presets) return this._presets.map(p => [p.label, p.value]);
    const attr = this.getAttribute('presets');
    if (attr == null) return [];
    if (attr.trim()) return attr.split(',').map(p => { const i = p.indexOf(':'); return i < 0 ? [p.trim(), p.trim()] : [p.slice(0, i).trim(), p.slice(i + 1).trim()]; });
    return Object.entries(PRESETS[this._cfg.kind + (this._cfg.range ? 'Range' : '')]);
  }
  _renderPresets() {
    const list = this._presetList();
    this._presetsEl.hidden = !list.length;
    this._presetsEl.replaceChildren(...list.map(([label]) => Object.assign(document.createElement('button'), { type: 'button', textContent: label })));
  }
  _usePreset(label) {
    const value = this._presetList().find(([l]) => l === label)?.[1];
    const got = typeof value === 'function' ? value(this._today) : value;
    const sel = Array.isArray(got) ? got.map(c => truncate(civil(c), this._cfg.granularity)) : this._read(String(got ?? ''));
    if (!sel) { console.warn(`<${this.localName}>: can't read the shortcut "${label}"`); return; }
    this._choose(sel);
    this.hide();
  }

  /* one month — two for a range where there's room — or twelve months, or twelve years */
  _renderGrids() {
    const { locale, range } = this._cfg, a = this._anchor;
    const two = this._view === 'days' && range && innerWidth > 640;
    this._months = two ? 2 : 1;
    if (two) { const m = (this._focus.y - a.y) * 12 + this._focus.mo - a.mo; if (m < 0 || m > 1) this._anchor = this._focus; } else this._anchor = this._focus;
    const first = { ...this._anchor, d: 1 };
    const title = c => formatDate(c, 'MMMM yyyy', { locale });
    const from = first.y - (first.y % 12);
    this._jump.textContent = this._view === 'days' ? (two ? `${title(first)} – ${title(addMonths(first, 1))}` : title(first)) : this._view === 'months' ? String(first.y) : `${from} – ${from + 11}`;
    const what = { days: 'month', months: 'year', years: '12 years' }[this._view];
    this._jump.setAttribute('aria-label', this._jump.textContent);
    this._jump.disabled = this._view === 'years';
    this.shadowRoot.querySelector('.prev').setAttribute('aria-label', `Previous ${what}`);
    this.shadowRoot.querySelector('.next').setAttribute('aria-label', `Next ${what}`);
    this._grids.classList.toggle('wide', this._view !== 'days');
    this._grids.replaceChildren(...(this._view === 'days' ? Array.from({ length: this._months }, (_, i) => this._monthGrid(addMonths(first, i)))
      : [this._bigGrid(this._view === 'months' ? Array.from({ length: 12 }, (_, i) => civil({ y: first.y, mo: i + 1, d: 1 })) : Array.from({ length: 12 }, (_, i) => civil({ y: from + i, mo: 1, d: 1 })))]));
    this._paintRange(...(this._from ? [this._from, null] : this._sel));
  }

  _table(label) {
    const t = document.createElement('table');
    t.setAttribute('role', 'grid');
    t.setAttribute('part', 'grid');
    t.setAttribute('aria-label', label);
    if (this._cfg.range) t.setAttribute('aria-multiselectable', 'true');
    return t;
  }

  _cell(row, c, text, label, current) {
    const td = row.insertCell();
    td.className = 'day';
    td.setAttribute('part', 'day');
    td.dataset.date = key(c);
    td.textContent = text;
    td.setAttribute('aria-label', label);
    td.setAttribute('aria-selected', 'false');
    td.tabIndex = this._sameCell(c, this._focus) ? 0 : -1;
    if (current) td.setAttribute('aria-current', 'date');
    if (this._cellBlocked(c)) td.setAttribute('aria-disabled', 'true');
  }

  /* cells stand for a day, a month or a year, by the view */
  _unit() { return this._view === 'days' ? 'day' : this._view === 'months' ? 'month' : 'year'; }
  _sameCell(a, b) { return !!a && !!b && key(truncate(a, this._unit())) === key(truncate(b, this._unit())); }
  _cellBlocked(c) {
    const { min, max } = this._cfg, u = this._unit();
    if ((min && compare(truncate(c, u), truncate(min, u)) < 0) || (max && compare(truncate(c, u), truncate(max, u)) > 0)) return true;
    return u === 'day' && !!this._disabledDate?.(key(c));
  }

  _firstDay() {
    const attr = this.getAttribute('first-day');
    if (attr != null && /^[0-6]$/.test(attr)) return +attr;
    try {
      const l = new Intl.Locale(this._cfg.locale), info = l.getWeekInfo?.() ?? l.weekInfo;
      if (info?.firstDay) return info.firstDay % 7;     // Intl: 1 = Monday … 7 = Sunday
    } catch { /* unsupported */ }
    return 0;
  }

  _monthGrid(first) {
    const { locale } = this._cfg, start = this._firstDay(), now = this._today;
    const table = this._table(formatDate(first, 'MMMM yyyy', { locale }));
    const head = table.createTHead().insertRow();
    for (let i = 0; i < 7; i++) {
      const ref = civil({ y: 2024, mo: 1, d: 7 + ((start + i) % 7) });         // 2024-01-07 is a Sunday
      const th = document.createElement('th');
      th.scope = 'col';
      th.abbr = formatDate(ref, 'EEEE', { locale });
      th.textContent = formatDate(ref, 'EEE', { locale });
      head.append(th);
    }
    const body = table.createTBody();
    let row = body.insertRow();
    for (let i = (weekday(first) - start + 7) % 7; i > 0; i--) row.insertCell();
    for (let d = 1; d <= daysInMonth(first.y, first.mo); d++) {
      if (row.cells.length === 7) row = body.insertRow();
      const c = { ...first, d };
      this._cell(row, c, String(d), formatDate(c, 'full', { locale }), sameDay(c, now));
    }
    while (row.cells.length < 7) row.insertCell();
    return table;
  }

  _bigGrid(cells) {
    const { locale } = this._cfg, months = this._view === 'months', now = this._today;
    const body = this._table(this._jump.textContent).createTBody();
    let row;
    cells.forEach((c, i) => {
      if (i % 3 === 0) row = body.insertRow();
      this._cell(row, c, months ? formatDate(c, 'MMM', { locale }) : String(c.y), formatDate(c, months ? 'MMMM yyyy' : 'yyyy', { locale }), this._sameCell(c, now));
    });
    return body.parentNode;
  }

  /* selected cells, updated in place: an unfinished range follows the pointer */
  _paintRange(a, b) {
    const u = this._unit(), at = c => c && key(truncate(c, u));
    let from = at(a), to = at(b);
    if (from && to && from > to) [from, to] = [to, from];
    for (const td of this._grids.querySelectorAll('.day')) {
      const d = td.dataset.date, isFrom = d === from, isTo = d === (to || from), mid = !!to && d > from && d < to;
      td.classList.toggle('from', isFrom); td.classList.toggle('to', isTo); td.classList.toggle('mid', mid); td.classList.toggle('edge', isFrom || isTo);
      td.setAttribute('aria-selected', String(isFrom || isTo || mid));
    }
  }

  _cellAt(e) {
    const td = e.target.closest?.('td[data-date]');
    return td && td.getAttribute('aria-disabled') !== 'true' ? civil(parseISO(td.dataset.date)) : null;
  }

  _pick(c, byKey = false) {
    const { granularity, clock, range } = this._cfg, unit = this._unit();
    if (this._cellBlocked(c)) return;
    /* a month or a year on the way to a day: go in */
    if (unit !== (clock ? 'day' : granularity)) {
      this._view = unit === 'year' ? 'months' : 'days';
      this._focus = this._anchor = this._clamp({ ...this._focus, ...(unit === 'year' ? { y: c.y } : { y: c.y, mo: c.mo }), d: 1 });
      this._renderGrids();
      this._focusCell();
      return;
    }
    const withTime = (day, old) => (clock && old ? { ...day, h: old.h, mi: old.mi, s: old.s, ns: old.ns } : day);
    if (range && !this._from) {
      this._from = this._focus = c;
      this._renderGrids();
      this._focusCell();
      this._live.textContent = `${formatDate(c, 'full', { locale: this._cfg.locale })}. Now choose the end.`;
      return;
    }
    const [x, y] = range ? (compare(this._from, c) <= 0 ? [this._from, c] : [c, this._from]) : [c, null];
    this._from = null;
    this._choose([withTime(x, this._sel[0]), y && withTime(y, this._sel[1])]);
    /* with a clock there's a time to pick too: stay open */
    if (!clock) { this.hide(); return; }
    this._focus = c;
    this._renderPanel();
    if (byKey) this._focusTime(0); else this._focusCell();
  }

  /* ── moving around the calendar ── */
  _focusCell() { this._grids.querySelector('td[tabindex="0"]')?.focus(); }

  _page(dir) {
    const months = this._view === 'days' ? dir : this._view === 'months' ? 12 * dir : 144 * dir;
    this._focus = this._clamp(addMonths(this._focus, months));
    this._anchor = this._months === 2 ? addMonths(this._anchor, dir) : this._focus;
    if (this._months === 2) this._focus = this._clamp({ ...this._anchor, d: Math.min(this._focus.d, daysInMonth(this._anchor.y, this._anchor.mo)) });
    this._renderGrids();
  }

  _zoomOut() {
    this._view = this._view === 'days' ? 'months' : 'years';
    this._renderGrids();
    this._focusCell();
  }

  _onGridKey(e) {
    const f = this._focus, days = this._view === 'days', rtl = isRtl(this) ? -1 : 1;
    const by = n => (days ? addDays(f, n) : addMonths(f, n * (this._view === 'months' ? 1 : 12)));
    const across = days ? 7 : 3;
    const dow = days ? (weekday(f) - this._firstDay() + 7) % 7 : (this._view === 'months' ? f.mo - 1 : f.y) % 3;
    const page = days ? (e.shiftKey ? 12 : 1) : this._view === 'months' ? 12 : 144;
    const next = {
      ArrowRight: () => by(rtl), ArrowLeft: () => by(-rtl), ArrowDown: () => by(across), ArrowUp: () => by(-across),
      Home: () => by(-dow), End: () => by(across - 1 - dow), PageUp: () => addMonths(f, -page), PageDown: () => addMonths(f, page),
    }[e.key];
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); this._pick(f, true); return; }
    if (!next) return;
    e.preventDefault();
    this._focus = this._clamp(next());
    const there = this._grids.querySelector(`td[data-date="${key(truncate(this._focus, this._unit()))}"]`);
    if (there) {
      for (const td of this._grids.querySelectorAll('td[tabindex="0"]')) td.tabIndex = -1;
      there.tabIndex = 0;
    } else this._renderGrids();
    this._focusCell();
  }

  /* ── times ── */
  _renderTimes() {
    const { range, kind, locale, format, granularity } = this._cfg;
    const every = Math.max(1, parseInt(this.getAttribute('interval'), 10) || 30);
    /* in the field's own style, down to the minute */
    const style = kind === 'time' ? format : /^(short|medium|long|full)$/.test(format) ? 'short' : /a/.test(format.replace(/'[^']*'/g, '')) ? 'h:mm a' : '';
    const label = c => formatDate(c, style, { locale, kind: 'time', granularity: kind === 'time' && format ? granularity : 'minute' });
    this._times.replaceChildren(...(range ? ['Start', 'End'] : ['Time']).map((name, end) => {
      const at = this._sel[end], box = document.createElement('div'), list = document.createElement('div');
      if (range) box.append(Object.assign(document.createElement('h3'), { textContent: name }));
      list.className = 'list';
      list.tabIndex = -1;                               // its times are the stop: Firefox makes any box that scrolls one too
      list.dataset.end = end;
      list.setAttribute('role', 'listbox');
      list.setAttribute('aria-label', name);
      const items = [];
      for (let m = 0; m < 1440; m += every) {
        const t = { h: Math.floor(m / 60), mi: m % 60, s: 0, ns: 0 }, c = { ...civil(at || this._today), ...t };
        const o = document.createElement('div');
        o.className = 'time';
        o.setAttribute('role', 'option');
        o.setAttribute('part', 'time');
        o.dataset.time = `${t.h}:${t.mi}`;
        o.textContent = label(c);
        o.tabIndex = -1;
        o.setAttribute('aria-selected', String(!!at && at.h === t.h && at.mi === t.mi));
        const { min, max } = this._cfg;
        if ((kind === 'time' || at) && ((min && compare(c, min) < 0) || (max && compare(c, max) > 0))) o.setAttribute('aria-disabled', 'true');
        items.push([o, m]);
      }
      /* start from the chosen time, else the one coming up */
      const now = at || this._now(), goal = now.h * 60 + now.mi, usable = items.filter(([o]) => !o.hasAttribute('aria-disabled'));
      const first = usable.find(([o]) => o.getAttribute('aria-selected') === 'true') || usable.find(([, m]) => m >= goal) || usable[0];
      if (first) first[0].tabIndex = 0;
      list.append(...items.map(([o]) => o));
      box.append(list);
      return box;
    }));
    if (this.open) this._scrollTimes();
  }
  _scrollTimes() {
    for (const list of this._times.querySelectorAll('.list')) {
      const o = list.querySelector('[tabindex="0"]');
      if (o) revealIn(list, o, { pad: Math.max(0, list.clientHeight / 2 - 13) });
    }
  }

  _pickTime(end, time) {
    const { kind, range } = this._cfg, [h, mi] = time.split(':').map(Number);
    const day = kind === 'time' ? civil({}) : dayOf(this._sel[end] || this._sel[0] || this._focus);
    const next = [...this._sel];
    next[end] = { ...day, h, mi, s: 0, ns: 0 };
    if (range && !next[1 - end]) {
      /* half a range: keep it, and wait for the other */
      this._sel = next;
      this._renderTimes();
      this._focusTime(1 - end);
      return;
    }
    this._choose(next);
    if (!range || end === 1) { this.hide(); return; }
    this._renderTimes();
    this._focusTime(1);                                 // the start is chosen: now the end
  }

  _focusTime(end) { this._times.querySelector(`[data-end="${end}"] [tabindex="0"]`)?.focus({ preventScroll: true }); }

  _onTimeKey(e) {
    const o = e.target.closest('.time');
    if (!o) return;
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); o.click(); return; }
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    /* across: the other end's list, or back to the calendar */
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      const to = +o.parentElement.dataset.end + ((e.key === 'ArrowRight') === !isRtl(this) ? 1 : -1);
      e.preventDefault();
      if (to < 0 && this._cfg.days) this._focusCell(); else this._focusTime(to);
      return;
    }
    const list = [...o.parentElement.children].filter(x => !x.hasAttribute('aria-disabled')), at = list.indexOf(o);
    let i = nextIndex(e.key, list.length, at, { orientation: 'vertical' });
    /* a page: what's in view, but for one */
    if (e.key === 'PageUp' || e.key === 'PageDown') i = Math.min(list.length - 1, Math.max(0, at + (e.key === 'PageDown' ? 1 : -1) * Math.max(1, Math.floor(o.parentElement.clientHeight / o.offsetHeight) - 1)));
    /* typed: "14", "9", "2:3" */
    if (Typeahead.isChar(e)) {
      if (e.key === '0' && !this._typed.active) { e.preventDefault(); return; }
      i = this._typed.next(e.key, list.map(x => x.textContent.replace(/^0(?=\d)/, '')), at);
    }
    if (i < 0) return;
    e.preventDefault();
    o.tabIndex = -1;
    list[i].tabIndex = 0;
    list[i].focus({ preventScroll: true });
    revealIn(o.parentElement, list[i], { pad: 26 });
  }
}
