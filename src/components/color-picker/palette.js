/**
 * Palette entries for the color family: <option value label> children win,
 * else a `palette` attribute ("#f00, teal, rgb(0 0 0 / 50%)" — commas inside
 * parentheses don't split).
 */
export function readPalette(host) {
  const opts = [...host.querySelectorAll(':scope > option')];
  if (opts.length) return opts.map(o => ({ value: o.value || o.textContent.trim(), label: o.label !== o.value ? o.label : '' }));
  const attr = host.getAttribute('palette') || '';
  return attr.split(/,(?![^(]*\))/).map(s => s.trim()).filter(Boolean).map(value => ({ value, label: '' }));
}
