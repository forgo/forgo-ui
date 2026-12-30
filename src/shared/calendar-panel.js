/**
 * CalendarPanel — months of days to choose from: the date pickers' calendar and forgo-calendar's.
 * It draws, moves around, and says what was chosen; whose it is keeps the value.
 *
 *   const cal = new CalendarPanel(box, {
 *     config: () => ({ granularity: 'day', range, multiple, months, locale, min, max, today, firstDay, rtl, disabled }),
 *     chosen: () => [start, end] | [day, …],     civil dates (shared/datetime.js)
 *     blocked: iso => boolean,                   days that can't be chosen (min and max are config)
 *     mark: iso => null | { intent, color, label },      a dot under a day
 *     pick([start, end], byKey),                 a day, or both ends of a range
 *     began(day),                                the first end of a range
 *     view(first),                               another month (or year) is shown
 *   })
 *   cal.open(day)    show it, from its own granularity     cal.show(day)   go there, in the same view
 *   cal.render()  cal.paint()  cal.focus()  cal.from (an unfinished range's start; null ends it)
 *   calendarStyles   adopt it;   firstDayOf(attribute, locale) → 0 (Sunday) … 6
 *
 * Keys: arrows ±1 day / week (mirrored in RTL), Home / End the week's ends, PageUp / PageDown ±1
 * month (Shift: year), Enter / Space choose. The heading goes out to months, then years.
 */
import { renderIcon } from '../components/icon/registry.js';
import { GRANULARITIES, addDays, addMonths, civil, compare, daysInMonth, formatISO, parseISO, sameDay, truncate, weekday } from './datetime.js';
import { formatDate } from './date-format.js';
import { INTENTS, active, focusRing, hover, hoverBg, line, on, rest, soft, text, tint } from './look.js';
import { button, iconButton, iconButtonStyles } from './kinds.js';
import { centerText, headingFont, radiusBox, space } from './shape.js';
import { uid } from './ids.js';

const key = c => formatISO(c, 'date');
const dayOf = c => civil({ y: c.y, mo: c.mo, d: c.d });

export function firstDayOf(attr, locale) {
  if (attr != null && /^[0-6]$/.test(attr)) return +attr;
  try {
    const l = new Intl.Locale(locale), info = l.getWeekInfo?.() ?? l.weekInfo;
    if (info?.firstDay) return info.firstDay % 7;     // Intl: 1 = Monday … 7 = Sunday
  } catch { /* unsupported */ }
  return 0;
}

export class CalendarPanel {
  constructor(box, { config, ...on }) {
    this.box = box;
    this.config = config;
    this.on = on;
    this.id = uid('cal');
    box.innerHTML = // tenet-ok: static template; only the internal id is interpolated
      `<div class="head">` +
        `<button class="prev" part="prev" type="button"></button>` +
        `<h2 class="heading" part="heading" id="${this.id}" aria-live="polite"><button class="jump" type="button"></button></h2>` +
        `<button class="next" part="next" type="button"></button>` +
      `</div><div class="grids"></div>`;
    const q = s => box.querySelector(s);
    [this.prev, this.next, this.jump, this.grids] = ['.prev', '.next', '.jump', '.grids'].map(q);
    this.prev.innerHTML = renderIcon('chevron-left'); // tenet-ok: registry SVG
    this.next.innerHTML = renderIcon('chevron-right'); // tenet-ok: registry SVG
    this.at = this.anchor = null;
    this.from = null;
    this.prev.addEventListener('click', () => this.page(-1));
    this.next.addEventListener('click', () => this.page(1));
    this.jump.addEventListener('click', () => { this.view = this.view === 'days' ? 'months' : 'years'; this.render(); this.focus(); });
    this.grids.addEventListener('keydown', e => { if (!e.defaultPrevented && !e.altKey) this._key(e); });
    this.grids.addEventListener('click', e => { const c = this._cellAt(e); if (c) this.pick(c); });
    for (const type of ['pointerover', 'focusin']) this.grids.addEventListener(type, e => { const c = this._cellAt(e); if (c && this.from) this.paint(c); });
  }

  get cfg() { return this._cfg ??= this.config(); }
  /** What config() says may have changed. */
  refresh() { this._cfg = null; }

