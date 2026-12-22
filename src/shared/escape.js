/**
 * HTML escape — single source of truth.
 * Used by both components (via base.js re-export) and page modules.
 */
const _div = document.createElement('div');

export function esc(s) {
  if (s == null) return '';
  _div.textContent = String(s);
  /* textContent→innerHTML escapes & < >; quotes need it too for attributes */
  return _div.innerHTML.replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}
