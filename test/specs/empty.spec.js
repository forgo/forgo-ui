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

  test('announce: heard when it appears, when it is shown again, and when it changes; otherwise silent', async ({ mount, expect }) => {
    const live = h => h.shadowRoot.querySelector('[aria-live]')?.textContent ?? null;
    const h = await mount('<forgo-empty announce heading="Nothing found">Try fewer letters.</forgo-empty>');
    await expect(() => live(h)).toBe('Nothing found. Try fewer letters.');
    h.hidden = true;
    h.setAttribute('heading', 'No recipes');
    await new Promise(r => setTimeout(r, 200));
    await expect(live(h)).toBe('Nothing found. Try fewer letters.');
    h.hidden = false;
    await expect(() => live(h)).toBe('No recipes. Try fewer letters.');
    const quiet = await mount('<forgo-empty heading="Nothing yet"></forgo-empty>');
    await new Promise(r => setTimeout(r, 200));
    await expect(live(quiet)).toBe(null);
  });

  test('a frame, and starting at the side', async ({ mount, expect }) => {
    const h = await mount('<forgo-empty style="width:400px" icon="folder" heading="H">x</forgo-empty>'), box = h.shadowRoot.querySelector('.empty'), left = () => Math.round(h.shadowRoot.querySelector('.icon').getBoundingClientRect().left - h.getBoundingClientRect().left);
    await expect(() => left() > 150).toBe(true);
    h.setAttribute('align', 'start');
    await expect(left).toBe(0);
    h.setAttribute('variant', 'outline');
    await expect(() => [getComputedStyle(box).borderTopStyle, left() > 8]).toEqual(['dashed', true]);
  });
});
