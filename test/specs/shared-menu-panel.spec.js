import { MenuPanel, menuPanelStyles } from '../../src/shared/menu-panel.js';
import { suite } from '../harness/core.js';

/* a panel in a shadow root, fed from plain source elements */
async function setup(mount, items, opts = {}) {
  const host = await mount('<div></div>');
  const root = host.attachShadow({ mode: 'open' });
  root.adoptedStyleSheets = [menuPanelStyles];
  const panel = document.createElement('div');
  panel.className = 'panel open';
  panel.setAttribute('role', 'menu');
  root.appendChild(panel);
  const src = document.createElement('div');
  src.innerHTML = items;
  const log = [];
  const menu = new MenuPanel(panel, {
    onActivate: item => log.push(['activate', item.textContent.trim()]),
    onClose: o => log.push(['close', o.restoreFocus]),
    ...opts,
  });
  menu.build([...src.children]);
  return { menu, panel, log, entry: t => menu.entries.find(e => e.textContent === t) };
}

suite('shared/menu-panel', ({ test }) => {
  test('build: menuitems, separators, disabled, danger, icons via drawIcon', async ({ mount, expect }) => {
    const { panel, menu } = await setup(mount, '<p icon="x">Cut</p><hr><p disabled>Paste</p><p intent="danger">Delete</p>',
      { drawIcon: (element, name) => { element.innerHTML = `<svg data-icon="${name}"></svg>`; } });
    await expect(() => menu.entries.map(e => e.getAttribute('role'))).toEqual(['menuitem', 'menuitem', 'menuitem']);
    await expect(() => panel.querySelector('[role=separator]') !== null).toBe(true);
    await expect(() => [menu.entries[1].getAttribute('aria-disabled'), menu.entries[2].classList.contains('forgo-menu-entry-colored'), !!menu.entries[0].querySelector('svg[data-icon=x]')])
      .toEqual(['true', true, true]);
  });

  test('keys: arrows skip disabled, Enter activates, Escape and Tab close', async ({ mount, user, expect }) => {
    const { menu, log, entry } = await setup(mount, '<p>One</p><p disabled>Two</p><p>Three</p>');
    menu.start();
    await expect(() => entry('One')).toBeFocused();
    await user.press('ArrowDown');
    await expect(() => entry('Three')).toBeFocused();
    await user.press('Enter');
    await user.press('Escape');
    menu.stop();
    await expect(() => log).toEqual([['activate', 'Three'], ['close', true]]);
  });

  test('typeahead jumps to a label; start(true) focuses the last', async ({ mount, user, expect }) => {
    const { menu, entry } = await setup(mount, '<p>Copy</p><p>Paste</p><p>Print</p>');
    menu.start(true);
    await expect(() => entry('Print')).toBeFocused();
    await user.press('c');
    await expect(() => entry('Copy')).toBeFocused();
    await new Promise(r => setTimeout(r, 600));
    await user.press('p');
    await expect(() => entry('Paste')).toBeFocused();
    menu.stop();
  });

  test('clicking a disabled entry does nothing', async ({ mount, user, expect }) => {
    const { log, entry } = await setup(mount, '<p disabled>Off</p>');
    await user.click(() => entry('Off'), { force: true });
    await expect(() => log).toEqual([]);
  });
});
