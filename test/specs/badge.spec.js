import '../../src/components/badge/badge.js';
import '../../src/components/icon/icon.js';
import { suite, matrix } from '../harness/core.js';
import { a11yContract } from '../harness/conformance.js';

const box = h => h.shadowRoot.querySelector('.badge');

suite('forgo-badge', api => {
  const { test, each } = api;
  a11yContract(api, {
    variants: { text: '<forgo-badge>Draft</forgo-badge>', count: '<forgo-badge count="7" label="unread"></forgo-badge>', dot: '<forgo-badge dot label="Online"></forgo-badge>' },
    focusVisible: false,
  });
  test('renders its text as-is (read as plain text)', async ({ mount, expect }) => {
    const wrap = await mount('<p>Status: <forgo-badge>Draft</forgo-badge></p>');
    await expect(wrap).toHaveNoA11yViolations();
    await expect(() => wrap.textContent.replace(/\s+/g, ' ').trim()).toBe('Status: Draft');
  });

  test('count caps at max and carries a text label for AT', async ({ mount, expect }) => {
    const host = await mount('<forgo-badge count="120" max="99" label="unread messages" intent="danger"></forgo-badge>');
    await expect(() => host.shadowRoot.querySelector('.count').textContent).toBe('99+');
    await expect(() => host.shadowRoot.querySelector('.sr').textContent).toBe('120 unread messages');
    await expect(() => host.shadowRoot.querySelector('.count').getAttribute('aria-hidden')).toBe('true');
  });

  test('dot: a status dot with a label, no visible text', async ({ mount, expect }) => {
    const host = await mount('<forgo-badge dot label="Online" intent="success"></forgo-badge>');
    await expect(() => host.shadowRoot.querySelector('.dot')).toBeVisible();
    await expect(() => host.shadowRoot.querySelector('.sr').textContent).toBe('Online');
  });

  test('icon slots', async ({ mount, expect }) => {
    const host = await mount('<forgo-badge><forgo-icon slot="left" name="check" fit></forgo-icon>Verified</forgo-badge>');
    await expect(() => host.querySelector('forgo-icon').getBoundingClientRect().width > 0).toBe(true);
  });

  each(matrix({ variant: ['soft', 'solid', 'outline'], color: ['neutral', 'accent', 'success', 'warn', 'danger'] }),
    r => `variant=${r.variant} color=${r.color} renders`,
    async ({ mount, expect }, { variant, color }) => {
      const host = await mount(`<forgo-badge variant="${variant}" color="${color}">Tag</forgo-badge>`);
      await expect(() => box(host).getBoundingClientRect().height >= 16).toBe(true);
    });

  test('solid uses the color as background', async ({ mount, expect }) => {
    const host = await mount('<forgo-badge variant="solid" intent="success">Live</forgo-badge>');
    await expect(() => getComputedStyle(box(host)).backgroundColor).toBe('rgb(34, 197, 94)');
  });

  test('letters that hang below the line (g, p, y) are not cut off', async ({ mount, expect }) => {
    await mount('<forgo-badge>gypsy</forgo-badge>');
    const text = document.querySelector('forgo-badge').shadowRoot.querySelector('.text'), s = getComputedStyle(text), r = text.getBoundingClientRect();
    const pen = document.createElement('canvas').getContext('2d');
    pen.font = `${s.fontWeight} ${s.fontSize} ${s.fontFamily}`;
    const { actualBoundingBoxAscent: up, actualBoundingBoxDescent: down } = pen.measureText('gypsy');
    /* room below the middle for half the capitals' height and the tails */
    await expect(() => r.height / 2 >= pen.measureText('H').actualBoundingBoxAscent / 2 + down && r.height >= up + down).toBe(true);
  });
});
