/**
 * A time of day, or a range of them: a field you can type into, with a list.
 *
 *   <forgo-time-picker name="at" aria-label="Start" value="14:30"></forgo-time-picker>
 *   <forgo-time-picker range format="h:mm a" interval="15" aria-label="Opening hours"></forgo-time-picker>
 *   <forgo-time-picker granularity="millisecond" aria-label="Cue"></forgo-time-picker>
 *
 * Type however is quickest — "930", "2:30pm", "noon", "+90min" — and it shows
 * what it will become; Enter or leaving the field accepts it. ↑ / ↓ change the
 * part under the caret (Shift: by ten; in a fraction, the digit before it), the
 * hour when you've just tabbed in; ← / → go to the part before or after. In the
 * list, type a time to jump to it.
 * The value is ISO whatever is shown: "14:30", "14:30:15.250", "09:00/17:00".
 * It's a time on the clock, with no zone. A range may cross midnight.
 *
 * @tag forgo-time-picker
 * @wraps input
 * @attr {string} value - Native: HH:MM[:SS[.fff]] (a range: "start/end").
 * @attr {string} min - Native: Earliest allowed time.
 * @attr {string} max - Native: Latest allowed time.
 * @attr {boolean} range - Two times.
 * @attr {string} format - How it's shown: a pattern ("h:mm a"), or "short", "medium" for the locale's (default: ISO, 24-hour).
 * @attr {'minute'|'second'|'millisecond'|'nanosecond'} [granularity=minute] - How fine it goes.
 * @attr {number} [interval=30] - Minutes between the times listed (any time can be typed).
 * @attr {string} presets - Shortcuts beside the list: with no value "Now", else "Label:text, …" ("Lunch:12:30").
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
 * @prop {string} start - A range's first end, ISO.
 * @prop {string} end - A range's second end, ISO.
 * @prop {Array} presets - Shortcuts from code: [{ label, value }], value being text it could be typed as (or a function giving it).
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
 * @csspart heading - Date pickers only: the month and year; press it to jump by month, then by year.
 * @csspart prev - Date pickers only: the previous-month button.
 * @csspart next - Date pickers only: the next-month button.
 * @csspart grid - Date pickers only: a month (or the months, or years).
 * @csspart day - Date pickers only: each day (or month, or year).
 * @csspart times - The lists of times.
 * @csspart time - Each time.
 */
import { DateField, DATE_ATTRS } from './date-field.js';
import { popupApi } from '../../shared/popup.js';

export class ForgoTimePicker extends DateField {
  static kind = 'time';
  static observedAttributes = [...DATE_ATTRS, 'interval'];
}

popupApi(ForgoTimePicker, el => el._floating.isOpen);
customElements.define('forgo-time-picker', ForgoTimePicker);
