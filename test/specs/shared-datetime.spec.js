import { suite } from '../harness/core.js';
import { addDays, addMonths, atLeast, civil, compare, daysInMonth, formatISO, offsetAt, parseISO, step, toCivil, toInstant, truncate, validZone, weekday, zoneLabel } from '../../src/shared/datetime.js';

const iso = (c, g = 'minute') => formatISO(c, 'datetime', g);
const at = text => civil(parseISO(text));

suite('shared/datetime', ({ test, each }) => {
  each([
    ['2026-10-01', 'date', 'day', '2026-10-01'], ['2026-10', 'date', 'month', '2026-10'], ['2026', 'date', 'year', '2026'],
    ['14:30', 'time', 'minute', '14:30'], ['14:30:15.5', 'time', 'millisecond', '14:30:15.500'],
    ['2026-10-01T14:30', 'datetime', 'minute', '2026-10-01T14:30:00'],
    ['2026-10-01 14:30:15.123456789', 'datetime', 'nanosecond', '2026-10-01T14:30:15.123456789'],
  ].map(([text, kind, g, want]) => ({ text, kind, g, want })), r => `ISO round trip: ${r.text}`, async ({ expect }, { text, kind, g, want }) => {
    await expect(formatISO(parseISO(text), kind, g)).toBe(want);
  });

  test('offsets are minutes, 0 for Z, null when absent', async ({ expect }) => {
    await expect(['2026-10-01T14:30Z', '2026-10-01T14:30+02:00', '2026-10-01T14:30-0530', '2026-10-01T14:30'].map(t => parseISO(t).offset)).toEqual([0, 120, -330, null]);
  });

  test('what is not a real date or time is null', async ({ expect }) => {
    const bad = ['', null, '2026-13-01', '2026-02-29', '2026-1-1', '24:00', '12:60', '2026-10-01T', 'nope', '2026-10-01T14:30+2'];
    await expect(bad.filter(t => parseISO(t))).toEqual([]);
  });

  test('calendar arithmetic: leap years, month ends, years before 100', async ({ expect }) => {
    await expect([daysInMonth(2024, 2), daysInMonth(2026, 2), daysInMonth(1900, 2), daysInMonth(50, 2)]).toEqual([29, 28, 28, 28]);
    await expect(iso(addMonths(at('2026-01-31'), 1))).toBe('2026-02-28T00:00:00');
    await expect(iso(addMonths(at('2026-01-15'), -1))).toBe('2025-12-15T00:00:00');
    await expect(iso(addDays(at('2026-12-31'), 1))).toBe('2027-01-01T00:00:00');
    await expect(weekday(at('2026-10-01'))).toBe(4);
    await expect([compare(at('2026-10-01'), at('2026-10-02')) < 0, compare({ ...at('2026-10-01'), ns: 2 }, at('2026-10-01'))]).toEqual([true, 2]);
  });

  test('step carries into the larger fields, down to nanoseconds', async ({ expect }) => {
    await expect(iso(step(at('2026-10-01T23:59'), 'minute', 1))).toBe('2026-10-02T00:00:00');
    await expect(iso(step(at('2026-12-31T23:59:59.999999999'), 'nanosecond', 1), 'nanosecond')).toBe('2027-01-01T00:00:00.000000000');
    await expect(iso(step(at('2026-10-01T00:00'), 'millisecond', -1), 'millisecond')).toBe('2026-09-30T23:59:59.999');
    await expect(iso(truncate(at('2026-10-01T14:30:15.123456789'), 'millisecond'), 'nanosecond')).toBe('2026-10-01T14:30:15.123000000');
    await expect([atLeast('second', 'minute'), atLeast('day', 'hour')]).toEqual([true, false]);
  });

  each(['UTC', 'Europe/Paris', 'America/New_York', 'Asia/Kolkata', 'local'].map(zone => ({ zone })), r => `${r.zone}: wall clock → instant → wall clock`, async ({ expect }, { zone }) => {
    for (const t of ['2026-01-15T12:00', '2026-07-15T23:45', '1969-06-01T08:00']) await expect(iso(toCivil(toInstant(at(t), zone), zone))).toBe(`${t}:00`);
  });

  test('clock changes: a skipped time moves on by the gap; a repeated one is the first', async ({ expect }) => {
    await expect(iso(toCivil(toInstant(at('2026-03-29T02:30'), 'Europe/Paris'), 'Europe/Paris'))).toBe('2026-03-29T03:30:00');
    await expect(toInstant(at('2026-10-25T02:30'), 'Europe/Paris').sec).toBe(Date.UTC(2026, 9, 25, 0, 30) / 1000);
    await expect([offsetAt(Date.UTC(2026, 0, 1) / 1000, 'Europe/Paris'), offsetAt(Date.UTC(2026, 6, 1) / 1000, 'Europe/Paris')]).toEqual([60, 120]);
  });

  each([['+02:00', 120, 'GMT+2'], ['-0530', -330, 'GMT-5:30'], ['UTC+2', 120, 'GMT+2'], ['gmt-3', -180, 'GMT-3'], ['Z', 0, 'UTC'], ['+25', null], ['UTC+', null]].map(([zone, off, label]) => ({ zone, off, label })), r => `offset as a zone: ${r.zone}`, async ({ expect }, { zone, off, label }) => {
    await expect(validZone(zone)).toBe(off != null);
    if (off != null) await expect([offsetAt(0, zone), zoneLabel({ sec: 0 }, zone)]).toEqual([off, label]);
  });

  test('zone names', async ({ expect }) => {
    await expect(['UTC', 'local', 'Europe/Paris', 'Mars/Base'].map(validZone)).toEqual([true, true, true, false]);
    await expect(zoneLabel(toInstant(at('2026-10-01'), 'UTC'), 'UTC')).toBe('UTC');
    await expect(zoneLabel(toInstant(at('2026-10-01'), 'Asia/Kolkata'), 'Asia/Kolkata')).toBe('GMT+5:30');
  });
});
