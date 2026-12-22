import { ForgoMultiselect } from '../../src/components/multiselect/multiselect.js';
import '../../src/components/multiselect/multiselect.js';
import '../../src/components/icon/icon.js';
import { suite } from '../harness/core.js';
import { disabledContract, formControlContract, a11yContract, focusFlowContract, lifecycleContract, upgradeContract } from '../harness/conformance.js';
import { deepQuery } from '../harness/dom.js';

const OPTS = '<option value="a">Admin</option><option value="b">Billing</option><option value="c">Compliance</option>';
const markup = attrs => `<forgo-multiselect ${attrs}>${OPTS}</forgo-multiselect>`;
const trigger = host => host.shadowRoot.querySelector('.forgo-combo-trigger');
const option = value => () => deepQuery(`[role=option][data-value="${value}"]`);
const pills = host => [...host.shadowRoot.querySelectorAll('.forgo-combo-pill')].map(p => p.firstChild.textContent);
const removeBtn = (host, value) => () => host.shadowRoot.querySelector(`.forgo-combo-pill[data-value="${value}"] .forgo-combo-pill-x`);
const panelOpen = () => !!deepQuery('[role=listbox]')?.closest('.forgo-combo-dropdown')?.classList.contains('open');

suite('forgo-multiselect', api => {
  const { test } = api;
  upgradeContract(api, { cls: ForgoMultiselect, props: { value: ['b'] }, read: el => el.value, expect: 'b', attrs: { 'aria-label': 'M' }, html: '<option value="a">A</option><option value="b">B</option>' });

  const popup = {
    markup: markup('aria-label="Roles" value="a"'),
    isOpen: () => panelOpen(),
    open: async ({ user, expect }, host) => {
      await user.click(trigger(host));
      await expect(() => deepQuery('.forgo-combo-search input')).toBeFocused();
    },
  };
  focusFlowContract(api, popup);
  lifecycleContract(api, popup);

  test('removing a pill with its × keeps focus in the component', async ({ mount, user, expect }) => {
    const host = await mount(markup('aria-label="Roles" value="a,b"'));
    await user.click(removeBtn(host, 'a'));
    await expect(() => host.selectedValues).toEqual(['b']);
    await expect(trigger(host)).toBeFocused();
  });

  disabledContract(api, {
    markup: a => markup(`aria-label="Roles" ${a}`), part: trigger, state: h => h.value,
    form: { name: 'r', valueAttrs: 'value="a"' },
    open: (ctx, h) => popup.open(ctx, h), isOpen: h => popup.isOpen(h),
  });

  formControlContract(api, {
    restore: { state: '["c"]', value: ['c'] },
    markup, name: 'r',
    initial: { attrs: 'value="a,b"', value: ['a', 'b'] },
    change: async ({ user }, host) => { await user.click(trigger(host)); await user.click(option('c')); },
    changed: ['a', 'b', 'c'],
    label: trigger,
    required: { attrs: 'required' },
  });

  a11yContract(api, {
    variants: {
      'empty': markup('aria-label="Roles"'),
      'with selections': markup('aria-label="Roles" value="a,c"'),
    },
    part: trigger, role: 'combobox', name: 'Roles',
  });

  test('picking adds a labelled pill, keeps the list open, fires change', async ({ mount, user, expect }) => {
    const host = await mount(markup('aria-label="Roles"'));
    let changes = 0;
    host.addEventListener('change', () => changes++);
    await user.click(trigger(host));
    await user.click(option('b'));
    await expect(() => pills(host)).toEqual(['Billing']);
    await expect(() => panelOpen()).toBe(true);
    await expect(() => option('b')()).toBe(null);          // picked options leave the list
    await user.click(option('a'));
    await expect(() => host.selectedValues).toEqual(['b', 'a']);
    await expect(() => changes).toBe(2);
  });

  test('the pill × removes that value', async ({ mount, user, expect }) => {
    const host = await mount(markup('aria-label="Roles" value="a,b"'));
    let changes = 0;
    host.addEventListener('change', () => changes++);
    await expect(removeBtn(host, 'a')).toHaveAccessibleName('Remove Admin');
    await user.click(removeBtn(host, 'a'));
    await expect(() => host.selectedValues).toEqual(['b']);
    await expect(() => changes).toBe(1);
    await expect(() => panelOpen()).toBe(false);
  });

  test('Backspace on the trigger removes the last pill', async ({ mount, user, expect }) => {
    const host = await mount(`<button id=before>before</button>${markup('aria-label="Roles" value="a,b"')}`);
    await user.click('#before');
    await user.press('Tab');
    await user.press('Backspace');
    await expect(() => document.querySelector('forgo-multiselect').selectedValues).toEqual(['a']);
    void host;
  });

  test('<option selected> preselects', async ({ mount, expect }) => {
    const host = await mount('<forgo-multiselect aria-label="Roles"><option value="a">Admin</option><option value="b" selected>Billing</option></forgo-multiselect>');
    await expect(() => host.selectedValues).toEqual(['b']);
  });

  test('change fires only for user actions (not init, clear, value=, reset)', async ({ mount, fixture, note, expect }) => {
    let changes = 0;
    fixture.root.addEventListener('change', () => changes++, true);
    const host = await mount(markup('name="r" aria-label="Roles" value="a"'), { form: true });
    await note('host.clear(); host.value = "b,c"; form.reset()');
    host.clear();
    host.value = 'b,c';
    fixture.form.reset();
    await expect(() => host.selectedValues).toEqual(['a']);
    await expect(() => changes).toBe(0);
  });

  test('Escape in the list returns focus to the trigger', async ({ mount, user, expect }) => {
    const host = await mount(markup('aria-label="Roles"'));
    await user.click(trigger(host));
    await expect(() => panelOpen()).toBe(true);
    await user.press('Escape');
    await expect(() => panelOpen()).toBe(false);
    await expect(trigger(host)).toBeFocused();
  });

  test('renderValue replaces the pills with a summary (ctx.remove works); null brings the pills back', async ({ mount, expect }) => {
    const host = await mount('<forgo-multiselect aria-label="Scopes" value="read,write"><option>read</option><option>write</option><option>delete</option></forgo-multiselect>');
    let remove;
    host.renderValue = (opts, ctx) => { remove = ctx.remove; return opts.length ? `${opts.length} selected` : null; };
    const summary = () => host.shadowRoot.querySelector('.forgo-combo-summary')?.textContent;
    await expect(() => [summary(), host.shadowRoot.querySelectorAll('.forgo-combo-pill').length]).toEqual(['2 selected', 0]);
    remove('read');
    await expect(() => [summary(), host.value]).toEqual(['1 selected', 'write']);
    host.renderValue = null;
    await expect(() => [summary(), host.shadowRoot.querySelectorAll('.forgo-combo-pill').length]).toEqual([undefined, 1]);
  });
});
