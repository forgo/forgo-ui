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

# Components never load each other (v0.4)

**The question.** A table edits dates. It should use our date picker. May it import it?

**No, not even at the moment someone edits.** Today no component loads another's element. Import one and you get that one; copy its folder
with the shared files and it works; any part can be swapped for your own. An import inside the table would break all three: a copied table
would fail the first time someone edits a date, long after anyone was looking, and the next component would ask for the same exception.

**Instead they meet through a contract** (`src/shared/fields.js`): what any form field can do, ours or the browser's. The table asks for "a
field for a date". A *starting point*, `src/fields.js`, says which that is. `forgo-form-field` had already worked this way with any control.

**What it costs:** one more line for people who import single components, or the browser's fields without it.

**What we passed over:** fields that announce themselves when they load (a table's fields would then depend on what else a page happens to load), and
only fields written out in every column (right for the odd one, tiresome for all).

`npm run lint` checks it, and a test edits and filters in a page with nothing but the table and sees that no other component is asked for.

# A button that is a link (v0.4)

**The question.** "Your account" leads somewhere, but should look like a button. Is that a button?

**It's a link.** With `href`, `forgo-button` has a real `<a>` inside: it opens in a new tab, shows its address, can be copied, works with the
browser's own menu and is heard as a link. A button that changes the address from a script does none of that. `type` and `commandfor` have no
effect then: it goes somewhere or does something, never both.

**It costs no independence.** What's inside moves between a `<button>` and an `<a>` in the button's own folder, as in `forgo-avatar`; the few
lines both need are `shared/link.js`.

**What we passed over:** an element of its own (the same looks and sizes twice), and styles for a plain `<a>` (a global stylesheet, which nothing
here needs).
