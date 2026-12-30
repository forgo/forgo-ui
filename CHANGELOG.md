# Changelog

## Unreleased

- **New: `forgo-phone-input`**, a phone number from anywhere in one field. People write it their way, paste it or let the browser fill it in; the form gets
  one clear text, `+442079460958`. A + finds its country, choosing another keeps the digits, and what's wrong shows only after leaving.
  `shared/phone.js` reads and writes numbers without a field; `shared/phone-rules.js`, which you import yourself, knows every range in use and mobile from fixed.
  The numbering plans are Google's (libphonenumber); keep `LICENSE-libphonenumber.txt` with them if you copy them.
- **A size word means one text size everywhere.** `sm` is 13px, `md` 14 and `lg` 16, in a control, its label, a card and in `forgo-prose`; for text
  of your own there are `--forgo-text-xs`, `-sm`, `-md` and `-lg`. What you may notice:
  - `forgo-prose` is `md` unless you say otherwise: 14px, where it was 16. **For what it was, write `size="lg"`.** `sm` is 13px, where it was 14.
    Its headings keep their proportion to the text, and controls inside it that say no size take its.
  - Segmented, copy button and small breadcrumbs had text a step smaller than other controls of their size; now it's the same.
  - Pills in a multiselect and tags, options in a list, a slider's value, hints and errors grow and shrink with the control. So does the text of a card.
  - The type step `body` is 14px, and `small` 13.
  - **Calendars, menus and file drops have sizes too.** A date picker's calendar and times are as large as its field; `forgo-calendar` and `forgo-file-drop` take
    `size`. A menu is as large as what opens it, unless it says a `size`, and gives that to a trigger without one; so a small button now opens a small menu.
    `forgo-context-menu` takes a `size` too; it's `md` without one.
  - `forgo-color-picker` takes a `size`, and what a color swatch opens is as large as the swatch. At `md` its text is 14px, where it was 13, and it's 256px wide, where it was 240.
  - A file drop's title looks as a form field's label does. A theme sets both with `--forgo-field-label-weight` and `--forgo-field-label-fg`.
- **Text no longer shrinks with the browser's own font size.** Set to 12px, as some people have it, every size came out at 12px in fields that kept their
  height. Now `sm`, `md` and `lg` are at least 13, 14 and 16px; a larger browser font still makes them larger.
- **Whole pixels:** with any `--forgo-density` and `--forgo-text-scale`, text and spaces are whole pixels and controls an even number.
- Pills in a multiselect, tags and creatable have as much room above as below, in any theme, and no longer make the field a little taller in some.
- **Pills can be reached with the keyboard** in a multiselect, tags and creatable. The arrow goes from the field into them and along; Delete takes
  one away and goes on to the next, Backspace to the one before. The field is still one Tab stop, and what went is read out.
- Pills, for all three: as large as the field's text, in the theme's own font where it was monospace, a × that's easier to hit, and one set of variables, `--forgo-pill-bg`, `-fg`, `-radius`,
  `-weight`, `-border` and `-border-width`. A field's own `--forgo-tags-pill-bg` and the like still win.
  - An option's `intent` or `color` is its pill's (multiselect, tags).
  - `renderPill` draws what's in one; `one-line` keeps the field one line high and counts what doesn't fit.
  - Parts: `pill`, `pill-remove`, `pill-more`.
- **Combobox:** the option under the pointer is highlighted, and is the one Enter takes, as in the other lists. What's chosen is marked when the list opens again.
- **Buttons:** Space held on one looks as the mouse held on it does, in every theme. (`:state(held)`, on `forgo-button` and `forgo-icon-button`.)
- **Slider:** a tooltip on `drag` or `focus` is no longer cut off by what's around the slider, and turns to the other side where there's no room. One that's
  `always` there has room of its own. They look as `forgo-tooltip` does, and follow `--forgo-tooltip-*`; `renderTooltip` puts in what you like.
- The tooltip on cut-off text follows the pointer from one option, tab or row to the next inside one component. It showed only for the first.
- **Every form component can say what's wrong with it:** `error="That name is taken"`, or `setError()` and `clearError()` from a script. Only four could, and
  two of those let the message float where it could be cut off or cover what's below. Now it has room of its own under the field and looks as in
  `forgo-form-field`, which shows it instead when there's one around. The field is invalid, and holds its form back, until the message goes.
  - A field stays where and as large as it is. The message goes on past a narrow one as far as nothing's in the way, and wraps there.
  - `keep-room` on `forgo-form-field` keeps a line free for it, so nothing below moves either.
  - A radio, checkbox or switch that's on is red while it's wrong; so is a slider. Pills keep their colors.
  - `--forgo-field-error-fg` colors all of them; `:state(error)` and `::part(error)` are there for the rest.
  - `forgo-input` draws its box inside itself now, as the other fields do. If you set a border, height or background **on the element** with CSS of your own,
    use `--forgo-input-border`, `-h` and `-bg`.
