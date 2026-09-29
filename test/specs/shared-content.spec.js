import { suite } from '../harness/core.js';
import { setContent } from '../../src/shared/content.js';

suite('shared/content', ({ test }) => {
  test('nodes, arrays and text; strings are never parsed as HTML', async ({ mount, expect }) => {
    const el = await mount('<div>old</div>');
    const b = document.createElement('b');
    b.textContent = 'bold';
    await expect(() => [setContent(el, b), el.innerHTML]).toEqual([true, '<b>bold</b>']);
    setContent(el, ['a ', b, 2]);
    await expect(() => el.innerHTML).toBe('a <b>bold</b>2');
    setContent(el, '<img src=x onerror=alert(1)>');
    await expect(() => [el.children.length, el.textContent]).toEqual([0, '<img src=x onerror=alert(1)>']);
  });

  test('null / undefined / false apply nothing and report it (use the default)', async ({ mount, expect }) => {
    const el = await mount('<div>keep</div>');
    await expect(() => [setContent(el, null), setContent(el, undefined), setContent(el, false), el.textContent]).toEqual([false, false, false, 'keep']);
    await expect(() => [setContent(el, ''), el.textContent]).toEqual([true, '']);
  });
});
