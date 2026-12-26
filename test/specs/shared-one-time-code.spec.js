import { suite } from '../harness/core.js';
import { allowed, extractCode } from '../../src/shared/one-time-code.js';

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

  test('any length; capitals on request', async ({ expect }) => {
    await expect([extractCode('Your PIN is 0420', { length: 4 }), extractCode('ab12cd34', { length: 8, characters: 'any', uppercase: true })]).toEqual(['0420', 'AB12CD34']);
  });
});
