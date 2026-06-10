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

## Layout

```
src/
  index.js              barrel: registers every element, re-exports the JS APIs
  components/<name>/     one folder per component (raw ES modules)
  shared/                positioning, controllers, focus-trap, escape (pulled in only when needed)
theme/
  forgo-theme.css        :root design tokens + data-* vocabulary + light remap
docs/                    the interactive component showcase + forms-test.html
```

Every component is Shadow-DOM encapsulated; form controls (input, select,
multiselect, tags, creatable, checkbox) are form-associated via
`ElementInternals`, so they participate in `<form>` submission and native
validation with no hidden inputs. There is no global component stylesheet.

## Use it

**Raw `<script type="module">` — no tooling:**

```html
<link rel="stylesheet" href="theme/forgo-theme.css">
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
  href="https://cdn.jsdelivr.net/gh/forgo/forgo-ui@v0.1.0/theme/forgo-theme.css">
<script type="module"
  src="https://cdn.jsdelivr.net/gh/forgo/forgo-ui@v0.1.0/src/index.js"></script>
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
`theme/forgo-theme.css` for the central token layer plus the `data-variant` /
`data-color` / `data-size` vocabulary, and to make the `[data-theme="light"]`
toggle live. Override any token on `:root` (or any subtree) to retheme.

## Status

Buildless and dependency-free by design. Every component is Shadow-DOM
encapsulated and self-styled; floating panels (menu, popover, tooltip, combo
dropdowns) share a small controller layer (`shared/floating-controller`,
`dismiss-controller`, `roving-focus`) over the positioning engine. Form
controls are form-associated via `ElementInternals`.

MIT licensed.
