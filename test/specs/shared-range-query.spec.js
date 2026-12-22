import { suite } from '../harness/core.js';
import { parseRange } from '../../src/shared/range-query.js';

const t = (q, vars) => parseRange(q)?.test(vars);

suite('shared/range-query', ({ test, each }) => {
  each([
    ['value < 60', 59.9, true], ['value < 60', 60, false], ['value <= 60', 60, true],
    ['60 <= value < 85', 60, true], ['60 <= value < 85', 85, false], ['60 < value <= 85', 85, true], ['60 < value <= 85', 60, false],
    ['value >= 85', 85, true], ['value > 85', 85, false], ['value = 100', 100, true], ['value = 100', 99, false],
    ['85 <= value', 90, true], ['85 > value', 90, false], ['-10 < value < 0', -5, true], ['value > 1e3', 1001, true],
    ['1 > value > 0', 0.5, true],
  ].map(([q, v, want]) => ({ q, v, want })), r => `${r.q} with value=${r.v} → ${r.want}`, async ({ expect }, r) => {
    await expect(() => t(r.q, { value: r.v })).toBe(r.want);
  });

  test('the variable is named: percent / ratio / anything; missing → false', async ({ expect }) => {
    await expect(() => [t('percent >= 90', { percent: 95 }), t('0 < ratio <= 0.5', { ratio: 0.5 }), t('percent >= 90', { value: 95 })]).toEqual([true, true, false]);
    await expect(() => parseRange('Percent > 1').names).toEqual(['percent']);
  });

  each(['', 'value', 'value <> 3', '1 < value > 2', '1 = value < 3', 'value < abc', 'drop table', '5 < 6'].map(q => ({ q })), r => `"${r.q}" is not a range → null`, async ({ expect }, { q }) => {
    await expect(() => parseRange(q)).toBe(null);
  });
});
