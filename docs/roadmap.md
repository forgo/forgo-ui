# Asked for, not built yet

## Dates and times (proposal, to discuss before building)

One family over one core, ISO 8601 and UTC unless told otherwise.

- `forgo-date-picker`, `forgo-time-picker`, `forgo-datetime-picker`; `range` on each.
- **Value** is always ISO, whatever is shown: `2026-10-01`, `14:30`, `2026-10-01T14:30:00Z`.
- **`format`** is what people see: a pattern (`EEE d MMM yyyy`), or `short | medium | long` for the locale.
  The field fits the longest text its format can produce, or `width`.
- **`time-zone`**: `UTC` (default), `local`, or a name (`Europe/Paris`). The offset shows beside the time.
- **`granularity`**: `year | month | day | hour | minute | second | millisecond | nanosecond`. Finer parts appear
  only when asked for. Nanoseconds need text or BigInt: a JS `Date` stops at milliseconds.
- **Typing is the fast path**, as in creatable: a live preview of what will be entered, segments you can arrow
  through (up / down changes one), and forgiving input: `oct 1`, `tomorrow`, `+3d`, `14:30`, a pasted timestamp.
- Presets (Today, Last 7 days), two months for ranges, a click on the heading to jump by month and year.
- Days are drawn with the same variants, hover, press and radius as buttons.

## Truncated text shows itself in full

Any text cut by an ellipsis (table headers, options, tabs, alerts) can offer a tooltip with the whole of it, only
when it is actually cut. Needs tooltips that attach to any element, not just their own info icon: part of the
popup work.

## Still to do from the plan

- Popups: gap, joined corners, fitting the space available, nested Escape, hiding with their field, RTL.
- Slider readout keeps its width. Scroll-area buttons centred and out of the way. Tabs that scroll, with a menu of
  only what is offscreen, on one shared overflow engine.
- Lists: group headings in long lists.
- `start` / `end` slots, one open / close API, parts everywhere.
