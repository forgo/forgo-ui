import '../../src/components/drawer/drawer.js';
import '../../src/components/button/button.js';
import { suite } from '../harness/core.js';
import { lifecycleContract, a11yContract } from '../harness/conformance.js';

const markup = (attrs = '') => `<button id=opener>Open settings</button>
<forgo-drawer ${attrs}>
  <span slot="header">Settings</span>
  <label>Name <input id=name></label>
  <button id=inner>Inner action</button>
  <div slot="footer"><button id=save>Save</button></div>
</forgo-drawer><button id=after>after</button>`;
const drawer = () => document.querySelector('forgo-drawer');
const dialog = () => drawer().shadowRoot.querySelector('dialog');
const closeBtn = () => drawer().shadowRoot.querySelector('.close');

async function openFromButton({ mount, user, expect }, attrs) {
  await mount(markup(attrs));
  document.getElementById('opener').addEventListener('click', () => drawer().show());
  await user.click('#opener');
  await expect(() => dialog().open).toBe(true);
}

suite('forgo-drawer', api => {
  const { test, each } = api;
  a11yContract(api, { variants: { closed: markup() } });
  lifecycleContract(api, {
    markup: `<forgo-drawer><span slot="header">Settings</span><button id=inner>Inner</button></forgo-drawer>`,
    open: async ({ expect }, host) => { host.show(); await expect(() => host.hasAttribute('open')).toBe(true); },
    isOpen: host => host.hasAttribute('open'),
    works: async ({ user, expect }, host) => {
      /* opened from a focused control, as a user would: Escape returns focus there */
      const opener = Object.assign(document.createElement('button'), { textContent: 'open', id: 'lc-opener' });
      host.before(opener);
      opener.addEventListener('click', () => host.show());
      await user.click(opener);
      await expect(() => host.hasAttribute('open')).toBe(true);
      await user.press('Escape');
      await expect(() => host.hasAttribute('open')).toBe(false);
      await expect(() => document.activeElement).toBe(opener);
    },
  });
  test('a named modal dialog; audits clean', async (ctx) => {
    await openFromButton(ctx);
    await ctx.expect(dialog).toHaveRole('dialog');
    await ctx.expect(dialog).toHaveAccessibleName('Settings');
    await ctx.expect(dialog).toHaveNoA11yViolations();
    await ctx.expect(() => dialog().matches(':modal')).toBe(true);
    await ctx.expect(closeBtn).toHaveAccessibleName('Close');
  });

  test('label names it when there is no header', async ({ mount, note, expect }) => {
    await mount('<forgo-drawer label="Filters"><button>Apply</button></forgo-drawer>');
    await note('drawer.show()');
    drawer().show();
    await expect(dialog).toHaveAccessibleName('Filters');
  });

  test('focus moves to the first focusable inside', async (ctx) => {
    await openFromButton(ctx);
    await ctx.expect(() => document.activeElement?.id).toBe('name');
  });

  test('Tab / Shift+Tab stay inside (never escape to the browser)', async (ctx) => {
    await openFromButton(ctx);
    const { user, expect } = ctx;
    await user.press('Tab');                       // name → close? composed order: header, close, body…
    const seen = [];
    for (let i = 0; i < 5; i++) {
      await user.press('Tab');
      const a = document.activeElement;
      seen.push(a === drawer() ? 'close' : a?.id);
    }
    await expect(() => seen.every(id => ['name', 'inner', 'save', 'close'].includes(id))).toBe(true);
    await user.press('Shift+Tab');
    await expect(() => ['name', 'inner', 'save', 'close'].includes(document.activeElement === drawer() ? 'close' : document.activeElement?.id)).toBe(true);
  });

  test('Escape closes and returns focus to the opener', async (ctx) => {
    await openFromButton(ctx);
    let closed = 0;
    drawer().addEventListener('close', () => closed++);
    await ctx.user.press('Escape');
    await ctx.expect(() => dialog().open).toBe(false);
    await ctx.expect(() => closed).toBe(1);
    await ctx.expect(() => document.activeElement?.id).toBe('opener');
    await ctx.expect(drawer()).not.toHaveAttribute('open');
  });

  test('close button closes', async (ctx) => {
    await openFromButton(ctx);
    await ctx.user.click(closeBtn);
    await ctx.expect(() => dialog().open).toBe(false);
    await ctx.expect(() => document.activeElement?.id).toBe('opener');
  });

  test('backdrop click closes', async (ctx) => {
    await openFromButton(ctx);
    await ctx.user.click(dialog, { force: true, position: { x: -40, y: 20 } });
    await ctx.expect(() => dialog().open).toBe(false);
  });

  test('persistent: Escape and backdrop do not close; the close button does', async (ctx) => {
    await openFromButton(ctx, 'persistent');
    await ctx.user.press('Escape');
    await ctx.user.click(dialog, { force: true, position: { x: -40, y: 20 } });
    await ctx.expect(() => dialog().open).toBe(true);
    await ctx.user.click(closeBtn);
    await ctx.expect(() => dialog().open).toBe(false);
  });

  test('cancel event is cancelable', async (ctx) => {
    await openFromButton(ctx);
    drawer().addEventListener('cancel', e => e.preventDefault());
    await ctx.user.press('Escape');
    await ctx.expect(() => dialog().open).toBe(true);
  });

  test('the page behind is inert and scroll is locked while open', async (ctx) => {
    await openFromButton(ctx);
    await ctx.expect(() => document.documentElement.style.overflow).toBe('hidden');
    await ctx.user.click('#after', { force: true });
    await ctx.expect(() => document.activeElement?.id !== 'after').toBe(true);
    await ctx.user.press('Escape');
    await ctx.expect(() => document.documentElement.style.overflow).toBe('');
  });

  test('open attribute reflects and drives state; close(value) sets returnValue', async ({ mount, note, expect }) => {
    await mount(markup());
    await note('setAttribute("open")');
    drawer().setAttribute('open', '');
    await expect(() => dialog().open).toBe(true);
    let detail;
    drawer().addEventListener('close', e => { detail = e.detail; });
    await note('drawer.close("saved")');
    drawer().close('saved');
    await expect(() => detail).toEqual({ returnValue: 'saved' });
    await expect(drawer()).not.toHaveAttribute('open');
  });

  each([{ side: 'right' }, { side: 'left' }, { side: 'top' }, { side: 'bottom' }], r => `side=${r.side} docks to that edge`,
    async ({ mount, note, expect }, { side }) => {
      await mount(markup(`side="${side}"`));
      await note('show()');
      drawer().show();
      await new Promise(r => setTimeout(r, 300));   // let the slide-in finish
      const r = () => dialog().getBoundingClientRect();
      const edge = { right: () => Math.round(r().right) === innerWidth, left: () => Math.round(r().left) === 0,
        top: () => Math.round(r().top) === 0, bottom: () => Math.round(r().bottom) === innerHeight }[side];
      await expect(edge).toBe(true);
    });
});
