import { ForgoTags } from '../../src/components/tags/tags.js';
import '../../src/components/tags/tags.js';
import { suite } from '../harness/core.js';
import { disabledContract, formControlContract, a11yContract, focusFlowContract, lifecycleContract, upgradeContract } from '../harness/conformance.js';
import { deepQuery } from '../harness/dom.js';

const field = host => host.shadowRoot.querySelector('input');
const markup = attrs => `<forgo-tags ${attrs}></forgo-tags>`;
const SUGGEST = '<option value="bug">bug</option><option value="feature">feature</option><option value="docs">docs</option>';
const option = value => () => deepQuery(`[role=option][data-value="${value}"]`);
const panelOpen = () => !!deepQuery('[role=listbox]')?.closest('.forgo-combo-dropdown')?.classList.contains('open');

async function addTag({ user }, host, text) {
  await user.click(field(host));
  await user.type(text);
  await user.press('Enter');
}

suite('forgo-tags', api => {
  const { test } = api;
  upgradeContract(api, { cls: ForgoTags, props: { value: ['x', 'y'] }, read: el => el.value, expect: 'x,y', attrs: { 'aria-label': 'T' } });

  const popup = {
    markup: `<forgo-tags aria-label="Tags">${SUGGEST}</forgo-tags>`,
    isOpen: () => panelOpen(),
    open: async ({ user, expect }, host) => {
      await user.click(field(host));
      await user.press('ArrowDown');
      await expect(() => panelOpen()).toBe(true);
    },
  };
  focusFlowContract(api, popup);
  lifecycleContract(api, popup);

  disabledContract(api, {
    markup: a => markup(`aria-label="Tags" ${a}`), part: field, state: h => h.value,
    form: { name: 't', valueAttrs: 'value="x"' },
  });

  formControlContract(api, {
    restore: { state: '["z"]', value: ['z'] },
    markup, name: 't',
    initial: { attrs: 'value="x,y"', value: ['x', 'y'] },
    change: (ctx, host) => addTag(ctx, host, 'z'),
    changed: ['x', 'y', 'z'],
    label: field,
    required: { attrs: 'required' },
  });

  a11yContract(api, {
    variants: {
      'free-form': markup('aria-label="Tags"'),
      'with suggestions': `<forgo-tags aria-label="Tags">${SUGGEST}</forgo-tags>`,
    },
    part: field, role: 'textbox', name: 'Tags',
  });

  test('Enter adds a tag and clears the field; duplicates are ignored', async (ctx) => {
    const host = await ctx.mount(markup('aria-label="Tags"'));
    let changes = 0;
    host.addEventListener('change', () => changes++);
    await addTag(ctx, host, 'alpha');
    await ctx.expect(() => host.selectedValues).toEqual(['alpha']);
    await ctx.expect(() => field(host).value).toBe('');
    await ctx.user.type('alpha');
    await ctx.user.press('Enter');
    await ctx.expect(() => host.selectedValues).toEqual(['alpha']);
    await ctx.expect(() => changes).toBe(1);
  });

  test('Backspace in an empty field removes the last tag', async (ctx) => {
    const host = await ctx.mount(markup('aria-label="Tags" value="one,two"'));
    await ctx.user.click(field(host));
    await ctx.user.press('Backspace');
    await ctx.expect(() => host.selectedValues).toEqual(['one']);
  });

  test('suggestions: combobox role, typing filters, arrows + Enter pick', async (ctx) => {
    const host = await ctx.mount(`<forgo-tags aria-label="Tags">${SUGGEST}</forgo-tags>`);
    await ctx.expect(field(host)).toHaveRole('combobox');
    await ctx.user.click(field(host));
    await ctx.user.type('fe');
    await ctx.expect(() => panelOpen()).toBe(true);
    await ctx.expect(field(host)).toHaveAttribute('aria-expanded', 'true');
    await ctx.expect(() => option('bug')()).toBe(null);
    await ctx.user.press('ArrowDown');
    await ctx.user.press('Enter');
    await ctx.expect(() => host.selectedValues).toEqual(['feature']);
    await ctx.expect(() => panelOpen()).toBe(true);           // there may be more to add
    await ctx.expect(field(host)).toBeFocused();
  });

  test('suggestion panel has no second search box', async (ctx) => {
    const host = await ctx.mount(`<forgo-tags aria-label="Tags">${SUGGEST}</forgo-tags>`);
    await ctx.user.click(field(host));
    await ctx.user.press('ArrowDown');
    await ctx.expect(() => panelOpen()).toBe(true);
    await ctx.expect(() => deepQuery('.forgo-combo-search')).toBe(null);
  });

  test('Escape closes suggestions, focus stays in the field', async (ctx) => {
    const host = await ctx.mount(`<forgo-tags aria-label="Tags">${SUGGEST}</forgo-tags>`);
    await ctx.user.click(field(host));
    await ctx.user.type('d');
    await ctx.expect(() => panelOpen()).toBe(true);
    await ctx.user.press('Escape');
    await ctx.expect(() => panelOpen()).toBe(false);
    await ctx.expect(field(host)).toBeFocused();
  });

  test('change fires only for user actions', async ({ mount, fixture, note, expect }) => {
    let changes = 0;
    fixture.root.addEventListener('change', () => changes++, true);
    const host = await mount(markup('name="t" aria-label="Tags" value="a"'), { form: true });
    await note('host.clear(); host.value = "b"; form.reset()');
    host.clear();
    host.value = 'b';
    fixture.form.reset();
    await expect(() => host.selectedValues).toEqual(['a']);
    await expect(() => changes).toBe(0);
  });

  test('suggestions: the field announces the active option (aria-activedescendant)', async (ctx) => {
    const host = await ctx.mount(`<forgo-tags aria-label="Tags">${SUGGEST}</forgo-tags>`);
    await ctx.user.click(field(host));
    await ctx.user.press('ArrowDown');                     // opens and highlights "bug"
    await ctx.user.press('ArrowDown');                     // → "feature"
    await ctx.expect(field(host)).toHaveAttribute('aria-activedescendant', option('feature')().id);
    await ctx.expect(field(host)).toHaveAttribute('aria-controls', deepQuery('[role=listbox]').id);
  });
});
