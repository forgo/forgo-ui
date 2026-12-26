import { suite } from '../harness/core.js';
import { STEPS, type } from '../../src/shared/type.js';

const probe = async (mount, step, vars = '') => {
  const box = await mount(`<div style='${vars}'><p>Words</p></div>`), p = box.firstElementChild;
  p.setAttribute('style', type(step));
  return getComputedStyle(p);
};
suite('shared/type', ({ test, each }) => {
  test('each step is smaller than the one before, and none is under 12px', async ({ mount, expect }) => {
    const sizes = [];
    for (const step of ['display', 'title', 'heading', 'lede', 'body', 'small', 'label']) sizes.push(parseFloat((await probe(mount, step)).fontSize));
    await expect(sizes.every((s, i) => !i || s < sizes[i - 1])).toBe(true);
    await expect(sizes.at(-1) >= 12).toBe(true);
  });
  each(STEPS.map(step => ({ step })), r => `${r.step}: a theme sets its size, weight, leading, tracking and case`, async ({ mount, expect }, { step }) => {
    const s = await probe(mount, step, ['size: 30px', 'weight: 300', 'leading: 2', 'tracking: 3px', 'case: lowercase'].map(v => `--forgo-type-${step}-${v}`).join(';'));
    await expect([s.fontSize, s.fontWeight, s.lineHeight, s.letterSpacing, s.textTransform]).toEqual(['30px', '300', '60px', '3px', 'lowercase']);
  });
  test('headings take the heading font, text doesn\'t; an unknown step is an error', async ({ mount, expect }) => {
    const seen = [];
    for (const step of ['title', 'subheading', 'body', 'label']) seen.push((await probe(mount, step, '--forgo-font-heading: Georgia; --forgo-font-sans: Verdana')).fontFamily);
    await expect(seen).toEqual(['Georgia', 'Georgia', 'Verdana', 'Verdana']);
    let threw = false;
    try { type('huge'); } catch { threw = true; }
    await expect(threw).toBe(true);
  });
});
