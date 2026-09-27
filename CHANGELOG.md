# Changelog

## Unreleased (v0.3)

### New components
`forgo-badge`, `forgo-alert`, `forgo-progress`, `forgo-meter`, `forgo-copy-button`, `forgo-code`,
`forgo-context-menu`, `forgo-toolbar`, `forgo-tree` (+ `forgo-tree-item`), `forgo-scroll-area`,
`forgo-splitter`, `forgo-file-drop`, `forgo-color-picker`, `forgo-color-swatch`; `forgo-slider` v2.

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
| `forgo-badge variant="…"` | `data-variant="…"` |
| data-size rules in `theme/vocabulary.css` | built into every control (`vocabulary.css` keeps variant/color only) |

### Theme — additions
- **Sizes:** `data-size="sm" | (md) | "lg"` on every inline control, one height scale
  (`--forgo-control-h-sm/-/-lg`); `"xs"` for things inside controls (icons, badges) with
  `--forgo-control-h-xs` and `--forgo-glyph-xs/sm/md/lg`. Rows of analogous controls at one size
  line up (tested). `forgo-icon` defaults to the md glyph (16px, was 20px).
- **Tier-2 tokens:** `--forgo-hover-bg`, `--forgo-overlay-bg`, `--forgo-accent-hover`,
  `--forgo-accent-soft` / `-soft-border` (the one selected / pressed tint),
  `--forgo-{success,warn,danger,confidential}` with `-soft`, `-border`, `-hover`,
  `--forgo-radius-panel`; tier-1 `--forgo-shadow-sm/md`, `--forgo-transition-slow`,
  `--forgo-weight-medium/strong`. Radius is 4px for controls and panels.
- **Light theme** remaps status colors and shadows.
- **Colors:** one set everywhere `data-color` applies — neutral, accent, success, warn, danger,
  confidential (badge, alert, slider, tabs). `forgo-alert` accepts `data-color` (kind keeps the role).
- **Reduced motion** honoured by every component (one shared sheet).
- `scripts/lint-tokens.mjs` enforces: defined tier-1/2 names, fallbacks equal to the token's value,
  tier-2 only in components, `--forgo-<tag>-` prefixes, no stray color literals.

### Behavior
- Shared modules: `states`, `dir`, `ids`, `slots`, `announce`, `list-keys`, `options`,
  `menu-panel`, `typeahead`, `key-owner`, `frame`, `scroll`, `range-keys`, `color`, `file-type`.
- `FormControl` base class; properties set before a component upgrades are kept.
- RTL: tabs, radios, segmented, slider, date grid, toolbar, tree, splitter, scroll area mirror.
- Typing jumps to an item in menus, tree and select-only listboxes.
- Hovering highlights on pointer movement (a menu opening under a resting pointer keeps the
  keyboard's highlight); lists scroll themselves, never the page.

### TODO
- **Typography scale.** A typography component / text scale (including an `xs` step that pairs
  with the control `xs` size) needs its own design pass — isolation and composability across
  shadow roots make it non-trivial. Tracked separately.
