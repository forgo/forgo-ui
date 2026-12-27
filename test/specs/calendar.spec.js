import '../../src/index.js';
import { ForgoCalendar } from '../../src/components/calendar/calendar.js';
import { suite } from '../harness/core.js';
import { a11yContract, disabledContract, formControlContract, lifecycleContract, upgradeContract } from '../harness/conformance.js';

const C = (a = '') => `<forgo-calendar locale="en-US" ${a}></forgo-calendar>`;
const td = (h, d) => () => h.shadowRoot.querySelector(`[data-date="${d}"]`);
const at = h => h.shadowRoot.activeElement?.dataset?.date;
suite('forgo-calendar', api => {
  const { test, each } = api;
  upgradeContract(api, { cls: ForgoCalendar, props: { value: '2026-03-01' }, read: el => el.value });
  a11yContract(api, { variants: { day: C('aria-label="Day" value="2026-03-10"'), range: C('aria-label="Stay" range months="2" value="2026-03-10/2026-03-12"') } });
  lifecycleContract(api, { markup: C('aria-label="Day" value="2026-03-10"'), works: async ({ user, expect }, h) => { await user.click(td(h, '2026-03-11')); await expect(() => h.value).toBe('2026-03-11'); } });
  disabledContract(api, { markup: a => C(`aria-label="Day" value="2026-03-10" ${a}`), part: h => h.shadowRoot.querySelector('.calendar'), state: h => h.value, form: { name: 'd', valueAttrs: 'value="2026-03-10"' } });
  formControlContract(api, {
    markup: C, name: 'd', restore: { state: '2026-05-01', value: '2026-05-01' }, initial: { attrs: 'value="2026-03-10"', value: '2026-03-10' },
    change: async ({ user }, h) => { await user.click(td(h, '2026-03-20')); }, changed: '2026-03-20', label: h => h.shadowRoot.querySelector('.calendar'), required: { attrs: 'required' },
  });

  test('keyboard: one stop for the days; choosing leaves you there; one change', async ({ mount, user, expect }) => {
    const h = await mount(C('aria-label="Day" value="2026-03-10"'));
    let n = 0;
    h.addEventListener('change', () => n++);
    h.focus();
    await user.press('ArrowRight');
    await user.press('ArrowDown');
    await user.press('Enter');
    await expect(() => [h.value, at(h), n]).toEqual(['2026-03-18', '2026-03-18', 1]);
    await user.press('PageDown');
    await expect(() => [h.month, at(h)]).toEqual(['2026-04', '2026-04-18']);
  });

  test('several: chosen again is taken away; a form gets each', async ({ mount, user, fixture, expect }) => {
    await mount(C('aria-label="Days" name="d" multiple value="2026-03-10,2026-03-05"'), { form: true });
    const h = fixture.form.querySelector('forgo-calendar');
    await expect(() => h.values).toEqual(['2026-03-05', '2026-03-10']);
    await user.click(td(h, '2026-03-07'));
    await user.click(td(h, '2026-03-10'));
    await expect(() => [h.value, new FormData(fixture.form).getAll('d')]).toEqual(['2026-03-05,2026-03-07', ['2026-03-05', '2026-03-07']]);
    await expect(() => [td(h, '2026-03-07')().getAttribute('aria-selected'), td(h, '2026-03-10')().getAttribute('aria-selected')]).toEqual(['true', 'false']);
  });

  test('a range: two ends in either order; Escape halfway keeps the old one', async ({ mount, user, expect }) => {
    const h = await mount(C('aria-label="Stay" range value="2026-03-10/2026-03-12"'));
    await user.click(td(h, '2026-03-20'));
    await user.press('Escape');
    await expect(() => [h.value, h.shadowRoot.querySelectorAll('.mid').length]).toEqual(['2026-03-10/2026-03-12', 1]);
    await user.click(td(h, '2026-03-20'));
    await user.click(td(h, '2026-03-17'));
    await expect(() => h.value).toBe('2026-03-17/2026-03-20');
  });

  test('marks: a dot and a word; month-change says when to load more', async ({ mount, user, expect }) => {
    const h = await mount(C('aria-label="Day" value="2026-03-10"')), said = [];
    h.addEventListener('month-change', e => said.push(e.detail.month));
    h.marks = { '2026-03-12': 'Release', '2026-03-14': { label: 'Holiday', intent: 'danger' } };
    await expect(() => [td(h, '2026-03-12')().getAttribute('aria-label'), getComputedStyle(td(h, '2026-03-14')(), '::after').width]).toEqual(['Thursday, March 12, 2026, Release', '4px']);
    /* and only a dot, whatever the day itself looks like */
    await user.click(td(h, '2026-03-12'));
    await user.hover(td(h, '2026-03-12'));
    await expect(() => { const c = td(h, '2026-03-12')(), s = getComputedStyle(c, '::after'); return [c.classList.contains('edge'), getComputedStyle(c).backgroundImage, s.width, s.height]; }).toEqual([true, 'none', '4px', '4px']);
    h.marks = d => d.endsWith('-01') && 'First';
    await user.click(h.shadowRoot.querySelector('.next'));
    await expect(() => [said, 'mark' in td(h, '2026-04-01')().dataset]).toEqual([['2026-04'], true]);
    h.month = '2026-12';
    await expect(() => [h.month, said.at(-1)]).toEqual(['2026-12', '2026-12']);
  });

  test('min, max and days of your own can\'t be chosen; one that is there already is invalid', async ({ mount, user, expect }) => {
    const h = await mount(C('aria-label="Day" value="2026-03-10" min="2026-03-05" max="2026-03-25"'));
    h.disabledDate = d => d === '2026-03-11';
    for (const d of ['2026-03-04', '2026-03-26', '2026-03-11']) await user.click(td(h, d), { force: true });
    await expect(() => [h.value, h.validity.valid]).toEqual(['2026-03-10', true]);
    h.value = '2026-03-11';
    await expect(() => h.validity.valid).toBe(false);
  });

  each([{ width: 900, months: 3 }, { width: 520, months: 2 }, { width: 280, months: 1 }], r => `three months asked for in ${r.width}px: ${r.months}`, async ({ mount, expect }, { width, months }) => {
    const wrap = await mount(`<div style="width:${width}px">${C('aria-label="Stay" range months="3" value="2026-03-10/2026-03-12"')}</div>`), h = wrap.firstElementChild;
    await expect(() => [h.shadowRoot.querySelectorAll('[role=grid]').length, h.offsetWidth <= width]).toEqual([months, true]);
  });
});
