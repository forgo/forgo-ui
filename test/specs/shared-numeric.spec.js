import { suite } from '../harness/core.js';
import { clamp, decimalsOf, clean, quantize, isStepMismatch, nearlyEqual, snapEnds, snapToNearest, nearestIndex, sortedStops } from '../../src/shared/numeric.js';

suite('shared/numeric', ({ test }) => {
  test('clamp', async ({ expect }) => {
    await expect(() => [clamp(-1, 0, 10), clamp(5, 0, 10), clamp(11, 0, 10)]).toEqual([0, 5, 10]);
  });

  test('decimalsOf handles plain, fractional and exponent steps', async ({ expect }) => {
    await expect(() => [decimalsOf(5), decimalsOf(0.25), decimalsOf(0.1), decimalsOf(1e-7), decimalsOf(1.5e-3)]).toEqual([0, 2, 1, 7, 4]);
  });

  test('clean removes binary float noise', async ({ expect }) => {
    await expect(() => clean(0.1 + 0.2)).toBe(0.3);
    await expect(() => clean(2.2 * 1000)).toBe(2200);
  });

  test('quantize is float-safe, with and without an origin', async ({ expect }) => {
    await expect(() => quantize(0.30000000000000004, 0.1)).toBe(0.3);
    await expect(() => quantize(0.7, 0.1)).toBe(0.7);
    await expect(() => quantize(17, 5)).toBe(15);
    await expect(() => quantize(18, 5)).toBe(20);
    await expect(() => quantize(4, 2, 1)).toBe(5);          // grid 1,3,5… (round half away)
    await expect(() => quantize(3.3, 0)).toBe(3.3);         // step 0 → untouched
    await expect(() => quantize(1e-9 * 3, 1e-9)).toBe(3e-9);
  });

  test('isStepMismatch', async ({ expect }) => {
    await expect(() => [isStepMismatch(0.3, 0.1), isStepMismatch(4, 2, 1), isStepMismatch(5, 2, 1)]).toEqual([false, true, false]);
  });

  test('nearlyEqual: absolute, relative, ±0', async ({ expect }) => {
    await expect(() => [nearlyEqual(0.1 + 0.2, 0.3), nearlyEqual(1e12, 1e12 + 1), nearlyEqual(1, 1.001), nearlyEqual(0, -0)]).toEqual([true, true, false, true]);
  });

  test('snapEnds makes min and max exactly reachable', async ({ expect }) => {
    await expect(() => [snapEnds(99.99999999999999, 0, 100), snapEnds(1e-15, 0, 100), snapEnds(50, 0, 100)]).toEqual([100, 0, 50]);
  });

  test('snapToNearest: binary search, ties go low, never mutates', async ({ expect }) => {
    const stops = [1, 2, 5, 10];
    const copy = [...stops];
    await expect(() => [snapToNearest(3.4, stops), snapToNearest(3.5, stops), snapToNearest(3.6, stops), snapToNearest(99, stops), snapToNearest(-5, stops)]).toEqual([2, 2, 5, 10, 1]);
    await expect(() => [nearestIndex(7, stops), nearestIndex(1, [])]).toEqual([2, -1]);
    await expect(() => stops).toEqual(copy);
    await expect(() => snapToNearest(3, [])).toBe(3);
  });

  test('sortedStops sorts and de-duplicates a copy', async ({ expect }) => {
    const input = [5, 1, 5, NaN, 2];
    await expect(() => sortedStops(input)).toEqual([1, 2, 5]);
    await expect(() => input.length).toBe(5);
  });
});
