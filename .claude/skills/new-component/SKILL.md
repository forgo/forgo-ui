---
name: new-component
description: Scaffold a new forgo-ui web component (or bring an existing one up to contract) — folder, base-class usage, tokens, spec, showcase/standalone/barrel registration. Use when adding a component or a major component feature.
---

# New forgo-ui component

Read `CLAUDE.md` first — its tenets and contracts are the acceptance criteria.

## 1. Decide what it reuses (before writing code)
- Anchored panel? → `src/shared/floating-controller.js` (`topLayer: true`, panel inside your shadow root) + `dismiss-controller.js`
- Arrow-key list/grid? → `src/shared/roving-focus.js`
- Modal surface? → native `<dialog>` + `showModal()` + `wrapTab()` (`src/shared/tabbables.js`); see drawer/modal
- Radio-style group? → `src/shared/radio-keys.js`
- Option list? → `src/components/select/listbox.js` (select family only)
- Action menu? → `src/shared/menu-panel.js` (`MenuPanel` + `menuPanelStyles`)
- Color UI? → `src/components/color-picker/color-panel.js` (color family only)
- Slider-like keys / typeahead / file checks / color math? → `src/shared/range-keys.js`, `typeahead.js`, `file-type.js`, `color.js`
- Math / snapping / scales / drag / formatting / color / clipboard? → check `src/shared/`
  first (numeric, scale, series, pointer-drag, format, color, clipboard…).
Never import another component's element module. Logic another component could use
goes in a small `src/shared/<name>.js` with `test/specs/shared-<name>.spec.js`
(pure-function tests); retrofit any existing copies rather than duplicating.

## 2. Files
- `src/components/<name>/<name>.js`:
  - `class Forgo<Name> extends ForgoBase` from `../base.js`; styles via `css\`\`` adopted by `createShadow()` in the constructor; DOM built once in `connectedCallback` (guard with `this._built`); state changes update nodes in place.
  - Form control: `static formAssociated = true`, `this._internals = this.attachInternals()`, and the full form-control contract from CLAUDE.md.
  - Every visual value: `var(--forgo-<name>-<role>, var(--forgo-<tier2>, <literal>))`. Roles: bg, fg, border, radius, text, gap, pad, h, min, max, width, size, shadow, focus, transition, placeholder, weight, font.
  - Header doc comment: usage, attributes, events, CSS custom properties, parts.
  - `customElements.define('forgo-<name>', Forgo<Name>)` guarded against double-definition only if siblings do.
- `test/specs/<name>.spec.js` — copy the shape of an existing spec: conformance suites (`disabledContract`, `formControlContract`, `a11yContract`, `focusFlowContract` as applicable) + component-specific tests + `each(matrix(...))` for attribute permutations.

## 3. Register
- `src/index.js` side-effect import (and re-export any JS API).
- `docs/components_showcase.html`: nav link + `div.section#<name>` with `.example > template.src` demos.
- `docs/standalone.html`: an entry proving it renders with no stylesheet.
- README component list.

## 4. Verify
```
npm run tokens && npm run check
```
Then open http://localhost:8000/test/?suite=forgo-<name> and watch it run.
Tighten `scripts/tenets-baseline.json` (`node scripts/check-tenets.mjs --update-baseline`) only when a count went *down*.
