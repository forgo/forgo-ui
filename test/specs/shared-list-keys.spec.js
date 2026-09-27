import { nextIndex } from '../../src/shared/list-keys.js';
import { nextRadio } from '../../src/shared/radio-keys.js';
import { suite } from '../harness/core.js';

suite('shared/list-keys', ({ test }) => {
  test('orientation decides which arrows count', async ({ expect }) => {
    await expect(() => [
      nextIndex('ArrowRight', 3, 0, { orientation: 'horizontal' }), nextIndex('ArrowDown', 3, 0, { orientation: 'horizontal' }),
      nextIndex('ArrowDown', 3, 0, { orientation: 'vertical' }), nextIndex('ArrowLeft', 3, 0, { orientation: 'vertical' }),
      nextIndex('ArrowUp', 3, 1), nextIndex('Enter', 3, 1),
    ]).toEqual([1, -1, 1, -1, 0, -1]);
  });

  test('wraps by default; wrap:false stops at the ends', async ({ expect }) => {
    await expect(() => [nextIndex('ArrowRight', 3, 2), nextIndex('ArrowLeft', 3, 0), nextIndex('ArrowRight', 3, 2, { wrap: false }), nextIndex('ArrowLeft', 3, 0, { wrap: false })])
      .toEqual([0, 2, 2, 0]);
  });

  test('skips disabled items, also for Home/End; nothing enabled → -1', async ({ expect }) => {
    const off = new Set([0, 2]);
    const isDisabled = i => off.has(i);
    await expect(() => [nextIndex('ArrowRight', 4, 1, { isDisabled }), nextIndex('ArrowRight', 4, 3, { isDisabled }), nextIndex('Home', 4, 3, { isDisabled }), nextIndex('End', 4, 1, { isDisabled: i => i === 3 })])
      .toEqual([3, 1, 1, 2]);
    await expect(() => nextIndex('ArrowRight', 2, 0, { isDisabled: () => true })).toBe(-1);
  });

  test('RTL mirrors ← → but not ↑ ↓; -1 current starts at the ends', async ({ expect }) => {
    await expect(() => [nextIndex('ArrowLeft', 3, 0, { rtl: true }), nextIndex('ArrowRight', 3, 0, { rtl: true }), nextIndex('ArrowDown', 3, 0, { rtl: true }), nextIndex('ArrowRight', 3, -1), nextIndex('ArrowLeft', 3, -1)])
      .toEqual([1, 2, 1, 0, 2]);
  });

  test('nextRadio: items with disabled flags, RTL option', async ({ expect }) => {
    const items = [{}, { disabled: true }, {}];
    await expect(() => [nextRadio('ArrowRight', items, 0), nextRadio('ArrowLeft', items, 0, { rtl: true }), nextRadio('End', items, 0), nextRadio('x', items, 0)])
      .toEqual([2, 2, 2, -1]);
  });
});
