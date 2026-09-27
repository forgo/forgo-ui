import { nextRadio } from '../../src/shared/radio-keys.js';
import { suite } from '../harness/core.js';

suite('shared/radio-keys', ({ test }) => {
  test('arrows wrap and skip disabled; Home/End; unknown keys → -1', async ({ expect }) => {
    const items = [{}, { disabled: true }, {}, {}];
    await expect(() => [
      nextRadio('ArrowRight', items, 0), nextRadio('ArrowDown', items, 3), nextRadio('ArrowUp', items, 0),
      nextRadio('Home', items, 3), nextRadio('End', items, 0), nextRadio('Tab', items, 0),
    ]).toEqual([2, 0, 3, 0, 3, -1]);
  });

  test('no current (-1) acts like the first; all disabled → -1; RTL mirrors ← →', async ({ expect }) => {
    await expect(() => [nextRadio('ArrowRight', [{}, {}], -1), nextRadio('ArrowRight', [{ disabled: true }], 0), nextRadio('ArrowRight', [{}, {}, {}], 1, { rtl: true })])
      .toEqual([1, -1, 0]);
  });
});
