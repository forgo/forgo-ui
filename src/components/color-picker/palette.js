/**
 * Palette entries for the color family: <option value label> children win,
 * else a `palette` attribute ("#f00, teal, rgb(0 0 0 / 50%)" — commas inside
 * parentheses don't split).
 */
import { readOptions, splitList } from '../../shared/options.js';

export function readPalette(host) {
  const opts = readOptions(host, { direct: true });
  if (opts.length) return opts.map(o => ({ value: o.value, label: o.label !== o.value ? o.label : '' }));
  return splitList(host.getAttribute('palette')).map(value => ({ value, label: '' }));
}
