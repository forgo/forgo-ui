import { suite } from '../harness/core.js';
import { parseShortcut, matchesShortcut, shortcutLabel } from '../../src/shared/shortcut.js';

/* asked while the event is on its way, as a listener would */
const hits = (init, shortcut, target = document.body) => { let got; target.addEventListener('keydown', e => { got = matchesShortcut(e, shortcut); }, { once: true }); target.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, composed: true, ...init })); return got; };

suite('shared/shortcut', ({ test }) => {
  test('mod is Command on a Mac and Ctrl elsewhere; none and nonsense are nothing', async ({ expect }) => {
    await expect([parseShortcut('mod+k', true), parseShortcut('Mod+K', false)].map(s => [s.key, s.meta, s.ctrl])).toEqual([['k', true, false], ['k', false, true]]);
    await expect([parseShortcut('none'), parseShortcut(''), parseShortcut('hyper+k')]).toEqual([null, null, null]);
    await expect(parseShortcut('ctrl++').key).toBe('+');
  });

  test('labels', async ({ expect }) => {
    const label = (t, mac) => shortcutLabel(parseShortcut(t, mac), mac);
    await expect([label('mod+k', true), label('mod+k', false), label('ctrl+shift+p', false), label('/', true), label('none', true)]).toEqual(['⌘K', 'Ctrl+K', 'Ctrl+Shift+P', '/', '']);
  });

  test('matches exactly its modifiers; a key by itself not while typing, one with a modifier always', async ({ mount, expect }) => {
    const input = await mount('<input>');
    const k = parseShortcut('ctrl+k'), slash = parseShortcut('/');
    await expect([hits({ key: 'k', ctrlKey: true }, k), hits({ key: 'K', ctrlKey: true, shiftKey: true }, k), hits({ key: 'k' }, k)]).toEqual([true, false, false]);
    await expect([hits({ key: '/' }, slash), hits({ key: '/', shiftKey: true }, slash)]).toEqual([true, true]);
    await expect([hits({ key: '/' }, slash, input), hits({ key: 'k', ctrlKey: true }, k, input)]).toEqual([false, true]);
  });
});
