# forgo-ui

Portable, zero-dependency Web Components. Native ES modules — **no bundler, no
framework, no build step, no npm requirement.** Every component is a custom
element you can drop onto a page and skin with CSS custom properties.

```
forgo-button  forgo-icon  forgo-icon-button  forgo-checkbox  forgo-segmented
forgo-tabs-line / -box / -folder (+ forgo-tab)  forgo-tooltip  forgo-popover
forgo-menu  forgo-modal/confirm/prompt  forgo-toast  forgo-input  forgo-select
forgo-multiselect  forgo-tags  forgo-creatable  forgo-combobox  forgo-switch
forgo-radio-group  forgo-textarea  forgo-date-picker  forgo-drawer
forgo-accordion (+ forgo-accordion-item)  forgo-slider  forgo-number-field
forgo-badge  forgo-alert  forgo-progress  forgo-meter  forgo-code  forgo-copy-button
forgo-toolbar  forgo-tree (+ forgo-tree-item)  forgo-context-menu
forgo-layout  forgo-scroll-area  forgo-splitter  forgo-file-drop
forgo-color-picker  forgo-color-swatch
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
- **http://localhost:8000/docs/components_showcase.html** — the component gallery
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
  tokens.css             tier-1 primitives + tier-2 semantic aliases + light remap
  vocabulary.css         data-variant / data-color mappings (sizes are built in)
  default-theme.css      @imports tokens + vocabulary (the batteries-included theme)
  forgo-theme.css        back-compat alias for default-theme.css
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

<forgo-button data-variant="primary">Save</forgo-button>
```

**Single component only** (per-component imports are free — this never loads the
positioning engine):

```html
<script type="module">
  import "./src/components/button/button.js";
</script>
```

**Via CDN, zero npm** (jsDelivr serves any tagged GitHub path):

```html
<link rel="stylesheet"
  href="https://cdn.jsdelivr.net/gh/forgo/forgo-ui@v0.2.0/theme/default-theme.css">
<script type="module"
  src="https://cdn.jsdelivr.net/gh/forgo/forgo-ui@v0.2.0/src/index.js"></script>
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

Components read their surface through
`var(--forgo-<tag>-<role>, var(--forgo-<semantic>, <fallback>))`, so they render
a modern dark baseline with **no stylesheet at all**. Three tiers:

- **Tier 1** — primitives in `theme/tokens.css`: the palette, text / space
  scales, control heights, glyph sizes, radii, shadows, motion.
- **Tier 2** — semantic aliases every component shares: `--forgo-surface`,
  `--forgo-text`, `--forgo-border`, `--forgo-hover-bg`, `--forgo-accent`,
  `--forgo-accent-soft` (selected / pressed), `--forgo-danger-soft`, `--forgo-ring`…
  Change these to retheme everything coherently.
- **Tier 3** — one component at a time: `--forgo-button-bg`, `--forgo-tree-bg-selected`,
  `--forgo-select-h`… (`theme/tokens.json` lists every one).

Load `theme/default-theme.css` for the token layer plus the `data-variant` /
`data-color` vocabulary and to make `[data-theme="light"]` live — on `<html>` or
any subtree (a light island inside a dark page works). Override any token on
`:root` or any element.

**Sizes.** Every inline control takes `data-size="sm"`, md (default) or `"lg"`
from one height scale, so rows of controls line up without CSS; `"xs"` is for
things inside controls (icons, badges). A container (toolbar, button, tabs)
passes its size to unsized children.

**Colors.** Components with a color take `data-color` from one set: neutral,
accent, success, warn, danger, confidential.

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
