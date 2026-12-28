# forgo-ui

Portable, zero-dependency Web Components. Native ES modules — **no bundler, no
framework, no build step, no npm requirement.** Every component is a custom
element you can drop onto a page and skin with CSS custom properties.

```
forgo-button  forgo-icon  forgo-icon-button  forgo-checkbox  forgo-segmented
forgo-tabs-line / -box / -folder (+ forgo-tab)  forgo-tooltip  forgo-popover
forgo-menu  forgo-modal (+ ForgoConfirm, ForgoPrompt)  forgo-toast  forgo-input  forgo-select
forgo-multiselect  forgo-tags  forgo-creatable  forgo-combobox  forgo-switch
forgo-radio-group  forgo-textarea  forgo-drawer
forgo-date-picker  forgo-time-picker  forgo-datetime-picker
forgo-accordion (+ forgo-accordion-item)  forgo-slider  forgo-number-field
forgo-pin-input  forgo-form-field  forgo-prose  forgo-kbd
forgo-card  forgo-nav (+ forgo-nav-group)  forgo-breadcrumbs  forgo-pagination
forgo-steps (+ forgo-step)  forgo-calendar  forgo-avatar (+ forgo-avatar-group)
forgo-spinner  forgo-skeleton  forgo-empty  forgo-table (+ forgo-column)
forgo-badge  forgo-alert  forgo-progress  forgo-meter  forgo-code  forgo-code-editor
forgo-copy-button
forgo-toolbar  forgo-tree (+ forgo-tree-item)  forgo-context-menu
forgo-layout  forgo-scroll-area  forgo-splitter  forgo-file-drop
forgo-color-picker  forgo-color-swatch  forgo-command
```

## Preview the demo locally

The interactive demo lives in `docs/` and is plain static files — **no build
step.** Serve the repo root with any static server and open the pages:

```bash
npm run dev          # node scripts/serve.mjs — zero-dep, Cache-Control: no-store
# or, without npm:
node scripts/serve.mjs 8000
```

Any static server works, but one that sends no cache headers (e.g.
`python3 -m http.server`) lets browsers reuse stale modules after you edit
`src/`, so hard-refresh (⌘⇧R) if a change doesn't show up.

Then open **http://localhost:8000/** (the root `index.html` redirects to `docs/`), or go
directly to:

- **http://localhost:8000/docs/** — overview / landing page
- **http://localhost:8000/docs/component.html?name=theme** — a page for every component
  (every component, with copyable markup and a dark/light toggle)
- **http://localhost:8000/docs/forms-test.html** — form participation
  (`ElementInternals`): submit and watch the `FormData`
- **http://localhost:8000/docs/standalone.html** — portability proof: every
  component rendered with **no stylesheet loaded**, against its built-in fallbacks

Serve from the repo root so the docs' `../src` and `../theme` paths resolve. The
same files work unchanged from any host or the CDN.

## Tests

A zero-dependency harness lives in `test/` — no Playwright, no npm installs; just
Node ≥ 22 and a local Chrome.

```bash
npm test                      # headless Chrome, trusted input via DevTools Protocol
npm test -- --driver=synthetic  # headless, in-page synthetic events
npm test -- --grep="forgo-button › disabled"
npm run test:headed           # the visual runner in a real window, trusted input
npm run check                 # token lint + tenet checks + tests
```

Or open **http://localhost:8000/test/** under `npm run dev` for the **visual
runner**: watch a cursor drive each component through its states, with a live
step log. Pause, single-step, change speed, and click any step (or scrub) to
rewind the test to that point.

Specs are `test/specs/<component>.spec.js`. Shared contracts (disabled, form
control, accessibility) live in `test/harness/conformance.js`, so every
component is held to the same bar. `test.fixme` records a known bug. It must
keep failing, and it turns the run red once the bug is fixed, so the fix gets
locked in.

## Layout

```
src/
  index.js              barrel: registers every element, re-exports the JS APIs
  components/<name>/     one folder per component (raw ES modules)
  shared/                positioning, controllers, focus-trap, escape (pulled in only when needed)
theme/
  tokens.css             the theme: colors at rest, shape, type, spacing
  default-theme.css      @imports tokens.css (load this)
docs/                    landing page + component gallery + forms-test.html
test/                    zero-dep harness (runner, drivers, a11y model, conformance) + specs
scripts/                 lint-tokens.mjs, check-tenets.mjs (tenet guardrails, ratcheted)
```

