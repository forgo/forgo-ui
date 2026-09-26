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

  test('renders the icon svg (decorative)', async ({ mount, expect }) => {
    const host = await mount(markup(''));
    await expect(() => !!host.shadowRoot.querySelector('svg')).toBe(true);
    await expect(() => host.shadowRoot.querySelector('svg').getAttribute('aria-hidden')).toBe('true');
  });
});
