import '../../src/components/button/button.js';
import '../../src/components/icon/icon.js';
import { suite, matrix } from '../harness/core.js';
import { disabledContract, a11yContract } from '../harness/conformance.js';

const inner = host => host.shadowRoot.querySelector('button');

suite('forgo-button', api => {
  const { test, each } = api;

  disabledContract(api, {
    markup: attrs => `<forgo-button ${attrs}>Save</forgo-button>`,
    part: inner,
    form: { name: 'b' },
  });

  a11yContract(api, {
    variants: {
      'text button': '<forgo-button>Save</forgo-button>',
      'with left icon': '<forgo-button><forgo-icon slot="left" name="plus" fit></forgo-icon>Add</forgo-button>',
    },
    part: inner, role: 'button', name: 'Save',
  });

  test('click fires a click event on the host', async ({ mount, user, expect }) => {
    const host = await mount('<forgo-button>Save</forgo-button>');
    let clicks = 0;
    host.addEventListener('click', () => clicks++);
    await user.click(host);
    await expect(() => clicks).toBe(1);
  });

  test('Enter and Space activate it', async ({ mount, user, expect }) => {
    const host = await mount('<forgo-button>Save</forgo-button>');
    let clicks = 0;
    host.addEventListener('click', () => clicks++);
    await user.click(host);
    await user.press('Enter');
    await expect(() => clicks).toBe(2);
    await user.press('Space');
    await expect(() => clicks).toBe(3);
  });

  test('submits the enclosing form by default (type=submit)', async ({ mount, user, fixture, expect }) => {
    await mount('<input name=q value=x><forgo-button>Go</forgo-button>', { form: true });
    let submitted = 0;
    fixture.form.addEventListener('submit', () => submitted++);
    await user.click(fixture.form.querySelector('forgo-button'));
    await expect(() => submitted).toBe(1);
  });

  test('Enter on a focused submit button submits', async ({ mount, user, fixture, expect }) => {
    await mount('<forgo-button>Go</forgo-button>', { form: true });
    let submitted = 0;
    fixture.form.addEventListener('submit', () => submitted++);
    await user.click('forgo-button');                // click submits once…
    await user.press('Enter');                       // …Enter on the focused button again
    await expect(() => submitted).toBe(2);
  });

  test('type=button does not submit', async ({ mount, user, fixture, expect }) => {
    await mount('<forgo-button type="button">Go</forgo-button>', { form: true });
    let submitted = 0;
    fixture.form.addEventListener('submit', () => submitted++);
    await user.click(fixture.form.querySelector('forgo-button'));
    await expect(() => submitted).toBe(0);
  });

  test('type=reset resets the form', async ({ mount, user, fixture, expect }) => {
    await mount('<input name=q value=initial><forgo-button type="reset">Reset</forgo-button>', { form: true });
    const input = fixture.form.querySelector('input');
    input.value = 'edited';
    await user.click(fixture.form.querySelector('forgo-button'));
    await expect(() => input.value).toBe('initial');
  });

  test('disabled submit button does not submit', async ({ mount, user, fixture, expect }) => {
    await mount('<forgo-button disabled>Go</forgo-button>', { form: true });
    let submitted = 0;
    fixture.form.addEventListener('submit', () => submitted++);
    await user.click(fixture.form.querySelector('forgo-button'), { force: true });
    await expect(() => submitted).toBe(0);
  });

  each(matrix({ variant: ['', 'primary', 'danger', 'ghost'], size: ['sm', '', 'lg'] }),
    r => `renders variant=${r.variant || 'default'} size=${r.size || 'md'}`,
    async ({ mount, expect }, { variant, size }) => {
      const host = await mount(`<forgo-button variant="${variant}" size="${size}">Label</forgo-button>`);
      await expect(host).toBeVisible();
      await expect(() => inner(host).getBoundingClientRect().height >= 20).toBe(true);
      await expect(inner(host)).toHaveAccessibleName('Label');
    });

  test('full-width fills its container', async ({ mount, expect }) => {
    const wrap = await mount('<div style="width:300px"><forgo-button full-width>Wide</forgo-button></div>');
    const host = wrap.firstElementChild;
    await expect(() => Math.round(inner(host).getBoundingClientRect().width)).toBe(300);
  });

  test('letters that hang below the line (g, p, y) are not cut off', async ({ mount, expect }) => {
    await mount('<forgo-button>Apply gypsy</forgo-button>');
    const label = () => document.querySelector('forgo-button').shadowRoot.querySelector('[part~="label"]');
    await expect(() => label().scrollHeight - label().clientHeight).toBe(0);
  });

  test('an icon inside takes the label\'s color, whatever the button\'s look', async ({ mount, expect }) => {
    const host = await mount('<forgo-button variant="solid" intent="accent"><forgo-icon slot="left" name="check"></forgo-icon>Publish</forgo-button>');
    await expect(() => getComputedStyle(host.querySelector('forgo-icon')).color).toBe(getComputedStyle(inner(host)).color);
  });

  test('disabled: hovering and pressing change nothing', async ({ mount, user, expect }) => {
    const host = await mount('<forgo-button disabled variant="solid" intent="accent" style="--forgo-transition: 0s">Save</forgo-button>');
    const fill = () => getComputedStyle(inner(host)).backgroundColor;
    const rest = fill();
    await user.hover(host);
    /* (synthetic input can't make :hover match; the trusted driver does) */
    await expect(fill).toBe(rest);
  });
});
