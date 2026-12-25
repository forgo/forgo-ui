/**
 * A date field with a calendar dialog (WAI-ARIA date picker dialog).
 *
 *   <forgo-date-picker name="due" aria-label="Due date" value="2026-10-01"
 *     min="2026-01-01" max="2026-12-31"></forgo-date-picker>
 *
 * The field accepts YYYY-MM-DD. The button opens a dialog with focus on the
 * selected day (else today). Grid keys: arrows ±1 day / week (mirrored in RTL),
 * Home/End week start/end, PageUp/PageDown ±1 month (Shift: year), Enter/Space
 * pick, Escape closes; Tab cycles within the dialog. Days outside min/max are
 * disabled. Validity: valueMissing, badInput, rangeUnderflow, rangeOverflow.
 *
 * @tag forgo-date-picker
 * @wraps input
 * @attr {string} value - Native: YYYY-MM-DD.
 * @attr {string} min - Native: Earliest allowed date.
 * @attr {string} max - Native: Latest allowed date.
 * @attr {string} locale - Month/weekday names (default: page / browser).
 * @attr {number} first-day - First weekday, 0 = Sunday … 6 (default from the locale).
 * @attr {string} placeholder - Native: Placeholder text.
 * @attr {'sm'|'md'|'lg'} [size=md] - Size on the shared control scale (not the native size).
 * @attr {string} width - Fixed width ("200" = px, or any CSS length); by default it fits the date (not the native width).
 * @attr {string} name - Native: Form field name.
 * @attr {boolean} required - Native: Must have a date to submit.
 * @attr {boolean} disabled - Native: Disabled (also via <fieldset disabled>).
 * @prop {string} value - ISO date ('' when empty or invalid).
 * @prop {Date|null} valueAsDate - The date.
 * @attr {boolean} open - Open (set it, or use show() / hide()).
 * @prop {boolean} open - Open.
 * @method show() - Open.
 * @method hide() - Close.
 * @method toggle(force?) - Open or close.
 * @event open - Opened (doesn't bubble).
 * @event close - Closed (doesn't bubble).
 * @prop {HTMLFormElement|null} form - The owning form.
 * @method checkValidity() - Validity, like native controls (also reportValidity()).
 * @event input - Typing.
 * @event change - The committed date changed.
 * @csspart field - The text field.
 * @csspart button - The calendar button.
 * @csspart dialog - The calendar popup.
 * @csspart heading - Month and year.
 * @csspart prev - Previous-month button.
 * @csspart next - Next-month button.
 * @csspart grid - The day grid.
 * @csspart day - Each day cell.
 */
import { FormControl, css, isDisabled, syncLabel, implicitSubmit, syncWidth } from '../base.js';
import { renderIcon } from '../icon/registry.js';
import { FloatingController } from '../../shared/floating-controller.js';
import { DismissController } from '../../shared/dismiss-controller.js';
import { wrapTab } from '../../shared/tabbables.js';
import { uid } from '../../shared/ids.js';
import { isRtl } from '../../shared/dir.js';
import { hover, hoverBg, line, on, popupShadow, rest, ring, text, tint } from '../../shared/look.js';
import { popupApi, openAttribute, openOnConnect, popupStyles } from '../../shared/popup.js';

/* ── local-date helpers (no UTC round-trips → no off-by-one days) ── */
const pad = n => String(n).padStart(2, '0');
export const toISO = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export function parseISO(s) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec((s || '').trim());
  if (!m) return null;
  const d = new Date(+m[1], +m[2] - 1, +m[3]);
  return d.getFullYear() === +m[1] && d.getMonth() === +m[2] - 1 && d.getDate() === +m[3] ? d : null;
}
const sameDay = (a, b) => !!a && !!b && a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
/* add months, clamping the day (Jan 31 + 1 month → Feb 28/29) */
function addMonths(d, n) {
  const target = new Date(d.getFullYear(), d.getMonth() + n, 1);
  const last = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate();
  return new Date(target.getFullYear(), target.getMonth(), Math.min(d.getDate(), last));
}
const today = () => { const t = new Date(); return new Date(t.getFullYear(), t.getMonth(), t.getDate()); };

