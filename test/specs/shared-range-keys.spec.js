import { rangeKey, sliderKeys, axisKeys } from '../../src/shared/range-keys.js';
import { suite } from '../harness/core.js';

const k = (key, shiftKey = false) => ({ key, shiftKey });

suite('shared/range-keys', ({ test }) => {
  const opts = { min: 0, max: 100, step: 5, ...sliderKeys() };

  test('arrows step on the grid; Shift and Page keys take big steps; Home/End', async ({ expect }) => {
    await expect(() => [
      rangeKey(k('ArrowRight'), 12, opts), rangeKey(k('ArrowUp'), 10, opts), rangeKey(k('ArrowLeft'), 12, opts),
      rangeKey(k('ArrowRight', true), 12, opts), rangeKey(k('PageDown'), 57, opts), rangeKey(k('Home'), 57, opts), rangeKey(k('End'), 3, opts),
    ]).toEqual([15, 15, 5, 60, 5, 0, 100]);
  });

  test('clamps to the limits; other keys return null', async ({ expect }) => {
    await expect(() => [rangeKey(k('ArrowRight'), 99, opts), rangeKey(k('PageDown'), 3, opts), rangeKey(k('Enter'), 50, opts), rangeKey(k('a'), 50, opts)])
      .toEqual([100, 0, null, null]);
  });

  test('key maps: slider mirrors ← → in RTL; axis keys follow one direction', async ({ expect }) => {
    await expect(() => [
      rangeKey(k('ArrowLeft'), 50, { ...opts, ...sliderKeys(true) }),
      rangeKey(k('ArrowUp'), 50, { ...opts, ...axisKeys(false) }),
      rangeKey(k('ArrowDown'), 50, { ...opts, ...axisKeys(true) }),
      rangeKey(k('ArrowLeft'), 50, { ...opts, ...axisKeys(false, true) }),
    ]).toEqual([55, null, 55, 55]);
  });
});
