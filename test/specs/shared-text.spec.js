import { suite } from '../harness/core.js';
import { dedent } from '../../src/shared/text.js';

suite('shared/text', ({ test }) => {
  test('dedent strips common indentation and blank edge lines', async ({ expect }) => {
    await expect(() => dedent('\n    a\n      b\n\n    c\n  ')).toBe('a\n  b\n\nc');
    await expect(() => dedent('x')).toBe('x');
    await expect(() => dedent('\t\tone\n\t\ttwo')).toBe('one\ntwo');
    await expect(() => dedent('   \n  ')).toBe('');
  });
});
