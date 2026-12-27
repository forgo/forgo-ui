import { ForgoCheckbox } from '../../src/components/checkbox/checkbox.js';
import '../../src/components/checkbox/checkbox.js';
import { suite } from '../harness/core.js';
import { disabledContract, formControlContract, a11yContract, upgradeContract } from '../harness/conformance.js';

const control = host => host.shadowRoot.querySelector('.control');
const markup = attrs => `<forgo-checkbox ${attrs}>Accept terms</forgo-checkbox>`;

suite('forgo-checkbox', api => {
  upgradeContract(api, { cls: ForgoCheckbox, props: { checked: true }, read: el => el.checked });
  const { test } = api;

  disabledContract(api, {
    markup, part: control, state: h => h.checked,
    form: { name: 'agree', valueAttrs: 'checked' },
  });

  formControlContract(api, {
    restore: { state: 'unchecked', value: null },
    markup, name: 'agree',
    initial: { attrs: 'checked', value: 'on' },
    change: ({ user }, host) => user.click(host),
    changed: null,
    label: control,
    required: { attrs: 'required' },
  });

  a11yContract(api, {
    variants: {
      'slotted label': markup(''),
      'label attribute': '<forgo-checkbox label="Accept terms"></forgo-checkbox>',
      'with description': '<forgo-checkbox label="Alerts" description="Email me when it breaks"></forgo-checkbox>',
      'indeterminate': '<forgo-checkbox indeterminate>Select all</forgo-checkbox>',
    },
    part: control, role: 'checkbox', name: 'Accept terms',
  });

  test('click toggles and fires change', async ({ mount, user, expect }) => {
    const host = await mount(markup(''));
    let changes = 0;
    host.addEventListener('change', () => changes++);
    await user.click(host);
    await expect(host).toHaveAttribute('checked');
    await expect(control(host)).toHaveAxState({ checked: true });
    await user.click(host);
    await expect(host).not.toHaveAttribute('checked');
    await expect(() => changes).toBe(2);
  });

  test('clicking the label text toggles', async ({ mount, user, expect }) => {
    const host = await mount('<forgo-checkbox label="Remember me"></forgo-checkbox>');
    await user.click([host, '.label']);
    await expect(() => host.checked).toBe(true);
  });

  test('Space toggles and keeps focus on the control', async ({ mount, user, expect }) => {
    const host = await mount(`<button id=before>before</button>${markup('')}`);
    await user.click('#before');
    await user.press('Tab');
    await expect(control(document.querySelector('forgo-checkbox'))).toBeFocused();
    await user.press('Space');
    const cb = document.querySelector('forgo-checkbox');
    await expect(() => cb.checked).toBe(true);
    await expect(control(cb)).toBeFocused();
    await user.press('Space');
    await expect(() => cb.checked).toBe(false);
    void host;
  });

  test('Enter does not toggle (checkbox pattern)', async ({ mount, user, expect }) => {
    const host = await mount(markup(''));
    await user.click(host);
    await user.press('Enter');
    await expect(() => host.checked).toBe(true);
  });

  test('indeterminate exposes mixed; a click resolves it to checked', async ({ mount, user, expect }) => {
    const host = await mount('<forgo-checkbox indeterminate>Select all</forgo-checkbox>');
    await expect(control(host)).toHaveAxState({ checked: 'mixed' });
    await user.click(host);
    await expect(host).not.toHaveAttribute('indeterminate');
    await expect(control(host)).toHaveAxState({ checked: true });
  });

  test('indeterminate submits nothing', async ({ mount, fixture, expect }) => {
    await mount('<forgo-checkbox name="all" checked indeterminate>All</forgo-checkbox>', { form: true });
    await expect(fixture.form).toHaveFormValue('all', null);
  });

  test('custom value is submitted', async ({ mount, fixture, expect }) => {
    await mount('<forgo-checkbox name="plan" value="pro" checked>Pro</forgo-checkbox>', { form: true });
    await expect(fixture.form).toHaveFormValue('plan', 'pro');
  });

  test('description is the accessible description', async ({ mount, expect }) => {
    const host = await mount('<forgo-checkbox label="Alerts" description="Email me when it breaks"></forgo-checkbox>');
    await expect(control(host)).toHaveAccessibleName('Alerts');
    await expect(control(host)).toHaveAxState({ description: 'Email me when it breaks' });
  });

  test('changing the label attribute updates the name in place', async ({ mount, expect }) => {
    const host = await mount('<forgo-checkbox label="One"></forgo-checkbox>');
    const before = control(host);
    host.setAttribute('label', 'Two');
    await expect(control(host)).toHaveAccessibleName('Two');
    await expect(() => control(host) === before).toBe(true);
  });

  test('the box is centred on its text, with or without a description; label-position swaps sides', async ({ mount, expect }) => {
    const host = await mount('<forgo-checkbox label="Email" description="Get notified when something changes."></forgo-checkbox>');
    const r = s => host.shadowRoot.querySelector(s).getBoundingClientRect();
    const mid = b => b.top + b.height / 2;
    await expect(() => Math.abs(mid(r('.control')) - mid(r('.text'))) <= 1).toBe(true);
    await expect(() => r('.control').left < r('.text').left).toBe(true);
    host.setAttribute('label-position', 'left');
    await expect(() => r('.control').left > r('.text').left).toBe(true);
  });
});
