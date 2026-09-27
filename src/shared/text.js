/**
 * Text helpers. Pure; no DOM.
 *
 *   dedent('\n    a\n      b\n  ')  → 'a\n  b'   (trim blank edge lines, strip common indent)
 */
export function dedent(text) {
  const lines = String(text).replace(/^\s*\n/, '').replace(/\s+$/, '').split('\n');
  const indent = Math.min(...lines.filter(l => l.trim()).map(l => l.match(/^[ \t]*/)[0].length));
  return Number.isFinite(indent) ? lines.map(l => l.slice(indent)).join('\n') : lines.join('\n');
}
