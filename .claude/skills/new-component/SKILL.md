---
name: new-component
description: Scaffold a new forgo-ui web component (or bring an existing one up to contract) — folder, base-class usage, tokens, spec, showcase/standalone/barrel registration. Use when adding a component or a major component feature.
---

# New forgo-ui component

Read `CLAUDE.md` first — its tenets and contracts are the acceptance criteria.

## 1. Decide what it reuses (before writing code)
- Anchored panel? → `src/shared/floating-controller.js` (`topLayer: true`, panel inside your shadow root) + `dismiss-controller.js`
- Arrow-key list/grid? → `src/shared/roving-focus.js` (focus/highlight) or `list-keys.js` `nextIndex` (index math, RTL); `key-owner.js` when children own keys
- Modal surface? → native `<dialog>` + `showModal()` + `wrapTab()` (`src/shared/tabbables.js`); see drawer/modal
- Radio-style group? → `src/shared/radio-keys.js`
- Option list? → `src/components/select/listbox.js` (select family only)
- Action menu? → `src/shared/menu-panel.js` (`MenuPanel` + `menuPanelStyles`)
- Color UI? → `src/components/color-picker/color-panel.js` (color family only)
- Slider-like keys / typeahead / file checks / color math? → `src/shared/range-keys.js`, `typeahead.js`, `file-type.js`, `color.js`
- `<option>` children? → `src/shared/options.js` (`readOptions`, `observeOptions` — keep them live)
- Custom states / RTL / ids / live announcements? → `states.js`, `dir.js`, `ids.js`, `announce.js`
- Math / snapping / scales / drag / formatting / color / clipboard? → check `src/shared/`
  first (numeric, scale, series, pointer-drag, format, color, clipboard…).
Never import another component's element module. Logic another component could use
goes in a small `src/shared/<name>.js` with `test/specs/shared-<name>.spec.js`
(pure-function tests); retrofit any existing copies rather than duplicating.

## 2. Files
- `src/components/<name>/<name>.js`:
  - `class Forgo<Name> extends ForgoBase` from `../base.js`; styles via `css\`\`` adopted by `createShadow()` in the constructor (it adds the shared tokens, size, disabled, `.sr` and reduced-motion sheets); DOM built once in `connectedCallback` (guard with `this._built`); state changes update nodes in place.
  - Form control: `extends FormControl` from `../form-control.js` (`error`, internals, form/validity API, `_applyValidity`, `_commitChange`, `_syncRequired`), the full form-control contract from CLAUDE.md, and `if (this._early('value', v)) return;` in value setters + `this._replayEarly()` at the end of the first build.
  - Every visual value: `var(--forgo-<name>-<role>, var(--forgo-<tier2>, <literal>))` — the literal equal to the token's value (`npm run lint` checks). Roles: bg, fg, border, radius, font-size, gap, pad, h, min, max, width, size, shadow, focus-ring, transition, placeholder, weight, font; states as suffixes (`-bg-hover`, `-bg-selected`). Panels: `--forgo-radius-panel`. Anything derived comes from `src/shared/look.js`: `${soft('accent')}` (selected), `${hoverBg}`, `${ring}`, `${text('danger')}`, `${shadow.lg}`…
  - Has a strength or a meaning? `variant` / `intent` / `color` via `intentStyles`, `variantStyles` (one module-level sheet) and `syncLook` — see `button.js`.
  - Inline control? Heights/padding/text/icon read `var(--_size-h / -pad / -text / -glyph)` behind your tier-3 name so `size` works; add it to `test/specs/sizes.spec.js`.
  - JSDoc header (the API source — see CLAUDE.md): usage prose, then `@tag`, `@attr {type} [name=default] - …`, `@prop`, `@method`, `@event`, `@slot`, `@csspart`, `@cssstate`. Run `npm run manifest`; `npm run lint` fails if the header and code disagree, or if an attribute name borrows HTML's (globals only as `Native:` forwards; `@wraps <control>` + `Native:` / `(not the native x)` for every overlap; never `data-*`).
  - Optional slots: `trackSlots(this, this._internals)` + `:host(:not(:state(slot-<name>))) .wrapper { display: none }` so empty slots take no space.
  - `customElements.define('forgo-<name>', Forgo<Name>)` guarded against double-definition only if siblings do.
- `test/specs/<name>.spec.js` — copy the shape of an existing spec: conformance suites (`a11yContract`, `disabledContract` (+ `open`), `formControlContract` (+ `restore`), `upgradeContract`, `lifecycleContract`, `focusFlowContract` as applicable) + RTL / mutation / content edge cases + component-specific tests + `each(matrix(...))` for attribute permutations. Add the tag to `theme.spec.js`'s island table.

## 3. Register
- `src/index.js` side-effect import (and re-export any JS API).
- `docs/components_showcase.html`: nav link + `div.section#<name>` with `data-api="forgo-<name>"`, a `<div class="playground" data-tag="forgo-<name>" data-attrs='…' data-content='…'>` (everything else comes from the manifest), and `.example > template.src` demos.
- `docs/standalone.html`: an entry proving it renders with no stylesheet.
- README component list.

## 4. Verify
```
npm run tokens && npm run check
```
Then open http://localhost:8000/test/?suite=forgo-<name> and watch it run.
Tighten `scripts/tenets-baseline.json` (`node scripts/check-tenets.mjs --update-baseline`) only when a count went *down*.
