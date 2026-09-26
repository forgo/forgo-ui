# forgo-ui

Portable, zero-dependency Web Components. Native ES modules — **no bundler, no
framework, no build step, no npm requirement.** Every component is a custom
element you can drop onto a page and skin with CSS custom properties.

```
forgo-button  forgo-icon  forgo-icon-button  forgo-checkbox  forgo-segmented
forgo-tabs-line / -box / -folder (+ forgo-tab)  forgo-tooltip  forgo-popover
forgo-menu  forgo-modal/confirm/prompt  forgo-toast  forgo-input  forgo-select
forgo-multiselect  forgo-tags  forgo-creatable
```

## Preview the demo locally

The interactive demo lives in `docs/` and is plain static files — **no build
step.** Serve the repo root with any static server and open the pages:

```bash
npm run dev          # python3 -m http.server 8000
# or, without npm:
python3 -m http.server 8000
```

Then open:

- **http://localhost:8000/docs/** — overview / landing page
- **http://localhost:8000/docs/components_showcase.html** — the component gallery
  (every component, with copyable markup and a dark/light toggle)
- **http://localhost:8000/docs/forms-test.html** — form participation
  (`ElementInternals`): submit and watch the `FormData`
- **http://localhost:8000/docs/standalone.html** — portability proof: every
  component rendered with **no stylesheet loaded**, against its built-in fallbacks

Serve from the repo root so the docs' `../src` and `../theme` paths resolve. The
same files work unchanged from any host or the CDN.

## Layout

```
src/
  index.js              barrel: registers every element, re-exports the JS APIs
  components/<name>/     one folder per component (raw ES modules)
  shared/                positioning, controllers, focus-trap, escape (pulled in only when needed)
theme/
  tokens.css             tier-1 primitives + tier-2 semantic aliases + light remap
  vocabulary.css         data-variant / data-size / data-color mappings
  default-theme.css      @imports tokens + vocabulary (the batteries-included theme)
  forgo-theme.css        back-compat alias for default-theme.css
docs/                    landing page + component gallery + forms-test.html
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

Components read their surface through `var(--forgo-x, <fallback>)`, so they
render a modern dark baseline with **no stylesheet at all**. Load
`theme/default-theme.css` for the central token layer plus the `data-variant` /
`data-color` / `data-size` vocabulary, and to make the `[data-theme="light"]`
toggle live (take `theme/tokens.css` alone to supply your own vocabulary).
Override any token on `:root` (or any subtree) to retheme.

## Status

Buildless and dependency-free by design. Every component is Shadow-DOM
encapsulated and self-styled; floating panels (menu, popover, tooltip, combo
dropdowns) share a small controller layer (`shared/floating-controller`,
`dismiss-controller`, `roving-focus`) over the positioning engine. Form
controls are form-associated via `ElementInternals`.

MIT licensed.
