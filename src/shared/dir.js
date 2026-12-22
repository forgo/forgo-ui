/**
 * Writing direction of an element as rendered — inherited `dir`, CSS
 * `direction`, shadow boundaries included. Components that map arrow keys or
 * pointer positions to "start/end" mirror them in RTL.
 */
export function isRtl(el) {
  return !!el && getComputedStyle(el).direction === 'rtl';
}
