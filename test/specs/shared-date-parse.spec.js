import { suite } from '../harness/core.js';
import { civil, formatISO } from '../../src/shared/datetime.js';
import { parseLoose, splitRange } from '../../src/shared/date-parse.js';

const now = civil({ y: 2026, mo: 10, d: 1, h: 9, mi: 15 });       // a Thursday
const row = kind => ([text, want, more = {}]) => ({ text, want, kind, ...more });

suite('shared/date-parse', ({ test, each }) => {
  each([
    ...[
      ['2026-10-05', '2026-10-05'], ['tomorrow', '2026-10-02'], ['yesterday', '2026-09-30'], ['+3d', '2026-10-04'], ['in 2 weeks', '2026-10-15'], ['3 days ago', '2026-09-28'],
      ['oct 5', '2026-10-05'], ['5th of October 2027', '2027-10-05'], ['Thu 1 Oct 26', '2026-10-01'], ['may', '2026-05-01'],
      ['friday', '2026-10-02'], ['thursday', '2026-10-01'], ['next thursday', '2026-10-08'], ['last fri', '2026-09-25'],
      ['1/2/2026', '2026-02-01', { order: 'dmy' }], ['1/2/2026', '2026-01-02', { order: 'mdy' }], ['5/11', '2026-11-05', { order: 'dmy' }],
      ['3 mars 2027', '2027-03-03', { locale: 'fr' }], ['1. Oktober 2026', '2026-10-01', { locale: 'de' }],
      ['31/2/2026', null, { order: 'dmy' }], ['2026-13-01', null], ['+2h', null], ['blah', null], ['12', null], ['oct 1 blah', null],
    ].map(row('date')),
    ...[
      ['14:30', '14:30:00.000'], ['2:30pm', '14:30:00.000'], ['2:30 p.m.', '14:30:00.000'], ['12am', '00:00:00.000'], ['9', '09:00:00.000'], ['930', '09:30:00.000'], ['noon', '12:00:00.000'],
      ['14:30:15.25', '14:30:15.250'], ['+90min', '10:45:00.000'], ['now', '09:15:00.000'], ['25:00', null], ['13pm', null], ['tomorrow', null],
    ].map(row('time')),
    ...[
      ['tomorrow 2pm', '2026-10-02T14:00:00.000'], ['oct 5 at 14:30', '2026-10-05T14:30:00.000'], ['5pm', '2026-10-01T17:00:00.000'], ['+1h', '2026-10-01T10:15:00.000'],
      ['1790865000', '2026-10-01T14:30:00.000'], ['1790865000123', '2026-10-01T14:30:00.123'], ['friday', '2026-10-02T00:00:00.000'], ['2026-10-01 25:00', null],
    ].map(row('datetime')),
  ], r => `${r.kind}: "${r.text}"${r.order ? ` ${r.order}` : ''} → ${r.want}`, async ({ expect }, { text, want, kind, order, locale }) => {
    const c = parseLoose(text, { kind, now, order: order || 'ymd', locale: locale || 'en' });
    await expect(c && formatISO(c, kind, kind === 'date' ? 'day' : 'millisecond')).toBe(want);
  });

  test('offsets and epoch timestamps say so; nanoseconds survive', async ({ expect }) => {
    await expect(parseLoose('2026-10-01T14:30:00+02:00', { kind: 'datetime', now }).offset).toBe(120);
    const c = parseLoose('1790865000123456789', { kind: 'datetime', now });
    await expect([c.offset, c.ns]).toEqual([0, 123456789]);
  });

  test('ranges split on a dash with spaces, "to", ".." or an ISO slash, never inside a date', async ({ expect }) => {
    await expect(splitRange('oct 1 – oct 7')).toEqual(['oct 1', 'oct 7']);
    await expect(splitRange('9am to 5pm')).toEqual(['9am', '5pm']);
    await expect(splitRange('-7d .. now')).toEqual(['-7d', 'now']);
    await expect(splitRange('2026-10-01/2026-10-07')).toEqual(['2026-10-01', '2026-10-07']);
    await expect([splitRange('2026-10-01'), splitRange('1/10/2026')]).toEqual([null, null]);
  });
});
