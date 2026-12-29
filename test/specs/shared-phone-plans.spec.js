import { GROUPS, PLANS } from '../../src/shared/phone-plans.js';
import { suite } from '../harness/core.js';

suite('shared/phone-plans', ({ test }) => {
  test('every plan is whole, and every pattern in it is one', async ({ expect }) => {
    const bad = [], tries = (where, pattern) => { try { new RegExp(`^(?:${pattern})$`); } catch { bad.push(`${where}: ${pattern}`); } };
    for (const [place, [code, , lengths, pattern, , strip, , abroad, begins, own, example]] of Object.entries(PLANS)) {
      if (!/^([A-Z]{2}|\+\d{3})$/.test(place) || !(code > 0) || !lengths.length || !lengths.includes(example.length)) bad.push(place);
      for (const p of [pattern, strip, abroad, begins, own]) tries(place, p);
    }
    for (const [code, rows] of Object.entries(GROUPS)) for (const [digits, groups, begins] of rows) { tries(code, digits); tries(code, begins); if (!/\$\d/.test(groups)) bad.push(`${code}: ${groups}`); }
    await expect(bad).toEqual([]);
  });
  test('a code several places share has one main place', async ({ expect }) => {
    const mains = new Map();
    for (const [code, main] of Object.values(PLANS)) mains.set(code, [...(mains.get(code) ?? []), main]);
    await expect([...mains].filter(([, all]) => all.length > 1 && all.filter(Boolean).length !== 1)).toEqual([]);
  });
});
