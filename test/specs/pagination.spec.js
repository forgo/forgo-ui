import '../../src/index.js';
import { suite } from '../harness/core.js';
import { a11yContract, lifecycleContract, upgradeContract } from '../harness/conformance.js';
import { ForgoPagination } from '../../src/components/pagination/pagination.js';

const $ = (h, s) => h.shadowRoot.querySelector(s);
const P = (a = '') => `<forgo-pagination pages="20" ${a}></forgo-pagination>`;
const text = h => [...h.shadowRoot.querySelectorAll('.number, .gap')].map(e => e.textContent).join(' ');
const numbered = (h, n) => [...h.shadowRoot.querySelectorAll('.number')].find(e => e.textContent === String(n));
suite('forgo-pagination', api => {
  const { test, each } = api;
  a11yContract(api, { variants: { buttons: P('page="6"'), links: P('page="6" link="#p{page}"') } });
  upgradeContract(api, { cls: ForgoPagination, props: { page: 3 }, attrs: { pages: '9' }, read: el => el.page });
  lifecycleContract(api, { markup: P('page="2"'), works: async ({ user, expect }, h) => { await user.click($(h, '[part=next]')); await expect(() => h.page).toBe(3); } });

  test('numbers, where you are, and the ends', async ({ mount, expect }) => {
    const h = await mount(P('page="6"'));
    await expect(() => text(h)).toBe('1 … 5 6 7 … 20');
    await expect(() => [$(h, '[aria-current=page]').textContent, $(h, '[part=previous]').getAttribute('aria-label')]).toEqual(['6', 'Previous page']);
    h.page = 1;
    await expect(() => [text(h), $(h, '[part=previous]').getAttribute('aria-disabled')]).toEqual(['1 2 3 4 5 … 20', 'true']);
    const t = await mount('<forgo-pagination total="101" page-size="25" page="99"></forgo-pagination>');
    await expect(() => [t.pages, t.page, text(t)]).toEqual([5, 5, '1 2 3 4 5']);
  });

  test('buttons: change once, focus stays where you pressed, also at the end', async ({ mount, user, expect }) => {
    const h = await mount(P('page="17"')), said = [];
    h.addEventListener('change', () => said.push(h.page));
    await user.click(numbered(h, 18));
    await expect(() => [said.join(), h.shadowRoot.activeElement?.textContent]).toEqual(['18', '18']);
    $(h, '[part=next]').focus();
    await user.press('Enter');
    await user.press('Enter');
    await user.press('Enter');
    await expect(() => [said.join(), h.shadowRoot.activeElement === $(h, '[part=next]')]).toEqual(['18,19,20', true]);
    await user.click($(h, '[aria-current=page]'));
    await expect(said.length).toBe(3);
  });

  test('links: real ones; the browser follows unless you say no', async ({ mount, user, expect }) => {
    const h = await mount(P('page="2" link="#orders-{page}"')), was = location.href;
    await expect(() => [numbered(h, 3).localName, numbered(h, 3).getAttribute('href'), $(h, '[part=next]').getAttribute('href')]).toEqual(['a', '#orders-3', '#orders-3']);
    h.addEventListener('change', e => e.preventDefault());
    await user.click(numbered(h, 3));
    await expect(() => [h.page, location.href]).toEqual([3, was]);
  });

  test('narrow: words instead of numbers; disabled: nothing happens', async ({ mount, user, expect }) => {
    const wrap = await mount(`<div style="width:600px">${P('page="3"')}</div>`), h = wrap.firstElementChild;
    await expect(() => [$(h, '.where').checkVisibility(), numbered(h, 3).checkVisibility()]).toEqual([false, true]);
    wrap.style.width = '240px';
    await expect(() => [$(h, '.where').checkVisibility(), $(h, '.where').textContent, numbered(h, 3).checkVisibility()]).toEqual([true, '3 of 20', false]);
    h.setAttribute('disabled', '');
    await user.click($(h, '[part=next]'), { force: true });
    await expect(h.page).toBe(3);
  });

  each([['sm', 28], ['md', 32], ['lg', 40]].map(([size, px]) => ({ size, px })), r => `size ${r.size} is a control's`, async ({ mount, expect }, { size, px }) => {
    const h = await mount(P(`size="${size}"`));
    await expect(() => numbered(h, 1).offsetHeight).toBe(px);
  });
});
