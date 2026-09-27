import { Typeahead } from '../../src/shared/typeahead.js';
import { suite } from '../harness/core.js';

const LABELS = ['Apple', 'Banana', 'Blueberry', 'Cherry', 'blackberry', ''];

suite('shared/typeahead', ({ test }) => {
  const clock = () => { let t = 0; return { now: () => t, tick: ms => { t += ms; } }; };

  test('a single character finds the next item starting with it (case-insensitive)', async ({ expect }) => {
    const c = clock(); const ta = new Typeahead({ now: c.now });
    await expect(() => ta.next('b', LABELS, 0)).toBe(1);
  });

  test('repeating a character cycles through its matches and wraps', async ({ expect }) => {
    const c = clock(); const ta = new Typeahead({ now: c.now });
    const got = [];
    let i = 0;
    for (let k = 0; k < 4; k++) { i = ta.next('b', LABELS, i); got.push(i); c.tick(100); }
    await expect(() => got).toEqual([1, 2, 4, 1]);
  });

  test('a typed prefix narrows the match, and may keep the current item', async ({ expect }) => {
    const c = clock(); const ta = new Typeahead({ now: c.now });
    let i = ta.next('b', LABELS, -1);
    c.tick(100); i = ta.next('l', LABELS, i);
    await expect(() => LABELS[i]).toBe('Blueberry');
    c.tick(100); i = ta.next('a', LABELS, i);
    await expect(() => LABELS[i]).toBe('blackberry');
  });

  test('the buffer resets after the timeout', async ({ expect }) => {
    const c = clock(); const ta = new Typeahead({ now: c.now, timeout: 500 });
    ta.next('c', LABELS, -1);
    c.tick(600);
    await expect(() => ta.next('a', LABELS, 3)).toBe(0);
  });

  test('no match returns -1; empty labels are skipped; isChar', async ({ expect }) => {
    const c = clock(); const ta = new Typeahead({ now: c.now });
    await expect(() => ta.next('z', LABELS, 0)).toBe(-1);
    await expect(() => new Typeahead({ now: c.now }).next('x', [], -1)).toBe(-1);
    await expect(() => [
      Typeahead.isChar({ key: 'a' }), Typeahead.isChar({ key: 'a', ctrlKey: true }),
      Typeahead.isChar({ key: 'ArrowDown' }), Typeahead.isChar({ key: ' ' }),
    ]).toEqual([true, false, false, false]);
    ta.next('a', LABELS, -1);
    await expect(() => Typeahead.isChar({ key: ' ' }, ta)).toBe(true);
  });
});
