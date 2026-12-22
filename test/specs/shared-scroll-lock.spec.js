import { suite } from '../harness/core.js';
import { lockScroll, scrollLocked } from '../../src/shared/scroll-lock.js';

suite('shared/scroll-lock', ({ test }) => {
  test('locks the page and restores <html> exactly', async ({ expect }) => {
    const html = document.documentElement;
    const before = html.getAttribute('style');
    const release = lockScroll();
    await expect(() => [html.style.overflow, scrollLocked()]).toEqual(['hidden', true]);
    release();
    await expect(() => [html.getAttribute('style'), scrollLocked()]).toEqual([before, false]);
  });

  test('stacked locks release only with the last one, in any order; release is idempotent', async ({ expect }) => {
    const html = document.documentElement;
    const a = lockScroll(), b = lockScroll();
    a();
    a();                                            // idempotent: must not release b's hold
    await expect(() => html.style.overflow).toBe('hidden');
    b();
    await expect(() => [html.style.overflow, scrollLocked()]).toEqual(['', false]);
  });

  test('an existing inline overflow is restored, not cleared', async ({ expect }) => {
    const html = document.documentElement;
    html.style.overflow = 'clip';
    const release = lockScroll();
    release();
    await expect(() => html.style.overflow).toBe('clip');
    html.style.removeProperty('overflow');
    if (!html.getAttribute('style')) html.removeAttribute('style');
  });
});
