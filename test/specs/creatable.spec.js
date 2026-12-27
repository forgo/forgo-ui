import { ForgoCreatable } from '../../src/components/creatable/creatable.js';
import '../../src/components/creatable/creatable.js';
import '../../src/components/icon/icon.js';
import { suite } from '../harness/core.js';
import { disabledContract, formControlContract, a11yContract, focusFlowContract, lifecycleContract, upgradeContract } from '../harness/conformance.js';
import { deepQuery } from '../harness/dom.js';

const trigger = host => host.shadowRoot.querySelector('.forgo-combo-trigger');
const markup = attrs => `<forgo-creatable ${attrs}></forgo-creatable>`;
const entry = () => deepQuery('.forgo-combo-search input');
const feedback = () => deepQuery('.forgo-creatable-feedback');

async function add({ user, expect }, host, text) {
  await user.click(trigger(host));
  await expect(entry).toBeFocused();
  await user.type(text);
  await user.press('Enter');
}

suite('forgo-creatable', api => {
  const { test } = api;
  upgradeContract(api, { cls: ForgoCreatable, props: { value: ['a@x.io'] }, read: el => el.value, expect: 'a@x.io', attrs: { 'aria-label': 'E' } });

  const popup = {
    markup: markup('aria-label="Emails" value="a@x.io"'),
    isOpen: () => !!deepQuery('.forgo-combo-search input')?.closest('.forgo-combo-dropdown')?.classList.contains('open'),
    open: async ({ user, expect }, host) => { await user.click(trigger(host)); await expect(entry).toBeFocused(); },
  };
  focusFlowContract(api, popup);
  lifecycleContract(api, popup);

  test('removing a pill with its × (closed) keeps focus on the trigger', async ({ mount, user, expect }) => {
    const host = await mount(markup('aria-label="Emails" value="a,b"'));
    const x = () => host.shadowRoot.querySelector('.forgo-combo-pill[data-value="a"] .forgo-combo-pill-x');
    await user.click(x);
    await expect(() => host.selectedValues).toEqual(['b']);
    await expect(trigger(host)).toBeFocused();
  });

  disabledContract(api, {
    markup: a => markup(`aria-label="Emails" ${a}`), part: trigger, state: h => h.value,
    form: { name: 'e', valueAttrs: 'value="a@x.io"' },
    open: (ctx, h) => popup.open(ctx, h), isOpen: h => popup.isOpen(h),
  });

  formControlContract(api, {
    restore: { state: '["b@x.io","c@x.io"]', value: 'b@x.io,c@x.io' },
    markup, name: 'e',
    initial: { attrs: 'value="a@x.io"', value: 'a@x.io' },
    change: (ctx, host) => add(ctx, host, 'b@x.io'),
    changed: 'a@x.io,b@x.io',
    label: trigger,
    required: { attrs: 'required' },
  });

  a11yContract(api, {
    variants: {
      'empty': markup('aria-label="Emails" placeholder="Add email"'),
      'with values': markup('aria-label="Emails" value="a@x.io,b@x.io"'),
    },
    part: trigger, role: 'combobox', name: 'Emails',
  });

  test('Enter commits a pill and fires change once', async (ctx) => {
    const host = await ctx.mount(markup('aria-label="Emails"'));
    let changes = 0;
    host.addEventListener('change', () => changes++);
    await add(ctx, host, 'hi@x.io');
    await ctx.expect(() => host.selectedValues).toEqual(['hi@x.io']);
    await ctx.expect(() => changes).toBe(1);
  });

  test('the delimiter key commits', async (ctx) => {
    const host = await ctx.mount(markup('aria-label="Emails" delimiter=","'));
    await ctx.user.click(trigger(host));
    await ctx.expect(entry).toBeFocused();
    await ctx.user.type('one,two,');
    await ctx.expect(() => host.selectedValues).toEqual(['one', 'two']);
  });

  test('duplicates are rejected with a status message', async (ctx) => {
    const host = await ctx.mount(markup('aria-label="Emails" value="dup"'));
    await add(ctx, host, 'dup');
    await ctx.expect(() => host.selectedValues).toEqual(['dup']);
    await ctx.expect(feedback).toHaveText(/already added/);
    await ctx.expect(feedback).toHaveAttribute('role', 'status');
  });

  test('setValidate blocks invalid values', async (ctx) => {
    const host = await ctx.mount(markup('aria-label="Emails"'));
    await ctx.note('setValidate(v => v.includes("@") ? "" : "not an email")');
    host.setValidate(v => (v.includes('@') ? '' : 'not an email'));
    await add(ctx, host, 'nope');
    await ctx.expect(() => host.selectedValues).toEqual([]);
    await ctx.expect(feedback).toHaveText(/not an email/);
  });

  test('Tab commits pending text and moves to the next field', async (ctx) => {
    await ctx.mount(`${markup('aria-label="Emails"')}<button id=after>after</button>`);
    const host = document.querySelector('forgo-creatable');
    await ctx.user.click(trigger(host));
    await ctx.expect(entry).toBeFocused();
    await ctx.user.type('pending');
    await ctx.user.press('Tab');
    await ctx.expect(() => host.selectedValues).toEqual(['pending']);
    await ctx.expect(() => document.activeElement?.id).toBe('after');
  });

  test('Shift+Tab from the entry moves to the previous field', async (ctx) => {
    await ctx.mount(`<button id=before>before</button>${markup('aria-label="Emails"')}`);
    const host = document.querySelector('forgo-creatable');
    await ctx.user.click(trigger(host));
    await ctx.expect(entry).toBeFocused();
    await ctx.user.press('Shift+Tab');
    await ctx.expect(() => document.activeElement?.id).toBe('before');
  });

  test('Escape closes and returns focus to the trigger', async (ctx) => {
    const host = await ctx.mount(markup('aria-label="Emails"'));
    await ctx.user.click(trigger(host));
    await ctx.expect(entry).toBeFocused();
    await ctx.user.press('Escape');
    await ctx.expect(trigger(host)).toBeFocused();
    await ctx.expect(trigger(host)).toHaveAttribute('aria-expanded', 'false');
  });

  test('Backspace in the empty entry removes the last pill', async (ctx) => {
    const host = await ctx.mount(markup('aria-label="Emails" value="a,b"'));
    await ctx.user.click(trigger(host));
    await ctx.expect(entry).toBeFocused();
    await ctx.user.press('Backspace');
    await ctx.expect(() => host.selectedValues).toEqual(['a']);
  });

  test('prefilled value and reset fire no change', async ({ mount, fixture, note, expect }) => {
    let changes = 0;
    fixture.root.addEventListener('change', () => changes++, true);
    const host = await mount(markup('name="e" aria-label="Emails" value="a,b"'), { form: true });
    await note('host.clear(); form.reset()');
    host.clear();
    fixture.form.reset();
    await expect(() => host.selectedValues).toEqual(['a', 'b']);
    await expect(() => changes).toBe(0);
  });

  test('the list closes when its field scrolls out of view', async ({ mount, user, expect }) => {
    const box = await mount(`<div style="height:120px;overflow:auto"><forgo-creatable id=c aria-label="C"><option value=a>A</option></forgo-creatable><div style="height:900px"></div></div>`);
    const list = () => document.getElementById('c').shadowRoot.querySelector('[popover]');
    await user.click('#c');
    await expect(() => list().matches(':popover-open')).toBe(true);
    box.scrollTop = 500;
    await expect(() => list().matches(':popover-open')).toBe(false);
  });

  test('what is being typed sits level with the entries, looks like one, and is not there before a letter is', async ({ mount, user, expect }) => {
    const h = await mount('<forgo-creatable aria-label="C" value="gypsy"></forgo-creatable>'), all = () => [...h.shadowRoot.querySelectorAll('.forgo-combo-pill')];
    h.show();
    await expect(() => all().filter(p => p.offsetParent).length).toBe(1);
    await expect(() => h.shadowRoot.activeElement?.localName).toBe('input');
    await user.type('paging');
    const box = p => { const r = p.getBoundingClientRect(); return [Math.round(r.top * 2), Math.round(r.height * 2)]; };
    await expect(() => all().length === 2 && String(box(all()[0])) === String(box(all()[1]))).toBe(true);
    await user.press('Enter');
    await expect(() => h.value).toBe('gypsy,paging');
    const empty = await mount('<forgo-creatable aria-label="D"></forgo-creatable>');
    empty.show();
    await expect(() => empty.shadowRoot.activeElement?.localName).toBe('input');
    await user.type('a');
    await expect(() => empty.shadowRoot.querySelector('.forgo-creatable-ghost').getBoundingClientRect().width > 8).toBe(true);
  });
});
