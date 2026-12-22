import { suite } from '../harness/core.js';
import { withClipboard, recordingClipboard } from '../harness/stubs.js';
import { copyText, copyWithFeedback, readText } from '../../src/shared/clipboard.js';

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

  test('copyWithFeedback: done look, announcement, copy event, reset after duration', async ({ mount, expect }) => {
    const host = await mount('<div><p id=live></p></div>');
    const live = host.querySelector('#live');
    const log = [];
    host.addEventListener('copy', e => log.push(['copy', e.detail.text]));
    const clip = recordingClipboard();
    const ok = await withClipboard({ writeText: clip.writeText }, () =>
      copyWithFeedback(host, 'abc', { live, duration: 40, setDone: on => log.push(['done', on]) }));
    await expect(() => [ok, live.textContent]).toEqual([true, 'Copied']);
    await expect(() => log).toEqual([['done', true], ['copy', 'abc'], ['done', false]]);
  });

  test('copyWithFeedback: failure announces and fires copy-error', async ({ mount, expect }) => {
    const host = await mount('<div><p id=live></p></div>');
    const live = host.querySelector('#live');
    let errors = 0;
    host.addEventListener('copy-error', () => errors++);
    const ok = await withClipboard({ writeText: null, exec: () => false }, () => copyWithFeedback(host, 'x', { live, failed: 'Nope' }));
    await expect(() => [ok, errors, live.textContent]).toEqual([false, 1, 'Nope']);
  });

  test('readText never throws: missing or refused API gives an empty string', async ({ expect }) => {
    const desc = Object.getOwnPropertyDescriptor(Navigator.prototype, 'clipboard');
    const got = [];
    try {
      Object.defineProperty(navigator, 'clipboard', { configurable: true, get: () => undefined });
      got.push(await readText());
      Object.defineProperty(navigator, 'clipboard', { configurable: true, get: () => ({ readText: () => Promise.reject(new Error('denied')) }) });
      got.push(await readText());
      Object.defineProperty(navigator, 'clipboard', { configurable: true, get: () => ({ readText: async () => 'pasted' }) });
      got.push(await readText());
    } finally {
      delete navigator.clipboard;
      if (desc && !('clipboard' in navigator)) Object.defineProperty(Navigator.prototype, 'clipboard', desc);
    }
    await expect(() => got).toEqual(['', '', 'pasted']);
  });
});
