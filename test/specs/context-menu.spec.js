import '../../src/components/menu/context-menu.js';
import { suite } from '../harness/core.js';
import { focusFlowContract, lifecycleContract, a11yContract } from '../harness/conformance.js';

const markup = `<div id=area tabindex="0" style="width:300px;height:120px;background:#222">Area</div>
<forgo-context-menu for="area">
  <forgo-menu-item icon="copy" id=copy>Copy</forgo-menu-item>
  <forgo-menu-item icon="pencil" disabled id=rename>Rename</forgo-menu-item>
  <hr>
  <forgo-menu-item icon="trash" data-variant="danger" id=del>Delete</forgo-menu-item>
</forgo-context-menu>`;
const cm = () => document.querySelector('forgo-context-menu');
const panel = () => cm().shadowRoot.querySelector('[role=menu]');
const open = () => cm().isOpen;
const item = label => () => [...panel().querySelectorAll('[role=menuitem]')].find(e => e.textContent === label);

suite('forgo-context-menu', api => {
  const { test } = api;
  a11yContract(api, { variants: { default: markup }, focusVisible: false });
  lifecycleContract(api, {
    markup: `<div id=area tabindex="0">Area<forgo-context-menu><forgo-menu-item>Copy</forgo-menu-item></forgo-context-menu></div>`,
    open: async ({ user, expect }, host) => { await user.click(host); await user.press('Shift+F10'); await expect(() => host.querySelector('forgo-context-menu').isOpen).toBe(true); },
    isOpen: host => host.querySelector('forgo-context-menu').isOpen,
    works: async ({ user, expect }, host) => { await user.click(host); await user.press('Shift+F10'); await expect(() => host.querySelector('forgo-context-menu').isOpen).toBe(true); await user.press('Escape'); },
  });

  focusFlowContract(api, {
    markup,
    isOpen: () => cm().isOpen,
    open: async ({ user, expect }) => {
      await user.click('#area');
      await user.press('Shift+F10');
      await expect(item('Copy')).toBeFocused();
    },
  });

  test('right-click opens at the pointer with focus on the first item', async ({ mount, user, expect }) => {
    await mount(markup);
    const r = document.getElementById('area').getBoundingClientRect();
    await user.contextClick('#area', { position: { x: 40, y: 30 } });
    await expect(open).toBe(true);
    await expect(panel).toHaveRole('menu');
    await expect(() => Math.round(panel().getBoundingClientRect().left)).toBe(Math.round(r.left + 40));
    await expect(item('Copy')).toBeFocused();
    await expect(() => panel().querySelector('[role=separator]') !== null).toBe(true);
  });

  test('Shift+F10 and the ContextMenu key open it from the keyboard', async ({ mount, user, expect }) => {
    await mount(markup);
    await user.click('#area');
    await user.press('Shift+F10');
    await expect(open).toBe(true);
    await user.press('Escape');
    await expect(open).toBe(false);
    await expect(() => document.activeElement?.id).toBe('area');
    await user.press('ContextMenu');
    await expect(open).toBe(true);
    await expect(item('Copy')).toBeFocused();
    await user.press('Escape');
    await expect(open).toBe(false);
  });

  test('arrows skip disabled; Enter activates the item and returns focus', async ({ mount, user, expect }) => {
    await mount(markup);
    let deleted = 0;
    document.getElementById('del').addEventListener('click', () => deleted++);
    await user.contextClick('#area');
    await user.press('ArrowDown');                  // skips disabled Rename
    await expect(item('Delete')).toBeFocused();
    await user.press('Enter');
    await expect(() => deleted).toBe(1);
    await expect(open).toBe(false);
    await expect(() => document.activeElement?.id).toBe('area');
  });

  test('an outside click closes it without stealing focus', async ({ mount, user, expect }) => {
    await mount(`<input id=elsewhere aria-label="elsewhere">${markup}`);
    await user.contextClick('#area');
    await user.click('#elsewhere');
    await expect(open).toBe(false);
    await expect(() => document.activeElement?.id).toBe('elsewhere');
  });

  test('the native context menu is suppressed; open event carries the point', async ({ mount, user, expect }) => {
    await mount(markup);
    let detail;
    cm().addEventListener('open', e => { detail = e.detail; });
    let prevented = null;
    document.getElementById('area').addEventListener('contextmenu', e => { queueMicrotask(() => { prevented = e.defaultPrevented; }); });
    await user.contextClick('#area', { position: { x: 10, y: 10 } });
    await expect(() => prevented).toBe(true);
    await expect(() => detail.target.id).toBe('area');
  });
});
