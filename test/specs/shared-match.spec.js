import { suite } from '../harness/core.js';
import { matchContent } from '../../src/shared/match.js';
import { matchRange } from '../../src/shared/option-query.js';

const parts = el => [...el.childNodes].map(n => (n.localName === 'mark' ? `[${n.textContent}]` : n.textContent)).join('|');

suite('shared/match', ({ test, each }) => {
  each([
    ['San Francisco', [4, 8], 'San |[Fran]|cisco'],
    ['San Francisco', [0, 3], '[San]| Francisco'],
    ['San Francisco', [2, 5], 'Sa|[n F]|rancisco'],
    ['San Francisco', null, 'San Francisco'],
    ['a-b-c', [[0, 1], [4, 5]], '[a]|-b-|[c]'],
    ['abc', [[0, 2], [1, 3]], '[ab]|c'],
  ].map(([text, range, want]) => ({ text, range, want })), r => `${r.text} ${JSON.stringify(r.range)}`, async ({ expect }, { text, range, want }) => {
    const el = matchContent(text, range);
    await expect(parts(el)).toBe(want);
    await expect(el.textContent).toBe(text);            // never changed, spaces included
  });

  test('markup in the text stays text', async ({ expect }) => {
    const el = matchContent('<b>x</b>', [3, 4]);
    await expect([el.querySelector('b'), el.textContent]).toEqual([null, '<b>x</b>']);
  });

  test('matchRange points at the original text past accents and emoji', async ({ expect }) => {
    const at = (s, q) => { const r = matchRange(s, q); return r && s.slice(...r); };
    await expect([at('Café São Paulo', 'sao'), at('👋 hello', 'hel'), at('San Francisco', 'fran'), at('abc', 'z')]).toEqual(['São', 'hel', 'Fran', null]);
  });
});
