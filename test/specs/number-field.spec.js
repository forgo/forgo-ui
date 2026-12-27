import { ForgoNumberField } from '../../src/components/number-field/number-field.js';
import '../../src/components/number-field/number-field.js';
import { suite } from '../harness/core.js';
import { disabledContract, formControlContract, a11yContract, upgradeContract } from '../harness/conformance.js';

const field = host => host.shadowRoot.querySelector('.field');
const inc = host => host.shadowRoot.querySelector('.inc');
const dec = host => host.shadowRoot.querySelector('.dec');
const markup = attrs => `<forgo-number-field ${attrs}></forgo-number-field>`;

suite('forgo-number-field', api => {
  const { test } = api;
  upgradeContract(api, { cls: ForgoNumberField, props: { value: '5' }, read: el => String(el.value), attrs: { 'aria-label': 'N' } });

  disabledContract(api, {
    markup: a => markup(`aria-label="Qty" value="3" ${a}`), part: field, state: h => h.value,
    form: { name: 'qty', valueAttrs: 'value="3"' },
  });

  formControlContract(api, {
    restore: { state: '7', value: '7' },
    markup, name: 'qty',
    initial: { attrs: 'value="3"', value: '3' },
    change: async ({ user }, host) => { await user.click(field(host)); await user.press('ArrowUp'); },
    changed: '4',
    label: field,
    required: { attrs: 'required' },
  });

  a11yContract(api, {
    variants: { plain: markup('aria-label="Qty" value="3"'), bounded: markup('aria-label="Qty" value="1" min="1" max="9"') },
    part: field, role: 'spinbutton', name: 'Qty',
  });

  test('spinbutton exposes now / min / max; buttons are named and untabbable', async ({ mount, expect }) => {
    const host = await mount(markup('aria-label="Qty" value="5" min="1" max="9"'));
    await expect(field(host)).toHaveAttribute('aria-valuenow', '5');
    await expect(field(host)).toHaveAttribute('aria-valuemin', '1');
    await expect(field(host)).toHaveAttribute('aria-valuemax', '9');
    await expect(inc(host)).toHaveAccessibleName('Increase');
    await expect(dec(host)).toHaveAccessibleName('Decrease');
    await expect(() => inc(host).tabIndex).toBe(-1);
  });

  test('keys: arrows ±step, PageUp/Down ±10 steps, Home/End bounds; clamps', async ({ mount, user, expect }) => {
    const host = await mount(markup('aria-label="Qty" value="5" min="0" max="50"'));
    await user.click(field(host));
    const at = s => expect(() => host.value).toBe(s);
    await user.press('ArrowUp'); await at('6');
    await user.press('ArrowDown'); await user.press('ArrowDown'); await at('4');
    await user.press('PageUp'); await at('14');
    await user.press('End'); await at('50');
    await user.press('ArrowUp'); await at('50');          // clamped
    await user.press('Home'); await at('0');
    await user.press('PageDown'); await at('0');
  });

  test('buttons step, keep focus in the field, and disable at the bounds', async ({ mount, user, expect }) => {
    const host = await mount(markup('aria-label="Qty" value="1" min="1" max="3"'));
    await expect(dec(host)).toBeDisabled();
    await user.click(inc(host));
    await user.click(inc(host));
    await expect(() => host.value).toBe('3');
    await expect(field(host)).toBeFocused();
    await expect(inc(host)).toBeDisabled();
    await expect(dec(host)).not.toBeDisabled();
  });

  test('decimal steps without float drift', async ({ mount, user, expect }) => {
    const host = await mount(markup('aria-label="Price" value="0.1" step="0.1"'));
    await user.click(field(host));
    await user.press('ArrowUp');
    await user.press('ArrowUp');
    await expect(() => host.value).toBe('0.3');
  });

  test('step="any": any precision is valid, keys step ±1 from the value', async ({ mount, user, expect }) => {
    const host = await mount(markup('aria-label="Ratio" value="0.7" step="any" min="0"'));
    await expect(host).toBeValid();
    await user.click(field(host));
    await user.press('ArrowUp');
    await expect(() => host.value).toBe('1.7');
    await user.fill(field(host), '0.123');
    await expect(host).toBeValid();
  });

  test('typed values are not clamped; validity reports the problem', async ({ mount, user, fixture, expect }) => {
    const host = await mount(markup('name="n" aria-label="N" min="1" max="10" step="2"'), { form: true });
    await user.click(field(host));
    await user.type('12');
    await expect(() => host.value).toBe('12');
    await expect(() => host.validity.rangeOverflow).toBe(true);
    await expect(field(host)).toHaveAxState({ invalid: true });
    await user.fill(field(host), '4');
    await expect(() => host.validity.stepMismatch).toBe(true);    // 1,3,5… from min=1
    await user.fill(field(host), 'abc');
    await expect(() => host.validity.badInput).toBe(true);
    await expect(fixture.form).toHaveFormValue('n', '');
    await user.fill(field(host), '5');
    await expect(host).toBeValid();
    await expect(fixture.form).toHaveFormValue('n', '5');
  });

  test('change fires on commit (blur) after typing, and per step', async ({ mount, user, expect }) => {
    await mount(`${markup('aria-label="N" value="1"')}<button id=after>a</button>`);
    const host = document.querySelector('forgo-number-field');
    let changes = 0;
    host.addEventListener('change', () => changes++);
    await user.click(field(host));
    await user.press('ArrowUp');
    await expect(() => changes).toBe(1);
    await user.type('0');
    await expect(() => changes).toBe(1);
    await user.press('Tab');
    await expect(() => [host.value, changes]).toEqual(['20', 2]);
  });

  test('Enter submits the form', async ({ mount, user, fixture, expect }) => {
    await mount(`${markup('name="n" aria-label="N" value="2"')}<button>Go</button>`, { form: true });
    let submits = 0;
    fixture.form.addEventListener('submit', () => submits++);
    await user.click(field(fixture.form.querySelector('forgo-number-field')));
    await user.press('Enter');
    await expect(() => submits).toBe(1);
  });

  test('readonly: no stepping, still submits', async ({ mount, user, fixture, expect }) => {
    const host = await mount(markup('name="n" aria-label="N" value="7" readonly'), { form: true });
    await user.click(field(host));
    await user.press('ArrowUp');
    await expect(() => host.value).toBe('7');
    await expect(inc(host)).toBeDisabled();
    await expect(fixture.form).toHaveFormValue('n', '7');
  });

  test('no-buttons: only the number, where the text around it stands; the arrows still step', async ({ mount, user, expect }) => {
    const h = await mount('<div style="text-align:end;width:200px"><forgo-number-field no-buttons aria-label="N" value="4" width="80"></forgo-number-field></div>').then(w => w.firstElementChild), $ = s => h.shadowRoot.querySelector(s);
    await expect(() => [$('.dec').checkVisibility(), $('.inc').checkVisibility(), getComputedStyle($('.field')).textAlign]).toEqual([false, false, 'end']);
    h.focus();
    await user.press('ArrowUp');
    await expect(() => h.value).toBe('5');
  });
});
