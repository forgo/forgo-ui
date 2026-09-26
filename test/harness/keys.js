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
};

const ALIASES = { Space: ' ', Esc: 'Escape', Return: 'Enter', Ctrl: 'Control', Cmd: 'Meta', Option: 'Alt' };

/** Describe a single (non-combo) key: { key, code, keyCode, text? } */
export function keyDef(name) {
  const key = ALIASES[name] ?? name;
  if (MODIFIERS[key]) return { ...MODIFIERS[key] };
  if (NAMED[key]) return { key, ...NAMED[key] };
  if (key.length === 1) {
    const upper = key.toUpperCase();
    const code = /[a-z]/i.test(key) ? `Key${upper}` : /\d/.test(key) ? `Digit${key}` : '';
    return { key, code, keyCode: upper.charCodeAt(0), text: key };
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
