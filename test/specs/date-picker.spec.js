import { ForgoDatePicker } from '../../src/components/date-picker/date-picker.js';
import '../../src/components/date-picker/date-picker.js';
import { suite } from '../harness/core.js';
import { disabledContract, formControlContract, a11yContract, lifecycleContract, upgradeContract } from '../harness/conformance.js';

const markup = attrs => `<forgo-date-picker ${attrs}></forgo-date-picker>`;
const field = host => host.shadowRoot.querySelector('.field');
const button = host => host.shadowRoot.querySelector('.open-btn');
const dialog = host => host.shadowRoot.querySelector('[role=dialog]');
const grid = host => host.shadowRoot.querySelector('[role=grid]');
const heading = host => host.shadowRoot.querySelector('.heading');
const day = (host, iso) => () => host.shadowRoot.querySelector(`td[data-date="${iso}"]`);
const focusedDate = host => host.shadowRoot.activeElement?.dataset?.date;
const isOpen = host => () => dialog(host).classList.contains('open');

async function openVia({ user, expect }, host) {
  await user.click(button(host));
  await expect(isOpen(host)).toBe(true);
}

suite('forgo-date-picker', api => {
  const { test, each } = api;
  upgradeContract(api, { cls: ForgoDatePicker, props: { value: '2026-03-01' }, read: el => el.value, attrs: { 'aria-label': 'D' } });
  lifecycleContract(api, {
    markup: markup('aria-label="Date"'),
    open: async ({ user, expect }, host) => { await user.click(button(host)); await expect(isOpen(host)).toBe(true); },
    isOpen: host => dialog(host).classList.contains('open'),
    works: async ({ user, expect }, host) => { await user.click(button(host)); await expect(isOpen(host)).toBe(true); await user.press('Escape'); await expect(isOpen(host)).toBe(false); },
  });

  disabledContract(api, {
    markup: a => markup(`aria-label="Due" value="2026-03-15" ${a}`), part: field, state: h => h.value,
    form: { name: 'due', valueAttrs: 'value="2026-03-15"' },
    open: async ({ user }, h) => { await user.click(button(h)); },
    isOpen: h => dialog(h).classList.contains('open'),
  });

  formControlContract(api, {
    restore: { state: '2026-05-01', value: '2026-05-01' },
    markup, name: 'due',
    initial: { attrs: 'value="2026-03-15"', value: '2026-03-15' },
    change: async (ctx, host) => { await openVia(ctx, host); await ctx.user.press('ArrowRight'); await ctx.user.press('Enter'); },
    changed: '2026-03-16',
    label: field,
    required: { attrs: 'required' },
  });

  a11yContract(api, {
    variants: { empty: markup('aria-label="Due"'), 'with value': markup('aria-label="Due" value="2026-03-15"') },
    part: field, role: 'textbox', name: 'Due',
  });

  test('field describes its format; button names the current date', async ({ mount, expect }) => {
    const host = await mount(markup('aria-label="Due" value="2026-03-15" locale="en-US"'));
    await expect(field(host)).toHaveAxState({ description: 'Format: year-month-day, like 2026-03-01' });
    await expect(button(host)).toHaveAccessibleName('Change date, Sunday, March 15, 2026');
    await expect(button(host)).toHaveAttribute('aria-haspopup', 'dialog');
  });

  test('opening: a labelled modal dialog + grid, focus on the selected day', async (ctx) => {
    const host = await ctx.mount(markup('aria-label="Due" value="2026-03-15" locale="en-US"'));
    await openVia(ctx, host);
    await ctx.expect(dialog(host)).toHaveRole('dialog');
    await ctx.expect(dialog(host)).toHaveAccessibleName('March 2026');
    await ctx.expect(grid(host)).toHaveRole('grid');
    await ctx.expect(() => focusedDate(host)).toBe('2026-03-15');
    await ctx.expect(day(host, '2026-03-15')).toHaveAxState({ selected: true });
    await ctx.expect(day(host, '2026-03-15')).toHaveAccessibleName('Sunday, March 15, 2026');
    await ctx.expect(button(host)).toHaveAttribute('aria-expanded', 'true');
    await ctx.expect(dialog(host)).toHaveNoA11yViolations();
  });

  test('grid keys: arrows day/week, Home/End week, PageUp/Down month, Shift+Page year', async (ctx) => {
    const host = await ctx.mount(markup('aria-label="Due" value="2026-03-15" first-day="0" locale="en-US"'));
    await openVia(ctx, host);
    const at = iso => ctx.expect(() => focusedDate(host)).toBe(iso);
    await ctx.user.press('ArrowRight'); await at('2026-03-16');
    await ctx.user.press('ArrowDown'); await at('2026-03-23');
    await ctx.user.press('ArrowLeft'); await at('2026-03-22');
    await ctx.user.press('ArrowUp'); await at('2026-03-15');
    await ctx.user.press('Home'); await at('2026-03-15');          // Sunday = week start
    await ctx.user.press('End'); await at('2026-03-21');
    await ctx.user.press('PageDown'); await at('2026-04-21');
    await ctx.expect(heading(host)).toHaveText('April 2026');
    await ctx.user.press('Shift+PageUp'); await at('2025-04-21');
    await ctx.user.press('PageUp'); await at('2025-03-21');
  });

  test('month change clamps the day (Jan 31 → Feb 28)', async (ctx) => {
    const host = await ctx.mount(markup('aria-label="Due" value="2026-01-31"'));
    await openVia(ctx, host);
    await ctx.user.press('PageDown');
    await ctx.expect(() => focusedDate(host)).toBe('2026-02-28');
  });

  test('Enter picks, closes, returns focus to the button, fires change once', async (ctx) => {
    const host = await ctx.mount(markup('aria-label="Due" value="2026-03-15"'));
    let changes = 0;
    host.addEventListener('change', () => changes++);
    await openVia(ctx, host);
    await ctx.user.press('ArrowDown');
    await ctx.user.press('Enter');
    await ctx.expect(() => host.value).toBe('2026-03-22');
    await ctx.expect(() => field(host).value).toBe('2026-03-22');
    await ctx.expect(isOpen(host)).toBe(false);
    await ctx.expect(button(host)).toBeFocused();
    await ctx.expect(() => changes).toBe(1);
  });

  test('clicking a day picks it', async (ctx) => {
    const host = await ctx.mount(markup('aria-label="Due" value="2026-03-15"'));
    await openVia(ctx, host);
    await ctx.user.click(day(host, '2026-03-04'));
    await ctx.expect(() => host.value).toBe('2026-03-04');
  });

  test('prev/next buttons change month; the heading is announced', async (ctx) => {
    const host = await ctx.mount(markup('aria-label="Due" value="2026-03-15" locale="en-US"'));
    await openVia(ctx, host);
    await ctx.user.click(() => host.shadowRoot.querySelector('.next'));
    await ctx.expect(heading(host)).toHaveText('April 2026');
    await ctx.expect(heading(host)).toHaveAttribute('aria-live', 'polite');
    await ctx.user.click(() => host.shadowRoot.querySelector('.prev'));
    await ctx.user.click(() => host.shadowRoot.querySelector('.prev'));
    await ctx.expect(heading(host)).toHaveText('February 2026');
  });

  test('Escape closes and returns focus to the button; value unchanged', async (ctx) => {
    const host = await ctx.mount(markup('aria-label="Due" value="2026-03-15"'));
    await openVia(ctx, host);
    await ctx.user.press('ArrowRight');
    await ctx.user.press('Escape');
    await ctx.expect(isOpen(host)).toBe(false);
    await ctx.expect(button(host)).toBeFocused();
    await ctx.expect(() => host.value).toBe('2026-03-15');
  });

  test('Tab / Shift+Tab cycle inside the dialog', async (ctx) => {
    const host = await ctx.mount(`<button id=before>b</button>${markup('aria-label="Due" value="2026-03-15"')}<button id=after>a</button>`);
    const dp = document.querySelector('forgo-date-picker');
    await openVia(ctx, dp);
    const where = () => { const a = dp.shadowRoot.activeElement; return a?.dataset?.date ? 'day' : a?.className; };
    await ctx.user.press('Tab');
    await ctx.expect(where).toBe('prev');
    await ctx.user.press('Shift+Tab');
    await ctx.expect(where).toBe('day');
    await ctx.user.press('Shift+Tab');
    await ctx.expect(where).toBe('next');
    await ctx.expect(isOpen(dp)).toBe(true);
    void host;
  });

  test('min / max: out-of-range days are disabled, unpickable, and navigation clamps', async (ctx) => {
    const host = await ctx.mount(markup('aria-label="Due" value="2026-03-15" min="2026-03-10" max="2026-03-20"'));
    await openVia(ctx, host);
    await ctx.expect(day(host, '2026-03-09')).toHaveAttribute('aria-disabled', 'true');
    await ctx.user.click(day(host, '2026-03-09'));
    await ctx.expect(() => host.value).toBe('2026-03-15');
    await ctx.user.press('PageDown');
    await ctx.expect(() => focusedDate(host)).toBe('2026-03-20');
  });

  test('typing: valid dates submit; bad input and out-of-range are invalid', async ({ mount, user, fixture, expect }) => {
    const host = await mount(markup('name="due" aria-label="Due" min="2026-01-01" max="2026-12-31"'), { form: true });
    await user.click(field(host));
    await user.type('2026-07-04');
    await expect(fixture.form).toHaveFormValue('due', '2026-07-04');
    await expect(host).toBeValid();
    await user.fill(field(host), '2026-13-40');
    await expect(host).not.toBeValid();
    await expect(() => host.validity.badInput).toBe(true);
    await expect(field(host)).toHaveAxState({ invalid: true });
    await user.fill(field(host), '2025-12-31');
    await expect(() => host.validity.rangeUnderflow).toBe(true);
    await user.fill(field(host), '2027-01-01');
    await expect(() => host.validity.rangeOverflow).toBe(true);
  });

  test('opening an empty picker focuses today', async (ctx) => {
    const host = await ctx.mount(markup('aria-label="Due"'));
    await openVia(ctx, host);
    const t = new Date();
    const iso = `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;
    await ctx.expect(() => focusedDate(host)).toBe(iso);
    await ctx.expect(day(host, iso)).toHaveAttribute('aria-current', 'date');
  });

  test('outside click closes without stealing focus', async (ctx) => {
    await ctx.mount(`<input id=elsewhere aria-label="elsewhere">${markup('aria-label="Due" value="2026-03-15"')}`);
    const host = document.querySelector('forgo-date-picker');
    await openVia(ctx, host);
    await ctx.user.click('#elsewhere');
    await ctx.expect(isOpen(host)).toBe(false);
    await ctx.expect(() => document.activeElement?.id).toBe('elsewhere');
  });

  each([{ locale: 'en-US', fd: '0', first: 'Sun' }, { locale: 'en-GB', fd: '1', first: 'Mon' }, { locale: 'de-DE', fd: '1', first: 'Mo' }],
    r => `locale ${r.locale}, first-day=${r.fd}: headers start on ${r.first}`,
    async (ctx, { locale, fd, first }) => {
      const host = await ctx.mount(markup(`aria-label="Due" value="2026-03-15" locale="${locale}" first-day="${fd}"`));
      await openVia(ctx, host);
      await ctx.expect(() => host.shadowRoot.querySelector('th').textContent.replace('.', '')).toBe(first);
    });

  test('RTL: the calendar grid mirrors ← →', async ({ mount, user, expect }) => {
    await mount('<div dir="rtl">' + markup('aria-label="D" value="2026-03-15"') + '</div>');
    const h = document.querySelector('forgo-date-picker');
    await user.click(button(h));
    await expect(() => focusedDate(h)).toBe('2026-03-15');
    await user.press('ArrowLeft');
    await expect(() => focusedDate(h)).toBe('2026-03-16');
    await user.press('ArrowRight');
    await expect(() => focusedDate(h)).toBe('2026-03-15');
    await user.press('Escape');
  });

  test('the whole date shows without scrolling, at every size; width overrides', async ({ mount, expect }) => {
    for (const size of ['sm', 'md', 'lg']) {
      const host = await mount(`<forgo-date-picker aria-label="D" size="${size}" value="2026-10-01"></forgo-date-picker>`);
      const f = host.shadowRoot.querySelector('.field');
      await expect(() => f.scrollWidth <= f.clientWidth).toBe(true);
    }
    const wide = await mount('<forgo-date-picker aria-label="D" width="260"></forgo-date-picker>');
    await expect(() => Math.round(wide.shadowRoot.querySelector('.control').getBoundingClientRect().width)).toBe(260);
  });

  /* ── typing ── */
  test('typing shows what it will become; Enter accepts it, then submits', async ({ mount, user, expect }) => {
    const form = await mount(`<form>${markup('aria-label="Due" name="d" locale="en-US"')}<button></button></form>`);
    const host = form.querySelector('forgo-date-picker'), preview = () => host.shadowRoot.querySelector('.preview');
    let submits = 0;
    form.addEventListener('submit', e => { e.preventDefault(); submits++; });
    await user.click(field(host));
    await user.type('oct 1 2026');
    await expect(preview).toHaveText('Thursday, October 1, 2026');
    await expect(() => preview().classList.contains('open')).toBe(true);
    await user.press('Enter');
    await expect(() => [field(host).value, preview().classList.contains('open'), submits]).toEqual(['2026-10-01', false, 0]);
    await user.press('Enter');
    await expect(() => submits).toBe(1);
  });

  test('leaving the field accepts it too, with one change event; nonsense stays, invalid', async ({ mount, user, expect }) => {
    const wrap = await mount(`<div>${markup('aria-label="Due" format="d MMM yyyy" locale="en-US"')}<button>Next</button></div>`);
    const host = wrap.firstElementChild;
    let changes = 0;
    host.addEventListener('change', () => changes++);
    await user.click(field(host));
    await user.type('2026-10-05');
    await user.click(wrap.lastElementChild);
    await expect(() => [field(host).value, host.value, changes]).toEqual(['5 Oct 2026', '2026-10-05', 1]);
    field(host).select();
    await user.type('soonish');
    await user.click(wrap.lastElementChild);
    await expect(() => [field(host).value, host.value, host.validity.badInput]).toEqual(['soonish', '', true]);
  });

  test('↑ / ↓ change the part under the caret, Shift by ten, within min and max', async ({ mount, user, expect }) => {
    const host = await mount(markup('aria-label="Due" value="2026-01-31" max="2026-03-05"'));
    field(host).focus();
    field(host).setSelectionRange(6, 6);
    await user.press('ArrowUp');
    await expect(() => host.value).toBe('2026-02-28');
    await expect(() => [field(host).selectionStart, field(host).selectionEnd]).toEqual([5, 7]);
    field(host).setSelectionRange(10, 10);
    await user.press('Shift+ArrowDown');
    await expect(() => host.value).toBe('2026-02-18');
    field(host).setSelectionRange(0, 0);
    await user.press('ArrowUp');
    await expect(() => host.value).toBe('2026-03-05');
  });

  test('tabbed in: ↑ / ↓ change the day; ← / → go from part to part; a plain caret stays a caret', async ({ mount, user, expect }) => {
    await mount(`<button id=before>b</button>${markup('aria-label="Due" value="2026-03-15"')}`);
    const host = document.querySelector('forgo-date-picker'), f = field(host), part = () => f.value.slice(f.selectionStart, f.selectionEnd);
    await user.click('#before');
    await user.press('Tab');
    f.select();                                                   // Tab selects all of it (not in every browser under test)
    await user.press('ArrowUp');
    await expect(() => [host.value, part()]).toEqual(['2026-03-16', '16']);
    await user.press('ArrowLeft');
    await expect(part).toBe('03');
    await user.press('ArrowDown');
    await expect(() => host.value).toBe('2026-02-16');
    await user.press('ArrowLeft');
    await user.press('ArrowLeft');
    await expect(part).toBe('2026');                              // no further
    await user.press('ArrowRight');
    await user.type('11');
    await expect(() => host.value).toBe('2026-11-16');
    f.select();
    await user.press('ArrowRight');
    await expect(part).toBe('2026');
    f.setSelectionRange(3, 3);
    await user.press('ArrowRight');
    await expect(() => [f.selectionStart, f.selectionEnd]).toEqual([4, 4]);
  });

  test('↑ in an empty field starts from today; a range moves from one end into the other', async ({ mount, user, expect }) => {
    const host = await mount(markup('aria-label="Due"')), d = new Date(), pad = n => String(n).padStart(2, '0');
    field(host).focus();
    await user.press('ArrowUp');
    await expect(() => host.value).toBe(`${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`);
    const r = await mount(markup('aria-label="P" range value="2026-03-10/2026-03-12"')), f = field(r);
    f.focus();
    f.setSelectionRange(8, 10);
    await user.press('ArrowRight');
    await expect(() => [f.selectionStart, f.value.slice(f.selectionStart, f.selectionEnd)]).toEqual([13, '2026']);
    await user.press('ArrowUp');
    await expect(() => r.value).toBe('2026-03-10/2027-03-12');
  });

  test('closing goes back to where you were: the field, or the button', async ({ mount, user, expect }) => {
    const host = await mount(markup('aria-label="Due" value="2026-03-15"'));
    for (const key of ['Escape', 'Enter', 'Alt+ArrowUp']) {
      field(host).focus();
      await user.press('Alt+ArrowDown');
      await expect(isOpen(host)).toBe(true);
      await user.press(key);
      await expect(isOpen(host)).toBe(false);
      await expect(field(host)).toBeFocused();
    }
    button(host).focus();
    await user.press('ArrowDown');
    await expect(isOpen(host)).toBe(true);
    await user.press('Escape');
    await expect(button(host)).toBeFocused();
  });

  each(['', 'full', 'EEEE d MMMM yyyy'].map(format => ({ format })), r => `the field fits its longest text (${r.format || 'ISO'}), and never resizes`, async ({ mount, expect }, { format }) => {
    const host = await mount(markup(`aria-label="Due" locale="en-US" format="${format}"`));
    const w = host.offsetWidth;
    for (const v of ['2026-05-01', '2026-09-23']) {
      host.value = v;
      await expect(() => field(host).scrollWidth <= field(host).clientWidth).toBe(true);
      await expect(() => host.offsetWidth).toBe(w);
    }
  });

  /* ── ranges ── */
  test('a range: two months, start then end in either order, one change', async (ctx) => {
    const host = await ctx.mount(markup('aria-label="Period" range value="2026-03-10/2026-03-12"'));
    let changes = 0;
    host.addEventListener('change', () => changes++);
    await openVia(ctx, host);
    await ctx.expect(() => host.shadowRoot.querySelectorAll('[role=grid]').length).toBe(2);
    await ctx.user.click(day(host, '2026-04-02'));
    await ctx.expect(isOpen(host)).toBe(true);
    await ctx.user.hover(day(host, '2026-03-30'));
    await ctx.expect(() => host.shadowRoot.querySelectorAll('.mid').length).toBe(2);      // the 31st and the 1st
    await ctx.user.click(day(host, '2026-03-29'));
    await ctx.expect(() => [host.value, host.start, host.end, changes]).toEqual(['2026-03-29/2026-04-02', '2026-03-29', '2026-04-02', 1]);
    await ctx.expect(isOpen(host)).toBe(false);
  });

  test('Escape halfway through a range keeps the old one; typing takes two dates', async (ctx) => {
    const host = await ctx.mount(markup('aria-label="Period" range value="2026-03-10/2026-03-12"'));
    await openVia(ctx, host);
    await ctx.user.press('ArrowRight');
    await ctx.user.press('Enter');
    await ctx.user.press('Escape');
    await ctx.expect(() => host.value).toBe('2026-03-10/2026-03-12');
    await ctx.user.click(field(host));
    field(host).select();
    await ctx.user.type('oct 1 2026 to oct 7 2026');
    await ctx.user.press('Enter');
    await ctx.expect(() => [host.value, field(host).value]).toEqual(['2026-10-01/2026-10-07', '2026-10-01 – 2026-10-07']);
  });

  /* ── the panel ── */
  test('the heading jumps: months, then years, and back down to the day', async (ctx) => {
    const host = await ctx.mount(markup('aria-label="Due" value="2026-03-15" locale="en-US"'));
    await openVia(ctx, host);
    await ctx.user.click(() => host.shadowRoot.querySelector('.jump'));
    await ctx.expect(heading(host)).toHaveText('2026');
    await ctx.user.click(() => host.shadowRoot.querySelector('.jump'));
    await ctx.user.click(day(host, '2024-01-01'));
    await ctx.user.click(day(host, '2024-02-01'));
    await ctx.expect(heading(host)).toHaveText('February 2024');
    await ctx.user.click(day(host, '2024-02-29'));
    await ctx.expect(() => host.value).toBe('2024-02-29');
  });

  test('granularity="month" picks a month', async (ctx) => {
    const host = await ctx.mount(markup('aria-label="Month" granularity="month" value="2026-03"'));
    await openVia(ctx, host);
    await ctx.user.press('ArrowRight');
    await ctx.user.press('Enter');
    await ctx.expect(() => [host.value, field(host).value]).toEqual(['2026-04', '2026-04']);
  });

  test('presets: the usual ones, your own, or from code', async (ctx) => {
    const host = await ctx.mount(markup('aria-label="Due" presets="Launch:2026-11-03,Never:whenever"'));
    const names = () => [...host.shadowRoot.querySelectorAll('.presets button')].map(b => b.textContent);
    await openVia(ctx, host);
    await ctx.expect(names).toEqual(['Launch', 'Never']);
    await ctx.user.click(() => host.shadowRoot.querySelector('.presets button'));
    await ctx.expect(() => [host.value, host.open]).toEqual(['2026-11-03', false]);
    host.presets = [{ label: 'Then', value: () => '2026-01-02' }];
    await openVia(ctx, host);
    await ctx.user.click(() => host.shadowRoot.querySelector('.presets button'));
    await ctx.expect(() => host.value).toBe('2026-01-02');
  });

  test('disabledDate: those days can be reached but not picked, and are invalid when typed', async (ctx) => {
    const host = await ctx.mount(markup('aria-label="Due" value="2026-03-15"'));
    host.disabledDate = iso => iso === '2026-03-16';
    await openVia(ctx, host);
    await ctx.expect(day(host, '2026-03-16')).toHaveAttribute('aria-disabled', 'true');
    await ctx.user.press('ArrowRight');
    await ctx.user.press('Enter');
    await ctx.expect(() => [host.value, host.open]).toEqual(['2026-03-15', true]);
    await ctx.user.press('Escape');
    host.value = '2026-03-16';
    await ctx.expect(() => host.checkValidity()).toBe(false);
  });
});
