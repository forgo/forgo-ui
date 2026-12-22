import { suite } from '../harness/core.js';
import { flatParent, flatAncestors } from '../../src/shared/flat-tree.js';

suite('shared/flat-tree', ({ test }) => {
  test('slotted content goes up through its slot; shadow content through its host', async ({ mount, expect }) => {
    const host = await mount('<div id=host><p id=kid>x</p></div>');
    const root = host.attachShadow({ mode: 'open' });
    root.innerHTML = '<section id=wrap><slot></slot></section>';
    const kid = host.querySelector('#kid');
    const slot = root.querySelector('slot'), wrap = root.getElementById('wrap');
    await expect(() => flatParent(kid)).toBe(slot);
    await expect(() => flatParent(wrap)).toBe(host);
    await expect(() => flatAncestors(kid).slice(0, 3)).toEqual([slot, wrap, host]);
    await expect(() => flatAncestors(kid).at(-1)).toBe(document.documentElement);
  });

  test('unslotted light DOM uses the plain parent', async ({ mount, expect }) => {
    const el = await mount('<div><span></span></div>');
    await expect(() => flatParent(el.firstChild)).toBe(el);
  });
});
