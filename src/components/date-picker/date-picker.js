/**
 * A date, or a range of dates: a field you can type into, with a calendar.
 *
 *   <forgo-date-picker name="due" aria-label="Due date" value="2026-10-01"></forgo-date-picker>
 *   <forgo-date-picker range presets aria-label="Period" format="d MMM yyyy"></forgo-date-picker>
 *   <forgo-date-picker granularity="month" aria-label="Billing month"></forgo-date-picker>
 *   el.disabledDate = iso => isHoliday(iso);
 *
 * Type however is quickest — "oct 1", "tomorrow", "+3d", "fri", or ISO —
 * and it shows what it will become; Enter or leaving the field accepts it.
 * ↑ / ↓ change the part under the caret (Shift: by ten), the day when you've
 * just tabbed in; ← / → go to the part before or after. Alt+↓ or the button opens
 * the panel; Escape or Alt+↑ closes it and goes back to where you were.
 *
 * The value is ISO whatever is shown: "2026-10-01", or "2026-10-01/2026-10-07".
 * Calendar keys: arrows ±1 day / week (mirrored in RTL), Home / End the week's
 * ends, PageUp / PageDown ±1 month (Shift: year), Enter / Space pick.
 *
 * @tag forgo-date-picker
 * @wraps input
 * @attr {string} value - Native: YYYY-MM-DD (a range: "start/end").
 * @attr {string} min - Native: Earliest allowed date.
 * @attr {string} max - Native: Latest allowed date.
 * @attr {boolean} range - Two dates.
 * @attr {string} format - How it's shown: a pattern ("EEE d MMM yyyy"), or "short", "medium", "long", "full" for the locale's (default: ISO).
 * @attr {'day'|'month'|'year'} [granularity=day] - What is being chosen.
 * @attr {string} presets - Shortcuts beside the calendar: with no value the usual ones, else "Label:text, …" ("Next week:+1w").
 * @attr {number} first-day - First weekday, 0 = Sunday … 6 (default from the locale).
 * @attr {string} placeholder - Native: Placeholder text.
 * @attr {string} locale - Month and weekday names, and the locale styles (default: page / browser).
 * @attr {'sm'|'md'|'lg'} [size=md] - Size on the shared control scale (not the native size).
 * @attr {string} width - Fixed width ("200" = px, or any CSS length); by default it fits the longest text its format can give (not the native width).
 * @attr {string} name - Native: Form field name.
 * @attr {boolean} required - Native: Must have a value to submit.
 * @attr {boolean} disabled - Native: Disabled (also via <fieldset disabled>).
 * @attr {boolean} open - Open (set it, or use show() / hide()).
 * @attr {string} error - What's wrong with it, when only you can know ("That name is taken"): shown under it, and it's invalid until you take it away.
 * @prop {string} error - The message on show, from the attribute or setError().
 * @method setError(message) - The same from a script, until clearError().
 * @prop {boolean} open - Open.
 * @prop {string} value - ISO ('' when empty or invalid).
 * @prop {Date|null} valueAsDate - The date, at local midnight.
 * @prop {string} start - A range's first end, ISO.
 * @prop {string} end - A range's second end, ISO.
 * @prop {Array} presets - Shortcuts from code: [{ label, value }], value being text it could be typed as (or a function giving it).
 * @prop {Function|null} disabledDate - (isoDate) → true for days that can't be chosen.
 * @prop {HTMLFormElement|null} form - The owning form.
 * @method show() - Open.
 * @method hide() - Close.
 * @method toggle(force?) - Open or close.
 * @method checkValidity() - Validity, like native controls (also reportValidity()).
 * @event input - Typing, or ↑ / ↓.
 * @event change - The committed value changed.
 * @event open - Opened (doesn't bubble).
 * @event close - Closed (doesn't bubble).
 * @event error-change - What `error` says changed (bubbles; detail { message }).
 * @csspart error - The message.
 * @csspart control - The field's box.
 * @csspart field - The text field.
 * @csspart zone - Datetime only: the time zone beside it.
 * @csspart button - The button that opens the panel.
 * @csspart preview - What the typed text will become.
 * @csspart dialog - The panel.
 * @csspart presets - The shortcuts.
 * @csspart heading - The month and year; press it to jump by month, then by year.
 * @csspart prev - The previous-month button.
 * @csspart next - The next-month button.
 * @csspart grid - A month (or the months, or years).
 * @csspart day - Each day (or month, or year).
 * @csspart times - Time pickers only: the lists of times.
 * @csspart time - Time pickers only: each time.
 */
import { DateField, DATE_ATTRS } from './date-field.js';
import { popupApi } from '../../shared/popup.js';

export class ForgoDatePicker extends DateField {
  static kind = 'date';
  static observedAttributes = [...DATE_ATTRS, 'first-day'];
}

popupApi(ForgoDatePicker, el => el._floating.isOpen);
customElements.define('forgo-date-picker', ForgoDatePicker);
