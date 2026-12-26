import { ownsKey } from '../../src/shared/key-owner.js';
import { suite } from '../harness/core.js';

const make = html => { const t = document.createElement('template'); t.innerHTML = html; return t.content.firstElementChild; };

suite('shared/key-owner', ({ test }) => {
  test('text fields own caret keys only', async ({ expect }) => {
    const input = make('<input>');
    await expect(() => ['ArrowLeft', 'ArrowRight', 'Home', 'End'].every(k => ownsKey(input, k))).toBe(true);
    await expect(() => ownsKey(input, 'ArrowDown')).toBe(false);
    await expect(() => ownsKey(make('<div role="textbox"></div>'), 'ArrowUp')).toBe(false);
  });

  test('multiline text owns every navigation key', async ({ mount, expect }) => {
    for (const html of ['<textarea></textarea>', '<div contenteditable="true"></div>', '<div role="textbox" aria-multiline="true"></div>']) {
      const el = await mount(html);                    // in the page: Safari calls nothing editable outside it
      await expect(() => ownsKey(el, 'ArrowUp') && ownsKey(el, 'End')).toBe(true);
    }
  });

  test('spinbuttons own vertical keys; text spinbuttons also the caret', async ({ expect }) => {
    const spin = make('<div role="spinbutton" tabindex="0"></div>');
    await expect(() => [ownsKey(spin, 'ArrowUp'), ownsKey(spin, 'Home'), ownsKey(spin, 'ArrowLeft')]).toEqual([true, true, false]);
    await expect(() => ownsKey(make('<input role="spinbutton">'), 'ArrowLeft')).toBe(true);
    await expect(() => ownsKey(make('<input type="number">'), 'ArrowDown')).toBe(true);
  });

  test('composite widgets own all arrows', async ({ expect }) => {
    for (const html of ['<div role="slider"></div>', '<button role="radio"></button>', '<select></select>', '<input type="range">', '<div role="treeitem"></div>']) {
      await expect(() => ownsKey(make(html), 'ArrowRight')).toBe(true);
    }
  });

  test('buttons, checkboxes, switches and links own nothing; other keys never', async ({ expect }) => {
    for (const html of ['<button></button>', '<input type="checkbox">', '<button role="switch"></button>', '<a href="#">x</a>']) {
      await expect(() => ownsKey(make(html), 'ArrowRight')).toBe(false);
    }
    await expect(() => ownsKey(make('<textarea></textarea>'), 'Enter')).toBe(false);
    await expect(() => ownsKey(null, 'ArrowLeft')).toBe(false);
  });
});
