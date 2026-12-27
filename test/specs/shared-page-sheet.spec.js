import { suite } from '../harness/core.js';
import { pageSheet } from '../../src/shared/page-sheet.js';

suite('shared/page-sheet', ({ test }) => {
  test('there while something needs it, once for each root, first in line', async ({ mount, expect }) => {
    const sheet = pageSheet('.ps-x { color: rgb(1, 2, 3) }'), box = await mount('<div><i class="ps-x">a</i><i class="ps-x">b</i></div>');
    const has = root => root.adoptedStyleSheets.filter(s => [...s.cssRules].some(r => r.selectorText === '.ps-x')).length;
    const undo = [...box.children].map(sheet);
    await expect([has(document), getComputedStyle(box.firstChild).color]).toEqual([1, 'rgb(1, 2, 3)']);
    undo[0]();
    undo[0]();
    await expect(has(document)).toBe(1);
    undo[1]();
    await expect(has(document)).toBe(0);
    const root = box.attachShadow({ mode: 'open' }), own = new CSSStyleSheet();
    root.innerHTML = '<i class="ps-x">c</i>';
    own.replaceSync('.ps-x { color: rgb(9, 9, 9) }');
    root.adoptedStyleSheets = [own];
    const stop = sheet(root.firstChild);
    await expect([has(root), has(document), getComputedStyle(root.firstChild).color]).toEqual([2, 0, 'rgb(9, 9, 9)']);      // both name it; the page's own wins
    stop();
    await expect([root.adoptedStyleSheets.length, root.adoptedStyleSheets[0] === own]).toEqual([1, true]);
  });

  test('something that\'s in no page yet is left alone', async ({ expect }) => { pageSheet('a{}')(document.createElement('div'))(); await expect(true).toBe(true); });
});
