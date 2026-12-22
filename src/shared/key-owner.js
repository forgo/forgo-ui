/**
 * ownsKey(el, key) — does the focused control consume this navigation key
 * itself? Containers that move focus with arrow keys (toolbar; later tree
 * and grid cells) must leave these keys to the control (WAI-ARIA APG).
 *
 *   text field      ← → Home End         (caret)
 *   textarea, contenteditable, multiline textbox: all arrows, Home End
 *   spinbutton      ↑ ↓ Home End (+ ← → when it is a text input)
 *   slider, scrollbar, radio, select, combobox, listbox, option, tab,
 *   tree/treeitem, grid/gridcell, menu items: all arrows, Home End
 *   buttons, checkboxes, switches, links: nothing
 */
const ALL = new Set(['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End', 'PageUp', 'PageDown']);
const CARET = new Set(['ArrowLeft', 'ArrowRight', 'Home', 'End']);
const SPIN = new Set(['ArrowUp', 'ArrowDown', 'Home', 'End', 'PageUp', 'PageDown']);
const NON_TEXT = new Set(['checkbox', 'radio', 'button', 'submit', 'reset', 'image', 'file', 'color', 'hidden', 'range']);
const COMPOSITE = new Set(['slider', 'scrollbar', 'radio', 'combobox', 'listbox', 'option', 'tab', 'tree', 'treeitem',
  'grid', 'gridcell', 'treegrid', 'menu', 'menubar', 'menuitem', 'menuitemradio', 'menuitemcheckbox']);

export function ownsKey(el, key) {
  if (!el || !ALL.has(key)) return false;
  const role = el.getAttribute?.('role');
  if (el.localName === 'textarea' || el.isContentEditable
    || (role === 'textbox' && el.getAttribute('aria-multiline') === 'true')) return true;
  if (role === 'spinbutton') return SPIN.has(key) || (el.localName === 'input' && CARET.has(key));
  if (role && COMPOSITE.has(role)) return true;
  if (el.localName === 'select') return true;
  if (el.localName === 'input') {
    if (el.type === 'range' || el.type === 'radio') return true;
    if (NON_TEXT.has(el.type)) return false;
    return el.type === 'number' ? CARET.has(key) || SPIN.has(key) : CARET.has(key);
  }
  if (role === 'textbox' || role === 'searchbox') return CARET.has(key);
  return false;
}
