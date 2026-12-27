import { suite } from '../harness/core.js';
import { Offsets } from '../../src/shared/offsets.js';

suite('shared/offsets', ({ test }) => {
  test('tops, total and the row at a point, as heights become known', async ({ expect }) => {
    const o = new Offsets(5, 10);
    await expect([o.top(0), o.top(3), o.total, o.at(0), o.at(9.9), o.at(10), o.at(49), o.at(500), o.at(-5)]).toEqual([0, 30, 50, 0, 0, 1, 4, 4, 0]);
    await expect([o.set(1, 30), o.set(1, 30.2), o.size(1), o.top(2), o.total, o.at(39), o.at(40)]).toEqual([true, false, 30, 40, 70, 1, 2]);
    const none = new Offsets(0);
    await expect([none.total, none.at(5)]).toEqual([0, 0]);
  });
  test('agrees with adding up, for heights of every kind', async ({ expect }) => {
    const heights = Array.from({ length: 777 }, (_, i) => 20 + (i * 37) % 61), o = new Offsets(777, i => heights[i]), wrong = [];
    for (let i = 0; i < 777; i += 5) { heights[i] = 5 + (i % 90); o.set(i, heights[i]); }
    let top = 0;
    heights.forEach((h, i) => { if (Math.abs(o.top(i) - top) > 0.01 || o.at(top + 0.01) !== i || o.at(top + h - 0.01) !== i) wrong.push(i); top += h; });
    await expect([wrong, Math.abs(o.total - top) < 0.01]).toEqual([[], true]);
  });
});
