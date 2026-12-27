/**
 * Shortcuts — "mod+k" as text, as a test of a key press, and as people read it.
 *
 *   parseShortcut('mod+k')     mod is ⌘ on a Mac, Ctrl elsewhere; also ctrl, meta, alt, shift
 *   parseShortcut('/')         a key by itself
 *   parseShortcut('none')      → null (as is anything it can't read)
 *   matchesShortcut(event, shortcut)    a key by itself never fires while someone types in a field
 *   shortcutLabel(shortcut)    '⌘K', 'Ctrl+K', '/'
 *   ariaShortcut(shortcut)    'Meta+K', for aria-keyshortcuts
 *   shortcutKeys(shortcut)     key by key: [{ cap: '⌘', said: 'Command' }, { cap: 'K', said: 'K' }]
 */
const onMac = () => /^(Mac|iP)/.test(navigator.platform);
const MODIFIERS = { ctrl: 'ctrl', control: 'ctrl', meta: 'meta', cmd: 'meta', command: 'meta', alt: 'alt', option: 'alt', shift: 'shift' };

export function parseShortcut(text, mac = onMac()) {
  const parts = String(text ?? '').trim().toLowerCase().split(/\+(?=.)/);
  const key = parts.pop();
  if (!key || key === 'none') return null;
  const out = { key, ctrl: false, meta: false, alt: false, shift: false };
  for (const p of parts) {
    const name = p === 'mod' ? (mac ? 'meta' : 'ctrl') : MODIFIERS[p];
    if (!name) return null;
    out[name] = true;
  }
  return out;
}

const typing = e => { const el = e.composedPath()[0]; return el?.isContentEditable || /^(input|textarea|select)$/.test(el?.localName); };

export function matchesShortcut(e, s) {
  if (!s || e.isComposing || e.key?.toLowerCase() !== s.key) return false;
  if (e.ctrlKey !== s.ctrl || e.metaKey !== s.meta || e.altKey !== s.alt) return false;
  /* on some keyboards / and ? need Shift: what counts is the character */
  if (/^[a-z0-9]$|^.{2,}$/.test(s.key) && e.shiftKey !== s.shift) return false;
  return s.ctrl || s.meta || s.alt || s.key.length > 1 || !typing(e);
}

export function shortcutLabel(s, mac = onMac()) {
  if (!s) return '';
  const key = s.key.length === 1 ? s.key.toUpperCase() : s.key[0].toUpperCase() + s.key.slice(1);
  const names = mac ? { ctrl: '⌃', alt: '⌥', shift: '⇧', meta: '⌘' } : { ctrl: 'Ctrl+', alt: 'Alt+', shift: 'Shift+', meta: 'Win+' };
  return Object.keys(names).filter(n => s[n]).map(n => names[n]).join('') + key;
}

const ARIA = { ctrl: 'Control', alt: 'Alt', shift: 'Shift', meta: 'Meta' };
export const ariaShortcut = s => (s ? [...Object.keys(ARIA).filter(n => s[n]).map(n => ARIA[n]), s.key.length === 1 ? s.key.toUpperCase() : s.key[0].toUpperCase() + s.key.slice(1)].join('+') : '');

/* keys whose cap is a sign, with their name */
const SIGNS = { arrowup: ['↑', 'Up arrow'], arrowdown: ['↓', 'Down arrow'], arrowleft: ['←', 'Left arrow'], arrowright: ['→', 'Right arrow'], up: ['↑', 'Up arrow'], down: ['↓', 'Down arrow'], left: ['←', 'Left arrow'], right: ['→', 'Right arrow'], escape: ['Esc', 'Escape'], esc: ['Esc', 'Escape'], pageup: ['Page Up', 'Page Up'], pagedown: ['Page Down', 'Page Down'], delete: ['Del', 'Delete'] };
const MAC = { ctrl: ['⌃', 'Control'], alt: ['⌥', 'Option'], shift: ['⇧', 'Shift'], meta: ['⌘', 'Command'] };
const PC = { ctrl: ['Ctrl', 'Control'], alt: ['Alt', 'Alt'], shift: ['Shift', 'Shift'], meta: ['Win', 'Windows'] };

export function shortcutKeys(s, mac = onMac()) {
  if (!s) return [];
  const names = mac ? MAC : PC, plain = s.key.length === 1 ? s.key.toUpperCase() : s.key[0].toUpperCase() + s.key.slice(1);
  const modifier = names[s.key === 'mod' ? (mac ? 'meta' : 'ctrl') : MODIFIERS[s.key]];                      // a modifier by itself: keys="mod"
  return [...Object.keys(names).filter(n => s[n]).map(n => names[n]), modifier ?? SIGNS[s.key] ?? [plain, plain]].map(([cap, said]) => ({ cap, said }));
}
