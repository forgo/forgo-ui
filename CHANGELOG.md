# Changelog

## Unreleased (v0.3)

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