- **Table, `edit="cell"`:** a list or calendar opened in a cell hangs from the cell's own edge, and one line goes around both. It hung from the field inside, a few pixels off.
  For components of your own that hold a field: `field.popupBox = element` says what its popup hangs from.
- **Table, `edit="cell"`:** Tab reaches the calendar button of a date before it goes on to the next cell, and Enter there opens the calendar. Both left the cell.
- **Table:** after an edit, numbers in the whole column line up at the decimal point again. Only the changed cell moved, and could keep a gap that nothing asked for.
- **Tabs that don't fit scroll**, where they ran out of their box unless `overflow` was set. With `overflow="menu"` or `"scroll-menu"`, the current tab is checked in the "⋯" menu, the button
  shows when it's in there, and the row starts at its start.
- **Time picker and datetime picker, `range`:** Start and End stand in a row of their own, on a line, as the search of other lists does. A time picker's list is at least as wide as its field.
- Keys (`forgo-kbd`) in a button are never higher than fits inside it, in dense themes too.
- `trapFocus` is gone. Nothing here used it; the browser's own `<dialog>` with `showModal()` does what it did.
- **Segmented: icons.** An `<option>` can have an `icon`, before its words, after them (`icons="right"`) or instead of them (`icons="only"`); then a tooltip shows the words.
- **PIN input: codes of any shape.** `group` is written as the code looks: `8-4-4-4-12` is a UUID with its dashes, `2/2` an expiry date, `5-` a dash after every five; `3` is a wider
  space, as before. Several numbers say how long the code is. `characters="hex"` takes 0–9 and A–F, `keep-separators` puts what's between into the value too, and a line break
  in `group`, or `\n`, is one between the boxes. Boxes are all as wide as each other, and go on to the next line where they shrank before. Theme what's between with `--forgo-pin-input-separator-fg` or `::part(separator)`.
- **New: `forgo-indicator`**, a mark on the corner of anything: a dot, a count or a word on a button, a picture or a card. What's under it is cut out around it, so
  whatever is behind shows through, a photo too, and no background color has to be known. Its `label` is heard with the button it's on.
- **Icons: all of Lucide's, more than two thousand.** Each is a file of its own, so a page loads only what it imports: `import 'forgo-ui/icons/rocket.js'`, and
  `name="rocket"` or `icon="rocket"` works everywhere. The docs have an icon browser to find them, by name, category and what they're for.
  - `icons/auto.js`: import it once, and any name loads its icon the first time it's shown.
  - `addIcons({ sun: '…' })` adds your own, `loadIcons(name => …)` gets them from somewhere else. An icon that comes after the element
    that wants it shows then, in the room that was kept for it. It never did before. An unknown name keeps that room too.
  - `icons/find.js` searches them, for a picker of your own; `icons/all.js` has every drawing at once.
  - Those built in keep their names. Keep `LICENSE-lucide.txt` with the icons if you copy them.

## 0.4.0-rc.4

### Table
- **A filter on a column with `options` holds their values**, not their labels: `{ status: { values: [2] } }` for `{ value: 2, label: 'Disabled' }`, in
  `filters`, `filter-change` and what a `source` is asked for. A server got words that are for people.
- Its search box and the menu of columns use the fields you introduced (`src/fields.js`, or `useFields`), as its filters and cells did.
- Its page says where the fields in filters come from: without `src/fields.js` they are the browser’s.
- Column: `one-line` keeps an address or a code whole, and the column as wide as it.

### Card
- `intent` and `color`, as alerts and badges have: they color the border, or the whole of a `soft` card.

### Modal
- `ForgoPrompt.show()` takes `intent`, as `ForgoConfirm.show()` does: a red button when typing a name deletes something.

## 0.4.0-rc.3

### Light and dark
- **The theme follows the visitor's system.** It used to be dark unless `data-theme="light"` said otherwise. For the old way, write
  `<html data-theme="dark">`; a script that removed `data-theme` for dark has to set it now.

### New
- Button: `href` (with `target` and `download`) makes it a real link that looks like a button.
- Menu and context menu: an entry with `hidden` isn't shown, nor is a line that then separates nothing.
- `click()` on a button, icon button or avatar does all that a press does: `commandfor` and `toggle` too.

