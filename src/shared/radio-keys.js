/**
 * Radio-group keyboard model (WAI-ARIA radio group), shared by
 * <forgo-segmented> and <forgo-radio-group>.
 *
 *   nextRadio(key, items, currentIndex) → index to move to, or -1 if the key
 *   isn't a navigation key. Arrows move (and the caller selects), wrapping
 *   and skipping disabled items; Home/End jump to the first/last enabled.
 *   `items` is an array of { disabled } (any extra fields are ignored).
 */
export function nextRadio(key, items, current) {
  const enabled = items.map((it, i) => (it.disabled ? -1 : i)).filter(i => i >= 0);
  if (!enabled.length) return -1;
  let pos = enabled.indexOf(current);
  if (pos < 0) pos = 0;
  switch (key) {
    case 'ArrowRight': case 'ArrowDown': return enabled[(pos + 1) % enabled.length];
    case 'ArrowLeft': case 'ArrowUp': return enabled[(pos - 1 + enabled.length) % enabled.length];
    case 'Home': return enabled[0];
    case 'End': return enabled[enabled.length - 1];
    default: return -1;
  }
}
