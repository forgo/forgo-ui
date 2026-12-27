import { suite } from '../harness/core.js';
import { compareValues, foldText, hasWords, missingDecimals, passes, readColumn } from '../../src/shared/cell-values.js';

const read = (texts, o = { locale: 'en-US' }) => { const { type, values } = readColumn(texts, o); return [type, values]; };
suite('shared/cell-values', ({ test, each }) => {
  each([
    { say: ['€1,204.50', '€21', ''], is: ['number', [1204.5, 21, null]] },
    { say: ['1.204,50 €', '21,00 €'], is: ['number', [1204.5, 21]] },
    { say: ['1 204,5', '3'], is: ['number', [1204.5, 3]] },
    { say: ["1'204.5", '3.1'], is: ['number', [1204.5, 3.1]] },
    { say: ['-3', '−4.5', '(12)', '+1'], is: ['number', [-3, -4.5, -12, 1]] },
    { say: ['12%', '3.5%', '–'], is: ['number', [12, 3.5, null]] },
    { say: ['12 kg', '3 kg'], is: ['number', [12, 3]] },
    { say: ['US$ 5', 'US$ 1,000'], is: ['number', [5, 1000]] },
    { say: ['1 kB', '2 MB'], is: ['text', ['1 kB', '2 MB']] },
    { say: ['Room 12', 'Room 3'], is: ['text', ['Room 12', 'Room 3']] },
    { say: ['12', 'n/a'], is: ['text', ['12', 'n/a']] },
    { say: ['', '—'], is: ['text', [null, null]] },
    { say: ['12 of 30', '3 of 9'], is: ['text', ['12 of 30', '3 of 9']] },
    { say: ['192.168.1.1', '10.0.0.1'], is: ['text', ['192.168.1.1', '10.0.0.1']] },
  ], r => `reads ${r.say.join(' | ')}`, async ({ expect }, { say, is }) => { await expect(read(say)).toEqual(is); });

  test('where a column doesn\'t say what "." means, the locale does', async ({ expect }) => {
    await expect([read(['1.204'], { locale: 'en-US' })[1][0], read(['1.204'], { locale: 'de-DE' })[1][0], read(['1.204', '1,5'], { locale: 'en-US' })[1][0]]).toEqual([1.204, 1204, 1204]);
  });

  test('ISO dates; a type that\'s given is kept', async ({ expect }) => {
    const [type, values] = read(['2026-03-10', '2025-12-01T10:00Z', '']);
    await expect([type, values[0] > values[1], values[2]]).toEqual(['date', true, null]);
    await expect(read(['12', 'n/a'], { type: 'number' })).toEqual(['number', [12, null]]);
    await expect(read(['12', '3'], { type: 'text' })).toEqual(['text', ['12', '3']]);
  });

  test('order: empty ones last both ways; words by number, whatever the case or accent', async ({ expect }) => {
    const by = (type, list, o) => [...list].sort(compareValues(type, o));
    await expect(by('number', [3, null, 10, 1])).toEqual([1, 3, 10, null]);
    await expect(by('number', [3, null, 10, 1], { descending: true })).toEqual([10, 3, 1, null]);
    await expect(by('text', ['Item 10', 'item 2', 'Éclair', 'eel', null], { locale: 'en' })).toEqual(['Éclair', 'eel', 'item 2', 'Item 10', null]);
  });

  test('missingDecimals: what each lacks to line up', async ({ expect }) => {
    await expect(missingDecimals(['1.5', '20', '3.25', ''])).toEqual(['0', '.00', '', '']);
    await expect(missingDecimals(['1,5', '20'], ',')).toEqual(['', ',0']);
    await expect([missingDecimals(['1.50', '2.25']), missingDecimals(['1', '2']), missingDecimals(['1.5%', '2%'])]).toEqual([null, null, null]);
  });

  test('filters: chosen values, from and to with whole days, text whatever its accents; words in any order', async ({ expect }) => {
    await expect(['Ada', ' Ada ', 'Grace'].map(t => passes(null, t, { values: ['Ada'] }))).toEqual([true, true, false]);
    await expect([9, 10, 20, 21, null].map(v => passes(v, '', { from: 10, to: 20 }))).toEqual([false, true, true, false, false]);
    await expect([passes(5, '', { from: '' }), passes(5, '', { to: '4' })]).toEqual([true, false]);
    const { values } = readColumn(['2026-03-10', '2026-03-10T23:30', '2026-03-11']);
    await expect(values.map(v => passes(v, '', { from: '2026-03-10', to: '2026-03-10' }))).toEqual([true, true, false]);
    await expect(passes(new Date(2026, 2, 10, 9), '', { from: '2026-03-10', to: '2026-03-10' })).toBe(true);
    await expect([passes(null, 'Éclair', { contains: 'ecl' }), passes(null, 'Rye', { contains: 'ecl' })]).toEqual([true, false]);
    await expect(['slips print', 'print x', ''].map(q => hasWords(foldText('Print the Slips'), q))).toEqual([true, false, true]);
  });
});
