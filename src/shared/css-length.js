/**
 * cssLength(value) — an attribute value as a CSS length, for size-like
 * attributes (width="200", size="40%"): a bare number means px, anything
 * else must be a valid CSS length / percentage / calc(); otherwise null.
 *
 *   cssLength('200')      → '200px'
 *   cssLength('12.5rem')  → '12.5rem'
 *   cssLength('min(420px, 90%)') → 'min(420px, 90%)'
 *   cssLength('wide')     → null
 */
export function cssLength(value) {
  const v = String(value ?? '').trim();
  if (!v) return null;
  if (/^\d+(\.\d+)?$/.test(v)) return `${v}px`;
  return CSS.supports('width', v) && !/^(auto|inherit|initial|unset|revert|revert-layer|fit-content|min-content|max-content)$/.test(v) ? v : null;
}