### Kept portable
- Tests import each component's file into an empty page and see that it works with only its folder and the shared files; and open every one in
  a page whose policy allows no inline style, inline script or eval.
- `npm run lint` fails when a component gets more than 5% heavier (`npm run size` lists what each costs a page).

## 0.4.0-rc.2

### Forms do what the browser's do
- Button: its `name` and `value` are sent when it submits, so one form can have several answers. `submit` has a `submitter`, and `formaction`,
  `formmethod`, `formenctype`, `formtarget` and `formnovalidate` count.
- Enter in a field presses the form's submit button, ours or the browser's. It used to submit past it, even one that was disabled or `loading`.
- Multiselect and tags send nothing without a `name`; they sent entries with an empty one.

## 0.4.0-rc.1 — one language for looks

### Breaking renames (no aliases; pre-1.0)

**Attributes**

| Before | After |
|---|---|
| button, icon-button `variant="primary"` | `variant="solid" intent="accent"` |
| button `variant="danger"` / `"success"` / `"warn"` | `variant="solid" intent="danger"` … |
| icon-button, menu-item `variant="danger"` | `intent="danger"` |
| badge, slider, tabs, `forgo-level` `color="success"` … | `intent="success"` … (`color` is now any CSS color) |
| `forgo-alert kind="warn"` | `intent="warn"` (with none, an alert is neutral, not blue) |
| `forgo-modal danger`, `ForgoConfirm.show(…, { danger: true })` | `intent="danger"`, `{ intent: 'danger' }` |
| `ForgoToast.show(…, { kind: 'ok' / 'err' / 'info' })` | `{ intent: 'success' / 'danger' }`, or none |
| toolbar `variant="surface"` | `variant="soft"` |
| `color="confidential"` | an intent of your own: `[intent="confidential"] { --forgo-intent: #7c3aed; }` |

**Popups** (popover, menus, tooltip, select family, combobox, date-picker, color-swatch, drawer, modal)

| Before | After |
|---|---|
| `isOpen`, `open()` / `close()`, `openAt(x, y)` | `open` (property and attribute), `show()` / `hide()` / `toggle()`, `show(x, y)` |
| `open` / `close` events on some, bubbling | on all of them, not bubbling (like `<dialog>`) |
| `forgo-modal.open()`, `forgo-drawer.close(value)` | `show()`, `hide(value)` |

**Custom properties**

| Before | After |
|---|---|
| `--forgo-text`, `-text-2`, `-text-muted` | `--forgo-fg`, `-fg-2`, `-fg-muted` |
| `--forgo-text-sm` … (sizes), `--forgo-<tag>-text` | `--forgo-font-size-sm` …, `--forgo-<tag>-font-size` |
| `--forgo-surface-2` | `--forgo-surface-raised` |
| `--forgo-color-*` | gone: set the role itself (`--forgo-bg`, `--forgo-accent` …) |
| `--forgo-accent-soft-border` | `--forgo-accent-border` |
| `--forgo-focus-ring(-danger)` | `--forgo-ring(-danger)` |
| `--forgo-radius`, `--forgo-radius-sm` | `--forgo-radius-panel`, `--forgo-radius-control` |
| `--forgo-code-keyword`, `--forgo-code-editor-keyword` … | `--forgo-syntax-<role>`, one palette for both |
| `--forgo-date-picker-selected-bg` / `-fg`, `-today` | `-bg-selected` / `-fg-selected`, `-fg-today` |
| `--forgo-file-drop-*-active`, `--forgo-combobox-option-bg-active` | `-over`, `-highlighted` |

`theme/vocabulary.css` and `theme/forgo-theme.css` are gone: variants work with no stylesheet.

### Theme
- Colors are `light-dark()` pairs, written once. Hover, press, tint, border, focus ring, shadow and the
  text on a color are worked out from them (`shared/look.js`), on any element, and can each be set exactly.
- A pressed look for buttons; `--forgo-hover-shift`, `--forgo-active-shift`, `--forgo-soft-strength`,
  `--forgo-shadow-strength`, `--forgo-density`, `--forgo-border-width`.
- Text on every variant, intent and color reaches 4.5:1 at rest, hovered and held. Muted text is a little
  stronger for the same reason.
- **Without a stylesheet, components follow the page's `color-scheme`** instead of always being dark.

### Sizes: larger, and never below 12px

| | Before | After |
|---|---|---|
| Control (`--forgo-control-h`) | 28px, text 13px | **32px, text 14px** |
| Small, `sm` | 24px, text 11px | 28px, text 13px |
| Large, `lg` | 36px, text 14px | 40px, text 16px |
| Inside controls, `xs` | 20px, text 10.4px | 22px, text 12px |
| `--forgo-font-size-2xs` … `-xl` | 10.4, 11, 13, 14, 17.6, 24px | 12, 13, 14, 16, 20, 28px |

