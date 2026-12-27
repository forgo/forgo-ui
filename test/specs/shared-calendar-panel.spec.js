import { CalendarPanel, firstDayOf } from '../../src/shared/calendar-panel.js';
import { civil, formatISO, parseISO } from '../../src/shared/datetime.js';
import { suite } from '../harness/core.js';

const day = iso => civil(parseISO(iso)), iso = c => c && formatISO(c, 'date');
suite('shared/calendar-panel', ({ test }) => {
  test('first weekday: said, else the locale\'s', async ({ expect }) => {
    await expect([firstDayOf('3', 'en-US'), firstDayOf(null, 'en-US'), firstDayOf('9', 'de-DE')]).toEqual([3, 0, 1]);
  });

  test('draws, moves, and says what was chosen; the owner keeps the value', async ({ mount, expect }) => {
    const box = await mount('<div></div>'), picked = [], views = [];
    let chosen = [day('2026-03-10'), null];
    const cal = new CalendarPanel(box, {
      config: () => ({ granularity: 'day', range: true, months: 2, locale: 'en-US', min: null, max: null, today: day('2026-03-01'), firstDay: 0, rtl: false }),
      chosen: () => chosen, blocked: d => d === '2026-03-13', mark: d => (d === '2026-03-12' ? { label: 'Party', intent: 'danger' } : null),
      pick: ends => { chosen = ends; picked.push(ends.map(iso).join('/')); cal.paint(); }, view: first => views.push(iso(first).slice(0, 7)),
    });
    cal.open(chosen[0]);
    const td = d => box.querySelector(`[data-date="${d}"]`);
    await expect([box.querySelectorAll('table').length, td('2026-03-12').getAttribute('aria-label'), 'mark' in td('2026-03-12').dataset, td('2026-03-13').getAttribute('aria-disabled')]).toEqual([2, 'Thursday, March 12, 2026, Party', true, 'true']);
    td('2026-03-13').click();
    td('2026-03-20').click();
    td('2026-03-12').click();
    await expect([picked, box.querySelectorAll('.mid').length, td('2026-03-12').classList.contains('from')]).toEqual([['2026-03-12/2026-03-20'], 7, true]);
    box.querySelector('.next').click();
    await expect(views.at(-1)).toBe('2026-04');
  });
});