const styles = css`
  :host { display: inline-block; }
  .control {
    display: flex; align-items: center;
    height: var(--forgo-date-picker-h, var(--_size-h, 28px)); box-sizing: border-box;
    border: var(--forgo-border-width, 1px) solid var(--forgo-date-picker-border, var(--forgo-border, light-dark(#e0e0e4, #27272a)));
    border-radius: var(--forgo-date-picker-radius, var(--forgo-radius-control, 4px));
    background: var(--forgo-date-picker-bg, var(--forgo-bg, light-dark(#ffffff, #09090b)));
    transition: border-color var(--forgo-transition, 150ms ease), box-shadow var(--forgo-transition, 150ms ease);
  }
  .control:has(.field:focus-visible) {
    border-color: ${rest('accent')};
    box-shadow: var(--forgo-date-picker-focus-ring, ${ring});
  }
  :host(:state(invalid)) .control { border-color: ${rest('danger')}; }
  .field {
    /* exactly the ten characters of a date, plus its padding and the caret */
    flex: 1; min-width: 0; width: calc(10ch + 2 * var(--forgo-space-2, 8px) + 2px); height: 100%; box-sizing: border-box; padding: 0 var(--forgo-space-2, 8px); border: 0; outline: none; background: transparent;
    color: var(--forgo-date-picker-fg, var(--forgo-fg, light-dark(#18181b, #fafafa)));
    font-family: var(--forgo-font-mono, "SF Mono", "Cascadia Code", "Fira Code", ui-monospace, monospace); font-size: var(--forgo-date-picker-font-size, var(--_size-text, 0.8125rem));
  }
  .field::placeholder { color: var(--forgo-fg-muted, light-dark(#6b6b74, #85858f)); }
  button {
    display: inline-flex; align-items: center; justify-content: center;
    padding: 0; border: 0; background: transparent; color: var(--forgo-fg-2, light-dark(#52525b, #a1a1aa));
    cursor: pointer; border-radius: var(--forgo-radius-control, 4px); font: inherit;
  }
  button:hover { color: var(--forgo-fg, light-dark(#18181b, #fafafa)); }
  button:focus-visible { outline: none; box-shadow: ${ring}; }
  button svg { width: 15px; height: 15px; }
  .open-btn { width: calc(var(--forgo-date-picker-h, var(--_size-h, 28px)) - 2px); height: calc(var(--forgo-date-picker-h, var(--_size-h, 28px)) - 2px); }

  .dialog {
    padding: var(--forgo-space-3, 12px);
    background: var(--forgo-date-picker-panel-bg, var(--forgo-surface-sunken, light-dark(#f9f9fb, #111113)));
    border: var(--forgo-border-width, 1px) solid var(--forgo-date-picker-panel-border, var(--forgo-border, light-dark(#e0e0e4, #27272a)));
    border-radius: var(--forgo-radius-panel, 4px);
    box-shadow: var(--forgo-date-picker-panel-shadow, ${popupShadow});
    color: var(--forgo-fg, light-dark(#18181b, #fafafa));
    display: none; z-index: var(--forgo-z-dropdown, 10000);
  }
  .dialog.open { display: block; }
  .head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 8px; }
  .head button { width: 28px; height: 28px; }
  .heading { margin: 0; font-size: var(--forgo-font-size-sm, 0.8125rem); font-weight: 600; }
  table { border-collapse: collapse; }
  th {
    width: var(--forgo-date-picker-day-size, 32px); height: 24px; padding: 0;
    font-size: var(--forgo-font-size-xs, 0.6875rem); font-weight: 500; color: var(--forgo-fg-muted, light-dark(#6b6b74, #85858f));
  }
  td { padding: 0; }
  .day {
    width: var(--forgo-date-picker-day-size, 32px); height: var(--forgo-date-picker-day-size, 32px);
    border-radius: var(--forgo-date-picker-day-radius, var(--forgo-radius-control, 4px)); font-size: var(--forgo-font-size-sm, 0.8125rem); color: var(--forgo-fg-2, light-dark(#52525b, #a1a1aa));
    font-variant-numeric: tabular-nums; text-align: center; cursor: pointer;
  }
  .day:focus-visible { outline: none; box-shadow: var(--forgo-date-picker-focus-ring, ${ring}); }
  .day:hover { background: var(--forgo-date-picker-bg-hover, ${hoverBg}); color: var(--forgo-fg, light-dark(#18181b, #fafafa)); }
  .day:active { background: var(--forgo-date-picker-bg-active, ${tint('accent', 'var(--forgo-active-shift, 24%)')}); }
  .day[aria-current="date"] { color: var(--forgo-date-picker-fg-today, ${text('accent')}); font-weight: 600; box-shadow: inset 0 0 0 1px var(--forgo-date-picker-border-today, ${line('accent')}); }
  .day[aria-selected="true"] {
    background: var(--forgo-date-picker-bg-selected, ${rest('accent')});
    color: var(--forgo-date-picker-fg-selected, ${on('accent')});
  }
  .day[aria-selected="true"]:hover { background: var(--forgo-date-picker-bg-selected, ${hover('accent')}); }
  .day[aria-disabled="true"] {
    opacity: var(--forgo-disabled-opacity, 0.5); cursor: var(--forgo-disabled-cursor, not-allowed); background: none;
  }
`;


