/**
 * A moment — a date and a time in a time zone — or a range of two.
 *
 *   <forgo-datetime-picker name="at" aria-label="Starts" value="2026-10-01T14:30:00Z"></forgo-datetime-picker>
 *   <forgo-datetime-picker time-zone="local" format="medium" aria-label="Meeting"></forgo-datetime-picker>
 *   <forgo-datetime-picker range presets time-zone="Europe/Paris" aria-label="Log window"></forgo-datetime-picker>
 *
 * Type however is quickest — "oct 1", "tomorrow", "+3d", "fri",
 * "tomorrow 2pm", a pasted timestamp (seconds to nanoseconds), or ISO —
 * and it shows what it will become; Enter or leaving the field accepts it.
 * ↑ / ↓ change the part under the caret (Shift: by ten), the day when you've
 * just tabbed in; ← / → go to the part before or after. Alt+↓ or the button opens
 * the panel, where Enter on a day goes on to the times; Escape or Alt+↑ closes it.
 *
 * The value is an ISO instant in UTC ("2026-10-01T14:30:00Z") whatever zone it's
 * shown and typed in; the zone is always written beside the field. With
 * time-zone="none" it's a plain wall-clock time, without a Z.
 *
 * @tag forgo-datetime-picker
 * @wraps input
 * @attr {string} value - Native: ISO 8601, with Z or an offset (a range: "start/end"); without one it's read in time-zone.
 * @attr {string} min - Native: Earliest allowed moment.
 * @attr {string} max - Native: Latest allowed moment.
 * @attr {boolean} range - Two moments.
 * @attr {string} [time-zone=UTC] - The zone it's shown and typed in: "UTC", "local", a place ("America/Chicago", which follows its clock changes), an offset ("+02:00", "UTC+2"), or "none". Prefer places to abbreviations: "CST" means several zones, and browsers differ on them.
 * @attr {string} format - How it's shown: a pattern ("d MMM, h:mm a"), or "short", "medium", "long", "full" for the locale's (default: ISO).
 * @attr {'minute'|'second'|'millisecond'|'nanosecond'} [granularity=minute] - How fine it goes.
 * @attr {number} [interval=30] - Minutes between the times listed (any time can be typed).
 * @attr {string} presets - Shortcuts: with no value the usual ones, else "Label:text, …" ("Last hour:-1h .. now").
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
 * @prop {Date|null} valueAsDate - The moment (to the millisecond).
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
 * @csspart zone - The time zone beside it.
 * @csspart button - The button that opens the panel.
 * @csspart preview - What the typed text will become.
 * @csspart dialog - The panel.
 * @csspart presets - The shortcuts.
 * @csspart heading - The month and year; press it to jump by month, then by year.
 * @csspart prev - The previous-month button.
 * @csspart next - The next-month button.
 * @csspart grid - A month (or the months, or years).
 * @csspart day - Each day (or month, or year).
 * @csspart times - The lists of times.
 * @csspart time - Each time.
 */
import { DateField, DATE_ATTRS } from './date-field.js';
import { popupApi } from '../../shared/popup.js';

export class ForgoDatetimePicker extends DateField {
  static kind = 'datetime';
  static observedAttributes = [...DATE_ATTRS, 'time-zone', 'interval', 'first-day'];
}

popupApi(ForgoDatetimePicker, el => el._floating.isOpen);
customElements.define('forgo-datetime-picker', ForgoDatetimePicker);
