/**
 * A calendar that's always there: choose a day, several, or a range, and see which days matter.
 * (For a date in a form, forgo-date-picker takes less room, and you can type in it.)
 *
 *   <forgo-calendar name="day" value="2026-10-01" aria-label="Day"></forgo-calendar>
 *   <forgo-calendar range months="2" aria-label="Your stay"></forgo-calendar>
 *   el.marks = { '2026-10-09': 'Release', '2026-10-12': { label: 'Holiday', intent: 'danger' } };
 *
 * The value is ISO: "2026-10-01"; a range "2026-10-01/2026-10-07"; several "2026-10-01,2026-10-05"
 * (a form gets one entry for each). A marked day has a dot, and screen readers hear its label.
 *
 * Arrows move by day and week (mirrored in RTL), Home / End to the week's ends, Page Up / Down by
 * month (Shift: year), Enter or Space chooses. The heading goes out to months, then years.
 *
 * @tag forgo-calendar
 * @attr {string} value - What's chosen; also what a form reset goes back to.
 * @attr {string} min - The earliest day that can be chosen.
 * @attr {string} max - The latest.
 * @attr {boolean} range - Two days, and all between them.
 * @attr {boolean} multiple - Any number of days; choosing one again takes it away.
 * @attr {number} [months=1] - How many months to show side by side, up to 3; fewer where there's no room.
 * @attr {number} first-day - First weekday, 0 = Sunday … 6 (default from the locale).
 * @attr {string} locale - Month and weekday names (default: page / browser).
 * @attr {'sm'|'md'|'lg'} [size=md] - Size on the shared control scale: a day is as high as a control.
 * @attr {'outline'|'ghost'} [variant=outline] - In a panel, or without one: inside something that has its own.
 * @attr {string} name - Form field name.
 * @attr {boolean} required - Must have a value to submit.
 * @attr {boolean} disabled - Only to look at (also via <fieldset disabled>).
 * @attr {string} error - What's wrong with it, when only you can know ("That name is taken"): shown under it, and it's invalid until you take it away.
 * @prop {string} error - The message on show, from the attribute or setError().
 * @method setError(message) - The same from a script, until clearError().
 * @prop {string} value - ISO ('' when nothing is chosen).
 * @prop {string[]} values - The days chosen, or a range's two ends.
 * @prop {string} month - The first month on show ("2026-10"); set it to go there.
 * @prop {object|function} marks - Days that matter: { iso: label | { label, intent, color } }, or a function (iso) → the same.
 * @prop {function|null} disabledDate - (iso) → true for days that can't be chosen.
 * @event change - Something else was chosen.
 * @event month-change - Another month is on show (detail { month }): time to load its marks.
 * @event error-change - What `error` says changed (bubbles; detail { message }).
 * @csspart error - The message.
 * @csspart calendar - The panel.
 * @csspart heading - The month and year; press it to jump by month, then by year.
 * @csspart prev - The previous-month button.
 * @csspart next - The next-month button.
 * @csspart grid - A month (or the months, or years).
 * @csspart day - Each day (or month, or year).
 */
import { css, isDisabled, labelText } from '../base.js';
import { FormControl } from '../form-control.js';
import { CalendarPanel, calendarStyles, firstDayOf } from '../../shared/calendar-panel.js';
import { liveRegion } from '../../shared/announce.js';
import { fromHost } from '../../shared/describe.js';
import { isRtl } from '../../shared/dir.js';
import { civil, compare, formatISO, nowIn, parseISO } from '../../shared/datetime.js';
import { formatDate, knownLocale } from '../../shared/date-format.js';
import { edge, panel } from '../../shared/kinds.js';
import { rest } from '../../shared/look.js';
import { panelPad, space } from '../../shared/shape.js';

