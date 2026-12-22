import { suite } from '../harness/core.js';
import { attributeProblems, HTML_GLOBALS, NATIVE_ATTRS } from '../../scripts/attribute-rules.mjs';

const attr = (name, description = 'Ours.') => ({ name, description });

suite('attribute-rules', ({ test, each }) => {
  test('plain component-owned names pass', async ({ expect }) => {
    await expect(() => attributeProblems({ attributes: [attr('size'), attr('variant'), attr('side')] })).toEqual([]);
  });

  each(['title', 'hidden', 'popover', 'inert', 'slot'].map(name => ({ name })), r => `a global (${r.name}) must be forwarded as Native or renamed`, async ({ expect }, { name }) => {
    await expect(() => attributeProblems({ attributes: [attr(name)] }).length).toBe(1);
    await expect(() => attributeProblems({ attributes: [attr(name, 'Native: tooltip.')] })).toEqual([]);
  });

  test('data-* is never component API', async ({ expect }) => {
    await expect(() => attributeProblems({ attributes: [attr('data-size')] })[0]).toMatch(/page author/);
  });

  test('wrapped controls: every overlap says Native or how it differs', async ({ expect }) => {
    const d = { wraps: 'input', attributes: [attr('size', 'Control scale.'), attr('placeholder', 'Placeholder.')] };
    await expect(() => attributeProblems(d).length).toBe(2);
    d.attributes = [attr('size', 'Control scale (not the native size).'), attr('placeholder', 'Native: placeholder.')];
    await expect(() => attributeProblems(d)).toEqual([]);
  });

  test('"Native:" only where there is a native meaning; unknown @wraps is reported', async ({ expect }) => {
    await expect(() => attributeProblems({ attributes: [attr('heading', 'Native: nope.')] })[0]).toMatch(/neither a global/);
    await expect(() => attributeProblems({ wraps: 'marquee', attributes: [] })[0]).toMatch(/unknown native control/);
  });

  test('the lists cover what the library relies on', async ({ expect }) => {
    await expect(() => ['title', 'popover', 'inert', 'autofocus'].every(n => HTML_GLOBALS.has(n))).toBe(true);
    await expect(() => ['input', 'textarea', 'button', 'select'].every(t => NATIVE_ATTRS[t]?.includes('disabled'))).toBe(true);
  });
});
