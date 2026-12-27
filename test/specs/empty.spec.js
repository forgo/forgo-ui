import '../../src/index.js';
import { suite } from '../harness/core.js';
import { a11yContract } from '../harness/conformance.js';

const $ = (h, s) => h.shadowRoot.querySelector(s), seen = (h, s) => $(h, s).checkVisibility();
suite('forgo-empty', api => {
  const { test } = api;
  a11yContract(api, { variants: { full: '<forgo-empty icon="folder" heading="Nothing yet">Words<forgo-button slot="actions">Add</forgo-button></forgo-empty>', bare: '<forgo-empty heading="Nothing"></forgo-empty>' }, focusVisible: false });

  test('what you leave out takes no room; what you add shows', async ({ mount, expect }) => {
    const h = await mount('<forgo-empty heading="Nothing yet"></forgo-empty>'), all = () => ['.icon', '.heading', '.body', '.actions'].map(s => seen(h, s));
    await expect(all).toEqual([false, true, false, false]);
    h.setAttribute('icon', 'folder');
    h.insertAdjacentHTML('beforeend', 'Words<button slot="actions">Add</button>');
    await expect(all).toEqual([true, true, true, true]);
    await expect(() => [$(h, '.heading').getAttribute('role'), $(h, '.heading').getAttribute('aria-level')]).toEqual(['heading', '3']);
    h.insertAdjacentHTML('beforeend', '<img slot="media" alt="" width="20" height="20">');
    await expect(() => $(h, '.glyph').innerHTML).toBe('');
  });
});
