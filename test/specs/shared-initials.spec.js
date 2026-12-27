import { hueOf, initials } from '../../src/shared/initials.js';
import { suite } from '../harness/core.js';

suite('shared/initials', ({ test }) => {
  test('first and last word, in any writing; one word, one letter', async ({ expect }) => {
    await expect(['Ada King Lovelace', 'ada', 'ada.lovelace', 'Élodie Ñandú', '山田 太郎', '  ', 'R2 (bot)', null].map(initials)).toEqual(['AL', 'A', 'AL', 'ÉÑ', '山太', '', 'RB', '']);
  });
  test('a color of its own, the same every time', async ({ expect }) => {
    const names = ['Ada', 'Grace', 'Linus', 'Radia', 'Alan', 'Barbara', 'Edsger', 'Margaret'], hues = names.map(hueOf);
    await expect([hueOf('ada ') === hueOf('Ada'), hues.every(h => h >= 0 && h < 360), new Set(hues.map(h => Math.round(h / 12))).size >= 6]).toEqual([true, true, true]);
  });
});
