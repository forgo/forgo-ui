/**
 * HTML escape — single source of truth.
 * Used by both components (via base.js re-export) and page modules.
 */
const _div = document.createElement('div');

export function esc(s) {
  if (!s) return '';
  _div.textContent = s;
  return _div.innerHTML;
}
