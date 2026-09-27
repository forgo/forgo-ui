import { suite } from '../harness/core.js';
import { linearScale, logScale, validateRange } from '../../src/shared/scale.js';

const near = (a, b) => Math.abs(a - b) < 1e-9;

suite('shared/scale', ({ test }) => {
  test('linear: toPos / fromPos round-trip and clamp', async ({ expect }) => {
    const s = linearScale(-50, 150, 5);
    await expect(() => [s.toPos(-50), s.toPos(50), s.toPos(150), s.toPos(999)]).toEqual([0, 0.5, 1, 1]);
    await expect(() => [s.fromPos(0.25), s.fromPos(-1)]).toEqual([0, -50]);
    await expect(() => s.step).toBe(0.025);
  });

  test('log: decades map evenly; round-trips', async ({ expect }) => {
    const s = logScale(1, 10000);
    await expect(() => [s.toPos(1), s.toPos(100), s.toPos(10000)].every((v, i) => near(v, [0, 0.5, 1][i]))).toBe(true);
    await expect(() => near(s.fromPos(0.25), 10)).toBe(true);
    await expect(() => [0.001, 3, 777, 9999].every(v => { const c = Math.min(1e4, Math.max(1, v)); return near(s.fromPos(s.toPos(c)), c); })).toBe(true);
  });

  test('log: adaptive step ≈150 positions per decade, clamped 100–2000', async ({ expect }) => {
    await expect(() => Math.round(1 / logScale(1, 1e4).step)).toBe(600);
    await expect(() => Math.round(1 / logScale(1, 2).step)).toBe(100);      // tiny range → 100
    await expect(() => Math.round(1 / logScale(1, 1e20).step)).toBe(2000);  // huge range → 2000
  });

  test('log with another base', async ({ expect }) => {
    const s = logScale(1, 1024, 2);
    await expect(() => near(s.toPos(32), 0.5)).toBe(true);
  });

  test('validateRange', async ({ expect }) => {
    await expect(() => [validateRange(0, 10), validateRange(10, 0), validateRange(0, 10, 'log'), validateRange(1, 10, 'log', 1), validateRange(NaN, 1)])
      .toEqual(['', 'max must be greater than min', 'log scale needs min > 0', 'log base must be > 1', 'min and max must be finite numbers']);
  });
});
