import '../../src/index.js';
import { suite } from '../harness/core.js';

const btn = h => h.shadowRoot.querySelector('button');
suite('shared/spinner', ({ test, each }) => {
  each([{ tag: 'forgo-button', html: '<forgo-button>Save</forgo-button>' }, { tag: 'forgo-icon-button', html: '<forgo-icon-button icon="check" label="Save"></forgo-icon-button>' }], r => `${r.tag} loading: same size, same name, keeps the focus, and presses do nothing`, async ({ mount, user, expect }, { html }) => {
    const h = await mount(html), size = () => { const r = h.getBoundingClientRect(); return [r.width, r.height]; }, was = size();
    let n = 0;
    h.addEventListener('click', () => n++);
    btn(h).focus();
    h.loading = true;
    await expect(() => [btn(h).getAttribute('aria-busy'), !!btn(h).querySelector('.busy'), h.shadowRoot.activeElement === btn(h)]).toEqual(['true', true, true]);
    await expect(size()).toEqual(was);
    await expect(btn(h)).toHaveAccessibleName('Save');
    await user.press('Enter');
    await user.click(h, { force: true });
    await expect(n).toBe(0);
    await expect(() => h.shadowRoot.querySelector('[aria-live]').textContent).toBe('Loading');
    h.loading = false;
    await expect(() => [btn(h).hasAttribute('aria-busy'), btn(h).querySelector('.busy')]).toEqual([false, null]);
    await user.press('Enter');
    await expect(() => n).toBe(1);
  });

  test('a form isn\'t sent twice', async ({ mount, user, fixture, expect }) => {
    await mount('<forgo-button type="submit">Pay</forgo-button>', { form: true });
    const b = fixture.form.querySelector('forgo-button');
    let sent = 0;
    fixture.form.addEventListener('submit', e => { e.preventDefault(); sent++; b.loading = true; });
    await user.click(b);
    await user.click(b, { force: true });
    await user.click(b, { force: true });
    await expect(() => sent).toBe(1);
  });

  test('an icon changed while loading keeps the ring', async ({ mount, expect }) => {
    const h = await mount('<forgo-icon-button icon="check" label="Save" loading></forgo-icon-button>');
    h.setAttribute('icon', 'x');
    await expect(() => btn(h).querySelectorAll('.busy').length).toBe(1);
  });
});
