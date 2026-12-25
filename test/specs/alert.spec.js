import '../../src/components/alert/alert.js';
import { suite } from '../harness/core.js';
import { a11yContract } from '../harness/conformance.js';

const box = h => h.shadowRoot.querySelector('.alert');
const dismissBtn = h => h.shadowRoot.querySelector('.dismiss');

suite('forgo-alert', api => {
  const { test, each } = api;
  a11yContract(api, {
    variants: {
      dismissible: '<forgo-alert intent="warn" heading="Heads up" dismissible>Body</forgo-alert>',
      live: '<forgo-alert intent="danger" heading="Failed" live>Body</forgo-alert>',
      info: '<forgo-alert heading="Note">Body</forgo-alert>',
    },
  });
  test('static alert: a region named by its heading; audits clean', async ({ mount, expect }) => {
    const host = await mount('<forgo-alert intent="success" heading="Saved">Your changes are live.</forgo-alert>');
    await expect(box(host)).toHaveRole('region');
    await expect(box(host)).toHaveAccessibleName('Saved');
    await expect(host).toHaveNoA11yViolations();
  });

  each([{ intent: 'danger', role: 'alert' }, { intent: 'warn', role: 'alert' }, { intent: 'success', role: 'status' }, { intent: 'neutral', role: 'status' }],
    r => `live intent=${r.intent} → role=${r.role}`, async ({ mount, expect }, { intent, role }) => {
      const host = await mount(`<forgo-alert intent="${intent}" live heading="H">Body</forgo-alert>`);
      await expect(box(host)).toHaveRole(role);
    });

  test('no heading: the heading row hides; static regions get the intent as name', async ({ mount, expect }) => {
    const host = await mount('<forgo-alert intent="warn">Heads up.</forgo-alert>');
    await expect(() => host.shadowRoot.querySelector('.heading').hidden).toBe(true);
    await expect(box(host)).toHaveAccessibleName('Warn');
  });

  test('dismissible: named button hides it; focus moves to the next control', async ({ mount, user, expect }) => {
    await mount('<button id=before>b</button><forgo-alert dismissible heading="Note">x</forgo-alert><button id=after>a</button>');
    const host = document.querySelector('forgo-alert');
    await expect(dismissBtn(host)).toHaveAccessibleName('Dismiss');
    await user.click(dismissBtn(host));
    await expect(() => host.hidden).toBe(true);
    await expect(() => document.activeElement?.id).toBe('after');
  });

  test('keyboard dismiss never drops focus to <body>', async ({ mount, user, expect }) => {
    await mount('<button id=before>b</button><forgo-alert dismissible heading="Note">x</forgo-alert>');
    const host = document.querySelector('forgo-alert');
    await user.click('#before');
    await user.press('Tab');
    await expect(dismissBtn(host)).toBeFocused();
    await user.press('Enter');                       // harness invariant: focus must not hit <body>
    await expect(() => document.activeElement?.id).toBe('before');
  });

  test('dismiss is cancelable', async ({ mount, user, expect }) => {
    const host = await mount('<forgo-alert dismissible>x</forgo-alert>');
    host.addEventListener('dismiss', e => e.preventDefault());
    await user.click(dismissBtn(host));
    await expect(() => host.hidden).toBe(false);
  });

  test('actions slot appears only when used', async ({ mount, expect }) => {
    const a = await mount('<forgo-alert>No actions</forgo-alert>');
    await expect(() => a.shadowRoot.querySelector('.actions')).not.toBeVisible();
    const b = await mount('<forgo-alert>With<button slot="actions">Retry</button></forgo-alert>');
    await expect(() => b.shadowRoot.querySelector('.actions')).toBeVisible();
  });

  test('color replaces the intent\'s color; the intent keeps the role', async ({ mount, expect }) => {
    const host = await mount('<forgo-alert intent="danger" color="rgb(1, 2, 3)" heading="Mixed" live>Body</forgo-alert>');
    const box = () => host.shadowRoot.querySelector('.alert');
    await expect(() => getComputedStyle(box()).borderLeftColor).toBe('rgb(1, 2, 3)');
    await expect(box).toHaveRole('alert');
  });

  test('long text wraps within a comfortable width, and stops at a number of lines', async ({ mount, expect }) => {
    const host = await mount(`<forgo-alert heading="Long" style="--forgo-alert-max-lines: 3">${'many words here '.repeat(200)}</forgo-alert>`);
    const body = () => host.shadowRoot.querySelector('.body');
    await expect(() => host.getBoundingClientRect().width <= 640).toBe(true);
    await expect(() => Math.round(body().clientHeight / parseFloat(getComputedStyle(body()).lineHeight))).toBe(3);
  });
});
