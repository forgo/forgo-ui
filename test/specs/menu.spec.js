import '../../src/components/menu/menu.js';
import '../../src/components/icon-button/icon-button.js';
import { suite } from '../harness/core.js';
import { focusFlowContract, lifecycleContract, a11yContract } from '../harness/conformance.js';
import { deepQuery } from '../harness/dom.js';

const markup = `<forgo-menu>
  <forgo-icon-button icon="dots-vertical" label="Actions"></forgo-icon-button>
  <forgo-menu-item icon="pencil" id=edit>Edit</forgo-menu-item>
  <forgo-menu-item icon="copy" disabled id=dup>Duplicate</forgo-menu-item>
  <forgo-menu-item icon="trash" intent="danger" id=del>Delete</forgo-menu-item>
</forgo-menu>`;
const btn = () => document.querySelector('forgo-icon-button').shadowRoot.querySelector('button');
const menu = () => deepQuery('[role=menu]');
const open = () => !!menu()?.classList.contains('open');
const item = label => () => [...(menu()?.querySelectorAll('[role=menuitem]') || [])].find(e => e.textContent === label);

suite('forgo-menu', api => {
  const { test } = api;
  a11yContract(api, { variants: { default: markup } });
  lifecycleContract(api, {
    markup,
    open: async ({ user, expect }) => { await user.click(btn); await expect(open).toBe(true); },
    isOpen: host => host.shadowRoot.querySelector('.panel').classList.contains('open'),
    works: async ({ user, expect }) => { await user.click(btn); await expect(open).toBe(true); await user.press('Escape'); },
  });
  focusFlowContract({ test }, {
    markup,
    isOpen: () => open(),
    open: async ({ user, expect }) => { await user.click(btn); await expect(item('Edit')).toBeFocused(); },
  });

  test('hidden entries stay out, and so does a line with nothing on one side', async ({ mount, expect }) => {
    const h = await mount('<forgo-menu><button>M</button><forgo-menu-item hidden>Admin</forgo-menu-item><hr><forgo-menu-item>Edit</forgo-menu-item><hr><forgo-menu-item id=x hidden>Delete</forgo-menu-item></forgo-menu>');
    const says = () => [...h.shadowRoot.querySelectorAll('[role=menuitem], [role=separator], hr')].map(e => e.textContent.trim() || '-');
    h.show();
    await expect(says).toEqual(['Edit']);
    h.hide();
    h.querySelector('#x').hidden = false;
    h.show();
    await expect(says).toEqual(['Edit', '-', 'Delete']);
  });

  test('menu-button ARIA on the real control, before first open', async ({ mount, user, expect }) => {
    await mount(markup);
    await expect(btn).toHaveAttribute('aria-haspopup', 'menu');
    await expect(btn).toHaveAxState({ expanded: false });
    await user.click(btn);
    await expect(btn).toHaveAxState({ expanded: true });
    await expect(menu).toHaveRole('menu');
    await expect(item('Edit')).toBeFocused();
  });

  test('arrows skip disabled items; Enter activates the item', async ({ mount, user, expect }) => {
    await mount(markup);
    let deleted = 0;
    document.getElementById('del').addEventListener('click', () => deleted++);
    await user.click(btn);
    await user.press('ArrowDown');
    await expect(item('Delete')).toBeFocused();
    await expect(item('Duplicate')).toBeDisabled();
    await user.press('Enter');
    await expect(() => deleted).toBe(1);
    await expect(() => open()).toBe(false);
    await expect(btn).toBeFocused();
  });

  test('ArrowUp on the trigger opens on the last item', async ({ mount, user, expect }) => {
    await mount(`<button id=before>b</button>${markup}`);
    await user.click('#before');
    await user.press('Tab');
    await expect(btn).toBeFocused();
    await user.press('ArrowUp');
    await expect(item('Delete')).toBeFocused();
  });

  test('clicking a disabled item does nothing', async ({ mount, user, expect }) => {
    await mount(markup);
    let dup = 0;
    document.getElementById('dup').addEventListener('click', () => dup++);
    await user.click(btn);
    await user.click(item('Duplicate'));
    await expect(() => dup).toBe(0);
    await expect(() => open()).toBe(true);
  });

  test('Escape closes and returns focus; Tab closes and moves on', async ({ mount, user, expect }) => {
    await mount(`${markup}<button id=after>after</button>`);
    await user.click(btn);
    await user.press('Escape');
    await expect(() => open()).toBe(false);
    await expect(btn).toBeFocused();
    await user.press('Enter');
    await expect(() => open()).toBe(true);
    await user.press('Tab');
    await expect(() => open()).toBe(false);
    await expect(() => document.activeElement?.id).toBe('after');
  });

  test('an outside click closes without stealing focus', async ({ mount, user, expect }) => {
    await mount(`<input id=elsewhere aria-label="elsewhere">${markup}`);
    await user.click(btn);
    await user.click('#elsewhere');
    await expect(() => open()).toBe(false);
    await expect(() => document.activeElement?.id).toBe('elsewhere');
  });

  test('menu audits clean', async ({ mount, user, expect }) => {
    await mount(markup);
    await user.click(btn);
    await expect(menu).toHaveNoA11yViolations();
  });

  test('mutations: items added after connect appear when the menu opens', async ({ mount, user, expect }) => {
    const host = await mount(markup);
    host.insertAdjacentHTML('beforeend', '<forgo-menu-item>Late</forgo-menu-item>');
    await user.click(btn);
    await expect(item('Late')).toBeVisible();
    await user.press('Escape');
  });
});
