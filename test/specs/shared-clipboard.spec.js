import { suite } from '../harness/core.js';
import { withClipboard, recordingClipboard } from '../harness/stubs.js';
import { copyText } from '../../src/shared/clipboard.js';

suite('shared/clipboard', ({ test }) => {
  test('uses the async Clipboard API when available', async ({ expect }) => {
    const clip = recordingClipboard();
    const ok = await withClipboard({ writeText: clip.writeText }, () => copyText('hello'));
    await expect(() => [ok, clip.texts]).toEqual([true, ['hello']]);
  });

  test('falls back to execCommand when the API refuses', async ({ expect }) => {
    const copied = [];
    const ok = await withClipboard({
      writeText: async () => { throw new Error('denied'); },
      exec: cmd => { copied.push([cmd, document.activeElement?.value]); return true; },
    }, () => copyText('fallback'));
    await expect(() => [ok, copied]).toEqual([true, [['copy', 'fallback']]]);
  });

  test('falls back when the API is missing; reports failure without throwing; restores focus', async ({ mount, expect }) => {
    const input = await mount('<input id=keep aria-label="keep">');
    input.focus();
    const ok = await withClipboard({ writeText: null, exec: () => false }, () => copyText(42));
    await expect(() => ok).toBe(false);
    await expect(input).toBeFocused();
    await expect(() => document.querySelector('body > textarea')).toBe(null);
  });
});
