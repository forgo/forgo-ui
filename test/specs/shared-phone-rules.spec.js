import { KINDS, readPhone, useRules } from '../../src/shared/phone.js';
import { suite } from '../harness/core.js';
import { EXAMPLES } from '../fixtures/phone-examples.js';

/* the rules are the whole page's, so they're only there while a test needs them */
const strictly = async run => { const { RULES } = await import('../../src/shared/phone-rules.js'); useRules(RULES); try { return run(); } finally { useRules(null); } };

suite('shared/phone-rules', ({ test }) => {
  test('every example is in use, where it says and for what it says', async ({ expect }) => {
    const bad = await strictly(() => EXAMPLES.flatMap(([place, code, kind, digits]) => {
      const p = readPhone(`+${code}${digits}`, { country: place.length === 2 ? place : null });
      return !p.error && p.country === place && p.kind ? [] : [`${place} ${KINDS[kind]} ${digits}: ${p.error ?? `${p.country} ${p.kind}`}`];
    }));
    await expect(bad).toEqual([]);
  });
  test('they know mobile from fixed, and turn away what nobody has', async ({ expect }) => {
    const said = await strictly(() => [['07400 123456', 'GB'], ['020 7946 0958', 'GB'], ['1-800-356-9377', 'US'], ['(555) 555-5555', 'US']].map(([t, country]) => { const p = readPhone(t, { country }); return p.error ?? p.kind; }));
    await expect(said).toEqual(['mobile', 'fixed', 'free', 'not-in-use']);
    await expect(readPhone('07400 123456', { country: 'GB' }).kind).toBe(null);
  });
  test('rules of your own', async ({ expect }) => {
    useRules({ GB: { m: '7400123456' } });
    try { await expect([readPhone('07400 123456', { country: 'GB' }).error, readPhone('07400 123457', { country: 'GB' }).error]).toEqual([null, 'not-in-use']); } finally { useRules(null); }
  });
});
