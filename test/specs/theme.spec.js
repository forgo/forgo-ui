/**
 * Theme tokens: scoped [data-theme] islands must fully re-resolve — tier-1
 * primitives *and* tier-2 aliases — in both directions, and components inside
 * follow their island, not the page.
 */
import '../../src/components/button/button.js';
import { suite } from '../harness/core.js';

const prop = (el, name) => getComputedStyle(el).getPropertyValue(name).trim();
const bg = el => getComputedStyle(el.shadowRoot.querySelector('button')).backgroundColor;

suite('theme', ({ test }) => {
  test('a light island inside the (dark) page re-resolves tier-2 aliases', async ({ mount, expect }) => {
    const wrap = await mount('<div><div id=page>page</div><div id=island data-theme="light">island</div></div>');
    const page = wrap.querySelector('#page'), island = wrap.querySelector('#island');
    await expect(() => prop(page, '--forgo-surface')).toBe('#1a1a1f');
    await expect(() => prop(island, '--forgo-surface')).toBe('#f1f1f4');
    await expect(() => prop(island, '--forgo-text')).toBe('#18181b');
    await expect(() => prop(island, 'color-scheme')).toBe('light');
  });

  test('a dark island nested in a light scope restores dark tokens (incl. ring, shadow)', async ({ mount, expect }) => {
    const wrap = await mount('<div data-theme="light"><div id=dark data-theme="dark">x</div></div>');
    const dark = wrap.querySelector('#dark');
    await expect(() => prop(dark, '--forgo-surface')).toBe('#1a1a1f');
    await expect(() => prop(dark, '--forgo-ring')).toBe('0 0 0 1px #09090b, 0 0 0 3px #6d9cff');
    await expect(() => prop(dark, '--forgo-shadow-lg')).toBe('0 4px 12px rgba(0, 0, 0, 0.5)');
  });

  test('components follow their island, not the page', async ({ mount, expect }) => {
    const wrap = await mount('<div><forgo-button id=a>Dark</forgo-button><div data-theme="light"><forgo-button id=b>Light</forgo-button></div></div>');
    await expect(() => bg(wrap.querySelector('#a'))).toBe('rgb(26, 26, 31)');
    await expect(() => bg(wrap.querySelector('#b'))).toBe('rgb(241, 241, 244)');
  });
});
