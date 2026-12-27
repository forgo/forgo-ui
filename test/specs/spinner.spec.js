import '../../src/index.js';
import { suite } from '../harness/core.js';
import { a11yContract, lifecycleContract } from '../harness/conformance.js';

const said = h => h.shadowRoot.querySelector('[role=status]').textContent, ring = h => h.shadowRoot.querySelector('.ring');
suite('forgo-spinner', api => {
  const { test, each } = api;
  a11yContract(api, { variants: { plain: '<forgo-spinner></forgo-spinner>', named: '<forgo-spinner label="Loading orders"></forgo-spinner>' }, focusVisible: false });
  lifecycleContract(api, { markup: '<forgo-spinner delay="20"></forgo-spinner>', works: async ({ expect }, h) => { await expect(() => said(h)).toBe('Loading'); } });

  test('takes the text\'s color, or an intent\'s; says its label', async ({ mount, expect }) => {
    const h = await mount('<forgo-spinner style="color: rgb(1, 2, 3)" label="Loading orders"></forgo-spinner>');
    await expect(() => [getComputedStyle(ring(h)).borderTopColor, said(h)]).toEqual(['rgb(1, 2, 3)', 'Loading orders']);
    h.removeAttribute('style');
    h.setAttribute('intent', 'danger');
    await expect(() => getComputedStyle(ring(h)).borderTopColor !== getComputedStyle(h.parentElement).color).toBe(true);
  });

  test('delay: a short wait shows and says nothing', async ({ mount, expect }) => {
    const h = await mount('<forgo-spinner delay="150"></forgo-spinner>');
    await expect([getComputedStyle(ring(h)).visibility, said(h)]).toEqual(['hidden', '']);
    await expect(() => [getComputedStyle(ring(h)).visibility, said(h)]).toEqual(['visible', 'Loading']);
  });

  each([['xs', 12], ['sm', 14], ['md', 16], ['lg', 32]].map(([size, px]) => ({ size, px })), r => `size ${r.size}`, async ({ mount, expect }, { size, px }) => {
    const h = await mount(`<forgo-spinner size="${size}"></forgo-spinner>`);
    await expect(() => ring(h).offsetWidth).toBe(px);
  });
});
