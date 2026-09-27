import '../../src/components/icon-button/icon-button.js';
import { suite } from '../harness/core.js';
import { disabledContract, a11yContract } from '../harness/conformance.js';

const inner = host => host.shadowRoot.querySelector('button');
const markup = attrs => `<forgo-icon-button icon="pencil" label="Edit" ${attrs}></forgo-icon-button>`;

suite('forgo-icon-button', api => {
  const { test } = api;

  disabledContract(api, { markup, part: inner });

  a11yContract(api, {
    variants: { default: markup(''), danger: markup('data-variant="danger"') },
    part: inner, role: 'button', name: 'Edit',
  });

  test('label is text, never markup', async ({ mount, expect }) => {
    const evil = '"><img src=x onerror="window.__pwned=1">';
    const host = await mount('<forgo-icon-button icon="pencil"></forgo-icon-button>');
    host.setAttribute('label', evil);
    await expect(inner(host)).toHaveAccessibleName(evil);
    await expect(() => host.shadowRoot.querySelector('img')).toBe(null);
    await expect(() => window.__pwned).toBe(undefined);
  });

  test('changing label/icon updates in place and keeps focus', async ({ mount, user, note, expect }) => {
    const host = await mount(markup(''));
    await user.click(host);
    await expect(inner(host)).toBeFocused();
    const before = inner(host);
    await note('set label="Rename", icon="trash"');
    host.setAttribute('label', 'Rename');
    host.setAttribute('icon', 'trash');
    await expect(inner(host)).toHaveAccessibleName('Rename');
    await expect(() => inner(host) === before).toBe(true);
    await expect(inner(host)).toBeFocused();
  });

  test('toggle: click flips pressed, exposes aria-pressed, fires change', async ({ mount, user, expect }) => {
    const host = await mount('<forgo-icon-button toggle icon="bold" label="Bold"></forgo-icon-button>');
    let changes = 0;
    host.addEventListener('change', () => changes++);
    await expect(() => host.button.getAttribute('aria-pressed')).toBe('false');
    await user.click(host);
    await expect(() => [host.pressed, host.button.getAttribute('aria-pressed'), changes]).toEqual([true, 'true', 1]);
    await user.press(' ');
    await expect(() => [host.pressed, changes]).toEqual([false, 2]);
    host.removeAttribute('toggle');
    await expect(() => host.button.hasAttribute('aria-pressed')).toBe(false);
  });

  test('renders the icon svg (decorative)', async ({ mount, expect }) => {
    const host = await mount(markup(''));
    await expect(() => !!host.shadowRoot.querySelector('svg')).toBe(true);
    await expect(() => host.shadowRoot.querySelector('svg').getAttribute('aria-hidden')).toBe('true');
  });

  test('host aria-label wins over label; no name at all leaves no empty aria-label', async ({ mount, expect }) => {
    const host = await mount('<forgo-icon-button icon="x" label="Close" aria-label="Dismiss dialog"></forgo-icon-button>');
    await expect(() => host.button).toHaveAccessibleName('Dismiss dialog');
    host.removeAttribute('aria-label');
    await expect(() => host.button).toHaveAccessibleName('Close');
    host.removeAttribute('label');
    await expect(() => host.button.hasAttribute('aria-label')).toBe(false);
  });
});
