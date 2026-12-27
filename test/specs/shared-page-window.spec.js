import { pageWindow } from '../../src/shared/page-window.js';
import { suite } from '../harness/core.js';

suite('shared/page-window', ({ test }) => {
  test('the ends, where you are, and its neighbours', async ({ expect }) => {
    await expect([pageWindow(6, 20), pageWindow(2, 20), pageWindow(19, 20), pageWindow(2, 5), pageWindow(1, 1), pageWindow(1, 0)])
      .toEqual([[1, null, 5, 6, 7, null, 20], [1, 2, 3, 4, 5, null, 20], [1, null, 16, 17, 18, 19, 20], [1, 2, 3, 4, 5], [1], []]);
  });
  test('always as many places, the page itself always in it, and no gap for a single page', async ({ expect }) => {
    const wrong = [];
    for (const siblings of [0, 1, 2]) for (const pages of [8, 12, 30]) for (let page = 1; page <= pages; page++) {
      const w = pageWindow(page, pages, siblings), want = Math.min(pages, 2 * siblings + 5);
      if (w.length !== want || !w.includes(page) || w.some((n, i) => n === null && w[i + 1] - w[i - 1] <= 2)) wrong.push([page, pages, siblings, w]);
    }
    await expect(wrong).toEqual([]);
  });
});
