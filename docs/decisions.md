# Language decisions (v0.4)

Settled on a comparison page (branch `language-lab`), before changing the library.

**Theme: hybrid.** A theme writes the colors you see at rest, as `light-dark(light, dark)`, plus shape
(radius, density, shadow and tint strength). Hover, press, tint, border, focus ring and text-on-color are
derived, and any of them can be set exactly. Derive inside each component, only what it uses, and hover / press
only while hovered / pressed: that costs the same as before. Deriving everything up front cost 2-3 times as much.

**Attributes.** `variant` is how strong (`solid soft outline ghost`), `intent` is what it means
(`neutral accent success warn danger`, or an app's own word plus `--forgo-intent`), `color` is a real CSS
color. Nothing written means neutral. There is no `primary`, and no aliases for old names.

**Text color** is picked for contrast in every state (4.5:1 or better), and can be set by hand.

**Hover and press**, most specific first: `--forgo-<tag>-bg-hover`; `--forgo-<intent>-hover` / `-active` set for one
variant; the same set for all; the automatic `--forgo-hover-shift` / `--forgo-active-shift`.

**One variant of one intent** reuses the same variable in a narrower place, never a new name:

```css
:root { --forgo-accent-hover: #ffd166; }
:state(ghost):state(accent) { --forgo-accent-hover: #ffd16633; }
```

Components expose their *effective* variant and intent as custom states, so a default matches too:
`[variant="ghost"]` misses an icon button, which is ghost without saying so. No attributes are added to
the page's elements.

**Popups.** The gap is set per instance (`offset`), component (`--forgo-<tag>-popup-gap`) or theme
(`--forgo-popup-gap`); built in, 0 for fields and 4px for menus. Corners that face each other use
`--forgo-popup-joined-radius` (0) while the gap is at most `--forgo-popup-joined-distance` (0). The shadow
never falls on the field. Radius variables accept one value or four.
