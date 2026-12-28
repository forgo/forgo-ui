import { ForgoInput } from '../../src/components/input/input.js';
import '../../src/components/input/input.js';
import { suite } from '../harness/core.js';
import { disabledContract, formControlContract, a11yContract, upgradeContract } from '../harness/conformance.js';

const field = host => host.shadowRoot.querySelector('input');
const markup = attrs => `<forgo-input ${attrs}></forgo-input>`;

suite('forgo-input', api => {
  upgradeContract(api, { cls: ForgoInput, props: { value: 'hello' }, read: el => el.value });
  const { test } = api;

  disabledContract(api, {
    markup: a => markup(`aria-label="Name" ${a}`), part: field, state: h => h.value,
    form: { name: 'q', valueAttrs: 'value="x"' },
  });

  formControlContract(api, {
    restore: { state: 'restored', value: 'restored' },
    markup, name: 'q',
    initial: { attrs: 'value="initial"', value: 'initial' },
    change: ({ user }, host) => user.fill(field(host), 'typed'),
    changed: 'typed',
    label: field,
    required: { attrs: 'required' },
  });

  a11yContract(api, {
    variants: {
      'text': markup('aria-label="Name"'),
      'with prefix': markup('aria-label="Website" prefix="https://"'),
      'password': markup('aria-label="Password" type="password"'),
    },
    part: field, role: 'textbox', name: 'Name',
  });

  test('typing updates value and fires input', async ({ mount, user, expect }) => {
    const host = await mount(markup('aria-label="Name"'));
    let inputs = 0;
    host.addEventListener('input', () => inputs++);
    await user.click(host);
    await user.type('hey');
    await expect(() => host.value).toBe('hey');
    await expect(() => inputs).toBe(3);
  });

  test('punctuation and symbols are typed verbatim', async ({ mount, user, expect }) => {
    /* guards the input drivers too: e.g. '.' once mapped to VK_DELETE under trusted input */
    const host = await mount(markup('aria-label="Anything"'));
    await user.click(host);
    await user.type('a.b@c-d_e/f,g;h:i!j?k#1$2%3&4*5(6)7+8=9 "q" \'r\' [s]{t}<u>|v\\w`x~y^z');
    await expect(() => host.value).toBe('a.b@c-d_e/f,g;h:i!j?k#1$2%3&4*5(6)7+8=9 "q" \'r\' [s]{t}<u>|v\\w`x~y^z');
  });

  test('Enter submits the form (implicit submission)', async ({ mount, user, fixture, expect }) => {
    await mount('<forgo-input name="q" aria-label="Search"></forgo-input><button>Go</button>', { form: true });
    let submits = 0;
    fixture.form.addEventListener('submit', () => submits++);
    await user.click(fixture.form.querySelector('forgo-input'));
    await user.type('hi');
    await user.press('Enter');
    await expect(() => submits).toBe(1);
    await expect(fixture.form).toHaveFormValue('q', 'hi');
  });

  for (const [what, button, wanted] of [
    ['the form\'s first submit button', '<forgo-button type="button">Help</forgo-button><forgo-button name="go" value="1">Go</forgo-button><forgo-button name="go" value="2">Or</forgo-button>', ['x=a&go=1']],
    ['the browser\'s own button too', '<button name="go" value="1">Go</button>', ['x=a&go=1']],
    ['nothing while it\'s disabled', '<forgo-button disabled>Go</forgo-button>', []],
    ['nothing while it\'s busy', '<forgo-button loading>Go</forgo-button>', []],
  ]) test(`Enter presses ${what}`, async ({ mount, user, fixture, expect }) => {
    await mount(`<forgo-input name="x" value="a"></forgo-input>${button}`, { form: true });
    const seen = [];
    fixture.form.addEventListener('submit', e => {
      e.preventDefault();
      seen.push(new URLSearchParams(new FormData(fixture.form, e.submitter)).toString());
    });
    await user.click(fixture.form.querySelector('forgo-input'));
    await user.press('Enter');
    await expect(() => seen).toEqual(wanted);
  });

  test('change fires when focus leaves an edited field', async ({ mount, user, expect }) => {
    await mount(`${markup('aria-label="Name"')}<button id=after>after</button>`);
    const host = document.querySelector('forgo-input');
    let changes = 0;
    host.addEventListener('change', () => changes++);
    await user.click(host);
    await user.type('x');
    await user.press('Tab');
    await expect(() => changes).toBe(1);
  });

  test('clicking the host focuses the field', async ({ mount, user, expect }) => {
    const host = await mount(markup('aria-label="Name" prefix="@"'));
    await user.click([host, '.prefix']);
    await expect(field(host)).toBeFocused();
  });

  test('setError marks invalid and describes the field; clearError restores', async ({ mount, note, expect }) => {
    const host = await mount(markup('aria-label="Email" value="nope"'));
    await note('host.setError("Enter a valid email")');
    host.setError('Enter a valid email');
    await expect(field(host)).toHaveAxState({ invalid: true, description: 'Enter a valid email' });
    await expect(host).not.toBeValid();
    await note('host.clearError()');
    host.clearError();
    await expect(field(host)).toHaveAxState({ invalid: false });
    await expect(host).toBeValid();
  });

  test('constraint attributes are enforced (pattern)', async ({ mount, user, expect }) => {
    const host = await mount(markup('aria-label="Code" pattern="[0-9]{3}"'));
    await user.click(host);
    await user.type('12a');
    await expect(host).not.toBeValid();
    await user.press('Backspace');
    await user.type('3');
    await expect(host).toBeValid();
  });

  test('password toggle reveals and hides the value', async ({ mount, user, expect }) => {
    const host = await mount(markup('aria-label="Password" type="password" value="s3cret"'));
    await user.click([host, '.toggle']);
    await expect(() => field(host).type).toBe('text');
    await user.click([host, '.toggle']);
    await expect(() => field(host).type).toBe('password');
  });

  test('width attribute sizes the host (CSS length or bare number = px)', async ({ mount, note, expect }) => {
    const host = await mount(markup('aria-label="W" width="200px"'));
    await expect(() => Math.round(host.getBoundingClientRect().width)).toBe(200);
    await note('width = "150"');
    host.setAttribute('width', '150');
    await expect(() => Math.round(host.getBoundingClientRect().width)).toBe(150);
    await note('remove width → fills the container again');
    host.removeAttribute('width');
    await expect(() => host.style.width).toBe('');
  });

  test('setError holds while typing, until clearError', async ({ mount, user, expect }) => {
    const host = await mount('<forgo-input aria-label="Email"></forgo-input>');
    host.setError('Taken');
    await user.click(host);
    await user.type('abc');
    await expect(() => [host.validity.customError, host.validationMessage, host.matches(':state(invalid)')]).toEqual([true, 'Taken', true]);
    host.clearError();
    await expect(() => [host.validity.valid, host.matches(':state(invalid)')]).toEqual([true, false]);
  });

  test('forwarded attributes stay live after connect (pattern, maxlength)', async ({ mount, user, expect }) => {
    const host = await mount('<forgo-input aria-label="Code"></forgo-input>');
    host.setAttribute('pattern', '[0-9]+');
    await user.click(host);
    await user.type('ab');
    await expect(() => host.validity.patternMismatch).toBe(true);
    host.removeAttribute('pattern');
    await expect(() => host.validity.valid).toBe(true);
    host.setAttribute('maxlength', '3');
    await expect(() => host.shadowRoot.querySelector('input').maxLength).toBe(3);
  });

  test('type and prefix are live', async ({ mount, expect }) => {
    const el = await mount('<forgo-input aria-label="F" value="abc"></forgo-input>');
    const q = s => el.shadowRoot.querySelector(s);
    el.setAttribute('type', 'password');
    await expect(() => [q('input').type, !!q('.toggle')]).toEqual(['password', true]);
    q('.toggle').click();
    await expect(() => q('input').type).toBe('text');
    el.setAttribute('type', 'email');
    await expect(() => [q('input').type, !!q('.toggle'), el.checkValidity()]).toEqual(['email', false, false]);
    el.setAttribute('prefix', '@');
    await expect(() => q('input').previousElementSibling?.textContent).toBe('@');
    el.removeAttribute('prefix');
    await expect(() => q('.prefix')).toBe(null);
  });
});