  clamp(c) {
    const { min, max } = this.cfg;
    if (min && compare(c, dayOf(min)) < 0) return dayOf(min);
    return max && compare(c, dayOf(max)) > 0 ? dayOf(max) : c;
  }

  open(day) {
    this.refresh();
    const { granularity } = this.cfg;
    this.view = granularity === 'year' ? 'years' : granularity === 'month' ? 'months' : 'days';
    this.at = this.anchor = this.clamp(dayOf(day));
    this.render();
  }
  show(day) { this.at = this.anchor = this.clamp(dayOf(day)); this.render(); }
  focus() { this.grids.querySelector('td[tabindex="0"]')?.focus(); }

  /* one month — two for a range where there's room — or twelve months, or twelve years */
  render() {
    const { locale } = this.cfg, a = this.anchor, n = this.view === 'days' ? this.cfg.months : 1;
    this.months = n;
    if (n > 1) { const m = (this.at.y - a.y) * 12 + this.at.mo - a.mo; if (m < 0 || m >= n) this.anchor = this.at; } else this.anchor = this.at;
    const first = { ...this.anchor, d: 1 };
    const title = c => formatDate(c, 'MMMM yyyy', { locale });
    const from = first.y - (first.y % 12);
    this.jump.textContent = this.view === 'days' ? (n > 1 ? `${title(first)} – ${title(addMonths(first, n - 1))}` : title(first)) : this.view === 'months' ? String(first.y) : `${from} – ${from + 11}`;
    const what = { days: 'month', months: 'year', years: '12 years' }[this.view];
    this.jump.setAttribute('aria-label', this.jump.textContent);
    this.jump.disabled = this.view === 'years';
    this.prev.setAttribute('aria-label', `Previous ${what}`);
    this.next.setAttribute('aria-label', `Next ${what}`);
    this.grids.classList.toggle('wide', this.view !== 'days');
    this.grids.replaceChildren(...(this.view === 'days' ? Array.from({ length: this.months }, (_, i) => this._monthGrid(addMonths(first, i)))
      : [this._bigGrid(this.view === 'months' ? Array.from({ length: 12 }, (_, i) => civil({ y: first.y, mo: i + 1, d: 1 })) : Array.from({ length: 12 }, (_, i) => civil({ y: from + i, mo: 1, d: 1 })))]));
    this.paint();
    this.on.view?.(first);
  }

  /* what's chosen; an unfinished range starts where it starts */
  paint(over) {
    if (this.cfg.multiple) { this._paintEach(this.on.chosen()); return; }
    if (this.from) this._paintRange(this.from, over ?? null); else this._paintRange(...this.on.chosen());
  }
  _paintEach(days) {
    const on = new Set(days.map(key));
    for (const td of this.grids.querySelectorAll('.day')) { const is = on.has(td.dataset.date); td.classList.toggle('edge', is); td.classList.toggle('from', is); td.classList.toggle('to', is); td.setAttribute('aria-selected', String(is)); }
  }

  _table(label) {
    const t = document.createElement('table');
    t.setAttribute('role', 'grid');
    t.setAttribute('part', 'grid');
    t.setAttribute('aria-label', label);
    if (this.cfg.range || this.cfg.multiple) t.setAttribute('aria-multiselectable', 'true');
    if (this.cfg.disabled) t.setAttribute('aria-disabled', 'true');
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
    td.tabIndex = this._sameCell(c, this.at) && !this.cfg.disabled ? 0 : -1;
    if (current) td.setAttribute('aria-current', 'date');
    if (this.cfg.disabled || this._cellBlocked(c)) td.setAttribute('aria-disabled', 'true');
    const mark = this.view === 'days' && this.on.mark?.(key(c));
    if (mark) {
      td.dataset.mark = '';
      td.style.setProperty('--_mark', mark.color || rest(INTENTS.includes(mark.intent) ? mark.intent : 'accent'));
      if (mark.label) { td.setAttribute('aria-label', `${label}, ${mark.label}`); td.title = mark.label; }
    }
  }

