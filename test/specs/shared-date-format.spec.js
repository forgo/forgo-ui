import { suite } from '../harness/core.js';
import { dateOrder, formatDate, isoPattern, segmentAt, segments, widestDates, knownLocale } from '../../src/shared/date-format.js';

const c = { y: 2026, mo: 10, d: 1, h: 14, mi: 5, s: 9, ns: 123456789 };
const plain = s => s.replace(/\s/g, ' ');       // Intl puts narrow no-break spaces before AM / PM

suite('shared/date-format', ({ test, each }) => {
  each([
    ['', { kind: 'date' }, '2026-10-01'], ['', { kind: 'date', granularity: 'month' }, '2026-10'],
    ['', { kind: 'time', granularity: 'minute' }, '14:05'], ['', { kind: 'datetime', granularity: 'millisecond' }, '2026-10-01 14:05:09.123'],
    ["EEE d MMM yyyy 'at' h:mm a", {}, 'Thu 1 Oct 2026 at 2:05 PM'], ['dd/MM/yy', {}, '01/10/26'], ['EEEE, MMMM d', {}, 'Thursday, October 1'],
    ['long', {}, 'October 1, 2026'], ['d. MMMM yyyy', { locale: 'de' }, '1. Oktober 2026'],
    ['short', { kind: 'time', granularity: 'minute' }, '2:05 PM'], ['medium', { kind: 'date', granularity: 'month' }, 'Oct 2026'],
  ].map(([format, opts, want]) => ({ format, opts, want })), r => `${r.format || 'ISO'} ${JSON.stringify(r.opts)}`, async ({ expect }, { format, opts, want }) => {
    await expect(plain(formatDate(c, format, { locale: 'en-US', ...opts }))).toBe(want);
  });

  test('the segment under the caret, or beside it', async ({ expect }) => {
    const list = segments(c, '', { kind: 'date' });
    await expect([0, 4, 5, 7, 8, 10].map(i => segmentAt(list, i).unit)).toEqual(['year', 'year', 'month', 'month', 'day', 'day']);
    await expect(segmentAt(list, 6)).toEqual({ unit: 'month', text: '10', start: 5, end: 7 });
  });

  test('the order bare numbers are read in comes from the format, else the locale', async ({ expect }) => {
    await expect([dateOrder('d MMM yyyy', 'en-US'), dateOrder('short', 'en-US'), dateOrder('short', 'en-GB'), dateOrder('', 'en-US'), dateOrder('MMM yyyy', 'en')]).toEqual(['dmy', 'mdy', 'dmy', 'mdy', 'ymd']);
    await expect(isoPattern('datetime', 'nanosecond')).toBe('yyyy-MM-dd HH:mm:ss.SSSSSSSSS');
  });

  test('widest texts: no date is longer', async ({ expect }) => {
    const format = 'EEEE d MMMM yyyy', longest = Math.max(...widestDates(format, { locale: 'en' }).map(t => t.length));
    let over = 0;
    for (let mo = 1; mo <= 12; mo++) for (let d = 1; d <= 28; d++) if (formatDate({ y: 2026, mo, d }, format, { locale: 'en' }).length > longest) over++;
    await expect(over).toBe(0);
  });

  test('a language tag that is not one is no locale, rather than an error', async ({ expect }) => {
    await expect(['de', 'EN-us', 'f', '200px', '', null].map(knownLocale)).toEqual(['de', 'en-US', undefined, undefined, undefined, undefined]);
  });
});
