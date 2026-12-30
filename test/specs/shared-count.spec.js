import { countOf, countSaid, countText } from '../../src/shared/count.js';
import { suite } from '../harness/core.js';

suite('shared/count', ({ test, each }) => {
  each([['7', 7], ['0', 0], [' 12 ', 12], [null, null], ['', null], ['soon', null], ['Infinity', null]].map(([value, is]) => ({ value, is })), r => `countOf(${JSON.stringify(r.value)}) is ${r.is}`, async ({ expect }, { value, is }) => {
    await expect(countOf(value)).toBe(is);
  });
  test('countText: up to max, then that and a plus', async ({ expect }) => {
    await expect([countText(120, '99'), countText(99, 99), countText(0), countText(null), countText(7, 'x'), countText(7, 0)]).toEqual(['99+', '99', '0', '', '7', '7']);
  });
  test('countSaid: all of the number, and what it counts', async ({ expect }) => {
    await expect([countSaid(120, 'unread'), countSaid(null, 'Online'), countSaid(3, null), countSaid(null, '')]).toEqual(['120 unread', 'Online', '3', '']);
  });
});