  /* cells stand for a day, a month or a year, by the view */
  _unit() { return this.view === 'days' ? 'day' : this.view === 'months' ? 'month' : 'year'; }
  _sameCell(a, b) { return !!a && !!b && key(truncate(a, this._unit())) === key(truncate(b, this._unit())); }
  _cellBlocked(c) {
    const { min, max } = this.cfg, u = this._unit();
    if ((min && compare(truncate(c, u), truncate(min, u)) < 0) || (max && compare(truncate(c, u), truncate(max, u)) > 0)) return true;
    return u === 'day' && !!this.on.blocked?.(key(c));
  }

  _monthGrid(first) {
    const { locale } = this.cfg, start = this.cfg.firstDay, now = this.cfg.today;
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
    const { locale } = this.cfg, months = this.view === 'months', now = this.cfg.today;
    const body = this._table(this.jump.textContent).createTBody();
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
    for (const td of this.grids.querySelectorAll('.day')) {
      const d = td.dataset.date, isFrom = d === from, isTo = d === (to || from), mid = !!to && d > from && d < to;
      td.classList.toggle('from', isFrom); td.classList.toggle('to', isTo); td.classList.toggle('mid', mid); td.classList.toggle('edge', isFrom || isTo);
      td.setAttribute('aria-selected', String(isFrom || isTo || mid));
    }
  }

  _cellAt(e) {
    const td = e.target.closest?.('td[data-date]');
    return td && td.getAttribute('aria-disabled') !== 'true' ? civil(parseISO(td.dataset.date)) : null;
  }

  pick(c, byKey = false) {
    const { granularity, range } = this.cfg, unit = this._unit();
    if (this.cfg.disabled || this._cellBlocked(c)) return;
    /* a month or a year on the way to a day: go in */
    if (GRANULARITIES.indexOf(unit) < GRANULARITIES.indexOf(granularity)) {
      this.view = unit === 'year' ? 'months' : 'days';
      this.at = this.anchor = this.clamp({ ...this.at, ...(unit === 'year' ? { y: c.y } : { y: c.y, mo: c.mo }), d: 1 });
      this.render();
      this.focus();
      return;
    }
    this.at = c;
    if (range && !this.from) {
      this.from = c;
      this.render();
      this.focus();
      this.on.began?.(c);
      return;
    }
    const ends = range ? (compare(this.from, c) <= 0 ? [this.from, c] : [c, this.from]) : [c, null];
    this.from = null;
    this.on.pick(ends, byKey);
  }

  page(dir) {
    const months = this.view === 'days' ? dir : this.view === 'months' ? 12 * dir : 144 * dir;
    this.at = this.clamp(addMonths(this.at, months));
    this.anchor = this.months > 1 ? addMonths(this.anchor, dir) : this.at;
    if (this.months > 1) this.at = this.clamp({ ...this.anchor, d: Math.min(this.at.d, daysInMonth(this.anchor.y, this.anchor.mo)) });
    this.render();
  }

  _key(e) {
    const f = this.at, days = this.view === 'days', rtl = this.cfg.rtl ? -1 : 1;
    const by = n => (days ? addDays(f, n) : addMonths(f, n * (this.view === 'months' ? 1 : 12)));
    const across = days ? 7 : 3;
    const dow = days ? (weekday(f) - this.cfg.firstDay + 7) % 7 : (this.view === 'months' ? f.mo - 1 : f.y) % 3;
    const page = days ? (e.shiftKey ? 12 : 1) : this.view === 'months' ? 12 : 144;
    const next = {
      ArrowRight: () => by(rtl), ArrowLeft: () => by(-rtl), ArrowDown: () => by(across), ArrowUp: () => by(-across),
      Home: () => by(-dow), End: () => by(across - 1 - dow), PageUp: () => addMonths(f, -page), PageDown: () => addMonths(f, page),
    }[e.key];
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); this.pick(f, true); return; }
    if (!next) return;
    e.preventDefault();
    this.at = this.clamp(next());
    const there = this.grids.querySelector(`td[data-date="${key(truncate(this.at, this._unit()))}"]`);
    if (there) {
      for (const td of this.grids.querySelectorAll('td[tabindex="0"]')) td.tabIndex = -1;
      there.tabIndex = 0;
    } else this.render();
    this.focus();
  }
}

