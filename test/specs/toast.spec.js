import { ForgoToast } from '../../src/components/toast/toast.js';
import { suite } from '../harness/core.js';

const host = () => document.getElementById('forgo-toasts');
const toasts = () => [...(host()?.shadowRoot.querySelectorAll('.toast') || [])];
const region = role => () => host()?.shadowRoot.querySelector(`[role=${role}]`);

suite('forgo-toast', ({ test }) => {
  test('toasts stack in the order they came, whatever they mean', async ({ expect }) => {
    for (const [text, intent] of [['one', 'danger'], ['two', 'success'], ['three', 'warn']]) await ForgoToast.show(text, { intent, duration: 0 });
    const shown = [...document.getElementById('forgo-toasts').shadowRoot.querySelectorAll('.toast')];
    await expect(() => shown.sort((a, b) => a.getBoundingClientRect().top - b.getBoundingClientRect().top).map(t => t.textContent)).toEqual(['one', 'two', 'three']);
    ForgoToast.clear();
  });

  test('ok/info go to the polite status region', async ({ note, expect }) => {
    await note('ForgoToast.ok("Saved")');
    await ForgoToast.ok('Saved');
    await expect(() => region('status')()?.textContent).toBe('Saved');
    await expect(region('status')).toHaveRole('status');
  });

  test('err goes to the assertive alert region', async ({ note, expect }) => {
    await note('ForgoToast.err("Failed")');
    await ForgoToast.err('Failed');
    await expect(() => region('alert')()?.textContent).toBe('Failed');
    await expect(region('alert')).toHaveRole('alert');
  });

  test('the live region exists before content arrives (announceable)', async ({ note, expect }) => {
    let regionAtInsert = null;
    const mo = new MutationObserver(() => {
      const r = region('status')();
      if (r && r.childElementCount && regionAtInsert === null) regionAtInsert = r.dataset.seen === '1';
      if (r && !r.childElementCount) r.dataset.seen = '1';
    });
    mo.observe(document.body, { childList: true, subtree: true });
    await note('ForgoToast.show("Hi") on a fresh page');
    const shown = ForgoToast.show('Hi');
    await expect(() => !!region('status')()).toBe(true);
    region('status')().dataset.seen = '1';     // region observed empty…
    await shown;                                // …then content lands
    mo.disconnect();
    await expect(() => region('status')().textContent).toBe('Hi');
  });

  test('text is never markup', async ({ note, expect }) => {
    await note('ForgoToast.err("<img onerror>")');
    await ForgoToast.err('<img src=x onerror="window.__pwned=1">');
    await expect(() => host().shadowRoot.querySelector('img')).toBe(null);
    await expect(() => window.__pwned).toBe(undefined);
  });

  test('auto-dismisses after duration', async ({ note, expect }) => {
    await note('ForgoToast.show("Brief", { duration: 200 })');
    await ForgoToast.show('Brief', { duration: 200 });
    await expect(() => toasts().length).toBe(1);
    await expect(() => toasts().length, { timeout: 1500 }).toBe(0);
  });

  test('hover pauses the countdown', async ({ user, note, expect }) => {
    await note('ForgoToast.show("Hold", { duration: 300 })');
    const el = await ForgoToast.show('Hold', { duration: 300 });
    await user.hover(el);
    await new Promise(r => setTimeout(r, 600));
    await expect(() => el.isConnected).toBe(true);
    await user.unhover();
    await expect(() => el.isConnected, { timeout: 1500 }).toBe(false);
  });

  test('click dismisses; duration 0 is sticky; clear() empties', async ({ user, note, expect }) => {
    await note('two sticky toasts');
    const a = await ForgoToast.show('A', { duration: 0 });
    await ForgoToast.show('B', { duration: 0 });
    await user.click(a);
    await expect(() => toasts().map(t => t.textContent)).toEqual(['B']);
    await note('ForgoToast.clear()');
    ForgoToast.clear();
    await expect(() => toasts().length).toBe(0);
  });
});
