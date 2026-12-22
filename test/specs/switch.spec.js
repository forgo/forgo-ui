import { ForgoSwitch } from '../../src/components/switch/switch.js';
import '../../src/components/switch/switch.js';
import { suite, matrix } from '../harness/core.js';
import { disabledContract, formControlContract, a11yContract, upgradeContract } from '../harness/conformance.js';

const track = host => host.shadowRoot.querySelector('[role=switch]');
const markup = attrs => `<forgo-switch ${attrs}>Email alerts</forgo-switch>`;

suite('forgo-switch', api => {
  const { test, each } = api;
  upgradeContract(api, { cls: ForgoSwitch, props: { checked: true }, read: el => el.checked, attrs: { 'aria-label': 'S' } });

  disabledContract(api, {
    markup, part: track, state: h => h.checked,
    form: { name: 'alerts', valueAttrs: 'checked' },
  });

  formControlContract(api, {
    restore: { state: 'on', value: 'on' },
    markup, name: 'alerts',
    initial: { attrs: '', value: [] },
    change: ({ user }, host) => user.click(host),
    changed: 'on',
    label: track,
    required: { attrs: 'required' },
  });

  a11yContract(api, {
    variants: {
      'off': markup(''),
      'on': markup('checked'),
      'label left': markup('label-position="left"'),
      'no visible label': '<forgo-switch aria-label="Dark mode"></forgo-switch>',
    },
    part: track, role: 'switch', name: 'Email alerts',
  });

  test('click toggles, exposes checked, fires change', async ({ mount, user, expect }) => {
    const host = await mount(markup(''));
    let changes = 0;
    host.addEventListener('change', () => changes++);
    await user.click(host);
    await expect(track(host)).toHaveAxState({ checked: true });
    await user.click(host);
    await expect(track(host)).toHaveAxState({ checked: false });
    await expect(() => changes).toBe(2);
  });

  test('Space and Enter toggle; focus stays on the switch', async ({ mount, user, expect }) => {
    await mount(`<button id=before>before</button>${markup('')}`);
    const host = document.querySelector('forgo-switch');
    await user.click('#before');
    await user.press('Tab');
    await expect(track(host)).toBeFocused();
    await user.press('Space');
    await expect(() => host.checked).toBe(true);
    await user.press('Enter');
    await expect(() => host.checked).toBe(false);
    await expect(track(host)).toBeFocused();
  });

  test('custom value is submitted while on', async ({ mount, fixture, expect }) => {
    await mount('<forgo-switch name="beta" value="yes" checked>Beta</forgo-switch>', { form: true });
    await expect(fixture.form).toHaveFormValue('beta', 'yes');
  });

  test('programmatic checked does not fire change', async ({ mount, note, expect }) => {
    const host = await mount(markup(''));
    let changes = 0;
    host.addEventListener('change', () => changes++);
    await note('host.checked = true');
    host.checked = true;
    await expect(track(host)).toHaveAxState({ checked: true });
    await expect(() => changes).toBe(0);
  });

  test('thumb moves to the end when on', async ({ mount, user, expect }) => {
    const host = await mount(markup(''));
    const thumbX = () => host.shadowRoot.querySelector('.thumb').getBoundingClientRect().left - track(host).getBoundingClientRect().left;
    const off = thumbX();
    await user.click(host);
    await expect(() => thumbX() > off + 8).toBe(true);
  });

  each(matrix({ w: ['32px', '48px'], h: ['18px', '24px'] }), r => `themes via --forgo-switch-w=${r.w} / -h=${r.h}`,
    async ({ mount, expect }, { w, h }) => {
      const host = await mount(`<forgo-switch style="--forgo-switch-w:${w};--forgo-switch-h:${h}">Size</forgo-switch>`);
      await expect(() => `${Math.round(track(host).getBoundingClientRect().width)}px`).toBe(w);
      await expect(() => `${Math.round(track(host).getBoundingClientRect().height)}px`).toBe(h);
    });
});
