/**
 * Key definitions shared by the synthetic driver (browser) and the CDP bridge
 * (Node). Pure data — no DOM access — so both sides can import it.
 *
 * User-facing key names follow KeyboardEvent.key, plus aliases: 'Space', 'Esc'.
 * Combos: 'Shift+Tab', 'Control+a', 'Meta+Enter'.
 */

export const MODIFIERS = {
  Shift:   { key: 'Shift',   code: 'ShiftLeft',   keyCode: 16, bit: 8, prop: 'shiftKey' },
  Control: { key: 'Control', code: 'ControlLeft', keyCode: 17, bit: 2, prop: 'ctrlKey' },
  Alt:     { key: 'Alt',     code: 'AltLeft',     keyCode: 18, bit: 1, prop: 'altKey' },
  Meta:    { key: 'Meta',    code: 'MetaLeft',    keyCode: 91, bit: 4, prop: 'metaKey' },
};

const NAMED = {
  Enter:      { code: 'Enter',      keyCode: 13, text: '\r' },
  Tab:        { code: 'Tab',        keyCode: 9 },
  Escape:     { code: 'Escape',     keyCode: 27 },
  Backspace:  { code: 'Backspace',  keyCode: 8 },
  Delete:     { code: 'Delete',     keyCode: 46 },
  ' ':        { code: 'Space',      keyCode: 32, text: ' ' },
  ArrowUp:    { code: 'ArrowUp',    keyCode: 38 },
  ArrowDown:  { code: 'ArrowDown',  keyCode: 40 },
  ArrowLeft:  { code: 'ArrowLeft',  keyCode: 37 },
  ArrowRight: { code: 'ArrowRight', keyCode: 39 },
  Home:       { code: 'Home',       keyCode: 36 },
  End:        { code: 'End',        keyCode: 35 },
  PageUp:     { code: 'PageUp',     keyCode: 33 },
  PageDown:   { code: 'PageDown',   keyCode: 34 },
  ContextMenu: { code: 'ContextMenu', keyCode: 93 },
};
for (let n = 1; n <= 12; n++) NAMED[`F${n}`] = { code: `F${n}`, keyCode: 111 + n };

/* Printable punctuation → physical key + Windows VK. Deriving VK from the char
   code is wrong for these ('.' is 46 = VK_DELETE, so Chrome deleted instead of
   typing a dot). Shifted symbols share their base key's code/VK. */
const PUNCT = {
  '.': ['Period', 190], '>': ['Period', 190], ',': ['Comma', 188], '<': ['Comma', 188],
  '-': ['Minus', 189], '_': ['Minus', 189], '=': ['Equal', 187], '+': ['Equal', 187],
  '/': ['Slash', 191], '?': ['Slash', 191], ';': ['Semicolon', 186], ':': ['Semicolon', 186],
  "'": ['Quote', 222], '"': ['Quote', 222], '[': ['BracketLeft', 219], '{': ['BracketLeft', 219],
  ']': ['BracketRight', 221], '}': ['BracketRight', 221], '\\': ['Backslash', 220], '|': ['Backslash', 220],
  '`': ['Backquote', 192], '~': ['Backquote', 192],
  '!': ['Digit1', 49], '@': ['Digit2', 50], '#': ['Digit3', 51], '$': ['Digit4', 52], '%': ['Digit5', 53],
  '^': ['Digit6', 54], '&': ['Digit7', 55], '*': ['Digit8', 56], '(': ['Digit9', 57], ')': ['Digit0', 48],
};

const ALIASES = { Space: ' ', Esc: 'Escape', Return: 'Enter', Ctrl: 'Control', Cmd: 'Meta', Option: 'Alt' };

/** Describe a single (non-combo) key: { key, code, keyCode, text? } */
export function keyDef(name) {
  const key = ALIASES[name] ?? name;
  if (MODIFIERS[key]) return { ...MODIFIERS[key] };
  if (NAMED[key]) return { key, ...NAMED[key] };
  if (key.length === 1) {
    if (PUNCT[key]) return { key, code: PUNCT[key][0], keyCode: PUNCT[key][1], text: key };
    const upper = key.toUpperCase();
    if (/[a-z]/i.test(key)) return { key, code: `Key${upper}`, keyCode: upper.charCodeAt(0), text: key };
    if (/\d/.test(key)) return { key, code: `Digit${key}`, keyCode: key.charCodeAt(0), text: key };
    return { key, code: '', keyCode: 0, text: key };   // other chars: text only
  }
  throw new Error(`unknown key "${name}"`);
}

/** Parse 'Shift+Tab' → { mods: ['Shift'], key: keyDef('Tab') } */
export function parseCombo(combo) {
  const parts = combo === '+' ? ['+'] : combo.split('+').map(p => ALIASES[p] ?? p);
  const key = parts.pop();
  for (const m of parts) if (!MODIFIERS[m]) throw new Error(`unknown modifier "${m}" in "${combo}"`);
  return { mods: parts, key: keyDef(key) };
}

export function modifierBits(mods) {
  return mods.reduce((b, m) => b | MODIFIERS[m].bit, 0);
}
