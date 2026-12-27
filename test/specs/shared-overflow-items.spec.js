import { suite } from '../harness/core.js';
import { splitItems, OverflowItems } from '../../src/shared/overflow-items.js';

const row = (n, size = 50) => Array.from({ length: n }, (_, i) => [i * size, (i + 1) * size]);
const settle = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));

async function strip(mount, css = '') {
  const v = await mount(`<div style="width:200px;overflow-x:auto;display:flex;${css}">${Array.from({ length: 10 }, (_, i) => `<i data-i=${i} style="flex:none;width:50px;height:20px"></i>`).join('')}</div>`);
  const ids = list => list.map(el => +el.dataset.i);
  return { v, ids };
}

suite('shared/overflow-items', ({ test, each }) => {
  each([
    { name: 'all in view', view: [0, 200], n: 4, want: [[], []] },
    { name: 'some after', view: [0, 200], n: 6, want: [[], [4, 5]] },
    { name: 'both ends', view: [100, 200], n: 6, want: [[0, 1], [4, 5]] },
    { name: 'half cut counts as hidden by default', view: [25, 200], n: 4, want: [[0], []] },
    { name: 'half cut counts as shown at 0.5', view: [25, 200], n: 4, visible: 0.5, want: [[], []] },
  ], r => r.name, async ({ expect }, { view, n, visible, want }) => {
    const { before, after } = splitItems(view, row(n), { visible });
    await expect([before, after]).toEqual(want);
  });

  test('an item larger than the view is in view when it fills it', async ({ expect }) => {
    await expect(splitItems([100, 200], [[0, 400]])).toEqual({ before: [], after: [] });
  });

  test('follows scrolling, once per change; stop() ends it', async ({ mount, expect }) => {
    const { v, ids } = await strip(mount);
    const seen = [];
    const o = new OverflowItems(v, { items: () => [...v.children], onChange: s => seen.push([ids(s.before), ids(s.after)]) });
    o.start();
    await expect(() => seen).toEqual([[[], [4, 5, 6, 7, 8, 9]]]);
    v.scrollLeft = 100;
    await expect(() => seen.at(-1)).toEqual([[0, 1], [6, 7, 8, 9]]);
    o.stop();
    const n = seen.length;
    v.scrollLeft = 300;
    await settle();
    await expect(seen.length).toBe(n);
  });

  test('paging lines up on items, both ways, in both reading directions', async ({ mount, expect }) => {
    for (const dir of ['ltr', 'rtl']) {
      const { v } = await strip(mount, `direction:${dir}`);
      const o = new OverflowItems(v, { items: () => [...v.children] });
      v.scrollLeft = dir === 'rtl' ? -30 : 30;
      o.update();
      o.page(1, { behavior: 'auto' });
      await expect(() => Math.abs(v.scrollLeft)).toBe(200);
      o.page(-1, { behavior: 'auto' });
      await expect(() => Math.abs(v.scrollLeft)).toBe(0);
    }
  });
});
