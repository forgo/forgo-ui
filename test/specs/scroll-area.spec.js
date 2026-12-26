import '../../src/components/scroll-area/scroll-area.js';
import { suite } from '../harness/core.js';
import { a11yContract, lifecycleContract } from '../harness/conformance.js';

const rows = n => Array.from({ length: n }, (_, i) => `<p id=r${i} style="margin:0;height:30px">Row ${i}</p>`).join('');
const chips = n => Array.from({ length: n }, (_, i) => `<span id=c${i} style="display:inline-block;width:80px;height:24px">Chip ${i}</span>`).join('');
const V = (attrs = '', n = 20) => `<forgo-scroll-area style="height:150px;width:240px" label="Notes" ${attrs}>${rows(n)}</forgo-scroll-area>`;
const H = (attrs = '', n = 12) => `<forgo-scroll-area orientation="horizontal" style="width:300px" ${attrs}>${chips(n)}</forgo-scroll-area>`;
const area = () => document.querySelector('forgo-scroll-area');
const has = s => () => area()._internals.states.has(s);
const frames = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));

suite('forgo-scroll-area', api => {
  const { test } = api;
  lifecycleContract(api, { markup: V() });

  a11yContract(api, {
    variants: { vertical: V(), horizontal: H('buttons'), fits: V('', 2) },
    part: h => h.viewport, role: 'region', name: 'Notes', focusVisible: false,
  });

  test('positioned content (hidden labels) stays inside: it never widens the page', async ({ mount, expect }) => {
    const box = await mount(`<div style="width:200px;overflow:auto"><forgo-scroll-area orientation="horizontal">
      ${'<span style="flex:none;width:120px">x<i style="position:absolute;width:1px;height:1px">hidden</i></span>'.repeat(6)}</forgo-scroll-area></div>`);
    await expect(() => box.scrollWidth).toBe(200);
  });

  test('fades mark the edges with hidden content, following scroll', async ({ mount, expect }) => {
    await mount(V());
    await expect(has('overflowing')).toBe(true);
    await expect(() => [has('start')(), has('end')()]).toEqual([false, true]);
    area().viewport.scrollTop = 100;
    await expect(() => [has('start')(), has('end')()]).toEqual([true, true]);
    area().viewport.scrollTop = 1e6;
    await expect(() => [has('start')(), has('end')()]).toEqual([true, false]);
    await expect(() => getComputedStyle(area().viewport).maskImage).toMatch(/linear-gradient/);
  });

  test('content that fits: no overflow, no fade, no tab stop', async ({ mount, expect }) => {
    await mount(V('', 2));
    await expect(has('overflowing')).toBe(false);
    await expect(() => getComputedStyle(area().viewport).maskImage).toBe('none');
    await expect(() => area().viewport.hasAttribute('tabindex')).toBe(false);
  });

  test('keyboard: an overflowing region without focusable content is a Tab stop and scrolls', async ({ mount, user, expect }) => {
    await mount(`<button id=before>before</button>${V()}`);
    await user.click('#before');
    await user.press('Tab');
    await expect(() => area().viewport).toBeFocused();
    await user.press('End');
    await expect(() => area().viewport.scrollTop > 0).toBe(true);
  });

  test('focusable content inside: the region is not an extra Tab stop', async ({ mount, user, expect }) => {
    await mount(`<button id=before>before</button><forgo-scroll-area style="height:80px" label="L">${rows(10)}<button id=inside>in</button></forgo-scroll-area>`);
    await user.click('#before');
    await user.press('Tab');
    await expect(() => document.getElementById('inside')).toBeFocused();
  });

  test('overflow event reports edges and (track-items) hidden counts', async ({ mount, expect }) => {
    await mount(H('track-items'));
    const events = [];
    area().addEventListener('overflow', e => events.push(e.detail));
    area().viewport.scrollLeft = 400;
    /* 80px chips, 8px gaps, a 300px view at 400: chips 0–3 and 8–11 are out of sight */
    await expect(() => events.at(-1)).toEqual({ start: true, end: true, hiddenStart: 4, hiddenEnd: 4 });
    area().viewport.scrollLeft = 0;
    await expect(() => events.at(-1)).toEqual({ start: false, end: true, hiddenStart: 0, hiddenEnd: 8 });
  });

  test('horizontal: a vertical wheel scrolls sideways, then hands back at the end', async ({ mount, expect }) => {
    await mount(H());
    const v = area().viewport;
    const wheel = dy => v.dispatchEvent(new WheelEvent('wheel', { deltaY: dy, bubbles: true, cancelable: true }));
    const handled = [];
    handled.push(!wheel(120));                              // default prevented = handled here
    await expect(() => v.scrollLeft).toBe(120);
    v.scrollLeft = 1e6;
    handled.push(!wheel(120));                              // at the end: the page may scroll
    area().setAttribute('native-wheel', '');
    v.scrollLeft = 0;
    handled.push(!wheel(120));
    await expect(() => handled).toEqual([true, false, false]);
  });

  test('buttons: beside the row, dimmed at the ends, paging item by item', async ({ mount, user, expect }) => {
    await mount(H('buttons'));
    const btn = s => () => area().shadowRoot.querySelector(`.btn.${s}`);
    const usable = s => () => getComputedStyle(btn(s)()).pointerEvents !== 'none';
    await expect(btn('start')).toBeVisible();                       // there from the start, dimmed: nothing shifts later
    await expect(() => [usable('start')(), usable('end')()]).toEqual([false, true]);
    const width = area().viewport.clientWidth;
    await user.click(btn('end'));
    await expect(() => area().viewport.scrollLeft >= 150).toBe(true);
    await expect(usable('start')).toBe(true);
    await expect(() => area().viewport.clientWidth).toBe(width);
    /* it stopped at the start of a chip, clear of the fade */
    await expect(() => { const v = area().viewport.getBoundingClientRect().left + 24; return [...area().children].some(c => Math.abs(c.getBoundingClientRect().left - v) <= 1); }).toBe(true);
  });

  test('scrollToItem reveals a child clear of the fade, without scrolling the page', async ({ mount, expect }) => {
    await mount(V());
    const y = window.scrollY;
    area().scrollToItem(10, { behavior: 'auto' });
    const v = area().viewport;
    await frames();
    const r = document.getElementById('r10').getBoundingClientRect(), c = v.getBoundingClientRect();
    await expect(() => r.bottom <= c.bottom - 23 && r.top >= c.top).toBe(true);
    await expect(() => window.scrollY).toBe(y);
    area().scrollToItem(document.getElementById('r0'), { behavior: 'auto' });
    await expect(() => v.scrollTop).toBe(0);
  });

  test('RTL: horizontal fades and hidden counts follow the reading direction', async ({ mount, expect }) => {
    await mount(`<div dir="rtl">${H('track-items')}</div>`);
    const events = [];
    area().addEventListener('overflow', e => events.push(e.detail));
    await expect(() => [has('start')(), has('end')(), has('x-left')(), has('x-right')()]).toEqual([false, true, true, false]);
    area().viewport.scrollLeft = -400;
    await expect(() => events.at(-1)?.hiddenStart).toBe(4);
  });

  test('no-fade and scrollbar=hidden', async ({ mount, expect }) => {
    await mount(V('no-fade scrollbar="hidden"'));
    await expect(() => getComputedStyle(area().viewport).maskImage).toBe('none');
    await expect(() => getComputedStyle(area().viewport).scrollbarWidth).toBe('none');
  });

  test('scroll buttons are centred on the row', async ({ mount, expect }) => {
    await mount(H('buttons'));
    const mid = el => { const r = el.getBoundingClientRect(); return r.top + r.height / 2; };
    const end = () => area().shadowRoot.querySelector('.btn.end');
    await expect(() => getComputedStyle(end()).display === 'none').toBe(false);
    await expect(() => Math.abs(mid(end()) - mid(document.getElementById('c0'))) <= 1).toBe(true);
  });
});
