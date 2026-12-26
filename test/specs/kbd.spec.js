import '../../src/components/kbd/kbd.js';
import { suite } from '../harness/core.js';
import { a11yContract } from '../harness/conformance.js';
import { parseShortcut, shortcutKeys } from '../../src/shared/shortcut.js';

const caps = h => [...h.shadowRoot.querySelectorAll('.keys kbd')].map(k => k.textContent);
suite('forgo-kbd', api => {
  const { test, each } = api;
  a11yContract(api, { variants: { keys: '<forgo-kbd keys="mod+k"></forgo-kbd>', words: '<forgo-kbd>Esc</forgo-kbd>' }, focusVisible: false });

  each([['mod+k', ['⌘', 'K'], ['Ctrl', 'K']], ['shift+alt+arrowup', ['⌥', '⇧', '↑'], ['Alt', 'Shift', '↑']], ['/', ['/'], ['/']], ['mod', ['⌘'], ['Ctrl']], ['escape', ['Esc'], ['Esc']], ['none', [], []]]
    .map(([keys, mac, pc]) => ({ keys, mac, pc })), r => `"${r.keys}" on a Mac and elsewhere`, async ({ expect }, { keys, mac, pc }) => {
    await expect([true, false].map(m => shortcutKeys(parseShortcut(keys, m), m).map(k => k.cap))).toEqual([mac, pc]);
  });

  test('says the names, shows the signs; one key after another; live', async ({ mount, expect }) => {
    const h = await mount('<forgo-kbd keys="shift+arrowup"></forgo-kbd>');
    await expect(() => h.shadowRoot.querySelector('.sr').textContent).toBe('Shift Up arrow');
    h.keys = 'g i';
    await expect(() => [caps(h), h.shadowRoot.querySelector('.sr').textContent]).toEqual([['G', 'I'], 'G, then I']);
    h.keys = '';
    h.textContent = 'Fn';
    await expect(() => [caps(h), h.shadowRoot.querySelector('.own').hidden]).toEqual([[], false]);
  });
});