export class ForgoDatePicker extends FormControl {
  static observedAttributes = ['value', 'min', 'max', 'disabled', 'required', 'locale', 'first-day', 'placeholder', 'aria-label', 'width', 'open'];

  constructor() {
    super();
    const root = this.createShadow([popupStyles, styles]);
    const id = uid('dp');

    root.innerHTML = // tenet-ok: static template; only the internal numeric id is interpolated
      `<div class="control">` +
        `<input class="field" part="field" type="text" inputmode="numeric" autocomplete="off" placeholder="YYYY-MM-DD" aria-describedby="${id}-fmt">` +
        `<button class="open-btn" part="button" type="button" aria-haspopup="dialog" aria-expanded="false"></button>` +
      `</div>` +
      `<span class="sr" id="${id}-fmt">Format: year-month-day, like 2026-03-01</span>` +
      `<div class="dialog" part="dialog" role="dialog" aria-modal="true" aria-labelledby="${id}-heading">` +
        `<div class="head">` +
          `<button class="prev" part="prev" type="button" aria-label="Previous month"></button>` +
          `<h2 class="heading" part="heading" id="${id}-heading" aria-live="polite"></h2>` +
          `<button class="next" part="next" type="button" aria-label="Next month"></button>` +
        `</div>` +
        `<table role="grid" part="grid" aria-labelledby="${id}-heading"><thead><tr></tr></thead><tbody></tbody></table>` +
      `</div>`;

    this._field = root.querySelector('.field');
    this._btn = root.querySelector('.open-btn');
    this._dialog = root.querySelector('.dialog');
    this._heading = root.querySelector('.heading');
    this._grid = root.querySelector('table');
    this._btn.innerHTML = renderIcon('calendar'); // tenet-ok: registry SVG
    root.querySelector('.prev').innerHTML = renderIcon('chevron-left'); // tenet-ok: registry SVG
    root.querySelector('.next').innerHTML = renderIcon('chevron-right'); // tenet-ok: registry SVG

    const control = root.querySelector('.control');
    this._dialog.classList.add('joins-field');
    this._floating = new FloatingController(control, this._dialog, {
      host: this, box: control, topLayer: true, placement: 'bottom-start', restoreFocus: false,
      gap: 'var(--forgo-date-picker-popup-gap, var(--forgo-popup-gap, 0px))',
      onHide: () => this.hide({ restoreFocus: false }),
    });
    this._dismiss = new DismissController({
      isInside: t => t === this || this.shadowRoot.contains(t),
      onDismiss: () => this.hide({ restoreFocus: false }),
      escape: false,
    });

    this._field.addEventListener('input', () => { this._text = this._field.value; this._sync(); });
    this._field.addEventListener('change', () => this._commit());
    this._field.addEventListener('keydown', e => {
      if (e.key === 'Enter' && !e.isComposing) { this._commit(); implicitSubmit(this._internals); }
      else if ((e.key === 'ArrowDown' && e.altKey)) { e.preventDefault(); this.show(); }
    });
    this._btn.addEventListener('click', () => (this.toggle()));
    root.querySelector('.prev').addEventListener('click', () => this._moveFocus(addMonths(this._focusDate, -1)));
    root.querySelector('.next').addEventListener('click', () => this._moveFocus(addMonths(this._focusDate, 1)));
    this._dialog.addEventListener('keydown', e => this._onDialogKey(e));
    this._grid.addEventListener('keydown', e => this._onGridKey(e));
    this._grid.addEventListener('click', e => {
      const td = e.target.closest('td[data-date]');
      if (td && td.getAttribute('aria-disabled') !== 'true') this._pick(parseISO(td.dataset.date));
    });
  }

  connectedCallback() {
    if (!this._built) {
      this._built = true;
      this._default = this.getAttribute('value') || '';
      this._text = this._default;
      this._field.value = this._default;
      this._replayEarly();
    }
    this._syncAttrs();
    this._sync();
    openOnConnect(this);
  }

  disconnectedCallback() { this.hide({ restoreFocus: false }); }