Close to the old look, still readable:

```css
:root { --forgo-density: 0.875; --forgo-text-scale: 0.93; }
```

- `--forgo-text-scale` moves all text, apart from `--forgo-density` (heights and gaps). The 12px floor holds at any setting.
- Labels and field text are centered by their letters, in any font (`text-box`; where a browser lacks it, as before).
- `--forgo-radius-control` is for one-line things. What's taller takes `--forgo-radius-box`: the control corner, up to 12px. Panel padding
  grows with its corner, so nothing is cut off at any radius.
- New: `--forgo-font-heading`, `--forgo-tracking`. Gaps, padding and rows that were fixed follow density (`shared/shape.js`).
- `forgo-combobox`: the border is on the new part `control`; `field` is the text input inside it.

### Themes reach the details
- **Kinds**, a level between "everything" and one component: `--forgo-field-*`, `-panel-*`, `-popup-*`, `-row-*`, `-mark-*`, `-track-*`, and
  `--forgo-button-*` for every framed button, those inside other components too (`shared/kinds.js`). With none set, nothing changes.
- **Characters**, the detail work of a look: Flat (porcelain, cobalt), Tactile (midnight), Print (newsprint), Poster (lemonade: thick outlines, hard
  shadows that close when pressed) and Glass (dusk: see-through layers, a bright edge). The other looks have details of their own too.
- **The studio tunes one component**, or all of its kind: click it, or pick it from the list. What no value makes good is never offered; what makes
  words hard to read is measured on the component and can be put right. A look file is now complete by itself.
- Dialogs and drawers take the popup color. Button `-shadow` and the new `-finish` go on solid, outlined and plain buttons only.
- An outlined icon button is now the plain button's twin.
- Text on a solid color of middling lightness is always black or white; it could come out gray.
- **Fonts**: eight free families in `theme/fonts`, each with its license, in eight pairs. A look brings the one or two it uses, and nothing
  moves when they arrive. Keep `theme/fonts` next to `theme/looks`; the plain theme still uses the reader's own font.

### Focus
- One line, drawn as an outline, instead of two shadows and a border. Its gap shows what's behind it, nothing that scrolls cuts it off, and
  high-contrast modes keep it. `--forgo-focus-color`, `-width` and `-offset` set it, for everything or on any element; they replace
  `--forgo-ring`, `--forgo-ring-danger` and every `--forgo-<tag>-focus-ring` but the fields'.
- Dividers get a thicker line. The search in a list is its first row, not a box in a box. A radio's ring is on its circle, as a checkbox's is.
- `default-theme.css` gives your own links and buttons the same focus.

### Date and time pickers, by keyboard
- Tabbed in, ↑ / ↓ change the day (or the hour), not the year. In an empty field they start from now. ← / → go from part to part.
- Closing goes back to where you opened it from. Alt+↑ closes too.
- Shift+Tab from a list of times leaves it: the list around them is no stop of its own.
- Enter on a day goes on to the times, and on a range's start to its end. In the times: type one to jump to it, Page Up / Down, ← / → across.

### Fixed
- A select or a color swatch is as high as its neighbours with borders thicker than 1px.
- Drawer: changing `modal` while it's open takes effect at once.
- Command palette: Tab stays inside it instead of dropping out of the page.
- Folder tabs in a column: the selected one has its folder edge. `tab-position` from the other axis (`top` in a column) means the usual side.
- Studio: density and text size show in the preview. Docs: component pages change without loading again, and nothing unstyled flashes.
- Creatable: its field looks like every other, and the entry being typed sits level with the rest.
- Steps: without room for every name only the current one shows; it used to break the names letter by letter. In a column the last step lines up.
- Breadcrumbs: `sm`, `md` and `lg` can be told apart: the text, the arrows and the room between them.
- Tree: with `selection="none"`, what was selected before no longer looks selected.

### Color picker
- The color square is never rounded: `--forgo-color-picker-radius` is gone.
- A copy button (part `copy`, events `copy`, `copy-error`) copies the color as written: hex, `rgb()` or `hsl()`. Pasting a whole color works in any box.
- `eyedropper` works everywhere: where the browser can't read the screen (Firefox, Safari), it opens the system's color window.

