import { suite } from '../harness/core.js';
import { normalizeOptions, fold, matchRange, filterOptions, OptionQuery } from '../../src/shared/option-query.js';

const OPTS = normalizeOptions(['Boston', 'San Francisco', 'Austin', 'Seattle', 'New York', 'Zürich', 'Bost']);
const labels = r => r.items.map(o => o.label);
const tick = ms => new Promise(r => setTimeout(r, ms));

suite('shared/option-query', ({ test }) => {
  test('normalizeOptions: strings, numbers and objects', async ({ expect }) => {
    await expect(() => normalizeOptions(['a', 2, { value: 3 }, { value: 'x', label: 'X', disabled: 1 }]))
      .toEqual([{ value: 'a', label: 'a', disabled: false }, { value: '2', label: '2', disabled: false },
        { value: '3', label: '3', disabled: false }, { value: 'x', label: 'X', disabled: true }]);
  });

  test('fold and matchRange are case- and accent-insensitive; ranges map back to the label', async ({ expect }) => {
    await expect(() => fold('Zürich ÉCOLE')).toBe('zurich ecole');
    await expect(() => matchRange('Zürich', 'uri')).toEqual([1, 4]);
    await expect(() => matchRange('San Francisco', 'FRAN')).toEqual([4, 8]);
    await expect(() => [matchRange('Austin', 'x'), matchRange('Austin', '  ')]).toEqual([null, null]);
  });

  test('relevance: starts-with, then word-start, then contains; ties keep order', async ({ expect }) => {
    await expect(() => labels(filterOptions(OPTS, 'bos'))).toEqual(['Boston', 'Bost']);
    await expect(() => labels(filterOptions(OPTS, 'fr'))).toEqual(['San Francisco']);
    await expect(() => labels(filterOptions(OPTS, 'st'))).toEqual(['Boston', 'Austin', 'Bost']);
    await expect(() => labels(filterOptions(OPTS, 's'))).toEqual(['San Francisco', 'Seattle', 'Boston', 'Austin', 'Bost']);
    await expect(() => labels(filterOptions(OPTS, 'zur'))).toEqual(['Zürich']);
  });

  test('an empty query keeps every option; limit caps but total counts all matches; sort=label / none', async ({ expect }) => {
    await expect(() => filterOptions(OPTS, '').items.length).toBe(7);
    const r = filterOptions(OPTS, '', { limit: 3 });
    await expect(() => [labels(r), r.total]).toEqual([['Boston', 'San Francisco', 'Austin'], 7]);
    await expect(() => labels(filterOptions(OPTS, '', { sort: 'label', limit: 3 }))).toEqual(['Austin', 'Bost', 'Boston']);
    await expect(() => labels(filterOptions(OPTS, 's', { sort: 'none' }))).toEqual(['Boston', 'San Francisco', 'Austin', 'Seattle', 'Bost']);
  });

  test('OptionQuery (local): synchronous results', async ({ expect }) => {
    const seen = [];
    const q = new OptionQuery({ options: () => OPTS, limit: 2, onResult: r => seen.push(r) });
    q.run('bo');
    await expect(() => [labels(seen[0]), seen[0].total, seen[0].loading]).toEqual([['Boston', 'Bost'], 2, false]);
  });

  test('OptionQuery (sync source): no loading state; limit applied; debounced unless immediate', async ({ expect }) => {
    const seen = [], asked = [];
    const q = new OptionQuery({ source: (query, { limit }) => { asked.push([query, limit]); return ['a', 'b', 'c']; }, limit: 2, debounce: 30, onResult: r => seen.push(r) });
    q.run('x');
    q.run('xy');
    await expect(() => seen.length).toBe(0);
    await tick(60);
    await expect(() => [asked, labels(seen[0]), seen[0].total, seen[0].loading]).toEqual([[['xy', 2]], ['a', 'b'], 3, false]);
    q.run('', { immediate: true });
    await expect(() => asked.length).toBe(2);
  });

  test('OptionQuery (async source): loading first; a newer query aborts the older one', async ({ expect }) => {
    const seen = [], signals = [];
    const q = new OptionQuery({
      debounce: 0,
      source: (query, { signal }) => { signals.push(signal); return new Promise(r => setTimeout(() => r([`${query}-1`]), query === 'slow' ? 60 : 10)); },
      onResult: r => seen.push(r),
    });
    q.run('slow');
    await tick(5);
    q.run('fast');
    await tick(100);
    await expect(() => signals[0].aborted).toBe(true);
    await expect(() => seen.filter(r => !r.loading).map(r => labels(r)[0])).toEqual(['fast-1']);   // the slow reply was dropped
    await expect(() => seen[0].loading).toBe(true);
  });

  test('OptionQuery: a source error is reported; cancel() drops pending work', async ({ expect }) => {
    const seen = [];
    const q = new OptionQuery({ debounce: 0, source: () => Promise.reject(new Error('down')), onResult: r => seen.push(r) });
    q.run('a');
    await tick(10);
    await expect(() => seen.at(-1).error?.message).toBe('down');
    const q2 = new OptionQuery({ debounce: 20, source: () => ['a'], onResult: r => seen.push(r) });
    const n = seen.length;
    q2.run('a');
    q2.cancel();
    await tick(40);
    await expect(() => seen.length).toBe(n);
  });

  test('first letters, keywords, and words in any order, each after a better match', async ({ expect }) => {
    const opts = normalizeOptions(['Also', 'Ship orders', 'Soap', { value: 'theme', label: 'Theme', keywords: 'dark light' }, 'Print the slips']);
    await expect(() => labels(filterOptions(opts, 'so'))).toEqual(['Soap', 'Ship orders', 'Also']);
    await expect(() => labels(filterOptions(opts, 'light'))).toEqual(['Theme']);
    await expect(() => labels(filterOptions(opts, 'ark'))).toEqual([]);
    await expect(() => labels(filterOptions(opts, 'slips pri'))).toEqual(['Print the slips']);
    await expect(() => labels(filterOptions(opts, 'theme dark'))).toEqual(['Theme']);
  });

  test('add: local at once, then the source\'s after them, none twice; a failing source keeps the local ones', async ({ expect }) => {
    const seen = [];
    const q = new OptionQuery({ options: () => OPTS, add: true, debounce: 0, source: async () => ['Bogotá', 'Boston'], onResult: r => seen.push([labels(r), r.loading, !!r.error]) });
    q.run('bo');
    await expect(() => seen).toEqual([[['Boston', 'Bost'], true, false], [['Boston', 'Bost', 'Bogotá'], false, false]]);
    q.source = async () => { throw new Error('no'); };
    q.run('bo');
    await expect(() => seen.at(-1)).toEqual([['Boston', 'Bost'], false, true]);
  });
});
