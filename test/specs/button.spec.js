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
    fixme: ['disabled: shows the not-allowed cursor', 'disabled: clicks do nothing'],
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

  test.fixme('type=submit submits the enclosing form', async ({ mount, user, fixture, expect }) => {
    await mount('<input name=q value=x><forgo-button type="submit">Go</forgo-button>', { form: true });
    let submitted = 0;
    fixture.form.addEventListener('submit', () => submitted++);
    await user.click(fixture.form.querySelector('forgo-button'));
    await expect(() => submitted).toBe(1);
  });

  each(matrix({ variant: ['', 'primary', 'danger', 'ghost'], size: ['sm', '', 'lg'] }),
    r => `renders variant=${r.variant || 'default'} size=${r.size || 'md'}`,
    async ({ mount, expect }, { variant, size }) => {
      const host = await mount(`<forgo-button data-variant="${variant}" data-size="${size}">Label</forgo-button>`);
      await expect(host).toBeVisible();
      await expect(() => inner(host).getBoundingClientRect().height >= 20).toBe(true);
      await expect(inner(host)).toHaveAccessibleName('Label');
    });

  test('full-width fills its container', async ({ mount, expect }) => {
    const wrap = await mount('<div style="width:300px"><forgo-button full-width>Wide</forgo-button></div>');
    const host = wrap.firstElementChild;
    await expect(() => Math.round(inner(host).getBoundingClientRect().width)).toBe(300);
  });
});
