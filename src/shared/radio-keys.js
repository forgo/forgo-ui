/**
 * Radio-group keyboard model (WAI-ARIA radio group), shared by
 * <forgo-segmented> and <forgo-radio-group>.
 *
 *   nextRadio(key, items, currentIndex, { rtl }) → index to move to, or -1 if
 *   the key isn't a navigation key. Arrows move (and the caller selects),
 *   wrapping and skipping disabled items; Home/End jump to the first/last
 *   enabled; ← → mirror in RTL. `items` is an array of { disabled }.
 *
 * A thin preset of shared/list-keys nextIndex.
 */
import { nextIndex } from './list-keys.js';

export function nextRadio(key, items, current, { rtl = false } = {}) {
  return nextIndex(key, items.length, current < 0 ? 0 : current, { rtl, isDisabled: i => !!items[i].disabled });
}
