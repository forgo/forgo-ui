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
const dialog = () => drawer().shadowRoot.querySelector('dialog');          // the region frame
const sheet = () => drawer().shadowRoot.querySelector('.sheet');             // the panel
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
    await ctx.user.click(sheet, { force: true, position: { x: -40, y: 20 } });  // outside the sheet
    await ctx.expect(() => dialog().open).toBe(false);
  });

  test('persistent: Escape and backdrop do not close; the close button does', async (ctx) => {
    await openFromButton(ctx, 'persistent');
    await ctx.user.press('Escape');
    await ctx.user.click(sheet, { force: true, position: { x: -40, y: 20 } });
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
    await note('drawer.hide("saved")');
    drawer().hide('saved');
    await expect(() => detail).toEqual({ returnValue: 'saved' });
    await expect(drawer()).not.toHaveAttribute('open');
  });

  each([{ side: 'right' }, { side: 'left' }, { side: 'top' }, { side: 'bottom' }], r => `side=${r.side} docks to that edge`,
    async ({ mount, note, expect }, { side }) => {
      await mount(markup(`side="${side}"`));
      await note('show()');
      drawer().show();
      await new Promise(r => setTimeout(r, 300));   // let the slide-in finish
      const r = () => sheet().getBoundingClientRect();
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
    await expect(() => [sheet().scrollHeight <= sheet().clientHeight, getComputedStyle(sheet()).overflowY]).toEqual([true, 'hidden']);
    await expect(() => body.scrollHeight > body.clientHeight).toBe(true);           // the body is the one scroller
    await expect(() => getComputedStyle(body).overscrollBehaviorY).toBe('contain');
    drawer().hide();
  });

  test('closing restores the page exactly (no leftover style on <html>)', async (ctx) => {
    const had = document.documentElement.getAttribute('style');
    await openFromButton(ctx);
    await ctx.user.press('Escape');
    await ctx.expect(() => document.documentElement.getAttribute('style')).toBe(had);
  });

  /* regions: a drawer inside an 800×400 layout (40px header, 30px footer, a right column) */
  const inLayout = (attrs, extra = '') => `<div style="width:800px;height:400px;margin:20px;flex:none">
    <forgo-layout fill="container" id="app">
      <div slot="header" style="height:40px">Top</div>
      <aside slot="right">Details</aside>
      <main id="content">Main<forgo-drawer ${attrs}><span slot="header">Panel</span><button>Inside</button></forgo-drawer></main>
      <div slot="footer" style="height:30px">Bottom</div>${extra}
    </forgo-layout></div>`;
  const rect = el => { const r = el.getBoundingClientRect(); return [r.top, r.right, r.bottom, r.left].map(Math.round); };
  const visible = el => { const [t, r, b, l] = rect(el); const vw = document.documentElement.clientWidth, vh = document.documentElement.clientHeight; return [Math.max(t, 0), Math.min(r, vw), Math.min(b, vh), Math.max(l, 0)]; };
  const settle = () => new Promise(r => setTimeout(r, 320));   // slide-in + a measured frame

  test('within (empty): the box it is rendered in — here the layout main column — measured, not known', async ({ mount, expect }) => {
    await mount(inLayout('within size="300"'));
    const scroller = document.getElementById('app').scrollerOf('main');
    drawer().show();
    await settle();
    await expect(() => rect(dialog())).toEqual(visible(scroller));
    await expect(() => [Math.round(sheet().getBoundingClientRect().width), rect(sheet())[1]]).toEqual([300, rect(dialog())[1]]);
    drawer().hide();
  });

  test('within="<id>": any element — and it follows that element (resize, scroll)', async ({ mount, expect }) => {
    await mount(`<div style="height:300px;overflow:auto;flex:none;width:600px" id="scroll">
      <div style="height:100px"></div><section id="target" style="height:150px;width:400px"></section><div style="height:600px"></div></div>
      <forgo-drawer within="target" side="left"><button>x</button></forgo-drawer>`);
    const target = document.getElementById('target');
    drawer().show();
    await settle();
    await expect(() => rect(dialog())).toEqual(visible(target));
    target.style.width = '300px';
    await expect(() => rect(dialog())[1]).toBe(visible(target)[1]);
    document.getElementById('scroll').scrollTop = 60;
    await expect(() => rect(dialog())[0]).toBe(visible(target)[0]);
    drawer().hide();
  });

  test('closing slides out inside its region (no jump to the viewport mid-transition)', async ({ mount, expect }) => {
    await mount(inLayout('within side="left"'));
    drawer().show();
    await settle();
    const region = rect(dialog());
    drawer().hide();
    await new Promise(r => requestAnimationFrame(r));
    await expect(() => rect(dialog())).toEqual(region);
    await expect(() => rect(sheet())[0]).toBe(region[0]);
  });

  each([
    { side: 'left', edge: s => s[3], regionEdge: r => r[3], span: 'height' },
    { side: 'right', edge: s => s[1], regionEdge: r => r[1], span: 'height' },
    { side: 'top', edge: s => s[0], regionEdge: r => r[0], span: 'width' },
    { side: 'bottom', edge: s => s[2], regionEdge: r => r[2], span: 'width' },
  ], r => `within a column with no column header: side=${r.side} docks to that edge and spans the region`, async ({ mount, expect }, r) => {
    await mount(inLayout(`within side="${r.side}" size="120"`));
    drawer().show();
    await settle();
    const region = visible(document.getElementById('app').scrollerOf('main'));
    const column = visible(document.getElementById('app').shadowRoot.querySelector('[part="main"]'));
    await expect(() => [rect(dialog()), region]).toEqual([column, column]);        // the whole column, not the content's height
    await expect(() => r.edge(rect(sheet()))).toBe(r.regionEdge(region));
    const full = r.span === 'height' ? region[2] - region[0] : region[1] - region[3];
    await expect(() => Math.round(sheet().getBoundingClientRect()[r.span])).toBe(full);
    drawer().hide();
  });

  test('any region by CSS: --forgo-drawer-inset-* (e.g. an app wiring in the layout\'s published geometry)', async ({ mount, expect }) => {
    await mount(inLayout('style="--forgo-drawer-inset-top: var(--forgo-layout-body-top); --forgo-drawer-inset-bottom: var(--forgo-layout-body-bottom)"'));
    const body = document.getElementById('app').shadowRoot.querySelector('[part="body"]');
    drawer().show();
    await settle();
    await expect(() => [rect(dialog())[0], rect(dialog())[2]]).toEqual([visible(body)[0], visible(body)[2]]);
    drawer().hide();
  });

  test('clicking outside the sheet (the undimmed rest of the page) closes it', async ({ mount, expect }) => {
    await mount(inLayout('within'));
    drawer().show();
    await settle();
    const header = document.querySelector('[slot="header"]').getBoundingClientRect();
    dialog().dispatchEvent(new MouseEvent('click', { bubbles: true, clientX: header.left + 10, clientY: header.top + 10 }));
    await expect(() => dialog().open).toBe(false);
  });

  test('no clipping ancestor: within is the viewport', async ({ mount, expect }) => {
    await mount(markup('within'));
    drawer().show();
    await settle();
    await expect(() => [rect(dialog())[0], rect(dialog())[2]]).toEqual([0, document.documentElement.clientHeight]);
    drawer().hide();
  });

  each([
    { side: 'right', from: null, off: 'translateX(100%)' },
    { side: 'left', from: null, off: 'translateX(-100%)' },
    { side: 'right', from: 'bottom', off: 'translateY(100%)' },
    { side: 'left', from: 'top', off: 'translateY(-100%)' },
    { side: 'bottom', from: 'none', off: 'none' },
  ], r => `slide-from: side=${r.side}${r.from ? ` slide-from=${r.from}` : ''} → ${r.off}`, async ({ mount, expect }, r) => {
    await mount(markup(`side="${r.side}"${r.from ? ` slide-from="${r.from}"` : ''}`));
    await expect(() => getComputedStyle(sheet()).getPropertyValue('--_off').trim()).toBe(r.off);
  });

  test('the frame clips the slide to the region (it appears from under the region edge)', async ({ mount, expect }) => {
    await mount(inLayout('within side="left"'));
    await expect(() => getComputedStyle(dialog()).overflow).toBe('clip');
  });

  test('modal="false": the page stays usable, no backdrop or scroll lock, Escape closes, layers by --forgo-drawer-z', async ({ mount, user, expect }) => {
    await mount(markup('modal="false" style="--forgo-drawer-z: 42"'));
    document.getElementById('opener').addEventListener('click', () => drawer().show());
    await user.click('#opener');
    await expect(() => [dialog().open, dialog().matches(':modal'), getComputedStyle(dialog()).zIndex]).toEqual([true, false, '42']);
    await expect(() => document.documentElement.style.overflow).toBe('');
    await expect(() => document.activeElement?.id).toBe('name');               // focus still moves in
    await user.click('#after');                                                // the page is usable
    await expect(() => [document.activeElement?.id, dialog().open]).toEqual(['after', true]);
    document.getElementById('name').focus();
    await user.press('Escape');
    await expect(() => dialog().open).toBe(false);
    await expect(() => document.activeElement?.id).toBe('opener');
  });

  test('modal changed while open: it blocks the page, or lets it go, at once; nobody hears it close', async ({ mount, user, expect }) => {
    await mount('<button id=out>out</button><forgo-drawer modal="false" label="D"><button id=a>a</button><button id=b>b</button></forgo-drawer><button id=after>after</button>');
    const d = document.querySelector('forgo-drawer'), dialog = d.shadowRoot.querySelector('dialog'), said = [], at = () => document.activeElement.id;
    for (const type of ['open', 'close']) d.addEventListener(type, () => said.push(type));
    d.show();
    document.getElementById('b').focus();
    d.setAttribute('modal', 'true');
    await expect(() => [dialog.matches(':modal'), d.open, at()]).toEqual([true, true, 'b']);
    await user.press('Tab');
    await expect(() => d.contains(document.activeElement)).toBe(true);
    d.setAttribute('modal', 'false');
    await expect(() => [dialog.matches(':modal'), d.open]).toEqual([false, true]);
    document.getElementById('b').focus();
    await user.press('Tab');
    await expect(() => at()).toBe('after');
    await new Promise(r => setTimeout(r, 100));
    await expect(said).toEqual(['open']);
    document.getElementById('out').focus();
    d.setAttribute('modal', 'true');
    await expect(() => d.contains(document.activeElement) || document.activeElement === d).toBe(true);
    d.hide();
    await expect(() => said).toEqual(['open', 'close']);
  });

  test('modal="false": focus that already left is not pulled back on close', async ({ mount, user, expect }) => {
    await mount(markup('modal="false"'));
    drawer().show();
    await user.click('#after');
    drawer().hide();
    await expect(() => document.activeElement?.id).toBe('after');
  });

  test('open property; show() before it is in the document opens it on connect', async ({ mount, expect }) => {
    const d = document.createElement('forgo-drawer');
    d.innerHTML = '<button>x</button>';
    d.show();                                                                   // not connected: no throw
    await expect(() => d.hasAttribute('open')).toBe(true);
    await mount('<div id=holder></div>');
    document.getElementById('holder').append(d);
    await expect(() => d.open).toBe(true);
    d.open = false;
    await expect(() => d.open).toBe(false);
    d.open = true;
    await expect(() => d.hasAttribute('open')).toBe(true);
    d.hide();
  });

  test('close-label names the close button; [autofocus] content gets focus', async ({ mount, expect }) => {
    await mount(`<forgo-drawer close-label="Schließen"><span slot="header">Einstellungen</span>
      <button id=first>First</button><input id=auto autofocus aria-label="Search"></forgo-drawer>`);
    drawer().show();
    await expect(closeBtn()).toHaveAccessibleName('Schließen');
    await expect(() => document.activeElement?.id).toBe('auto');
    drawer().hide();
  });

  test('stacked modal drawers: the page unlocks only when the last one closes, in any order', async ({ mount, expect }) => {
    await mount(`<forgo-drawer id=a><button>a</button></forgo-drawer><forgo-drawer id=b><button>b</button></forgo-drawer>`);
    const html = document.documentElement, a = document.getElementById('a'), b = document.getElementById('b');
    const before = html.getAttribute('style');
    a.show();
    b.show();
    a.hide();
    await expect(() => html.style.overflow).toBe('hidden');
    b.hide();
    await expect(() => html.getAttribute('style')).toBe(before);
  });

  test('close then reopen at once: the late close event neither closes it again nor leaks the scroll lock', async ({ mount, expect }) => {
    await mount(`<forgo-drawer><button>x</button></forgo-drawer>`);
    const html = document.documentElement, before = html.getAttribute('style');
    drawer().show();
    drawer().hide();
    drawer().show();                                          // before the first close event is delivered
    await new Promise(r => setTimeout(r, 50));
    await expect(() => [dialog().open, drawer().hasAttribute('open')]).toEqual([true, true]);
    drawer().hide();
    await expect(() => html.getAttribute('style')).toBe(before);
  });

  each([
    { size: '220', side: 'right', want: 220 },
    { size: '25%', side: 'left', want: () => Math.round(document.documentElement.clientWidth * 0.25) },
    { size: '150', side: 'top', want: 150, dim: 'height' },
    { size: 'nonsense', side: 'right', want: 300 },                             // invalid → the CSS variable
  ], r => `size="${r.size}" (side=${r.side})`, async ({ mount, expect }, r) => {
    await mount(markup(`side="${r.side}" size="${r.size}" style="--forgo-drawer-size: 300px"`));
    drawer().show();
    const want = typeof r.want === 'function' ? r.want() : r.want;
    await expect(() => Math.round(sheet().getBoundingClientRect()[r.dim || 'width'])).toBe(want);
    drawer().removeAttribute('size');                                           // back to --forgo-drawer-size
    await expect(() => Math.round(sheet().getBoundingClientRect()[r.dim || 'width'])).toBe(300);
    drawer().hide();
  });
});
