import '../../src/components/popover/popover.js';
import '../../src/components/button/button.js';
import { suite } from '../harness/core.js';
import { lifecycleContract, a11yContract } from '../harness/conformance.js';
import { deepQuery } from '../harness/dom.js';

const panel = () => document.querySelector('forgo-popover')?.shadowRoot.querySelector('.panel');
const open = () => !!panel()?.classList.contains('open');
const markup = `<forgo-popover label="Filters"><button id=trigger>Filters</button>
  <div><button id=first>First</button> <button id=last>Last</button></div></forgo-popover>`;

suite('forgo-popover', api => {
  const { test } = api;
  a11yContract(api, { variants: { default: markup } });
  lifecycleContract(api, {
    markup,
    open: async ({ user, expect }) => { await user.click('#trigger'); await expect(open).toBe(true); },
    isOpen: host => host.shadowRoot.querySelector('.panel').classList.contains('open'),
    works: async ({ user, expect }) => { await user.click('#trigger'); await expect(open).toBe(true); await user.press('Escape'); },
  });
  test('a click elsewhere closes it even if that click is stopped; your own toggle button still toggles', async ({ mount, user, expect }) => {
    const box = await mount(`<div style="display:flex;gap:140px">
      <forgo-popover id="a"><button>a</button><p>A</p></forgo-popover>
      <forgo-popover id="b"><button>b</button><p>B</p></forgo-popover>
      <button id="stops">stops</button><button id="toggles">toggles</button></div>`);
    const $ = s => box.querySelector(s), open = () => [$('#a').open, $('#b').open];
    $('#stops').addEventListener('click', e => e.stopPropagation());
    $('#toggles').addEventListener('click', () => $('#a').toggle());
    await user.click($('#a button'));
    await expect(open).toEqual([true, false]);
    await user.click($('#b button'));                          // another popup's trigger: one at a time
    await expect(open).toEqual([false, true]);
    await user.click($('#stops'));
    await expect(open).toEqual([false, false]);
    await user.click($('#toggles'));
    await expect(open).toEqual([true, false]);
    await user.click($('#toggles'));
    await expect(open).toEqual([false, false]);
  });

  test('click toggles; trigger exposes aria-expanded; panel is a named dialog', async ({ mount, user, expect }) => {
    await mount(markup);
    const t = () => document.getElementById('trigger');
    await expect(t).toHaveAttribute('aria-expanded', 'false');
    await user.click(t);
    await expect(() => open()).toBe(true);
    await expect(t).toHaveAttribute('aria-expanded', 'true');
    await expect(panel).toHaveRole('dialog');
    await expect(panel).toHaveAccessibleName('Filters');
    await user.click(t);
    await expect(() => open()).toBe(false);
  });

  test('Tab from the open trigger enters the panel; Tab past the end continues after', async ({ mount, user, expect }) => {
    await mount(`${markup}<button id=after>after</button>`);
    await user.click('#trigger');
    await user.press('Tab');
    await expect(() => document.activeElement?.id).toBe('first');
    await user.press('Tab');
    await expect(() => document.activeElement?.id).toBe('last');
    await user.press('Tab');
    await expect(() => open()).toBe(false);
    await expect(() => document.activeElement?.id).toBe('after');
  });

  test('Shift+Tab from the first item returns to the trigger', async ({ mount, user, expect }) => {
    await mount(markup);
    await user.click('#trigger');
    await user.press('Tab');
    await expect(() => document.activeElement?.id).toBe('first');
    await user.press('Shift+Tab');
    await expect(() => document.activeElement?.id).toBe('trigger');
    await expect(() => open()).toBe(true);
  });

  test('Escape from inside closes and returns focus to the trigger', async ({ mount, user, expect }) => {
    await mount(markup);
    await user.click('#trigger');
    await user.press('Tab');
    await user.press('Escape');
    await expect(() => open()).toBe(false);
    await expect(() => document.activeElement?.id).toBe('trigger');
  });

  test('an outside click closes without stealing focus', async ({ mount, user, expect }) => {
    await mount(`<input id=elsewhere aria-label="elsewhere">${markup}`);
    await user.click('#trigger');
    await expect(() => open()).toBe(true);
    await user.click('#elsewhere');
    await expect(() => open()).toBe(false);
    await expect(() => document.activeElement?.id).toBe('elsewhere');
  });

  test('forgo-button trigger: ARIA lands on its inner <button>', async ({ mount, user, expect }) => {
    await mount('<forgo-popover><forgo-button id=fb>Open</forgo-button><div>Body</div></forgo-popover>');
    const inner = () => document.getElementById('fb').shadowRoot.querySelector('button');
    await expect(inner).toHaveAttribute('aria-expanded', 'false');
    await user.click('#fb');
    await expect(inner).toHaveAxState({ expanded: true });
    await expect(() => deepQuery('#fb')?.hasAttribute('aria-expanded')).toBe(false);
  });

  test('hover mode: stays open while the panel is hovered', async ({ mount, user, expect }) => {
    await mount('<forgo-popover trigger="hover"><button id=trigger>Hover me</button><div id=body>Details</div></forgo-popover>');
    await user.hover('#trigger');
    await expect(() => open()).toBe(true);
    await user.hover(() => document.getElementById('body'));
    await expect(() => open()).toBe(true);
    await user.unhover();
    await expect(() => open()).toBe(false);
  });

  test('rapid open/close settles on the last state; focus never drops to body', async ({ mount, user, expect }) => {
    await mount(markup);
    for (let i = 0; i < 6; i++) await user.click('#trigger');
    await expect(open).toBe(false);
    await user.click('#trigger');
    await expect(open).toBe(true);
    await user.press('Escape');
    await expect(() => document.activeElement?.id).toBe('trigger');
  });

  test('offset="0" means no gap', async ({ mount, user, expect }) => {
    await mount(markup.replace('<forgo-popover', '<forgo-popover offset="0"'));
    await user.click('#trigger');
    await expect(() => Math.round(panel().getBoundingClientRect().top - document.getElementById('trigger').getBoundingClientRect().bottom)).toBe(-1);         // their borders share a line
  });

  test('nested: Escape closes only the inner popover', async ({ mount, user, expect }) => {
    await mount(`<forgo-popover id=outer><button id=t1>Outer</button>
      <div><forgo-popover id=inner><button id=t2>Inner</button><div><button id=deep>Deep</button></div></forgo-popover></div></forgo-popover>`);
    const isOpen = id => document.getElementById(id).open;
    await user.click('#t1');
    await user.click('#t2');
    await expect(() => [isOpen('outer'), isOpen('inner')]).toEqual([true, true]);
    await user.press('Escape');
    await expect(() => [isOpen('outer'), isOpen('inner')]).toEqual([true, false]);
  });

  test("an app's own button can open it from a click", async ({ mount, user, expect }) => {
    await mount(`${markup}<button id=mine>Show</button>`);
    document.getElementById('mine').addEventListener('click', () => document.querySelector('forgo-popover').show());
    await user.click('#mine');
    await expect(open).toBe(true);
  });

  test('trigger, label, placement and offset are live, open or not', async ({ mount, user, expect }) => {
    await mount(`<div style="padding:150px">${markup}</div>`);
    const pop = document.querySelector('forgo-popover'), t = document.getElementById('trigger');
    pop.setAttribute('trigger', 'hover');
    await user.click(t);
    pop.hide();
    t.click();
    await expect(open).toBe(false);                            // clicks no longer open it
    pop.setAttribute('trigger', 'click');
    t.click();
    await expect(open).toBe(true);
    pop.setAttribute('placement', 'right');
    pop.setAttribute('offset', '30');
    await expect(() => Math.round(panel().getBoundingClientRect().left - t.getBoundingClientRect().right)).toBe(30);
    pop.setAttribute('label', 'Renamed');
    await expect(panel).toHaveAccessibleName('Renamed');
    pop.hide();
  });
});