Every component is Shadow-DOM encapsulated; form controls (input, select,
multiselect, tags, creatable, checkbox) are form-associated via
`ElementInternals`, so they participate in `<form>` submission and native
validation with no hidden inputs. There is no global component stylesheet.

## Use it

**Raw `<script type="module">` — no tooling:**

```html
<link rel="stylesheet" href="theme/default-theme.css">
<script type="module" src="src/index.js"></script>

<forgo-button variant="solid" intent="accent">Save</forgo-button>
```

**Single component only** (per-component imports are free — this never loads the
positioning engine):

```html
<script type="module">
  import "./src/components/button/button.js";
</script>
```

With a table that edits or filters, `src/fields.js` introduces this library's own fields to it; without
that line it uses the browser's. `src/index.js` includes it. No component ever loads another.

**Via CDN, zero npm** (jsDelivr serves any tagged GitHub path):

```html
<link rel="stylesheet"
  href="https://cdn.jsdelivr.net/gh/forgo/forgo-ui@v0.4.0-rc.2/theme/default-theme.css">
<script type="module"
  src="https://cdn.jsdelivr.net/gh/forgo/forgo-ui@v0.4.0-rc.2/src/index.js"></script>
```

**From JS** (the barrel also re-exports the non-element APIs):

```js
import { ForgoToast, ForgoConfirm, renderIcon } from "./src/index.js";
ForgoToast.show("Saved");
```

**Vendoring** (no submodule, no npm) — copy a tagged `src/` + `theme/` into your
project and commit it. See `scripts/sync-forgo-ui.sh` in consumers for a
reproducible, stamped vendor step.

## Theming

Write the colors you see at rest, light first and dark second. Everything else is
worked out from them, on whatever element you set them:

```css
:root {
  --forgo-accent: light-dark(#c2410c, #ff7a45);
  --forgo-surface: light-dark(#f6ece3, #201916);
  --forgo-radius-control: 10px;
  --forgo-density: 1.1;
}
```

- **A theme** is a short list: surfaces, border, text, five intents, and shape
  (`theme/tokens.css` is the default one — copy it). Hover, press, tints, focus
  rings and the text on a color follow, and that text always contrasts at 4.5:1.
- **Set any of those exactly** when you want to: `--forgo-accent-hover`, `-active`,
  `-soft`, `-border`, `-fg`, `-text`; `--forgo-focus-color`, `-width`, `-offset`; `--forgo-shadow-lg`.
  For one variant only: `:state(ghost):state(accent) { --forgo-accent-hover: … }`.
- **One component at a time**: `--forgo-button-bg`, `--forgo-tree-bg-selected`,
  `--forgo-select-h`… (`theme/tokens.json` lists every one).

Without a stylesheet, components use the same values and follow the page's
`color-scheme`. With the theme loaded, `data-theme="light"` or `"dark"` switches
any subtree.

**Look.** `variant` is how strong (`solid`, `soft`, `outline`, `ghost`), `intent` is
what it means (`neutral`, `accent`, `success`, `warn`, `danger`), `color` is any CSS
color. Nothing written means neutral.

```html
<forgo-button variant="solid" intent="accent">Save</forgo-button>
<forgo-button variant="ghost" intent="danger">Delete</forgo-button>
<forgo-badge color="teal">Research</forgo-badge>
```

An app's own intent is a line of CSS: `[intent="confidential"] { --forgo-intent: #7c3aed; }`

**Sizes.** Every inline control takes `size="sm"`, md (default) or `"lg"`
from one height scale, so rows of controls line up without CSS; `"xs"` is for
things inside controls (icons, badges). A container (toolbar, button, tabs)
passes its size to unsized children.

## Status

Buildless and dependency-free by design. Every component is Shadow-DOM
encapsulated and self-styled; floating panels (menu, popover, tooltip, combo
dropdowns) share a small controller layer (`shared/floating-controller`,
`dismiss-controller`, `menu-panel`, `roving-focus`, `list-keys`…) over the
positioning engine. Form controls are form-associated via `ElementInternals`
(`FormControl` in `base.js`). Every component is tested for accessibility,
keyboard (including RTL), disabled and form contracts, lifecycle cleanup,
upgrade order, theme islands, sizing and content edge cases — see
`CHANGELOG.md` for what's new.

MIT licensed.
