import { ForgoTimePicker } from '../../src/components/date-picker/time-picker.js';
import { suite } from '../harness/core.js';
import { a11yContract, disabledContract, formControlContract, lifecycleContract, upgradeContract } from '../harness/conformance.js';

const markup = attrs => `<forgo-time-picker ${attrs}></forgo-time-picker>`;
const field = h => h.shadowRoot.querySelector('.field');
const button = h => h.shadowRoot.querySelector('.open-btn');
const time = (h, t, end = 0) => () => h.shadowRoot.querySelector(`[data-end="${end}"] [data-time="${t}"]`);
const active = h => h.shadowRoot.activeElement?.dataset?.time;

suite('forgo-time-picker', api => {
  const { test } = api;
  const open = async ({ user, expect }, h) => { await user.click(button(h)); await expect(() => h.open).toBe(true); };
  upgradeContract(api, { cls: ForgoTimePicker, props: { value: '14:30' }, read: el => el.value, attrs: { 'aria-label': 'T' } });
  lifecycleContract(api, { markup: markup('aria-label="T"'), open, isOpen: h => h.open, works: async (ctx, h) => { await open(ctx, h); await ctx.user.press('Escape'); await ctx.expect(() => h.open).toBe(false); } });
  disabledContract(api, { markup: a => markup(`aria-label="T" value="14:30" ${a}`), part: field, state: h => h.value, form: { name: 't', valueAttrs: 'value="14:30"' }, open: async ({ user }, h) => { await user.click(button(h)); }, isOpen: h => h.open });
  formControlContract(api, {
    restore: { state: '08:15', value: '08:15' }, markup, name: 't', initial: { attrs: 'value="14:30"', value: '14:30' },
    change: async (ctx, h) => { await open(ctx, h); await ctx.user.press('ArrowDown'); await ctx.user.press('Enter'); }, changed: '15:00',
    label: field, required: { attrs: 'required' },
  });
  a11yContract(api, { variants: { empty: markup('aria-label="T"'), value: markup('aria-label="T" value="14:30"'), range: markup('aria-label="T" range value="09:00/17:00"') }, part: field, role: 'textbox', name: 'T' });

  test('the list: starts at the chosen time, arrows move, Enter picks and returns to the button', async ctx => {
    const h = await ctx.mount(markup('aria-label="T" value="14:30" interval="15"'));
    await open(ctx, h);
    await ctx.expect(() => active(h)).toBe('14:30');
    await ctx.expect(time(h, '14:30')).toHaveAxState({ selected: true });
    await ctx.expect(h.shadowRoot.querySelector('.dialog')).toHaveNoA11yViolations();
    await ctx.user.press('ArrowDown');
    await ctx.expect(() => active(h)).toBe('14:45');
    await ctx.user.press('Enter');
    await ctx.expect(() => [h.value, h.open]).toEqual(['14:45', false]);
    await ctx.expect(button(h)).toBeFocused();
  });

  test('typed loosely, shown in the format, valued in ISO', async ({ mount, user, expect }) => {
    const h = await mount(markup('aria-label="T" format="h:mm a" locale="en-US"'));
    await user.click(field(h));
    await user.type('1430');
    await expect(() => h.value).toBe('14:30');
    await user.press('Enter');
    await expect(() => field(h).value).toBe('2:30 PM');
  });

  test('↑ / ↓ change the part under the caret; in a fraction, the digit before it', async ({ mount, user, expect }) => {
    const h = await mount(markup('aria-label="T" value="14:59:15.250" granularity="millisecond"'));
    field(h).focus();
    field(h).setSelectionRange(4, 4);
    await user.press('ArrowUp');
    await expect(() => h.value).toBe('15:00:15.250');
    field(h).setSelectionRange(11, 11);                 // 15:00:15.25|0
    await user.press('ArrowUp');
    await expect(() => h.value).toBe('15:00:15.260');
    field(h).setSelectionRange(0, 0);
    await user.press('ArrowDown');
    await expect(() => h.value).toBe('14:00:15.260');
  });

  test('a range: start, then end; it may cross midnight; half a range is none', async ctx => {
    const h = await ctx.mount(markup('aria-label="T" range'));
    await open(ctx, h);
    await ctx.user.click(time(h, '22:0', 0));
    await ctx.expect(() => [h.open, h.value]).toEqual([true, '']);
    await ctx.user.click(time(h, '6:0', 1));
    await ctx.expect(() => [h.open, h.value, h.start, h.end]).toEqual([false, '22:00/06:00', '22:00', '06:00']);
    h.value = '';
    await open(ctx, h);
    await ctx.user.click(time(h, '9:0', 0));
    await ctx.user.press('Escape');
    await ctx.expect(() => [h.value, field(h).value, h.checkValidity()]).toEqual(['', '', true]);
  });

  test('a range: Start and End stand on a line from edge to edge, over their own times; the popup is as wide as the field', async ({ mount, expect }) => {
    const h = await mount('<forgo-time-picker range value="09:00/17:30" width="240" aria-label="Open" style="--forgo-border-width:1px"></forgo-time-picker>');
    h.show();
    const $$ = s => [...h.shadowRoot.querySelectorAll(s)], box = el => el.getBoundingClientRect(), dialog = $$('.dialog')[0], heads = $$('.times h3');
    await expect(() => heads.map(x => x.textContent)).toEqual(['Start', 'End']);
    await expect(() => Math.abs(box(dialog).width - 240) <= 1).toBe(true);
    await expect(heads.map(x => getComputedStyle(x).borderBottomWidth)).toEqual(['1px', '1px']);
    await expect([box(heads[0]).left - box(dialog).left, box(dialog).right - box(heads[1]).right, box(heads[1]).left - box(heads[0]).right].every(gap => gap >= 0 && gap <= 1.5)).toBe(true);
    const starts = (el) => { const r = document.createRange(); r.selectNodeContents(el); return r.getBoundingClientRect().left; };
    for (const [i, list] of $$('.times .list').entries()) await expect([Math.abs(starts(heads[i]) - starts(list.firstElementChild)) <= 1, Math.abs(box(list).top - box(heads[i]).bottom) <= 1]).toEqual([true, true]);
  });

  test('the list: type a time to go to it, pages, and no wandering off', async ctx => {
    const h = await ctx.mount(markup('aria-label="T" value="01:00"')), at = t => ctx.expect(() => active(h)).toBe(t);
    await open(ctx, h);
    await ctx.user.type('14');
    await at('14:0');
    await new Promise(r => setTimeout(r, 950));
    await ctx.user.type('09');
    await at('9:0');
    await new Promise(r => setTimeout(r, 950));
    await ctx.user.type('22:3');
    await at('22:30');
    await ctx.user.press('PageUp');
    await ctx.expect(() => { const [hh] = active(h).split(':').map(Number); return hh < 21 && hh > 15; }).toBe(true);
    await ctx.user.press('PageDown');
    await ctx.user.press('PageDown');
    await at('23:30');
  });

  test('a range by keyboard: Enter goes from the start to the end, then closes; ← / → cross over', async ctx => {
    const h = await ctx.mount(markup('aria-label="T" range value="09:00/17:00"'));
    const list = () => h.shadowRoot.activeElement?.parentElement?.dataset?.end;
    await open(ctx, h);
    await ctx.user.press('ArrowRight');
    await ctx.expect(list).toBe('1');
    await ctx.user.press('ArrowLeft');
    await ctx.expect(list).toBe('0');
    await ctx.user.press('ArrowDown');
    await ctx.user.press('Enter');
    await ctx.expect(() => [list(), active(h), h.open]).toEqual(['1', '17:0', true]);
    await ctx.user.press('ArrowDown');
    await ctx.user.press('Enter');
    await ctx.expect(() => [h.value, h.open]).toEqual(['09:30/17:30', false]);
  });

  test('Tab and Shift+Tab: a list is one stop, and nothing is a trap', async ctx => {
    const h = await ctx.mount(markup('aria-label="T" range value="09:00/17:00"')), at = () => { const a = h.shadowRoot.activeElement; return a?.dataset?.time ? a.parentElement.dataset.end : a?.className; };
    await open(ctx, h);
    await ctx.expect(at).toBe('0');
    for (const [key, where] of [['Tab', '1'], ['Shift+Tab', '0'], ['Shift+Tab', '1'], ['Shift+Tab', '0'], ['Tab', '1'], ['Tab', '0']]) {
      await ctx.user.press(key);
      await ctx.expect(at).toBe(where);
    }
  });

  test('tabbed in: ↑ / ↓ change the hour', async ({ mount, user, expect }) => {
    const h = await mount(markup('aria-label="T" value="14:30"'));
    field(h).focus();
    field(h).select();
    await user.press('ArrowUp');
    await expect(() => h.value).toBe('15:30');
    await user.press('ArrowRight');
    await user.press('ArrowUp');
    await expect(() => h.value).toBe('15:31');
  });

  test('min and max: unlisted times are skipped, typed ones are invalid', async ctx => {
    const h = await ctx.mount(markup('aria-label="T" min="09:00" max="17:00" value="17:00"'));
    await open(ctx, h);
    await ctx.expect(time(h, '17:30')).toHaveAttribute('aria-disabled', 'true');
    await ctx.user.press('ArrowDown');
    await ctx.expect(() => active(h)).toBe('9:0');         // around the end, past the disabled ones
    await ctx.user.press('Escape');
    h.value = '08:00';
    await ctx.expect(() => h.validity.rangeUnderflow).toBe(true);
  });
});
