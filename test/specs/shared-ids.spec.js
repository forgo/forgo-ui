import { uid } from '../../src/shared/ids.js';
import { suite } from '../harness/core.js';

suite('shared/ids', ({ test }) => {
  test('uid is unique across prefixes and prefixed', async ({ expect }) => {
    const ids = [uid('tab'), uid('tab'), uid('panel'), uid()];
    await expect(() => new Set(ids).size).toBe(4);
    await expect(() => [/^forgo-tab-\d+$/.test(ids[0]), /^forgo-id-\d+$/.test(ids[3])]).toEqual([true, true]);
  });
});
