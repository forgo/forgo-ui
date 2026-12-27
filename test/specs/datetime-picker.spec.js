import { ForgoDatetimePicker } from '../../src/components/date-picker/datetime-picker.js';
import '../../src/components/date-picker/date-picker.js';
import { suite } from '../harness/core.js';
import { a11yContract, disabledContract, formControlContract, lifecycleContract, upgradeContract } from '../harness/conformance.js';

const markup = attrs => `<forgo-datetime-picker ${attrs}></forgo-datetime-picker>`;
const V = '2026-10-01T14:30:00Z';
const field = h => h.shadowRoot.querySelector('.field');
const button = h => h.shadowRoot.querySelector('.open-btn');
const zone = h => h.shadowRoot.querySelector('.zone').textContent;
const day = (h, d) => () => h.shadowRoot.querySelector(`td[data-date="${d}"]`);
const time = (h, t, end = 0) => () => h.shadowRoot.querySelector(`[data-end="${end}"] [data-time="${t}"]`);

suite('forgo-datetime-picker', api => {
  const { test, each } = api;
  const open = async ({ user, expect }, h) => { await user.click(button(h)); await expect(() => h.open).toBe(true); };
  upgradeContract(api, { cls: ForgoDatetimePicker, props: { value: V }, read: el => el.value, attrs: { 'aria-label': 'M' } });
  lifecycleContract(api, { markup: markup('aria-label="M"'), open, isOpen: h => h.open, works: async (ctx, h) => { await open(ctx, h); await ctx.user.press('Escape'); await ctx.expect(() => h.open).toBe(false); } });
  disabledContract(api, { markup: a => markup(`aria-label="M" value="${V}" ${a}`), part: field, state: h => h.value, form: { name: 'm', valueAttrs: `value="${V}"` }, open: async ({ user }, h) => { await user.click(button(h)); }, isOpen: h => h.open });
  formControlContract(api, {
    restore: { state: '2026-05-01T00:00:00Z', value: '2026-05-01T00:00:00Z' }, markup, name: 'm', initial: { attrs: `value="${V}"`, value: V },
    change: async (ctx, h) => { await open(ctx, h); await ctx.user.press('ArrowRight'); await ctx.user.press('Enter'); await ctx.user.press('Escape'); }, changed: '2026-10-02T14:30:00Z',
    label: field, required: { attrs: 'required' },
  });
  a11yContract(api, { variants: { empty: markup('aria-label="M"'), value: markup(`aria-label="M" value="${V}"`) }, part: field, role: 'textbox', name: 'M' });

  each([
    ['UTC', '2026-10-01 14:30', 'UTC'], ['Europe/Paris', '2026-10-01 16:30', 'GMT+2'], ['Asia/Kolkata', '2026-10-01 20:00', 'GMT+5:30'], ['none', '2026-10-01 14:30', ''],
  ].map(([tz, shown, label]) => ({ tz, shown, label })), r => `time-zone="${r.tz}": the same moment, shown there`, async ({ mount, expect }, { tz, shown, label }) => {
    const h = await mount(markup(`aria-label="M" locale="en" time-zone="${tz}" value="${tz === 'none' ? V.slice(0, -1) : V}"`));
    await expect(() => [field(h).value, zone(h), h.value]).toEqual([shown, label, tz === 'none' ? V.slice(0, -1) : V]);
  });

  test('changing the zone or the format keeps the moment', async ({ mount, expect }) => {
    const h = await mount(markup(`aria-label="M" locale="en-US" value="${V}"`));
    h.setAttribute('time-zone', 'America/New_York');
    h.setAttribute('format', 'd MMM, h:mm a');
    await expect(() => [field(h).value, h.value, h.valueAsDate.toISOString()]).toEqual(['1 Oct, 10:30 AM', V, '2026-10-01T14:30:00.000Z']);
  });

  test('typed: read in the shown zone; a pasted offset or epoch is its own moment', async ({ mount, user, expect }) => {
    const h = await mount(markup('aria-label="M" time-zone="Europe/Paris" granularity="nanosecond"'));
    await user.click(field(h));
    for (const [text, want] of [
      ['oct 1 2026 2pm', '2026-10-01T12:00:00.000000000Z'],
      ['2026-10-01T14:30:00-04:00', '2026-10-01T18:30:00.000000000Z'],
      ['1790865000123456789', '2026-10-01T14:30:00.123456789Z'],
    ]) {
      field(h).select();
      await user.type(text);
      await expect(() => h.value).toBe(want);
    }
    await user.press('Enter');
    await expect(() => field(h).value).toBe('2026-10-01 16:30:00.123456789');
  });

  test('picking a day keeps the time and stays open; picking a time closes', async ctx => {
    const h = await ctx.mount(markup(`aria-label="M" value="${V}"`));
    let changes = 0;
    h.addEventListener('change', () => changes++);
    await open(ctx, h);
    await ctx.user.click(day(h, '2026-10-20'));
    await ctx.expect(() => [h.open, h.value]).toEqual([true, '2026-10-20T14:30:00Z']);
    await ctx.expect(h.shadowRoot.querySelector('.dialog')).toHaveNoA11yViolations();
    await ctx.user.click(time(h, '15:0'));
    await ctx.expect(() => [h.open, h.value, changes]).toEqual([false, '2026-10-20T15:00:00Z', 1]);
  });

  test('by keyboard: Enter on a day goes on to the times, ← back, Enter on a time is the end of it', async ctx => {
    const h = await ctx.mount(markup(`aria-label="M" value="${V}"`)), inner = () => h.shadowRoot.activeElement;
    h.shadowRoot.querySelector('.field').focus();
    await ctx.user.press('Alt+ArrowDown');
    await ctx.user.press('ArrowRight');
    await ctx.user.press('Enter');
    await ctx.expect(() => [h.open, inner().dataset.time]).toEqual([true, '14:30']);
    await ctx.user.press('ArrowLeft');
    await ctx.expect(() => !!inner().dataset.date).toBe(true);
    await ctx.user.press('Enter');
    await ctx.user.press('ArrowDown');
    await ctx.user.press('Enter');
    await ctx.expect(() => [h.open, h.value.slice(10), inner().className]).toEqual([false, 'T15:00:00Z', 'field']);
  });

  test('Tab and Shift+Tab go between the calendar and the times, one stop each', async ctx => {
    const h = await ctx.mount(markup(`aria-label="M" value="${V}"`)), at = () => { const a = h.shadowRoot.activeElement; return a?.dataset?.time ? 'time' : a?.dataset?.date ? 'day' : a?.className; };
    await open(ctx, h);
    for (const [key, where] of [['Tab', 'time'], ['Shift+Tab', 'day'], ['Shift+Tab', 'next'], ['Tab', 'day'], ['Tab', 'time'], ['Tab', 'prev'], ['Shift+Tab', 'time']]) {
      await ctx.user.press(key);
      await ctx.expect(at).toBe(where);
    }
  });

  test('a range submits one ISO interval', async ({ mount, expect }) => {
    const form = await mount(`<form>${markup('aria-label="M" name="m" range value="2026-10-01T00:00Z/2026-10-02T00:00Z"')}</form>`);
    await expect(() => new FormData(form).getAll('m')).toEqual(['2026-10-01T00:00:00Z/2026-10-02T00:00:00Z']);
  });

  test('an unknown zone falls back to UTC, and says so', async ({ mount, expect }) => {
    const warn = console.warn, said = [];
    console.warn = m => said.push(m);
    try {
      const h = await mount(markup(`aria-label="M" time-zone="Mars/Base" value="${V}"`));
      await expect(() => zone(h)).toBe('UTC');
      await expect(said.some(m => m.includes('Mars/Base'))).toBe(true);
    } finally { console.warn = warn; }
  });
});
