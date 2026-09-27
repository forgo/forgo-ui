import '../../src/components/drawer/drawer.js';
import '../../src/components/button/button.js';
import '../../src/components/layout/layout.js';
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

  test('only the body scrolls — never the sheet (tall header and footer, short sheet)', async ({ mount, expect }) => {
    await mount(`<forgo-drawer side="bottom" style="--forgo-drawer-size:260px">
      <div slot="header" style="height:60px">Tall header</div>${'<p>line</p>'.repeat(40)}
      <div slot="footer" style="height:60px">Tall footer</div></forgo-drawer>`);
    drawer().show();
    const body = drawer().shadowRoot.querySelector('.body');
    await expect(() => [dialog().scrollHeight <= dialog().clientHeight, getComputedStyle(dialog()).overflowY]).toEqual([true, 'hidden']);
    await expect(() => body.scrollHeight > body.clientHeight).toBe(true);           // the body is the one scroller
    await expect(() => getComputedStyle(body).overscrollBehaviorY).toBe('contain');
    drawer().close();
  });

  test('closing restores the page exactly (no leftover style on <html>)', async (ctx) => {
    const had = document.documentElement.getAttribute('style');
    await openFromButton(ctx);
    await ctx.user.press('Escape');
    await ctx.expect(() => document.documentElement.getAttribute('style')).toBe(had);
  });

  /* a drawer inside an 800×400 layout: 40px header, 30px footer, 300px right column */
  const inLayout = (attrs, extra = '') => `<div style="width:800px;height:400px;margin:20px;flex:none">
    <forgo-layout fill="container" id="app" right-size="300">
      <div slot="header" style="height:40px">Top</div>
      <aside slot="right">Details</aside>
      <main>Main<forgo-drawer ${attrs}><span slot="header">Panel</span><button>Inside</button></forgo-drawer></main>
      <div slot="footer" style="height:30px">Bottom</div>${extra}
    </forgo-layout></div>`;
  const rect = el => { const r = el.getBoundingClientRect(); return [r.top, r.right, r.bottom, r.left].map(Math.round); };
  const settle = () => new Promise(r => setTimeout(r, 320));   // slide-in + a published frame

  test('within="body": between the layout header and footer, sized like the layout column for that side', async ({ mount, expect }) => {
    await mount(inLayout('within="body"'));
    const layout = document.getElementById('app');
    const body = layout.shadowRoot.querySelector('[part="body"]');
    drawer().show();
    await settle();
    const [bt, br, bb] = rect(body);
    const vw = document.documentElement.clientWidth, vh = document.documentElement.clientHeight;
    await expect(() => { const [t, r, b] = rect(dialog()); return [t, r, b]; }).toEqual([bt, Math.min(br, vw), Math.min(bb, vh)]);
    await expect(() => Math.round(dialog().getBoundingClientRect().width)).toBe(300);        // the layout's right-size
    drawer().close();
  });

  test('within="main": over the main column only', async ({ mount, expect }) => {
    await mount(inLayout('within="main" side="left" style="--forgo-drawer-size:200px"'));
    const main = document.getElementById('app').shadowRoot.querySelector('[part="main"]');
    drawer().show();
    await settle();
    await expect(() => { const [t, , b, l] = rect(dialog()); return [t, b, l]; }).toEqual((([t, , b, l]) => [t, b, l])(rect(main)));
    await expect(() => Math.round(dialog().getBoundingClientRect().width)).toBe(200);        // --forgo-drawer-size wins
    drawer().close();
  });

  test('clicking the undimmed region outside (e.g. the layout header) closes it', async ({ mount, expect }) => {
    await mount(inLayout('within="body"'));
    drawer().show();
    await settle();
    const header = document.querySelector('[slot="header"]').getBoundingClientRect();
    dialog().dispatchEvent(new MouseEvent('click', { bubbles: true, clientX: header.left + 10, clientY: header.top + 10 }));
    await expect(() => dialog().open).toBe(false);
  });

  test('layout="id": a drawer outside the layout still confines itself to it', async ({ mount, expect }) => {
    await mount(inLayout('') + '<forgo-drawer id="outside" within="body" layout="app"><button>x</button></forgo-drawer>');
    const out = document.getElementById('outside');
    const body = document.getElementById('app').shadowRoot.querySelector('[part="body"]');
    out.show();
    await settle();
    const d = out.shadowRoot.querySelector('dialog');
    await expect(() => { const [t, , b] = rect(d); return [t, b]; }).toEqual((([t, , b]) => [t, b])(rect(body)));
    out.close();
    await expect(() => d.getAttribute('style')).toBe(null);
  });

  test('no layout: within falls back to the whole viewport', async ({ mount, expect }) => {
    await mount(markup('within="body"'));
    drawer().show();
    await settle();
    await expect(() => [Math.round(dialog().getBoundingClientRect().top), Math.round(dialog().getBoundingClientRect().height)])
      .toEqual([0, document.documentElement.clientHeight]);
    drawer().close();
  });
});