  attributeChangedCallback(name, _old, val) {
    if (name === 'width') { syncWidth(this); return; }
    if (!this._built || openAttribute(this, name)) return;
    if (name === 'value') { this._setText(val || ''); return; }
    this._syncAttrs();
    this._sync();
    if (this.open) this._renderMonth();
  }

  /* ── form-associated lifecycle ── */
  formDisabledCallback() { this._syncAttrs(); this._sync(); }
  formResetCallback() { this._setText(this._default || ''); }
  formStateRestoreCallback(state) { if (typeof state === 'string') this._setText(state); }

  /* ── public API ── */
  get value() { const d = parseISO(this._text); return d ? toISO(d) : ''; }
  set value(v) { if (this._early('value', v)) return; this._setText(v ?? ''); }
  get valueAsDate() { return parseISO(this._text); }
  set valueAsDate(d) { if (this._early('valueAsDate', d)) return; this._setText(d ? toISO(d) : ''); }
  focus(opts) { this._field.focus(opts); }

  show() {
    if (isDisabled(this) || this.open) return;
    const sel = parseISO(this._text);
    this._focusDate = this._clamp(sel || today());
    this._renderMonth();
    this._floating.open();
    this._dismiss.enable();
    this._btn.setAttribute('aria-expanded', 'true');
    this._focusDay();
  }

  /** @param {{ restoreFocus?: boolean }} [opts] */
  hide(opts = {}) {
    if (!this.open) return;
    const restore = opts.restoreFocus ?? true;
    this._floating.close();
    this._dismiss.disable();
    this._btn.setAttribute('aria-expanded', 'false');
    if (restore) this._btn.focus();
  }

  /* ── internals ── */
  get _min() { return parseISO(this.getAttribute('min')); }
  get _max() { return parseISO(this.getAttribute('max')); }
  _outOfRange(d) { return (this._min && d < this._min) || (this._max && d > this._max); }
  _clamp(d) { if (this._min && d < this._min) return this._min; if (this._max && d > this._max) return this._max; return d; }

  get _locale() { return this.getAttribute('locale') || document.documentElement.lang || navigator.language || 'en-US'; }
  get _firstDay() {
    const attr = this.getAttribute('first-day');
    if (attr != null && /^[0-6]$/.test(attr)) return +attr;
    try {
      const info = new Intl.Locale(this._locale).getWeekInfo?.() ?? new Intl.Locale(this._locale).weekInfo;
      if (info?.firstDay) return info.firstDay % 7;     // Intl: 1 = Monday … 7 = Sunday
    } catch { /* unsupported */ }
    return 0;
  }

  _setText(text) {
    this._text = text;
    this._field.value = text;
    this._sync();
    if (this.open) { this._focusDate = this._clamp(parseISO(text) || this._focusDate); this._renderMonth(); }
  }

  _commit() {
    /* normalise what was typed (e.g. surrounding spaces) once it parses */
    const d = parseISO(this._field.value);
    if (d) this._field.value = toISO(d);
    this._text = this._field.value;
    this._sync();
    this._commitChange(this.value);
  }

  _pick(d) {
    if (!d || this._outOfRange(d)) return;
    this._field.value = toISO(d);
    this._text = this._field.value;
    this._sync();
    this.hide();
    this._commitChange(this.value);
  }

  _syncAttrs() {
    const disabled = isDisabled(this);
    this._field.disabled = disabled;
    this._btn.disabled = disabled;
    if (disabled) this.hide({ restoreFocus: false });
    const ph = this.getAttribute('placeholder');
    this._field.placeholder = ph ?? 'YYYY-MM-DD';
    this._syncRequired(this._field);
    syncLabel(this, this._internals, this._field);
  }

  /* form value, validity, the button's name */
  _sync() {
    if (this._committed === undefined) this._committed = this.value;
    const text = (this._text || '').trim();
    const d = parseISO(text);
    this._internals.setFormValue(d ? toISO(d) : '', this._text || '');
    let flags = {}, msg = '';
    if (!text && this.required) { flags = { valueMissing: true }; msg = 'Please enter a date.'; }
    else if (text && !d) { flags = { badInput: true }; msg = 'Enter a date as YYYY-MM-DD.'; }
    else if (d && this._min && d < this._min) { flags = { rangeUnderflow: true }; msg = `Choose ${toISO(this._min)} or later.`; }
    else if (d && this._max && d > this._max) { flags = { rangeOverflow: true }; msg = `Choose ${toISO(this._max)} or earlier.`; }
    this._applyValidity(flags, msg, this._field);
    /* APG: the button's name says what it does and the current choice */
    const fmt = d ? new Intl.DateTimeFormat(this._locale, { dateStyle: 'full' }).format(d) : '';
    this._btn.setAttribute('aria-label', d ? `Change date, ${fmt}` : 'Choose date');
  }

