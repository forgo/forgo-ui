import { suite } from '../harness/core.js';
import { VirtualList } from '../../src/shared/virtual-list.js';

/* a 200px viewport of 20px rows */
async function setup(mount, opts = {}) {
  const viewport = await mount('<div style="height:200px;overflow:auto;width:200px"></div>');
  const built = [];
  const list = new VirtualList(viewport, {
    itemHeight: 20, threshold: 50, overscan: 2,
    render: i => {
      built.push(i);
      const el = document.createElement('div');
      el.id = `row-${i}`;
      el.textContent = `Row ${i}`;
      el.style.cssText = `height:${opts.heightOf ? opts.heightOf(i) : 20}px;box-sizing:border-box;overflow:hidden`;
      return el;
    },
    ...opts,
  });
  return { viewport, list, built };
}
const frame = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));

suite('shared/virtual-list', ({ test }) => {
  test('short lists render every row as plain DOM (no spacer, no posinset)', async ({ mount, expect }) => {
    const { viewport, list } = await setup(mount);
    list.setCount(10);
    await expect(() => [list.virtual, viewport.children.length, viewport.firstElementChild.id]).toEqual([false, 10, 'row-0']);
    await expect(() => list.itemAt(9).hasAttribute('aria-posinset')).toBe(false);
  });

  test('long lists render only the rows in view plus overscan, with posinset / setsize', async ({ mount, expect }) => {
    const { viewport, list } = await setup(mount);
    list.setCount(5000);
    await expect(() => list.virtual).toBe(true);
    await expect(() => viewport.querySelectorAll('[id^=row-]').length).toBe(12);        // 10 in view + 2 overscan
    await expect(() => viewport.scrollHeight).toBe(5000 * 20);
    await expect(() => [list.itemAt(0).getAttribute('aria-posinset'), list.itemAt(0).getAttribute('aria-setsize')]).toEqual(['1', '5000']);
    await expect(() => list.itemAt(100)).toBe(null);
  });

  test('scrolling renders the new window; rows still in view are kept, not rebuilt', async ({ mount, expect }) => {
    const { viewport, list, built } = await setup(mount);
    list.setCount(5000);
    const kept = list.itemAt(5);
    viewport.scrollTop = 60;                                                    // rows 3.. in view
    await frame();
    await expect(() => list.itemAt(5)).toBe(kept);
    viewport.scrollTop = 20000;                                                 // row 1000
    await frame();
    await expect(() => !!list.itemAt(1000) && !list.itemAt(5)).toBe(true);
    await expect(() => Math.round(list.itemAt(1000).getBoundingClientRect().top - viewport.getBoundingClientRect().top)).toBe(0);
    await expect(() => built.length < 60).toBe(true);                           // never built the whole list
  });

  test('scrollToIndex brings a row into view and renders it (above and below)', async ({ mount, expect }) => {
    const { viewport, list } = await setup(mount);
    list.setCount(5000);
    const el = list.scrollToIndex(2500);
    await expect(() => [el?.id, viewport.scrollTop]).toEqual(['row-2500', 2500 * 20 + 20 - 200]);
    list.scrollToIndex(10);
    await expect(() => viewport.scrollTop).toBe(200);
    await expect(() => [list.scrollToIndex(-1), list.scrollToIndex(5000)]).toEqual([null, null]);
  });

  test('header() inserts headings in plain mode (e.g. option groups)', async ({ mount, expect }) => {
    const { viewport, list } = await setup(mount, { header: i => (i % 5 === 0 ? Object.assign(document.createElement('h4'), { textContent: `Group ${i / 5}` }) : null) });
    list.setCount(10);
    await expect(() => [...viewport.children].map(n => n.localName).join(',')).toBe('h4,div,div,div,div,div,h4,div,div,div,div,div');
  });

  test('variable heights: rows are measured; jumping to any row lands exactly', async ({ mount, expect }) => {
    const heightOf = i => (i % 10 === 0 ? 60 : 20);                            // every 10th row is a tall "heading"
    const { viewport, list } = await setup(mount, { heightOf });
    list.setCount(3000);
    for (const i of [1234, 50, 2999, 7]) {
      const el = list.scrollToIndex(i);
      const r = el.getBoundingClientRect(), v = viewport.getBoundingClientRect();
      await expect(() => [el.id, r.top >= v.top - 0.5, r.bottom <= v.bottom + 0.5, Math.round(r.height)]).toEqual([`row-${i}`, true, true, heightOf(i)]);
    }
  });

  test('an itemHeight(i) estimate that matches reality needs no correction: the spacer is exact up front', async ({ mount, expect }) => {
    const heightOf = i => (i % 2 ? 30 : 20);
    const { viewport, list } = await setup(mount, { heightOf, itemHeight: heightOf });
    list.setCount(1000);
    await expect(() => viewport.scrollHeight).toBe(500 * 30 + 500 * 20);
  });

  test('a row resizing after render (fonts, images) is re-measured; the row in view stays put', async ({ mount, expect }) => {
    const { viewport, list } = await setup(mount);
    list.setCount(2000);
    list.scrollToIndex(500);
    viewport.scrollTop = 500 * 20;                                              // row 500 at the top
    await frame();
    await frame();                                                              // browsers differ in which frame hears of a scroll
    const top = () => Math.round(list.itemAt(500).getBoundingClientRect().top - viewport.getBoundingClientRect().top);
    await expect(top).toBe(0);
    list.itemAt(499).style.height = '80px';                                     // the row just above (overscan) grows by 60
    await frame();
    await frame();
    await expect(top).toBe(0);
    await expect(() => viewport.scrollHeight).toBe(2000 * 20 + 60);
  });

  test('refresh re-renders in place; destroy detaches the scroll listener', async ({ mount, expect }) => {
    const { viewport, list, built } = await setup(mount);
    list.setCount(5000);
    const before = built.length;
    list.refresh();
    await expect(() => built.length).toBe(before + 12);
    list.destroy();
    viewport.scrollTop = 40000;
    await frame();
    await expect(() => list.itemAt(2000)).toBe(null);
  });
});
