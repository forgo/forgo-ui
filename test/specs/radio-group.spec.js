import { ForgoRadioGroup } from '../../src/components/radio-group/radio-group.js';
import '../../src/components/radio-group/radio-group.js';
import { suite } from '../harness/core.js';
import { disabledContract, formControlContract, a11yContract, upgradeContract } from '../harness/conformance.js';

const OPTS = '<option value="free">Free</option><option value="pro" description="Unlimited projects">Pro</option><option value="ent" disabled>Enterprise</option><option value="team">Team</option>';
const markup = attrs => `<forgo-radio-group ${attrs}>${OPTS}</forgo-radio-group>`;
const group = host => host.shadowRoot.querySelector('[role=radiogroup]');
const radio = (host, label) => () => [...host.shadowRoot.querySelectorAll('[role=radio]')].find(r => r.querySelector('.label').textContent === label);
const checked = host => host.shadowRoot.querySelector('[aria-checked=true]') || host.shadowRoot.querySelector('[role=radio]');

suite('forgo-radio-group', api => {
  const { test } = api;
  upgradeContract(api, { cls: ForgoRadioGroup, props: { value: 'b' }, read: el => el.value, attrs: { 'aria-label': 'R' }, html: '<option value="a">A</option><option value="b">B</option>' });

  disabledContract(api, {
    markup: a => markup(`aria-label="Plan" value="pro" ${a}`), part: checked, state: h => h.value,
    form: { name: 'plan', valueAttrs: 'value="pro"' },
  });

  formControlContract(api, {
    restore: { state: 'free', value: 'free' },
    markup, name: 'plan',
    initial: { attrs: 'value="pro"', value: 'pro' },
    change: ({ user }, host) => user.click(radio(host, 'Team')),
    changed: 'team',
    label: group,
    required: { attrs: 'required' },
  });

  a11yContract(api, {
    variants: {
      'vertical': markup('aria-label="Plan" value="free"'),
      'horizontal, nothing selected': markup('aria-label="Plan" orientation="horizontal"'),
    },
    part: group, role: 'radiogroup', name: 'Plan',
  });

  test('radios expose role, name, checked state and description', async ({ mount, expect }) => {
    const host = await mount(markup('aria-label="Plan" value="pro"'));
    await expect(radio(host, 'Pro')).toHaveRole('radio');
    await expect(radio(host, 'Pro')).toHaveAccessibleName('Pro');
    await expect(radio(host, 'Pro')).toHaveAxState({ checked: true, description: 'Unlimited projects' });
    await expect(radio(host, 'Enterprise')).toBeDisabled();
  });

  test('one Tab stop; with nothing selected it is the first option', async ({ mount, user, expect }) => {
    await mount(`<button id=before>b</button>${markup('aria-label="Plan"')}<button id=after>a</button>`);
    const host = document.querySelector('forgo-radio-group');
    await user.click('#before');
    await user.press('Tab');
    await expect(radio(host, 'Free')).toBeFocused();
    await expect(() => host.value).toBe('');            // focus alone doesn't select
    await user.press('Tab');
    await expect(() => document.activeElement?.id).toBe('after');
  });

  test('arrows select, skip disabled, wrap; Space selects the focused option', async ({ mount, user, expect }) => {
    await mount(`<button id=before>b</button>${markup('aria-label="Plan"')}`);
    const host = document.querySelector('forgo-radio-group');
    let changes = 0;
    host.addEventListener('change', () => changes++);
    await user.click('#before');
    await user.press('Tab');
    await user.press('Space');
    await expect(() => host.value).toBe('free');
    await user.press('ArrowDown');
    await expect(() => host.value).toBe('pro');
    await user.press('ArrowDown');                        // skips Enterprise
    await expect(() => host.value).toBe('team');
    await expect(radio(host, 'Team')).toBeFocused();
    await user.press('ArrowDown');                        // wraps
    await expect(() => host.value).toBe('free');
    await user.press('End');
    await expect(() => host.value).toBe('team');
    await expect(() => changes).toBe(5);
  });

  test('clicking a disabled option does nothing', async ({ mount, user, expect }) => {
    const host = await mount(markup('aria-label="Plan" value="free"'));
    await user.click(radio(host, 'Enterprise'), { force: true });
    await expect(() => host.value).toBe('free');
  });

  test('<option selected> sets the initial value; programmatic value fires no change', async ({ mount, note, expect }) => {
    const host = await mount('<forgo-radio-group aria-label="X"><option value="a">A</option><option value="b" selected>B</option></forgo-radio-group>');
    await expect(() => host.value).toBe('b');
    let changes = 0;
    host.addEventListener('change', () => changes++);
    await note('host.value = "a"');
    host.value = 'a';
    await expect(checked(host)).toHaveAccessibleName('A');
    await expect(() => changes).toBe(0);
  });

  test('horizontal orientation lays options in a row', async ({ mount, expect }) => {
    const host = await mount(markup('aria-label="Plan" orientation="horizontal"'));
    await expect(() => Math.round(radio(host, 'Free')().getBoundingClientRect().top) === Math.round(radio(host, 'Team')().getBoundingClientRect().top)).toBe(true);
  });

  test('RTL: ← selects the next option', async ({ mount, user, expect }) => {
    await mount('<div dir="rtl"><forgo-radio-group aria-label="R" orientation="horizontal" value="a"><option value="a">A</option><option value="b">B</option></forgo-radio-group></div>');
    const h = document.querySelector('forgo-radio-group');
    h.shadowRoot.querySelector('[aria-checked="true"]').focus();
    await user.press('ArrowLeft');
    await expect(() => h.value).toBe('b');
  });

  test('mutations: options added or removed after connect are reflected', async ({ mount, expect }) => {
    const host = await mount('<forgo-radio-group aria-label="R" value="a"><option value="a">A</option><option value="b">B</option></forgo-radio-group>');
    const labels = () => [...host.shadowRoot.querySelectorAll('[role=radio]')].map(r => r.textContent.trim());
    host.insertAdjacentHTML('beforeend', '<option value="c">C</option>');
    await expect(labels).toEqual(['A', 'B', 'C']);
    host.querySelector('option[value="b"]').remove();
    await expect(labels).toEqual(['A', 'C']);
    await expect(() => host.value).toBe('a');
  });
});