  _renderMonth() {
    const f = this._focusDate;
    const loc = this._locale;
    this._heading.textContent = new Intl.DateTimeFormat(loc, { month: 'long', year: 'numeric' }).format(f);

    /* weekday headers, starting at firstDay */
    const first = this._firstDay;
    const headRow = this._grid.tHead.rows[0];
    headRow.textContent = '';
    const shortFmt = new Intl.DateTimeFormat(loc, { weekday: 'short' });
    const longFmt = new Intl.DateTimeFormat(loc, { weekday: 'long' });
    for (let i = 0; i < 7; i++) {
      const ref = new Date(2024, 0, 7 + ((first + i) % 7));   // 2024-01-07 is a Sunday
      const th = document.createElement('th');
      th.scope = 'col';
      th.abbr = longFmt.format(ref);
      th.textContent = shortFmt.format(ref);
      headRow.appendChild(th);
    }

    /* day cells: blanks before the 1st, then the month */
    const body = this._grid.tBodies[0];
    body.textContent = '';
    const start = new Date(f.getFullYear(), f.getMonth(), 1);
    const days = new Date(f.getFullYear(), f.getMonth() + 1, 0).getDate();
    const lead = (start.getDay() - first + 7) % 7;
    const sel = parseISO(this._text);
    const now = today();
    const dayFmt = new Intl.DateTimeFormat(loc, { dateStyle: 'full' });
    let row = body.insertRow();
    for (let i = 0; i < lead; i++) row.insertCell();
    for (let day = 1; day <= days; day++) {
      if (row.cells.length === 7) row = body.insertRow();
      const d = new Date(f.getFullYear(), f.getMonth(), day);
      const td = row.insertCell();
      td.className = 'day';
      td.setAttribute('part', 'day');
      td.dataset.date = toISO(d);
      td.textContent = String(day);
      td.setAttribute('aria-label', dayFmt.format(d));
      td.setAttribute('aria-selected', String(sameDay(d, sel)));
      td.tabIndex = sameDay(d, f) ? 0 : -1;
      if (sameDay(d, now)) td.setAttribute('aria-current', 'date');
      if (this._outOfRange(d)) td.setAttribute('aria-disabled', 'true');
    }
    while (row.cells.length < 7) row.insertCell();
  }

  _focusDay() {
    this._grid.querySelector(`td[data-date="${toISO(this._focusDate)}"]`)?.focus();
  }

  _moveFocus(d) {
    d = this._clamp(d);
    const monthChanged = d.getMonth() !== this._focusDate.getMonth() || d.getFullYear() !== this._focusDate.getFullYear();
    this._focusDate = d;
    if (monthChanged) this._renderMonth();
    else {
      this._grid.querySelectorAll('td[tabindex="0"]').forEach(td => { td.tabIndex = -1; });
      const td = this._grid.querySelector(`td[data-date="${toISO(d)}"]`);
      if (td) td.tabIndex = 0;
    }
    /* keep focus in the grid when navigating by keyboard; the header
       buttons keep their own focus when clicked */
    if (this.shadowRoot.activeElement?.closest?.('table')) this._focusDay();
  }

  _onGridKey(e) {
    const f = this._focusDate;
    const dow = (f.getDay() - this._firstDay + 7) % 7;
    let next = null;
    switch (e.key) {
      case 'ArrowRight': next = addDays(f, isRtl(this) ? -1 : 1); break;   /* the grid mirrors in RTL */
      case 'ArrowLeft': next = addDays(f, isRtl(this) ? 1 : -1); break;
      case 'ArrowDown': next = addDays(f, 7); break;
      case 'ArrowUp': next = addDays(f, -7); break;
      case 'Home': next = addDays(f, -dow); break;
      case 'End': next = addDays(f, 6 - dow); break;
      case 'PageUp': next = addMonths(f, e.shiftKey ? -12 : -1); break;
      case 'PageDown': next = addMonths(f, e.shiftKey ? 12 : 1); break;
      case 'Enter': case ' ':
        e.preventDefault();
        this._pick(f);
        return;
      default: return;
    }
    e.preventDefault();
    this._moveFocus(next);
    this._focusDay();
  }

  _onDialogKey(e) {
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); this.hide(); return; }
    wrapTab(e, this._dialog);
  }
}

popupApi(ForgoDatePicker, el => el._floating.isOpen);
customElements.define('forgo-date-picker', ForgoDatePicker);