const sheet = css => { const s = new CSSStyleSheet(); s.replaceSync(css); return s; };
/* the names are the date picker's: a theme sets every calendar at once */
export const calendarStyles = sheet(`
  .head { display: flex; align-items: center; justify-content: space-between; margin-bottom: ${space(8)}; }
  ${iconButtonStyles('.head :is(.prev, .next)', { size: 'var(--forgo-control-h, 32px)', glyph: '15px' })}
  .head .jump { height: var(--forgo-control-h, 32px); border-radius: ${button.radius}; }
  .head .jump:focus-visible { ${focusRing()} }
  .head .jump:hover { background: ${iconButton.bgHover}; }
  .heading { margin: 0; font-size: inherit; font-family: ${headingFont}; font-weight: 600; }
  .heading button { display: block; ${centerText} padding: 0 ${space(10)}; font-weight: inherit; color: inherit; }
  .grids { display: flex; gap: ${space(20)}; }
  table { border-collapse: separate; border-spacing: 0 2px; }
  th {
    width: max(2.7em, var(--forgo-date-picker-day-size, var(--forgo-control-h, 32px))); height: var(--forgo-control-h-sm, 28px); padding: 0;
    font-size: var(--forgo-font-size-2xs, max(0.75rem, 12px)); font-weight: 500; color: var(--forgo-fg-muted, light-dark(#66666f, #8a8a94));
  }
  td { padding: 0; }
  .day {
    width: var(--forgo-date-picker-day-size, var(--forgo-control-h, 32px)); height: var(--forgo-date-picker-day-size, var(--forgo-control-h, 32px)); box-sizing: border-box;
    border-radius: var(--forgo-date-picker-day-radius, ${radiusBox}); color: var(--forgo-fg-2, light-dark(#52525b, #a1a1aa));
    font-variant-numeric: tabular-nums; text-align: center; cursor: pointer; user-select: none; ${centerText}
  }
  .wide .day { width: calc(var(--forgo-date-picker-day-size, var(--forgo-control-h, 32px)) * 7 / 3); height: calc(var(--forgo-date-picker-day-size, var(--forgo-control-h, 32px)) * 1.35); }
  .day:hover { background: var(--forgo-date-picker-bg-hover, ${hoverBg}); color: var(--forgo-fg, light-dark(#18181b, #fafafa)); }
  .day:active { background: var(--forgo-date-picker-bg-active, ${tint('accent', 'var(--forgo-active-shift, 24%)')}); }
  .day[aria-current="date"] { color: var(--forgo-date-picker-fg-today, ${text('accent')}); font-weight: 600; box-shadow: var(--forgo-date-picker-shadow-today, inset 0 0 0 1px var(--forgo-date-picker-border-today, ${line('accent')})); }
  .day.mid { background: var(--forgo-date-picker-bg-range, ${soft('accent')}); border-radius: 0; color: var(--forgo-fg, light-dark(#18181b, #fafafa)); }
  .day.edge { background: var(--forgo-date-picker-bg-selected, ${rest('accent')}); color: var(--forgo-date-picker-fg-selected, ${on('accent')}); }
  .day.edge:hover { background: var(--forgo-date-picker-bg-selected, ${hover('accent')}); }
  .day.edge:active { background: var(--forgo-date-picker-bg-selected, ${active('accent')}); }
  .day.from:not(.to) { border-start-end-radius: 0; border-end-end-radius: 0; }
  .day.to:not(.from) { border-start-start-radius: 0; border-end-start-radius: 0; }
  .day:focus-visible { ${focusRing()} position: relative; z-index: 1; }
  .day[aria-disabled="true"] { opacity: var(--forgo-disabled-opacity, 0.5); cursor: var(--forgo-disabled-cursor, not-allowed); background: none; }

  /* a dot under the number: something's on that day. Its own box, so no background of the day's touches it */
  .day { position: relative; }
  .day[data-mark]::after { content: ''; position: absolute; inset-inline: 0; inset-block-end: 3px; margin-inline: auto; width: 4px; height: 4px; border-radius: 50%; background: var(--_mark); pointer-events: none; }
  .day.edge[data-mark]::after { background: currentColor; }
`);
