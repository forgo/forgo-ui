import '../../src/index.js';
import { suite } from '../harness/core.js';
import { a11yContract, lifecycleContract } from '../harness/conformance.js';

const S = (a = '', inner = '<forgo-step heading="Basket"></forgo-step><forgo-step heading="Address">Where to?</forgo-step><forgo-step heading="Payment"></forgo-step>') => `<forgo-steps aria-label="Checkout" ${a}>${inner}</forgo-steps>`;
const $ = (h, s) => h.shadowRoot.querySelector(s), states = h => h.steps.map(s => ['done', 'current', 'upcoming'].find(x => s.matches(`:state(${x})`)));
suite('forgo-steps', api => {
  const { test, each } = api;
  a11yContract(api, { variants: { row: S('current="2"'), column: S('current="2" orientation="vertical"') }, focusVisible: false });
  lifecycleContract(api, { markup: S('current="2"'), works: async ({ expect }, h) => { h.current = 3; await expect(() => states(h)).toEqual(['done', 'done', 'current']); } });

  test('a list that says what is done and where you are', async ({ mount, expect }) => {
    const h = await mount(S('current="2"'));
    await expect(() => states(h)).toEqual(['done', 'current', 'upcoming']);
    await expect(() => [h._internals.role, h.steps.map(s => s._internals.role).join(), h.steps.map(s => s._internals.ariaCurrent)]).toEqual(['list', 'listitem,listitem,listitem', [null, 'step', null]]);
    await expect(() => h.steps.map(s => $(s, '.name').querySelector('.sr').textContent)).toEqual(['Completed: ', 'Current: ', '']);
    await expect(() => [!!$(h.steps[0], '.mark svg'), $(h.steps[1], '.mark').textContent]).toEqual([true, '2']);
    h.current = 4;
    await expect(() => states(h)).toEqual(['done', 'done', 'done']);
    h.insertAdjacentHTML('beforeend', '<forgo-step heading="Done"></forgo-step>');
    await expect(() => states(h)).toEqual(['done', 'done', 'done', 'current']);
  });

  test('an error, and a heading you can press', async ({ mount, user, expect }) => {
    const h = await mount(S('current="2"', '<forgo-step error><button slot="heading">Basket</button></forgo-step><forgo-step heading="Pay"></forgo-step>'));
    let n = 0;
    h.querySelector('button').addEventListener('click', () => n++);
    await user.click(h.querySelector('button'));
    await expect(() => [n, $(h.steps[0], '.mark').textContent, $(h.steps[0], '.name .sr').textContent]).toEqual([1, '!', 'Needs another look: ']);
  });

  each(['ltr', 'rtl'].map(dir => ({ dir })), r => `a row, a column, and a row without room (${r.dir})`, async ({ mount, expect }, { dir }) => {
    const wrap = await mount(`<div dir="${dir}" style="width:640px">${S('current="2"')}</div>`), h = wrap.firstElementChild, box = (i, s) => $(h.steps[i], s).getBoundingClientRect();
    await expect(() => { const [a, b] = [box(0, '.mark'), box(1, '.mark')]; return dir === 'rtl' ? b.right < a.left : b.left > a.right; }).toBe(true);
    wrap.style.width = '200px';
    await expect(() => [h.matches(':state(narrow)'), box(0, '.heading').width <= 1, box(1, '.heading').width > 20, h.scrollWidth <= 201]).toEqual([true, true, true, true]);
    wrap.style.width = '640px';
    await expect(() => [h.matches(':state(narrow)'), box(0, '.heading').width > 20]).toEqual([false, true]);
    h.setAttribute('orientation', 'vertical');
    await expect(() => Math.abs(box(0, '.mark').left - box(1, '.mark').left) < 1 && box(1, '.mark').top > box(0, '.mark').bottom).toBe(true);
    await expect(() => { const l = box(0, '.line'), m = box(0, '.mark'); return Math.abs((l.left + l.right) / 2 - (m.left + m.right) / 2) < 1 && l.height > 5; }).toBe(true);
  });
});
