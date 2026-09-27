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
   `src/`.
3. **Standalone components.** A component may import `src/components/base.js`
   and `src/shared/*`, never another component's element module. (Tolerated
   today: the icon `registry.js`, and the select family sharing `listbox.js` /
   `combo-helpers.js`, the menu family sharing `menu-item.js`, and the color family sharing
   `color-panel.js` / `color-host.js`.) Importing one component file must not pull the barrel.
4. **Shadow DOM everywhere.** Every custom element uses `createShadow()` (or
   `attachShadow`); body-appended floating panels use `panelHost()`. No global
   component stylesheet.
5. **Theme through custom properties.** Every visual value is
   `var(--forgo-<component>-<role>, var(--forgo-<tier2>, <literal>))`. It must
   render correctly with **no stylesheet loaded** (`docs/standalone.html`).
   Tier 1 = primitives (`--forgo-color-*`, `--forgo-space-*` …), tier 2 =
   semantic aliases (`--forgo-surface-*`, `--forgo-border` …), tier 3 =
   component variables. Run `npm run tokens` after touching any `var()`.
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

**Form control** (`static formAssociated = true`):
- `setFormValue` on every value change; `setValidity` for `required` and
  constraint errors, anchored to the inner focusable.
- `formResetCallback`, `formStateRestoreCallback`, `formDisabledCallback`.
- `<label for="id">` and `aria-label` on the host yield the accessible name of
  the inner control.

**Accessibility:**
- Correct role + states per the WAI-ARIA APG pattern; keyboard fully operable.
- Every interactive part has an accessible name.
- Never rebuild `innerHTML` on state changes — update in place so focus survives.
- Focus rings via `:focus-visible` (not `:focus`/`:focus-within`).
- Floating panels: trigger exposes `aria-expanded`/`aria-haspopup` on its *real
  control* (`controlOf()` in `shared/trigger.js`); Esc closes and returns focus.
- **Focus is never lost.** Panels live at the end of `<body>`, so:
  - `FloatingController.close()` returns focus to the anchor when it was inside
    the panel — close popups through it (or through the owner) on Tab, don't
    `preventDefault` the Tab: the browser then continues from the anchor, so
    Tab / Shift+Tab reach the component's real neighbours.
  - Popups close when focus leaves them.
  - Removing the focused node (a pill's ×, a closing panel) must move focus to
    a sensible neighbour first.
  - An outside click closes without stealing focus back.
  - The harness enforces this: any key press that drops focus to `<body>`
    fails; apply `focusFlowContract` to every component with a popup.
- Focusable forgo hosts override `focus()` to delegate to their inner control.

## Layout

```
src/components/base.js     css``, html``, esc, tokens sheet, ForgoBase, panelHost
src/components/<name>/     one folder per component
src/shared/                positioning, floating-/dismiss-controller, roving-focus, focus-trap, escape
theme/                     tokens.css (tier 1+2), vocabulary.css, default-theme.css, tokens.json (generated)
docs/                      landing, components_showcase, forms-test, standalone
test/harness/              zero-dep test harness (runner, drivers, expect, a11y, conformance)
test/specs/<name>.spec.js  one spec per component
scripts/                   lint-tokens.mjs, check-tenets.mjs
```

**Shared utilities first.** Logic another component could use (numeric
quantize/snap/clamp, scales, series/ticks, pointer drag, value formatting,
color, clipboard, menu panels (`shared/menu-panel.js`), option parsing, list keys…) lives in a small single-purpose
`src/shared/<name>.js` with a pure-function spec `test/specs/shared-<name>.spec.js`
(`check-tenets` enforces the spec). Reuse or extend a shared module before writing
component-local math/drag/format code; never copy one — retrofit instead.

Reuse the shared layer before writing new logic: `FloatingController` for any
anchored panel (`topLayer: true` to keep the panel inside the component's shadow
root, next to its control), `DismissController` for outside-click/Esc,
`RovingFocus` for arrow-key lists, `radio-keys` for radio groups, and for modal
surfaces the native `<dialog>` + `showModal()` with `wrapTab()` from
`shared/tabbables.js` (see drawer / modal). `trapFocus` is legacy (kept only as
a public export).

## Commands

- `npm run dev` — `scripts/serve.mjs` (no-store); http://localhost:8000/ (docs), `/test/` (visual test runner)
- `npm run tokens` — regenerate `theme/tokens.json`
- `npm run lint` — token contract check
- `npm test` — headless Chrome, trusted (CDP) input; `-- --driver=synthetic` for synthetic;
  `-- --grep=<text>`; `-- --runner` runs through the visual runner UI (self-test)
- `npm run test:headed` — visual runner in a real Chrome window with trusted input
- `npm run check` — lint + tenets + tests; must pass before committing

`scripts/check-tenets.mjs` ratchets against `scripts/tenets-baseline.json` (known
debt). Never raise a baseline count to make a check pass — fix the code. When a
fix lowers a count, tighten with `node scripts/check-tenets.mjs --update-baseline`.

## Definition of done (any component change)

- [ ] `test/specs/<name>.spec.js` (imported in `test/specs/index.js`) covers states,
      permutations (`each(matrix(…))`), and the contracts above via
      `test/harness/conformance.js`; passes under both drivers. Known bugs are
      `test.fixme` (never delete a failing test to go green).
- [ ] `npm run check` passes
- [ ] Showcase entry (`docs/components_showcase.html`) and `docs/standalone.html` updated
- [ ] Registered in `src/index.js`; README component list updated
