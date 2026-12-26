import { ForgoTextarea } from '../../src/components/textarea/textarea.js';
import '../../src/components/textarea/textarea.js';
import { suite } from '../harness/core.js';
import { disabledContract, formControlContract, a11yContract, upgradeContract } from '../harness/conformance.js';

const field = host => host.shadowRoot.querySelector('textarea');
const markup = attrs => `<forgo-textarea ${attrs}></forgo-textarea>`;
const h = host => Math.round(field(host).getBoundingClientRect().height);

suite('forgo-textarea', api => {
  const { test } = api;
  upgradeContract(api, { cls: ForgoTextarea, props: { value: 'hello' }, read: el => el.value, attrs: { 'aria-label': 'T' } });

  disabledContract(api, {
    markup: a => markup(`aria-label="Notes" ${a}`), part: field, state: el => el.value,
    form: { name: 'notes', valueAttrs: 'value="x"' },
  });

  formControlContract(api, {
    restore: { state: 'restored', value: 'restored' },
    markup, name: 'notes',
    initial: { attrs: 'value="hello"', value: 'hello' },
    change: ({ user }, host) => user.fill(field(host), 'rewritten'),
    changed: 'rewritten',
    label: field,
    required: { attrs: 'required' },
  });

  a11yContract(api, {
    variants: {
      'plain': markup('aria-label="Notes"'),
      'autogrow': markup('aria-label="Notes" autogrow'),
      'with counter': markup('aria-label="Notes" maxlength="20" show-count'),
    },
    part: field, role: 'textbox', name: 'Notes',
  });

  test('typing multiple lines; Enter inserts a newline (never submits)', async ({ mount, user, fixture, expect }) => {
    const host = await mount(markup('name="n" aria-label="Notes"'), { form: true });
    let submits = 0;
    fixture.form.addEventListener('submit', () => submits++);
    await user.click(host);
    await user.type('one');
    await user.press('Enter');
    await user.type('two');
    await expect(() => host.value).toBe('one\ntwo');
    await expect(() => submits).toBe(0);
  });

  test('autogrow grows with content and caps at max-rows', async ({ mount, user, expect }) => {
    const host = await mount(markup('aria-label="Notes" autogrow rows="1" max-rows="4"'));
    const start = h(host);
    await user.click(host);
    for (let i = 0; i < 3; i++) { await user.type('line'); await user.press('Enter'); }
    await expect(() => h(host) > start + 30).toBe(true);
    const capped = h(host);
    for (let i = 0; i < 4; i++) { await user.type('more'); await user.press('Enter'); }
    await expect(() => h(host)).toBe(capped);
    await expect(() => field(host).scrollHeight > field(host).clientHeight).toBe(true);
  });

  test('counter: "n / max", describes the field, warns near the limit', async ({ mount, user, expect }) => {
    const host = await mount(markup('aria-label="Bio" maxlength="20" show-count'));
    const count = () => host.shadowRoot.querySelector('.count');
    await expect(count).toHaveText('0 / 20');
    await expect(field(host)).toHaveAxState({ description: '0 / 20' });
    await user.click(host);
    await user.type('abcdefghijklmn');      // 14 → 6 left
    await expect(count).toHaveText('14 / 20');
    await expect(() => count().classList.contains('near')).toBe(true);
    await expect(() => host.shadowRoot.querySelector('[aria-live]').textContent).toBe('6 characters left');
  });

  test('maxlength stops input at the limit', async ({ mount, user, expect }) => {
    const host = await mount(markup('aria-label="Code" maxlength="5"'));
    await user.click(host);
    await user.type('123456789');
    await expect(() => host.value.length).toBe(5);
  });

  test('setError marks invalid, describes the field, blocks validity; clearError restores', async ({ mount, note, expect }) => {
    const host = await mount(markup('aria-label="Notes" maxlength="20" show-count'));
    await note('host.setError("Too vague")');
    host.setError('Too vague');
    await expect(field(host)).toHaveAxState({ invalid: true });
    await expect(field(host)).toHaveAxState({ description: 'Too vague 0 / 20' });
    await expect(host).not.toBeValid();
    await note('host.clearError()');
    host.clearError();
    await expect(host).toBeValid();
    await expect(field(host)).toHaveAxState({ invalid: false });
  });

  test('change fires on commit (blur), input fires per keystroke', async ({ mount, user, expect }) => {
    await mount(`${markup('aria-label="Notes"')}<button id=after>after</button>`);
    const host = document.querySelector('forgo-textarea');
    let inputs = 0, changes = 0;
    host.addEventListener('input', () => inputs++);
    host.addEventListener('change', () => changes++);
    await user.click(host);
    await user.type('ab');
    await expect(() => [inputs, changes]).toEqual([2, 0]);
    await user.press('Tab');
    await expect(() => changes).toBe(1);
  });

  test('show-count and autogrow are live', async ({ mount, expect }) => {
    const el = await mount('<forgo-textarea aria-label="T" maxlength="10" autogrow></forgo-textarea>');
    const count = () => el.shadowRoot.querySelector('.count')?.textContent ?? null, field = el.shadowRoot.querySelector('textarea');
    await expect(count).toBe(null);
    el.setAttribute('show-count', '');
    await expect(count).toBe('0 / 10');
    el.removeAttribute('show-count');
    await expect(count).toBe(null);
    await expect(() => field.hasAttribute('show-count')).toBe(false);
    el.removeAttribute('autogrow');
    await expect(() => field.style.minHeight).toBe('');
  });
});
