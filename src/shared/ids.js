/**
 * Unique ids for ARIA wiring (aria-controls, aria-labelledby,
 * aria-activedescendant). One counter for the whole library, so ids from
 * different components can never collide within a shadow root or document.
 *
 *   uid('tab') → 'forgo-tab-1'
 */
let n = 0;
export function uid(prefix = 'id') {
  return `forgo-${prefix}-${++n}`;
}
