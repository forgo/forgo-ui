# forgo-ui

A portable component library in native ES modules — no bundler, no framework, no
build step. Every component is Shadow-DOM encapsulated, form controls participate
in real `<form>`s via ElementInternals, and the whole surface themes through CSS
custom properties.

## Tenets (hard rules — `npm run check` enforces what it can)

1. **Zero dependencies.** No `dependencies`/`devDependencies`, ever — tooling and
   tests included. Scripts use only Node built-ins; the browser side uses only
   platform APIs.
2. **Buildless.** Files in `src/` are what ships. Imports are relative paths with
   a `.js` extension — never bare specifiers. No transpile, no generated code in
   `src/`. Data alone may be written by a script (`shared/phone-plans.js`, `phone-rules.js`, `icons/`): the script is in `scripts/`, runs by hand and
   rarely, the file says where the data is from, its license is beside it, and nothing is ever fetched at runtime.
3. **Standalone components.** A component may import `src/components/base.js`, its own folder and `src/shared/*`, never a file of another
   component that defines an element, not even later with `import()`: import one and you get only that one, copy its folder with the
   shared files and it works, and any part can be swapped for your own. Components that need each other meet through a **contract** in
   `src/shared` (a form field: `fields.js`; a button's command: `commands.js`). Only **starting points** (`src/index.js`, `src/fields.js`)
   name several components, and nothing in `components/` or `shared/` imports one. (Helpers that define no element may be shared: the icon
   `registry.js` / `draw.js`, `form-control.js`, `listbox.js` / `combo-helpers.js` / `pills.js`, `menu-item.js`, `links.js`, `color-panel.js` / `color-host.js`.)
4. **Shadow DOM everywhere.** Every custom element uses `createShadow()` (or
   `attachShadow`); body-appended floating panels use `panelHost()`. No global
   component stylesheet. Two exceptions: `forgo-prose` and `forgo-table` style your own HTML, which shadow DOM can't
   reach, with a sheet they adopt into the page or shadow root they're in (`shared/page-sheet.js`), held to their own content: prose by
   `@scope`, the table by selectors that go from it by single steps to its own cells.
5. **Theme through custom properties.** Every visual value is
   `var(--forgo-<tag>-<role>, var(--forgo-<tier2>, <literal>))`. It must
   render correctly with **no stylesheet loaded** (`docs/standalone.html`).
   A theme (`theme/tokens.css`) writes what's seen **at rest** — `--forgo-bg`,
   `-surface(-raised|-sunken)`, `-border`, `-fg(-2|-muted)`, `-accent`, `-success`,
   `-warn`, `-danger`, each `light-dark(light, dark)` — plus shape, type and
   spacing. A **state or tint** of something (hover, press, soft, border, ring,
   text on a color, shadow, syntax colors) is **derived**: use the helpers in
   `src/shared/look.js` (`${hover('accent')}`, `${ring}`…), never the formula or
   the variable. That one rule decides whether something needs a variable.
   Between general and component sits the **kind** (`src/shared/kinds.js`): `var(--forgo-input-bg, ${field.bg})`
   for field, panel, popup, row, mark, track and button. Never fall back from a component's name straight to a
   surface or border; never draw a button, icon button or field inside another component by hand
   (`buttonStyles()`, `iconButtonStyles()`, `fieldStyles()`). A look sets variables only, never selectors,
   and `looks.spec.js` holds every shipped one to: readable, visible focus, popups that stand out, level rows.
   Component variables are `--forgo-<tag>[-<part>]-<property>[-<state>]`; one word,
   one meaning (`-fg` text color, `-font-size` size). `npm run lint`
   (`scripts/lint-tokens.mjs`) enforces: names exist in `theme/tokens.css`; literal
   fallbacks equal the token's value; derived names only in look.js and never in
   tokens.css; no stray color literals (mark deliberate ones — gradients, masks —
   with `lint-ok:`). Run `npm run tokens` after touching any `var()`.
   **Focus** (`look.js`): one line, never two, never the browser's own. `focusRing()` around a thing, `focusInside()` in rows and
   whatever a scrolling box would cut, `focusLine` for a divider; fields light their border (`field.ring`). No component
   variables for it: `--forgo-focus-color | -width | -offset` work on any element. `focus.spec.js` tabs through everything: add yours.
   **Look:** `variant` is how strong (`solid soft outline ghost`), `intent` what it
   means (`neutral accent success warn danger`, or an app's own word with
   `--forgo-intent`), `color` any CSS color; nothing written means neutral (a
   selected or filled part — checkbox, slider — is accent). Adopt
   `intentStyles()` / `variantStyles()` in **one module-level sheet** and call
   `syncLook()` on connect and on changes: it exposes the effective variant and
   intent as states, so a theme can write `:state(ghost):state(accent)`. Text on
   any color must reach 4.5:1 in every state (`shared-look.spec.js`). Hover and
   press formulas live inside `:hover` / `:active` only — never as always-on variables.
   **Shape** (`src/shared/shape.js`): gaps and padding are `${space(6)}`, never bare px (hairlines and glyphs
   may be); `--forgo-radius-control` only on one-line things, `${radiusBox}` on anything taller, `within()` /
   `panelPad()` for what sits in a rounded panel; labels get `${trim()}` (with `overflow: clip` if they end in
   "…") and fields `fieldLine()`, so letters are centered in any font. No text under 12px at any
   `--forgo-text-scale`. `legibility.spec.js` runs every component at the extremes: add yours to its list.
   **Sizes:** every inline control honours `size="sm" | (md) | "lg"` via
   base.js `sizeStyles` (read `--_size-h/-pad/-text/-glyph` *behind* your tier-3
   name). **A size word means one text size** in every component and in the page
   (`--forgo-text-sm/-md/-lg`); what's secondary (hints, errors) reads
   `--_size-note`, the step below, never a fixed font size. Sizes are whole pixels,
   control heights even, at any density or text scale; a browser's own font size only
   ever makes text larger (`max(0.875rem, 14px)`); line heights are ratios. `"xs"` is only for things inside controls (icons, badges). Rows of
   analogous controls at one size must line up (`test/specs/sizes.spec.js`).
6. **Safe markup.** Never interpolate caller-supplied strings into `innerHTML`
   without `esc()` (`src/shared/escape.js`). Prefer `textContent`.

## Contracts every component is tested against

**Disabled** (any interactive component):
- `:host([disabled])` shows `cursor: var(--forgo-disabled-cursor, not-allowed)`
  and `opacity: var(--forgo-disabled-opacity, .5)`. Put `pointer-events: none` on
  *inner* parts, never the host (it suppresses the cursor).
- Clicks and keys are blocked (capture-phase), inner focusables are removed
  from tab order, `aria-disabled="true"` is exposed.
- Form controls implement `formDisabledCallback` (so `<fieldset disabled>`
  works) and submit nothing while disabled.

**Form control** (`extends FormControl` from form-control.js — internals, `form`,
`name`, `validity`, `checkValidity()`… come with it):
- `setFormValue` on every value change; `setValidity` for `required` and
  constraint errors, anchored to the inner focusable (`_applyValidity`).
- `formResetCallback`, `formStateRestoreCallback`, `formDisabledCallback`.
- `<label for="id">` and `aria-label` on the host yield the accessible name of
  the inner control (`syncLabel` / `labelText`); so do `aria-description` and `aria-invalid` (`shared/describe.js`,
  which `syncLabel` calls: a control that doesn't use it calls `fromHost`). Show your own mistakes with `showInvalid()`.
- Properties set before upgrade or before the first connect win over
  attributes: ForgoBase replays pre-upgrade properties; setters park early
  values with `_early()` and the first build calls `_replayEarly()`.
- `<option>` children stay live (`shared/options.js` `observeOptions`).

**Accessibility:**
- Correct role + states per the WAI-ARIA APG pattern; keyboard fully operable.
- Every interactive part has an accessible name.
- Never rebuild `innerHTML` on state changes — update in place so focus survives.
- Focus via `:focus-visible` (not `:focus`/`:focus-within`), with the helpers under Focus.
- Floating panels: trigger exposes `aria-expanded`/`aria-haspopup` on its *real
  control* (`controlOf()` in `shared/trigger.js`); Esc closes and returns focus.
- **Focus is never lost.** Panels live at the end of `<body>`, so:
  - `FloatingController.close()` returns focus to the anchor when it was inside
    the panel — close popups through it (or through the owner) on Tab, don't
    `preventDefault` the Tab: the browser then continues from the anchor, so
    Tab / Shift+Tab reach the component's real neighbours.
  - Popups close when focus leaves them.
  - Removing the focused node (a pill's ×, a closing panel, a removed tab or
    tree item) must move focus to a sensible neighbour.
  - Disabling a control while its popup is open closes the popup; focus is
    never stranded inside it.
  - An outside click closes without stealing focus back.
  - The harness enforces this: any key press that drops focus to `<body>`
    fails; apply `focusFlowContract` to every component with a popup.
- Focusable forgo hosts override `focus()` to delegate to their inner control.
- Arrow keys that map to a direction mirror in RTL (`shared/dir.js` `isRtl`,
  `shared/list-keys.js` `rtl`); motion honours `prefers-reduced-motion`
  (base.js `motionStyles`, adopted by every shadow root).

**Lifecycle:** removing a component (idle or open) leaves nothing behind — no
body nodes, document/window listeners, scroll lock or `inert` — and a removed
component works again when re-inserted or moved (`lifecycleContract`).

## Layout

```
src/components/form-control.js  FormControl: internals, validity, `error` (shared/field-error.js)
src/components/base.js     css``, esc, ForgoBase, baseSheets (tokens, sizes,
                           disabled, .sr utility, reduced motion), syncLabel/labelText, panelHost
src/components/<name>/     one folder per component
src/icons/                 Lucide's icons, a file each (written by scripts/build-icons.mjs), and by hand auto.js and find.js
src/shared/                behaviour shared across components — each with a spec:
                           positioning, floating-/dismiss-controller, trigger, tabbables,
                           roving-focus, list-keys, radio-keys, key-owner, range-keys,
                           typeahead, menu-panel, options, states, dir, ids, slots,
                           announce, clipboard, scroll, frame, pointer-drag, resize-handle,
                           insets, flat-tree, option-query, virtual-list, scroll-lock,
                           css-length, content, range-query, color-scale, readout, numeric,
                           scale, series, format, color, look, match, popup, hover-intent,
                           overflow-items, cut-text, tip, shape, kinds, type, one-time-code, commands, shortcut, file-type, text, escape, count (as shown and as said), corner (how round something is drawn),
                           link (an <a> inside a component, as its host's href says), describe (aria-description / aria-invalid from the host), page-sheet (styles for HTML that stays in the page), cell-values (what a table's column holds), offsets (where rows of a very long list start), delimited (CSV and what spreadsheets copy), reading (the section being read),
                           fields (the contract between what needs a value and the form fields that give one),
                           calendar-panel (the calendar of forgo-calendar and the date pickers), spinner (+ `loading` on a button), page-window, initials
theme/                     tokens.css (the theme), default-theme.css, tokens.json and looks/*.css (generated),
                           fonts/ (open-license files with their licenses; list and @font-face rules: docs/fonts.js, download: scripts/get-fonts.mjs)
docs/                      (the top bar's look switch dresses every page in theme/looks/*: check new pages in a few)
                           landing, studio and palettes (themes; the parts are palettes.js and characters.js, mixed by theme-make.js; tune.js says which variables may be changed by hand, measure.js how well things read: looks.spec uses it too), forms-test, standalone; component.html?name=<x> shows
                           pages/<x>.html (list: nav.js; hooks: component.js) and runs the code it displays
test/harness/              zero-dep test harness (runner, drivers, expect, a11y, conformance)
test/specs/<name>.spec.js  one spec per component
scripts/                   lint-tokens.mjs, check-tenets.mjs, check-size.mjs, build-manifest.mjs, build-looks.mjs, build-icons.mjs
custom-elements.json       the API (generated from the JSDoc headers; drives the docs)
```

**The API is the JSDoc header.** Every element class carries a header in the
standard web-component tags — `@tag`, `@summary`, `@attr {type} [name=default] - …`
(unions like `{'sm'|'md'|'lg'}` become the playground's segmented/select controls;
say "read once" for attributes only read at connect), `@prop`, `@method`,
`@event`, `@slot`, `@csspart`, `@cssstate`. `npm run manifest` builds
`custom-elements.json` from them; `npm run lint` fails when it's stale or when
the header disagrees with the code (every `<slot>`, `part=`, observed attribute
and dispatched event must be documented, and vice versa). CSS variables are
derived from the code, not documented by hand. Optional slots use
`trackSlots()` (`shared/slots.js`) so empty wrappers take no space.

**Attribute names are ours — never HTML's** (`scripts/attribute-rules.mjs`,
enforced by `npm run lint`): presentation switches are plain attributes with
reflecting properties on ForgoBase — `size` (xs/sm/md/lg), `variant`, `intent`,
`color` — never `data-*` (the page author's namespace). No HTML global attribute name
(`title`, `hidden`, `popover`…) unless forwarded with its native meaning and
documented `- Native: …`. A component that wraps or stands in for a native
control declares `@wraps input|textarea|button|select`; each documented
attribute that also exists there says `Native: …` (forwarded, same meaning) or
`(not the native x)` (ours, e.g. `size` is the control scale, not a character
count). Theme selectors that set anything but `--forgo-*` variables are
tag-qualified (`forgo-button[variant="solid"]`).

**Called, not placed.** Some things are called from code rather than put in the page: `ForgoToast.show()`, `ForgoConfirm.show()`,
`ForgoPrompt.show()`. Each has an element underneath (`<forgo-toast>`, `<forgo-modal>`), so it has attributes, a playground, theming and
types like everything else; the static call finds or makes that element. Whatever shows over the page goes inside the open modal, if there
is one: everything outside it is inert.

**Shared utilities first.** Logic another component could use (numeric
quantize/snap/clamp, scales, series/ticks, pointer drag, value formatting,
color, clipboard, menu panels (`shared/menu-panel.js`), option parsing, list keys…) lives in a small single-purpose
`src/shared/<name>.js` with a pure-function spec `test/specs/shared-<name>.spec.js`
(`check-tenets` enforces the spec). Reuse or extend a shared module before writing
component-local math/drag/format code; never copy one — retrofit instead.

Reuse the shared layer before writing new logic: `FloatingController` for any
anchored panel (`host: this`, `topLayer: true`, and `gap: 'var(--forgo-<tag>-popup-gap,
var(--forgo-popup-gap, 0px))'`; it owns gap, joined corners, shadow, fitting and
the open / close events) with `popupApi` from `shared/popup.js` (`open`, `show()`,
`hide()`, `toggle()`; add the tag to `shared-popup.spec.js`), `hoverIntent` for
hover popups, `acceptCommands` (`shared/commands.js`; popupApi does it for popups) so any button's `commandfor` /
`command="--word"` works on it without script (document `@command`), `OverflowItems` for rows that scroll or overflow into a menu,
`matchContent` to highlight found text, `cutTextTooltips(this)` in the
constructor of anything that ends its text in "…" (document `no-tooltip`; `text-overflow`
needs a block, not a flex box), `DismissController` for outside-click/Esc,
`RovingFocus` / `nextIndex` for arrow-key lists, `radio-keys` for radio groups,
`rangeKey` for slider-like keys, `OptionQuery` / `filterOptions` for suggestion
lists (local matching, or a sync / async `source` with aborts), `VirtualList`
for any long list, `Typeahead` for type-to-jump, `MenuPanel` for
action menus, `readOptions` / `observeOptions` for `<option>` children,
`setState` for `:state()`, `announce` for live regions, `resizeHandle` for any
draggable pane edge (splitter divider, layout sides), and for modal
surfaces the native `<dialog>` + `showModal()` with `wrapTab()` from
`shared/tabbables.js` (see drawer / modal).

**Physical vs floating.** `forgo-layout` owns physical space (regions that take
room, exact scroll areas; it fills the window by default). Overlays float
(`forgo-drawer`, popups) and never know who owns the space they sit in: a
drawer's `within` measures the box it's rendered in (or an element id) via
`shared/insets` `regionOf` / `visibleRect`, and exposes generic knobs
(`--forgo-drawer-inset-*`, `-size`, `-z`). The layout *publishes* facts
(`--forgo-layout-body-*`, `-left-size`… — the `PUBLISHED` list in
`scripts/lint-tokens.mjs`); the *app's* CSS wires facts to knobs. Components
never read another component's variables or import it — keep it that way for
any future cross-component geometry.

## Commands

- `npm run dev` — `scripts/serve.mjs` (no-store); http://localhost:8000/ (docs), `/test/` (visual test runner)
- `npm run tokens` — regenerate `theme/tokens.json`
- `npm run lint` — token contract, manifest freshness + docs/code agreement, tenets
- `npm run looks` — regenerate `theme/looks/` after touching `docs/palettes.js` or `docs/theme-make.js`
- `npm run manifest` — regenerate `custom-elements.json` after touching a header
- `npm test` — headless Chrome, trusted (CDP) input; `-- --driver=synthetic` for synthetic;
  `-- --grep=<text>`; `-- --runner` runs through the visual runner UI (self-test)
- `npm test -- --browser=firefox` — the same with real input in hidden Firefox; must pass too. `--browser=safari` opens a
  Safari window on the desktop of whoever is at the Mac: ask them first. It uses scripted input, and never real Command keys
  (test/browsers.mjs)
- `npm run test:headed` — visual runner in a real Chrome window with trusted input
- `npm run size` — what importing each component costs a page; `npm run lint` holds them to `scripts/size-baseline.json`
- `npm run check` — lint + tenets + tests; must pass before committing

`scripts/check-tenets.mjs` ratchets against `scripts/tenets-baseline.json` (known
debt). Never raise a baseline count to make a check pass — fix the code. When a
fix lowers a count, tighten with `node scripts/check-tenets.mjs --update-baseline`.

## Definition of done (any component change)

- [ ] `test/specs/<name>.spec.js` (imported in `test/specs/index.js`) covers states,
      permutations (`each(matrix(…))`), and the contracts above via
      `test/harness/conformance.js` — `a11yContract`, `disabledContract` (with
      `open` for popups), `formControlContract` (with `restore`), `fieldContract` for a field others may use (`shared-fields.spec.js`),
      `upgradeContract`, `lifecycleContract`, `focusFlowContract` for popups —
      plus RTL, mutation (children added/removed after connect) and content
      (long / empty) cases where they apply; add it to `legibility.spec.js` and `theme.spec.js`
      (islands) and, if inline, `sizes.spec.js`. Passes under both drivers.
      Known bugs are `test.fixme` (never delete a failing test to go green).
- [ ] `npm run check` passes
- [ ] JSDoc header complete (`npm run manifest`); `docs/standalone.html` updated
- [ ] Its page, `docs/pages/<name>.html` (listed in `docs/nav.js`; format in `docs/component.js`):
      the opening demo is a small, real use where the component is the point, with **nothing but defaults**:
      its CSS puts things in place and restyles nothing of ours, words use `--forgo-text-*`, and fields are
      labelled by `forgo-form-field` (`docs.spec.js` checks). Customizing goes in Theming or a later example;
      what it's for in one or two plain sentences, a real opening demo, playground, examples whose
      code runs, theming, keys. Parts that only work together share a page; anything else has its own
- [ ] Registered in `src/index.js`; README component list updated
