import { ForgoConfirm, ForgoPrompt } from '../../src/components/modal/modal.js';
import { suite } from '../harness/core.js';
import { deepQuery } from '../harness/dom.js';

const dialog = () => deepQuery('dialog[open]');
const button = label => () => [...(dialog()?.querySelectorAll('button') || [])].find(b => b.textContent === label);
function deepActiveText() { let a = document.activeElement; while (a?.shadowRoot?.activeElement) a = a.shadowRoot.activeElement; return a?.textContent; }
const XSS = '<img src=x onerror="window.__pwned=1">';

/* Open from a real trigger so focus return is observable. */
async function openFrom({ mount, user }, open) {
  const opener = await mount('<button id=opener>Open</button>');
  let result;
  opener.addEventListener('click', () => { open().then(r => { result = r; }); });
  await user.click(opener);
  return { opener, result: () => result };
}

suite('forgo-modal', ({ test }) => {
  test('ForgoConfirm renders its message as text, never markup', async ({ note, expect }) => {
    await note('ForgoConfirm.show(<img onerror=…>)');
    const done = ForgoConfirm.show(XSS);
    await expect(dialog).toBeVisible();
    await expect(() => dialog().querySelector('img')).toBe(null);
    await expect(() => dialog().querySelector('.body').textContent).toBe(XSS);
    await expect(() => window.__pwned).toBe(undefined);
    button('Cancel')().click();
    await done;
  });

  test('dialog is named by its title and described by its message', async ({ note, expect }) => {
    await note('ForgoConfirm.show("Delete 3 files?", { title: "Delete" })');
    const done = ForgoConfirm.show('Delete 3 files?', { title: 'Delete' });
    await expect(dialog).toHaveRole('dialog');
    await expect(dialog).toHaveAccessibleName('Delete');
    await expect(dialog).toHaveAxState({ description: 'Delete 3 files?' });
    await expect(dialog).toHaveNoA11yViolations();
    button('Cancel')().click();
    await done;
  });

  test('focus moves into the dialog and Tab stays trapped', async (ctx) => {
    const { opener } = await openFrom(ctx, () => ForgoConfirm.show('Sure?'));
    const { user, expect } = ctx;
    await expect(button('Cancel')).toBeFocused();
    await user.press('Tab');
    await expect(button('Confirm')).toBeFocused();
    await user.press('Tab');
    await expect(button('Cancel')).toBeFocused();
    await user.press('Shift+Tab');
    await expect(button('Confirm')).toBeFocused();
    await user.click(button('Cancel'));
    void opener;
  });

  test('Escape cancels (false) and returns focus to the opener', async (ctx) => {
    const { opener, result } = await openFrom(ctx, () => ForgoConfirm.show('Sure?'));
    await ctx.expect(button('Cancel')).toBeFocused();
    await ctx.user.press('Escape');
    await ctx.expect(() => dialog()).toBe(null);
    await ctx.expect(result).toBe(false);
    await ctx.expect(opener).toBeFocused();
  });

  test('Confirm resolves true', async (ctx) => {
    const { result } = await openFrom(ctx, () => ForgoConfirm.show('Sure?'));
    await ctx.user.click(button('Confirm'));
    await ctx.expect(result).toBe(true);
    await ctx.expect(() => dialog()).toBe(null);
  });

  test('backdrop click cancels', async (ctx) => {
    const { result } = await openFrom(ctx, () => ForgoConfirm.show('Sure?'));
    await ctx.expect(dialog).toBeVisible();
    await ctx.user.click(dialog, { force: true, position: { x: -30, y: 10 } });   // on the backdrop
    await ctx.expect(result).toBe(false);
  });

  test('ForgoPrompt: named input, Enter resolves the typed value', async (ctx) => {
    const { result } = await openFrom(ctx, () => ForgoPrompt.show('New name', { title: 'Rename', value: 'old' }));
    const input = () => dialog()?.querySelector('input');
    await ctx.expect(input).toBeFocused();
    await ctx.expect(input).toHaveAccessibleName('New name');
    await ctx.user.fill(input, 'fresh');
    await ctx.user.press('Enter');
    await ctx.expect(result).toBe('fresh');
  });

  test('ForgoPrompt: intent colors the button that answers, as in ForgoConfirm', async (ctx) => {
    const { result } = await openFrom(ctx, () => ForgoPrompt.show('Type its name', { confirmText: 'Delete', intent: 'danger' }));
    await ctx.expect(() => button('Delete')()?.classList.contains('btn-danger')).toBe(true);
    await ctx.user.click(button('Cancel'));
    await ctx.expect(result).toBe(null);
  });

  test('ForgoPrompt: Cancel resolves null', async (ctx) => {
    const { result } = await openFrom(ctx, () => ForgoPrompt.show('New name'));
    await ctx.user.click(button('Cancel'));
    await ctx.expect(result).toBe(null);
  });

  test('<forgo-modal> clones its content and can reopen', async ({ mount, note, user, expect }) => {
    const modal = await mount('<forgo-modal heading="Heads up"><p>Body <b>text</b></p></forgo-modal>');
    await note('modal.show()');
    let r = modal.show();
    await expect(() => dialog().querySelector('.body b')?.textContent).toBe('text');
    await user.click(button('Confirm'));
    await expect(() => r).toBeTruthy();
    await expect(() => modal.querySelector('b')?.textContent).toBe('text');
    await note('modal.show() again');
    r = modal.show();
    await expect(() => dialog().querySelector('.body b')?.textContent).toBe('text');
    await user.press('Escape', { allowFocusLoss: true });   // opened from code: no opener to return to
  });

  test('native modal: page behind is inert, Tab never escapes', async (ctx) => {
    await openFrom(ctx, () => ForgoConfirm.show('Sure?'));
    await ctx.expect(() => dialog().matches(':modal')).toBe(true);
    await ctx.note('opener.focus() — inert content behind a modal can\'t take focus');
    document.getElementById('opener').focus();
    await ctx.expect(button('Cancel')).toBeFocused();
    for (let i = 0; i < 4; i++) await ctx.user.press('Tab');  // invariant: never drops to <body>
    await ctx.expect(() => ['Cancel', 'Confirm'].includes(deepActiveText())).toBe(true);
    await ctx.user.press('Escape');
  });

  test('custom button labels', async ({ note, expect }) => {
    await note('ForgoConfirm.show("Discard?", { confirmText: "Discard", cancelText: "Keep" })');
    const done = ForgoConfirm.show('Discard?', { confirmText: 'Discard', cancelText: 'Keep' });
    await expect(button('Discard')).toBeVisible();
    button('Keep')().click();
    await expect(() => done).toBeTruthy();
  });
});
