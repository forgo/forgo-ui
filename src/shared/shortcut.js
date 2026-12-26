/**
 * Shortcuts — "mod+k" as text, as a test of a key press, and as people read it.
 *
 *   parseShortcut('mod+k')     mod is ⌘ on a Mac, Ctrl elsewhere; also ctrl, meta, alt, shift
 *   parseShortcut('/')         a key by itself
 *   parseShortcut('none')      → null (as is anything it can't read)
 *   matchesShortcut(event, shortcut)    a key by itself never fires while someone types in a field
 *   shortcutLabel(shortcut)    '⌘K', 'Ctrl+K', '/'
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
