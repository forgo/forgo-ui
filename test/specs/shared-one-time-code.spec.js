import { suite } from '../harness/core.js';
import { allowed, extractCode, readGroups, withSeparators } from '../../src/shared/one-time-code.js';

suite('shared/one-time-code', ({ test, each }) => {
  test('allowed: only what counts; other scripts\' digits are digits', async ({ expect }) => {
    await expect([allowed('12-3 a4'), allowed('١٢٣'), allowed('１２３'), allowed('a1b2', { characters: 'letters' }), allowed('a1-b2', { characters: 'any', uppercase: true }), allowed(null)])
      .toEqual(['1234', '123', '123', 'ab', 'A1B2', '']);
  });

  each([
    ['123456', '123456'], ['123 456', '123456'], ['123-456', '123456'], [' 1 2 3 4 5 6\n', '123456'], ['1234567', '123456'], ['123', '123'],
    ['G-123456 is your Google verification code.', '123456'],
    ['Your code is 482 913. Don’t share it.', '482913'],
    ['Order 99887766: use 482913 to sign in', '482913'],
    ['Call +1 555 010 2030 if this wasn’t you. PIN: 482913', '482913'],
    ['Call 555010 now. Your code: 482913', '482913'],
    ['no numbers here', ''], ['', ''],
  ].map(([text, want]) => ({ text, want })), r => `digits, 6: "${r.text}" → "${r.want}"`, async ({ expect }, { text, want }) => {
    await expect(extractCode(text)).toBe(want);
  });

  each([
    ['K7QX-92', 'K7QX92'], ['Enter K7QX92 to continue', 'K7QX92'], ['please continue to verify', ''], ['Use ABCDEF today', 'ABCDEF'],
  ].map(([text, want]) => ({ text, want })), r => `letters and digits, 6: "${r.text}" → "${r.want}"`, async ({ expect }, { text, want }) => {
    await expect(extractCode(text, { characters: 'any' })).toBe(want);
  });

  each([['8-4-4-4-12', undefined, 32, '8-4-4-4-12'], ['3', undefined, 6, '3,3'], ['3', 7, 7, '3,3,1'], ['5-', 15, 15, '5-5-5'], ['3-3', 12, 12, '3-3-3-3'], ['4 4-4', undefined, 12, '4,4-4'], ['2 / 2', undefined, 4, '2/2'], [null, undefined, 6, '6'], ['', 4, 4, '4'], ['0', undefined, 6, '6'], ['4-\n4', undefined, 8, '4-⏎4'], ['4\\n4', undefined, 8, '4⏎4'], ['4-4\n', 16, 16, '4-4⏎4-4']]
    .map(([text, length, n, want]) => ({ text, length, n, want })), r => `readGroups(${JSON.stringify(r.text)}, ${r.length}): ${r.want}`, async ({ expect }, { text, length, n, want }) => {
    const { length: all, groups } = readGroups(text, length);
    await expect([all, groups.map((g, i) => g.size + (g.after || (i < groups.length - 1 && !g.line ? ',' : '')) + (g.line ? '⏎' : '')).join('')]).toEqual([n, want]);
  });

  test('withSeparators: as far as it is typed; extractCode knows what may stand between', async ({ expect }) => {
    const { groups } = readGroups('2/2/2');
    await expect(['', '12', '123', '123456'].map(c => withSeparators(c, groups))).toEqual(['', '12', '12/3', '12/34/56']);
    await expect([extractCode('Valid to 12/34, thanks', { length: 4, separators: '/' }), extractCode('a]b', { length: 2, characters: 'any', separators: ']' })]).toEqual(['1234', 'ab']);
  });

  test('any length; capitals on request', async ({ expect }) => {
    await expect([extractCode('Your PIN is 0420', { length: 4 }), extractCode('ab12cd34', { length: 8, characters: 'any', uppercase: true })]).toEqual(['0420', 'AB12CD34']);
  });
});
