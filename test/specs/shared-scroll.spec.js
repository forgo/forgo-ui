import { nearestDelta, revealIn } from '../../src/shared/scroll.js';
import { suite } from '../harness/core.js';

suite('shared/scroll', ({ test }) => {
  test('nearestDelta: 0 inside, negative before, positive after, padding respected', async ({ expect }) => {
    await expect(() => [
      nearestDelta(0, 100, 10, 50),
      nearestDelta(0, 100, -30, -10),
      nearestDelta(0, 100, 90, 130),
      nearestDelta(0, 100, 5, 20, 10),
      nearestDelta(0, 100, 85, 95, 10),
    ]).toEqual([0, -30, 30, -5, 5]);
  });

  test('nearestDelta: an item larger than the view aligns its start', async ({ expect }) => {
    await expect(() => nearestDelta(0, 100, 40, 300)).toBe(40);
  });

  test('revealIn scrolls only the container, not the page', async ({ mount, expect }) => {
    const wrap = await mount(`<div style="height:2000px"><div id=box style="height:100px;overflow:auto;margin-top:50px">
      ${Array.from({ length: 20 }, (_, i) => `<div id=r${i} style="height:30px">row ${i}</div>`).join('')}</div></div>`);
    const box = wrap.querySelector('#box');
    const pageY = window.scrollY;
    revealIn(box, wrap.querySelector('#r10'));
    await expect(() => box.scrollTop).toBe(230);            // row 10 ends at 330; view is 100 tall
    await expect(() => window.scrollY).toBe(pageY);
    revealIn(box, wrap.querySelector('#r2'), { pad: 10 });
    await expect(() => box.scrollTop).toBe(50);
  });
});