### New
- **`forgo-table`**, **`forgo-column`**: your own `<table>`, or `rows` from code. A `<forgo-column>` (or `table.columns`, with the same names) says what a
  column holds and accepts, and its `type` decides how it reads, sorts, is filtered and is changed; `ForgoTable.defineType()` for your own. Cells and filters
  use this library's fields, introduced by `src/fields.js`, or the browser's own. Headings that sort by what the cells mean, headings and a first column that
  stay, numbers aligned by their decimals, totals, and for narrow screens: scroll, hide columns, or cards. Search, filters on the headings, pages or more on
  scrolling, a `source` for what stays on a server, choosing rows, rows that open, and columns to resize, move, hide and `remember`.
  Past a thousand rows only the ones in view are drawn (`shared/offsets.js`). Groups with subtotals. Cells to go through with the arrow keys, to copy and paste
  with spreadsheets, and to edit, cell by cell or by the row, with checks, `save` and undo. CSV (`shared/delimited.js`). `shared/cell-values.js` reads the cells,
  `shared/page-sheet.js` styles HTML that stays in the page.
  A filter works by keyboard: Tab reaches it and goes round in it, Enter is done with it, Alt and ↓ on a heading opens it. Making a column wider or narrower
  changes only that one, and the last takes the room that's left; text without room ends in "…" with a tooltip (`one-line` keeps it on one line).
- Number field: `no-buttons`, for where there's little room.
- Icon: `filled`, and a `star`.
- **`forgo-toast`**: toasts are an element now, so where they appear and how long they stay can be set in the page, and they theme like the rest.
  `ForgoToast.ok()`, `err()`, `show()` and `clear()` work as before, but give the message back at once, not a promise of a node. New: a
  heading, an action such as Undo, a close button, `loading` and `update()`, F8 and Escape. They show in front of an open modal.
- **`forgo-spinner`**, and `loading` on buttons and icon buttons: same width, same focus, and no second press.
- **`forgo-skeleton`**: lines, a circle or a box; around the real thing it's exactly as big, so nothing jumps. `animation`: `pulse`, `sweep` or `none`.
- **`forgo-avatar`**, **`forgo-avatar-group`**: a picture, else initials on a color of their own; a status dot; "+3", which
  opens the list of the others. With `href`, `commandfor` or `pressable` it's a link or a button and answers the pointer in its own color; the name shows as a
  tooltip.
- **`forgo-breadcrumbs`**: your own links; the middle ones move into a menu where there's no room, and with less still there's one link back.
- **`forgo-pagination`**: links or buttons, with "next" always in the same place.
- **`forgo-steps`**, **`forgo-step`**: what's done, what's now, what's to come, in a row or a column.
- **`forgo-empty`**: what to show where there's nothing yet; `variant` for a frame, `align="start"`, and `announce` for "Nothing found".
- **`forgo-calendar`**: always there: a day, several or a range, with marked days. The date pickers use the same engine (`shared/calendar-panel.js`).
- **`forgo-form-field`**: label, hint, mistake and count around any control, ours or the browser's. Mistakes show on leaving a field.
- **`forgo-card`**: header, picture (top, bottom or a side), words, footer; `linked` makes all of it its first link.
- **`forgo-nav`**, **`forgo-nav-group`**: your own links, groups that fold (or open below, in a row). `follow="page"` marks the page you're at,
  `follow="section"` the part you're reading.
- `aria-description` and `aria-invalid` on any control reach the element inside that has the focus. Every control can look invalid now.
  `setError()` and `clearError()` fire `error-change`.
- **`forgo-prose`** sets ordinary HTML in the theme's type; it stays in the page and only what's inside is touched. It knows what
  Markdown and CMSs give: wrappers, task lists, footnotes, alerts, `<details>`, embedded video; wide tables scroll. **`forgo-kbd`** names keys as
  the reader's keyboard does. Eight type steps (`shared/type.js`): `--forgo-type-title-size`, `-weight`, `-leading`, `-tracking`, `-case`.
- **`forgo-pin-input`**: a one-time code or a PIN, one box per character. Paste the code, or the whole message it came in, with any box
  active; autofill, security keys, `mask`, `group`, `auto-submit`. `shared/one-time-code.js` finds the code.
- **The docs wear any ready-made look** (the select in the top bar), so every example can be seen in it.
- Layout: sides slide open and shut; `--forgo-layout-shadow-scrolled` lifts a header while content is under it; `:state(main-scrolled)`.
- Tabs: `justify="center"`; `justify` and `span` work in columns too, where words now start at the left.
- **`forgo-command`**, a command palette: ⌘K / Ctrl+K by default, `shortcut` for another key or none; options, links, commands or a
  `source`. It is the docs' search. Options can have an `icon`, a `shortcut` that also works while it's closed, `keywords`, and a `list` of
  their own; first letters find them too; `recent` puts what was picked last on top; `source-mode="add"` keeps the page's options beside a server's.
  `shared/shortcut.js` reads and shows shortcuts. New icon: `search`.
