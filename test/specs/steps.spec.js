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

  /* every word of every name that shows, in one piece */
  const broken = h => h.steps.flatMap(step => {
    const name = $(step, '.name');
    if (name.getBoundingClientRect().width < 2 || $(step, '.heading').classList.contains('sr')) return [];
    const text = [...name.querySelector('slot').childNodes].find(n => n.nodeType === 3) ?? step.querySelector('[slot=heading]').firstChild;
    return [...text.data.matchAll(/\S+/g)].filter(w => { const r = document.createRange(); r.setStart(text, w.index); r.setEnd(text, w.index + w[0].length); return new Set([...r.getClientRects()].map(b => Math.round(b.top))).size > 1; }).map(w => w[0]);
  });
  each(['Basket,Address,Payment', 'Basket,Shipping address,Payment,Done', 'Your details,Verification,Plan,Team,Confirmation'].flatMap(names => ['sm', 'md', 'lg'].map(size => ({ names, size }))), r => `at any width no word is broken and nothing sticks out (${r.names}, ${r.size})`, async ({ mount, expect }, { names, size }) => {
    const wrap = await mount(`<div>${S(`current="2" size="${size}"`, names.split(',').map(n => `<forgo-step heading="${n}"></forgo-step>`).join(''))}</div>`), h = wrap.firstElementChild;
    for (let w = 900; w >= h.steps.length * 50 + 70; w -= 40) {
      wrap.style.width = `${w}px`;
      await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
      const marks = h.steps.map(s => $(s, '.mark').getBoundingClientRect().width);
      await expect([w, broken(h), h.scrollWidth <= w + 1, marks.every(m => Math.abs(m - marks[0]) < 0.5), $(h.steps[1], '.heading').getBoundingClientRect().width > 10]).toEqual([w, [], true, true, true]);
    }
  });

  test('a longer name, or a larger size, is measured again', async ({ mount, expect }) => {
    const wrap = await mount(`<div style="width:420px">${S('current="2"')}</div>`), h = wrap.firstElementChild;
    await expect(() => h.matches(':state(narrow)')).toBe(false);
    h.steps[0].setAttribute('heading', 'Everything in your basket');
    await expect(() => h.matches(':state(narrow)')).toBe(true);
    h.steps[0].setAttribute('heading', 'Basket');
    await expect(() => h.matches(':state(narrow)')).toBe(false);
  });

  each(['ltr', 'rtl'].map(dir => ({ dir })), r => `in a column every mark and every name lines up, the last too (${r.dir})`, async ({ mount, expect }, { dir }) => {
    const h = await mount(`<div dir="${dir}" style="width:500px">${S('current="2" orientation="vertical"')}</div>`).then(w => w.firstElementChild);
    const edge = s => h.steps.map(x => { const r = $(x, s).getBoundingClientRect(); return Math.round(dir === 'rtl' ? r.right : r.left); });
    await expect(() => ['.mark', '.heading'].map(s => new Set(edge(s)).size)).toEqual([1, 1]);
  });
});