const RADIUS = 'var(--forgo-calendar-radius, var(--forgo-radius-panel, 4px))';
const styles = css`
  :host { display: block; width: fit-content; max-width: 100%; font-size: var(--_size-text, 0.875rem); }
  :host([hidden]) { display: none; }
  .calendar {
    width: fit-content; max-width: 100%; box-sizing: border-box; padding: var(--forgo-calendar-pad, ${panelPad(space(12), RADIUS)});
    background: ${panel.finish}, var(--forgo-calendar-bg, ${panel.bg}); border: 0 solid var(--forgo-calendar-border, ${panel.border}); ${edge(panel)} border-radius: ${RADIUS}; box-shadow: ${panel.shadow};
    color: var(--forgo-fg, light-dark(#18181b, #fafafa));
  }
  :host([variant="ghost"]) .calendar { padding: 0; border: 0; background: none; box-shadow: none; }
  :host(:state(invalid)) .calendar { border-color: ${rest('danger')}; }
  .head button { display: inline-flex; align-items: center; justify-content: center; border: 0; background: none; font: inherit; cursor: pointer; }
  .heading button { font-weight: 600; }
  .grids { flex-wrap: wrap; justify-content: center; }
`;

const iso = c => formatISO(c, 'date');
const key = c => civil({ y: c.y, mo: c.mo, d: c.d });

export class ForgoCalendar extends FormControl {
  static observedAttributes = ['value', 'min', 'max', 'range', 'multiple', 'months', 'first-day', 'locale', 'required', 'disabled', 'aria-label'];

  constructor() {
    super();
    const root = this.createShadow([calendarStyles, styles]);
    root.innerHTML = '<div class="calendar" part="calendar" role="group"></div>';
    this._box = root.firstElementChild;
    this._live = liveRegion(root);
    this._days = [];
    this._cal = new CalendarPanel(this._box, {
      config: () => this._config(),
      chosen: () => (this.hasAttribute('multiple') ? this._days : [this._days[0] ?? null, this._days[1] ?? null]),
      blocked: day => !!this._disabledDate?.(day),
      mark: day => this._mark(day),
      pick: ends => this._pick(ends),
      began: c => { this._live.textContent = `${formatDate(c, 'full', { locale: this._cal.cfg.locale })}. Now choose the end.`; },
      view: first => this._viewed(first),
    });
    this._box.addEventListener('keydown', e => { if (e.key === 'Escape' && this._cal.from) { e.preventDefault(); e.stopPropagation(); this._cal.from = null; this._cal.paint(); } });
    this._size = new ResizeObserver(() => { this._soon ||= requestAnimationFrame(() => { this._soon = 0; if (this.isConnected && this._fits() !== this._cal.months && this._cal.view === 'days') this._draw(); }); });      // later: another month changes the size being watched
  }

  connectedCallback() {
    if (!this._built) {
      this._built = true;
      this._default = this.getAttribute('value') || '';
      this._days = this._read(this._default);
      this._replayEarly();
      this._cal.open(this._days[0] ?? this._today());
      this._committed = this.value;
    }
    this._size.observe(this.parentElement ?? this);
    this._draw();
  }
  disconnectedCallback() { this._size.disconnect(); }

  attributeChangedCallback(name, _old, val) {
    if (!this._built) return;
    if (name === 'value') { this._set(val || ''); return; }
    this._cal.from = null;
    if (name === 'range' || name === 'multiple') this._days = this._read(this._days.map(iso).join(this.hasAttribute('range') ? '/' : ','));
    this._draw();
  }

  formDisabledCallback() { if (this._built) this._draw(); }
  formResetCallback() { this.clearError(); this._set(this._default); this._committed = this.value; }
  formStateRestoreCallback(state) { if (typeof state === 'string') this._set(state); }

  _today() { return key(nowIn('local')); }
  _config() {
    const at = n => { const c = parseISO(this.getAttribute(n) || ''); return c && key(c); };
    const locale = knownLocale(this.getAttribute('locale')) || knownLocale(document.documentElement.lang) || navigator.language || 'en-US';
    return { granularity: 'day', range: this.hasAttribute('range'), multiple: this.hasAttribute('multiple') && !this.hasAttribute('range'), months: this._fits(), locale, min: at('min'), max: at('max'),
      today: this._today(), firstDay: firstDayOf(this.getAttribute('first-day'), locale), rtl: isRtl(this), disabled: isDisabled(this) };
  }
  /* as many months as asked for, or as there's room for: one is seven days of a control's height */
  _fits() {
    const want = Math.min(3, Math.max(1, Math.round(Number(this.getAttribute('months'))) || 1));
    if (want === 1 || !this._built) return want;
    const room = this.parentElement?.clientWidth || Infinity, one = this._box.querySelector('table')?.offsetWidth || 224;
    return Math.max(1, Math.min(want, Math.floor((room - 10) / (one + 20))));
  }