- **Theme studio** (`docs/studio.html`): a look is a palette, type, shape, density and contrast, made by hand to suit each other; mix
  them, be surprised, or fine-tune, with advice that can fix itself. The address is the theme.
- **Twelve ready-made looks** in `theme/looks/*.css` (`npm run looks` writes them); all 41 palettes on `docs/palettes.html`.
- The switch's knob turns black on an accent too light to show a white one. The landing page opens with a film: the components
  playing by themselves while the looks go by.
- **A page per component** in the docs: `docs/component.html?name=select`, with live examples, four looks, keys and API.
- The manifest says what every CSS variable falls back to (`default`), read from the code.
- A select without a search box picks with Space, like a native one. Group headings follow `--forgo-listbox-bg`.
- **Cut-off text shows itself.** Text a component ends in "…" (buttons, badges, tabs, segmented options, select
  values and rows, pills, menus, trees, file names) has a tooltip with all of it, on hover or keyboard focus, only
  while it is cut off. `no-tooltip` turns it off. For your own elements: `cutTextTooltips(table)`.
- `--forgo-menu-max-width`; a menu is never wider than the window.
- Fixed: a combobox didn't show its `placeholder` until the attribute changed; markup in a `<forgo-code>`'s
  `<template>` lost its tags; hidden labels inside a `<forgo-scroll-area>` could widen the page; `forgo-creatable` was documented as splitting on commas by default (it doesn't as you type).
- Fixed: a popup stayed open when the thing clicked elsewhere stopped the click, so a menu could open on top of an
  open calendar. Toasts stack in the order they came.
- **Buttons that need no script:** `<forgo-button commandfor="cart" command="--toggle">`, the web's Invoker Commands API. From
  forgo-button, forgo-icon-button, forgo-menu-item or a plain `<button>`; `--show`, `--hide` and `--toggle` for every popup,
  drawer, modal and accordion item, `--toggle-left` / `-right` for a layout, `--dismiss` for an alert.
- `forgo-modal` has `open`, `hide()`, `toggle()` and `open` / `close` events; `close` carries the answer.
- **Tested in Firefox too**, with real input: `npm test -- --browser=firefox` (also `edge`, `safari`, `all`). Fixed there: drawers
  slide out instead of vanishing, long lists no longer jump when a row changes height, text half a pixel too long gets its
  tooltip, and a scroll area with controls in it isn't an extra Tab stop.
- Muted text is a touch stronger, so hints on a highlighted row reach 4.5:1 too.
- **Safari** passes the same tests with scripted input. Fixed there: a long value in a combobox gets its tooltip.
- **Attributes that were read once are live**, open or not: `placement`, `offset`, `popup-width`, popover's `trigger`,
  `hover-close-delay` and `label`, input's `type` and `prefix`, textarea's `show-count` and `autogrow`, select's
  `search`, combobox's `limit` and `sort`.
- `forgo-code-editor`: many cursors, VS Code's keys and mouse, folding; highlighting from an engine handed to it.
- **Popups share one engine.** The gap is set per instance (`offset`), component (`--forgo-select-popup-gap`) or
  theme (`--forgo-popup-gap`); fields and their lists touch by default and join into one shape
  (`--forgo-popup-joined-radius`, `-joined-distance`). `--forgo-popup-shadow` styles or removes every popup's shadow,
  which never falls on the field.
- Hover popovers and tooltips stay open while the pointer crosses the gap to them.
- **Tabs** `overflow="scroll"` or `"scroll-menu"`: the strip scrolls, and "⋯" lists only what's out of view, as you
  scroll. Scroll area and tabs share one engine (`shared/overflow-items.js`).
- Scroll-area buttons sit beside the row, level with it, and page item by item; they replace the scrollbar.
- Slider `decimals`. `<optgroup>` headings show in select lists, stick to the top, and stay in long ones.
- Found text looks the same everywhere (combobox, select search; `shared/match.js`), themed by `--forgo-match-*`.
- Tooltips invert the page's colors (`--forgo-tip-bg` / `-fg`), so they stand out anywhere; they stay inside the window.
- `forgo-accordion variant="outline | soft"`; tree guide lines; `width` on combobox and number-field.
- **Dates and times**: `forgo-date-picker` rebuilt, `forgo-time-picker` and `forgo-datetime-picker` added, `range` on each.
  Type anything ("oct 1", "+3d", "tomorrow 2pm", a pasted timestamp) and see what it becomes; ↑ / ↓ change the part under the
  caret. `format`, `granularity` (year to nanosecond), `presets`, `time-zone` (UTC by default, always shown), `disabledDate`,
  jump by month and year. Values stay ISO 8601. The field fits its longest text, or `width`.
- `time-zone` takes a place, or an offset (`+02:00`, `UTC+2`). Playgrounds show the current value in their markup, and apply as you type.
- Select family and combobox: `popup-width` (`content`, a length, or the field's), `--forgo-<tag>-popup-width`, `--forgo-popup-width`.
- **Enter picks as you type** in the select family and combobox. The row Enter would take is marked: `↵` picks and closes,
  `↵+` picks and stays open. `enter-picks="only | best | none"`: the last match left (default where only options are allowed),
  the strongest match, or arrows only (default for free text). `close-on="pick | done | never"`.
  With free text, the typed words get a row of their own, and Backspace right after a pick gives them back.
- Select family: typing on a closed field searches; select opens at its current choice, and re-picking it isn't a change;
  multiselect clears the search after a pick; Escape clears the search first; "Everything is selected". Tags stay open after a pick.
- Slider `tick-labels="all | ends"`; labels that would overlap are left out.

### Fixed
- A popup opened by your own button (`popover.show()` in a click handler) no longer closes again on that same click.
- Tabs, segmented options and pills end long text in "…" instead of chopping it.
- A `locale` that isn't a language tag is ignored instead of throwing.
- Select with `enableAsync()`: answering a search with `setOptions()` started another one.
- A slider, progress or meter never changes size as its value gets longer: it keeps room for the widest.
- Tabs: a wide selected tab could push the "⋯" button out; tabs stretched a grid or flex row instead of overflowing.
- Popups: a list stayed on screen after its field scrolled away, could cover its field, or came apart from it when it
  shrank; `offset="0"` was ignored; Escape closed every nested popup at once; `start` / `end` ignored right-to-left.
- Button and badge labels cut off the tails of g, p, y. Icons now take the color of the text around them.
- Disabled buttons still reacted to hover and press.
- Checkbox and radio: centred on their text, with a description too (`--forgo-checkbox-align: start` for the old way).
- A pinch-zoomed page inside `forgo-layout` could not be panned to its top and bottom.
- Matching text in a combobox lost its spaces; highlighting was off by one after an emoji.
- Toolbar and tabs lost their spacing to a page reset (`* { margin: 0; padding: 0 }`).
- `placeholder` is live on select, multiselect, tags and creatable; `size` works on copy-button; a tab's `value` can be set.
- The date field was too narrow for a date. Alerts have a maximum width and number of lines.

### Changed
- `forgo-file-drop label` is shown as a title. `--forgo-accordion-pad` is now `-heading-pad` and `-content-pad`.

## 0.3 (never released on its own: it is part of 0.4.0)

### New components
`forgo-layout`, `forgo-accordion` (+ `forgo-accordion-item`), `forgo-number-field`,
`forgo-badge`, `forgo-alert`, `forgo-progress`, `forgo-meter`, `forgo-copy-button`, `forgo-code`,
`forgo-code-editor`,
`forgo-context-menu`, `forgo-toolbar`, `forgo-tree` (+ `forgo-tree-item`), `forgo-scroll-area`,
`forgo-splitter`, `forgo-file-drop`, `forgo-color-picker`, `forgo-color-swatch`, `forgo-slider`.

### Theme — breaking renames (no aliases; pre-1.0)

**Custom properties**

| Before | After |
|---|---|
| `--forgo-dialog-*` | `--forgo-modal-*` |
| `--forgo-radio-*` | `--forgo-radio-group-*` |
| `--forgo-combo-*` (select family triggers) | `--forgo-select-*`, `--forgo-multiselect-*`, `--forgo-tags-*`, `--forgo-creatable-*` (each on its own) |
| `--forgo-combo-dropdown-*` | `--forgo-listbox-*` |
| `--forgo-button-font-size`, `--forgo-tab-font-size` | `--forgo-button-text`, `--forgo-tab-text` |
| `--forgo-button-font-weight`, `--forgo-tab-font-weight` | `--forgo-button-weight`, `--forgo-tab-weight` |
| `--forgo-switch-w` / `-h` defaults | derived from the control height (18px at md), still overridable |

**Attributes**

| Before | After |
|---|---|
| `data-size`, `data-variant`, `data-color` | `size`, `variant`, `color` (plain attributes, with reflecting properties) |
| `forgo-modal title="…"` | `heading="…"` (`title` is a global HTML attribute: a hover tooltip) |
| size rules in `theme/vocabulary.css` | built into every control (`vocabulary.css` keeps variant/color only) |

Attribute names are never HTML's or the page's (`data-*`): `npm run lint` checks it.

### Theme — additions
- **Sizes:** `size="sm" | (md) | "lg"` on every inline control, one height scale
  (`--forgo-control-h-sm/-/-lg`); `"xs"` for things inside controls (icons, badges) with
  `--forgo-control-h-xs` and `--forgo-glyph-xs/sm/md/lg`. Rows of analogous controls at one size
  line up (tested). `forgo-icon` defaults to the md glyph (16px, was 20px).
- **Tier-2 tokens:** `--forgo-hover-bg`, `--forgo-overlay-bg`, `--forgo-accent-hover`,
  `--forgo-accent-soft` / `-soft-border` (the one selected / pressed tint),
  `--forgo-{success,warn,danger,confidential}` with `-soft`, `-border`, `-hover`,
  `--forgo-radius-panel`; tier-1 `--forgo-shadow-sm/md`, `--forgo-transition-slow`,
  `--forgo-weight-medium/strong`. Radius is 4px for controls and panels.
- **Light theme** remaps status colors and shadows.
- **Colors:** one set everywhere `color` applies — neutral, accent, success, warn, danger,
  confidential (badge, alert, slider, tabs). `forgo-alert` accepts `color` (kind keeps the role).
- **Reduced motion** honoured by every component (one shared sheet).
- `scripts/lint-tokens.mjs` enforces: defined tier-1/2 names, fallbacks equal to the token's value,
  tier-2 only in components, `--forgo-<tag>-` prefixes, no stray color literals.

### Components — additions
- **`forgo-layout`:** an app shell. Header and footer rows; left, main and right columns, each with
  its own scroll area; sides that resize and collapse. It publishes its geometry as CSS variables.
- **`forgo-drawer`:** `within` confines it to the box it's in, or any element; `slide-from`,
  `size`, `modal="false"` for a drawer that leaves the page usable.
- **`forgo-combobox`:** suggestions on focus (`open-on`), `limit`, `sort`, and a sync or async
  `source` (stale requests aborted); matching ignores case and accents.
- **Long lists** (combobox, select, multiselect, tags) render only the rows in view, of any height.
  `renderOption`, `renderValue` and `displayValue` make rows and values your own.
- **`forgo-meter`, `forgo-progress`:** `levels` (`"value < 0.6: success; value >= 0.85: danger"`),
  `<forgo-level>` children, `color-scale` and `levelFor`.
- **`forgo-slider`, `forgo-progress`, `forgo-meter`:** `value-position`, `value-align` and
  `value-width` place the readout without the track resizing.
- **`forgo-code`:** `highlight` uses the library's own html, css and js tokenizers, loaded on first use.
- **`forgo-code-editor`:** many cursors, VS Code's keys and mouse, folding, sticky scroll. It draws;
  an `engine` handed to it keeps the text, highlights and runs the commands. Its own is plain text.
  `theme` shows one of the engine's VS Code themes exactly, in place of the page's colors.
- **`forgo-code`:** a `highlighter`'s `colors`, if it has them, are the block's.
- Modals are native `<dialog>`s. Lists, menus, popovers and tooltips open in the top layer from
  inside their component, so ARIA references to them resolve.

### Docs
- `custom-elements.json` is generated from the JSDoc headers and checked against the code; it
  drives the showcase's playgrounds and API tables.

### Behavior
- Shared modules: `states`, `dir`, `ids`, `slots`, `announce`, `list-keys`, `options`,
  `menu-panel`, `typeahead`, `key-owner`, `frame`, `scroll`, `range-keys`, `color`, `file-type`,
  `virtual-list`, `option-query`, `content`, `css-length`, `flat-tree`, `insets`, `resize-handle`,
  `scroll-lock`, `range-query`, `color-scale`, `readout`, `numeric`, `scale`, `series`, `format`,
  `pointer-drag`.
- `FormControl` base class; properties set before a component upgrades are kept.
- RTL: tabs, radios, segmented, slider, date grid, toolbar, tree, splitter, scroll area mirror.
- Typing jumps to an item in menus, tree and select-only listboxes.
- Hovering highlights on pointer movement (a menu opening under a resting pointer keeps the
  keyboard's highlight); lists scroll themselves, never the page.

### TODO
- **Typography scale.** A typography component / text scale (including an `xs` step that pairs
  with the control `xs` size) needs its own design pass — isolation and composability across
  shadow roots make it non-trivial. Tracked separately.
