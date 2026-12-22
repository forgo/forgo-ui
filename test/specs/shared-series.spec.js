import { suite } from '../harness/core.js';
import { seriesStops, logTicks, superscript, powerLabel, parseStops } from '../../src/shared/series.js';

suite('shared/series', ({ test }) => {
  test('1-2-5 and E-series stops, float-clean', async ({ expect }) => {
    await expect(() => seriesStops(1, 1000, '1-2-5')).toEqual([1, 2, 5, 10, 20, 50, 100, 200, 500, 1000]);
    await expect(() => seriesStops(1, 100, 'e3')).toEqual([1, 2.2, 4.7, 10, 22, 47, 100]);
    await expect(() => seriesStops(1000, 10000, 'e3')).toEqual([1000, 2200, 4700, 10000]);   // no 2200.0000000000005
    await expect(() => seriesStops(1, 10, 'e12').length).toBe(13);
    await expect(() => seriesStops(0, 10, 'e3')).toEqual([]);                             // needs min > 0
    await expect(() => seriesStops(1, 10, 'nope')).toEqual([]);
  });

  test('log ticks: powers / decades / fine / none', async ({ expect }) => {
    await expect(() => logTicks(1, 1e4, 'powers').map(t => t.label)).toEqual(['1', '10', '100', '1000', '10⁴']);
    await expect(() => logTicks(1, 100, 'decades').map(t => t.value)).toEqual([1, 2, 5, 10, 20, 50, 100]);
    await expect(() => logTicks(1, 100, 'decades').filter(t => t.label).length).toBe(3);
    await expect(() => logTicks(1, 10, 'fine').map(t => t.value)).toEqual([1, 2, 3, 5, 7, 10]);
    await expect(() => logTicks(1, 100, 'none')).toEqual([]);
  });

  test('superscript and power labels', async ({ expect }) => {
    await expect(() => [superscript(3), superscript(-12)]).toEqual(['³', '⁻¹²']);
    await expect(() => [powerLabel(1000), powerLabel(1e6), powerLabel(0.001), powerLabel(0.1), powerLabel(32, 2)]).toEqual(['1000', '10⁶', '10⁻³', '0.1', '2⁵']);
  });

  test('parseStops: values, labels with spaces, sorted, bad entries dropped', async ({ expect }) => {
    await expect(() => parseStops('100, 0, 50:Half way, x:bad')).toEqual([{ value: 0 }, { value: 50, label: 'Half way' }, { value: 100 }]);
    await expect(() => parseStops('')).toEqual([]);
  });
});