  _read(text) {
    const parts = String(text ?? '').split(this.hasAttribute('range') ? '/' : ',').map(t => parseISO(t.trim())).filter(Boolean).map(key).sort(compare);
    if (this.hasAttribute('range')) return parts.length === 2 ? parts : [];
    return this.hasAttribute('multiple') ? parts : parts.slice(0, 1);
  }

  get value() { return (this._built ? this._days : this._read(this.getAttribute('value'))).map(iso).join(this.hasAttribute('range') ? '/' : ','); }
  set value(v) { if (this._early('value', v)) return; this._set(v ?? ''); }
  get values() { return this._days.map(iso); }
  get month() { return this._month || ''; }
  set month(v) { if (this._early('month', v)) return; const c = parseISO(v); if (c) this._cal.show(key(c)); }
  get marks() { return this._marks || null; }
  set marks(v) { this._marks = v || null; if (this._built) this._draw(); }
  get disabledDate() { return this._disabledDate || null; }
  set disabledDate(fn) { this._disabledDate = typeof fn === 'function' ? fn : null; if (this._built) this._draw(); }
  focus() { this._cal.focus(); }

  _mark(day) {
    const said = typeof this._marks === 'function' ? this._marks(day) : this._marks?.[day];
    return said ? (typeof said === 'object' ? said : { label: said === true ? '' : String(said) }) : null;
  }

  _set(text) {
    this._days = this._read(text);
    this._cal.from = null;
    if (this._days[0]) { this._cal.at = this._cal.clamp(this._days[0]); if (this._cal.view !== 'days') this._cal.view = 'days'; }
    this._draw();
  }

  _pick([a, b]) {
    if (this._cal.cfg.multiple) { const i = this._days.findIndex(d => iso(d) === iso(a)); this._days = i < 0 ? [...this._days, a].sort(compare) : this._days.toSpliced(i, 1); } else this._days = b ? [a, b] : [a];
    this._live.textContent = '';
    this._draw();
    this._cal.focus();
    this._commitChange(this.value);
  }

  _viewed(first) {
    const month = iso(first).slice(0, 7), was = this._month;
    this._month = month;
    if (was && was !== month && this._cal.view === 'days') this.dispatchEvent(new CustomEvent('month-change', { bubbles: true, detail: { month } }));
  }

  _draw() {
    const inside = this.shadowRoot.activeElement?.dataset?.date;
    this._cal.refresh();
    this._cal.render();
    if (inside) this._cal.focus();
    const off = isDisabled(this), last = this._cal.cfg;
    for (const b of [this._cal.prev, this._cal.next]) b.disabled = off;
    this._cal.jump.disabled = off || this._cal.view === 'years';
    if (off) this._box.setAttribute('aria-disabled', 'true'); else this._box.removeAttribute('aria-disabled');
    const name = labelText(this, this._internals, { fallback: last.range ? 'Dates' : 'Date' });
    this._box.setAttribute('aria-label', name);
    fromHost(this, this._internals, this._box);
    const data = new FormData();
    if (this.name) for (const d of last.range ? (this.value ? [this.value] : []) : this.values) data.append(this.name, d);
    this._internals.setFormValue(this.value && this.name ? data : null, this.value);
    const { min, max } = last, out = c => (min && compare(c, min) < 0) || (max && compare(c, max) > 0) || this._disabledDate?.(iso(c));
    const missing = this.required && !this._days.length, wrong = this._days.some(out);
    this._applyValidity(missing ? { valueMissing: true } : { customError: true }, missing ? `Please choose ${last.range ? 'two dates' : 'a date'}.` : wrong ? 'That date isn’t available.' : '', this._cal.grids.querySelector('td[tabindex="0"]') ?? this._box);
  }
}

customElements.define('forgo-calendar', ForgoCalendar);
