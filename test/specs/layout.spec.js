import '../../src/components/layout/layout.js';
import { suite } from '../harness/core.js';
import { a11yContract, lifecycleContract } from '../harness/conformance.js';

const LONG = Array.from({ length: 60 }, (_, i) => `<p>Line ${i + 1}</p>`).join('');
/* an embedded layout (fill="container") in a 800×400 box */
const L = (attrs = '', inner = '') => `<div style="width:800px;height:400px;flex:none">
  <forgo-layout fill="container" ${attrs}>${inner}</forgo-layout></div>`;
const FULL = `<header slot="header" style="height:40px">Top</header>
  <nav slot="left" aria-label="Sections"><a href="#a" id="nav-a">A</a>${LONG}</nav>
  <main id="main">${LONG}</main>
  <aside slot="right" aria-label="Details">Details</aside>
  <footer slot="footer" style="height:30px">Bottom</footer>`;

const host = () => document.querySelector('forgo-layout');
const part = name => host().shadowRoot.querySelector(`[part="${name}"]`);
const box = name => part(name).getBoundingClientRect();
const handle = side => part(`${side}-handle`);
const prop = name => getComputedStyle(host()).getPropertyValue(name).trim();

suite('forgo-layout', api => {
  const { test, each } = api;

  lifecycleContract(api, { markup: L('resizable', FULL) });

  a11yContract(api, {
    variants: { default: L('resizable', FULL), left: L('resizable="left"', FULL), collapsed: L('resizable left-collapsed', FULL) },
    part: h => (h.localName === 'forgo-layout' ? h : h.querySelector('forgo-layout')).shadowRoot.querySelector('[part="left-handle"]'), role: 'separator', name: 'Resize left column',
  });

  test('regions: header/footer rows, left | main | right columns; each fills its place', async ({ mount, expect }) => {
    await mount(L('left-size="200" right-size="150"', FULL));
    await expect(() => Math.round(box('header').height)).toBe(41);        // 40 + border
    await expect(() => Math.round(box('footer').height)).toBe(31);
    await expect(() => [Math.round(box('left').width), Math.round(box('right').width)]).toEqual([200, 150]);
    await expect(() => Math.round(box('main').width)).toBe(800 - 200 - 150 - 2);   // two 1px borders
    await expect(() => Math.round(box('main').height)).toBe(400 - 41 - 31);
  });

  test('only the column scroll areas scroll; header and footer stay put', async ({ mount, expect }) => {
    await mount(L('', FULL));
    const main = host().scrollerOf('main');
    await expect(() => main.scrollHeight > main.clientHeight).toBe(true);
    const headerTop = box('header').top;
    main.scrollTop = 500;
    host().scrollerOf('left').scrollTop = 300;
    await expect(() => [box('header').top, host().scrollTop, host().parentElement.scrollTop]).toEqual([headerTop, 0, 0]);
    await expect(() => main.scrollTop).toBe(500);
  });

  test('scrollIntoView / hash targets scroll only the column scroller — never the layout itself', async ({ mount, expect }) => {
    await mount(L('', FULL.replace('<main id="main">', '<main id="main"><div style="height:1500px"></div><p id="deep">deep</p>')));
    document.getElementById('deep').scrollIntoView();
    const shadowBoxes = [host(), part('body'), part('main'), part('left')];
    await expect(() => shadowBoxes.map(el => el.scrollTop)).toEqual([0, 0, 0, 0]);
    await expect(() => host().scrollerOf('main').scrollTop > 0).toBe(true);
    await expect(() => Math.round(box('header').top)).toBe(Math.round(host().getBoundingClientRect().top));
  });

  each([
    { slots: 'main only', inner: '<main>x</main>', left: 0, right: 0, header: 0, footer: 0 },
    { slots: 'left only', inner: '<nav slot="left">n</nav><main>x</main>', left: 240, right: 0, header: 0, footer: 0 },
    { slots: 'header + right', inner: '<div slot="header">h</div><main>x</main><div slot="right">r</div>', left: 0, right: 240, header: 1, footer: 0 },
    { slots: 'column header only', inner: '<main>x</main><div slot="left-header">t</div>', left: 240, right: 0, header: 0, footer: 0 },
  ], r => `empty regions take no space (${r.slots})`, async ({ mount, expect }, r) => {
    await mount(L('', r.inner));
    await expect(() => [Math.round(box('left').width), Math.round(box('right').width)]).toEqual([r.left, r.right]);
    await expect(() => [box('header').height > 0 ? 1 : 0, box('footer').height > 0 ? 1 : 0]).toEqual([r.header, r.footer]);
    await expect(() => Math.round(box('main').width)).toBe(800 - r.left - r.right - (r.left ? 1 : 0) - (r.right ? 1 : 0));
  });

  test('with no header / footer (row or column), the scroll area still fills its whole column', async ({ mount, expect }) => {
    await mount(L('', '<nav slot="left">n</nav><main>short</main>'));
    const main = host().scrollerOf('main'), left = host().scrollerOf('left');
    await expect(() => [Math.round(main.getBoundingClientRect().height), Math.round(left.getBoundingClientRect().height)]).toEqual([400, 400]);
    await expect(() => Math.round(box('body').top)).toBe(Math.round(host().getBoundingClientRect().top));
    host().insertAdjacentHTML('beforeend', '<div slot="main-footer" style="height:20px">f</div>');
    await expect(() => Math.round(main.getBoundingClientRect().height)).toBe(400 - 21);
  });

  test('column headers and footers pin around their scroll area', async ({ mount, expect }) => {
    await mount(L('', `<nav slot="left">${LONG}</nav><div slot="left-header" style="height:24px">Title</div>
      <div slot="left-footer" style="height:20px">v1</div><main>x</main><div slot="main-header" style="height:30px">Crumbs</div>`));
    await expect(() => Math.round(box('left-header').height)).toBe(25);
    await expect(() => Math.round(box('left-footer').bottom)).toBe(Math.round(box('left').bottom));
    await expect(() => Math.round(box('main-header').height)).toBe(31);
    await expect(() => box('main-footer').height).toBe(0);
    const left = host().scrollerOf('left');
    await expect(() => Math.round(left.getBoundingClientRect().height)).toBe(400 - 25 - 21);
  });

  test('a slot filled after connect gets its region', async ({ mount, expect }) => {
    await mount(L('', '<main>x</main>'));
    await expect(() => box('right').width).toBe(0);
    const aside = document.createElement('aside');
    aside.slot = 'right';
    aside.textContent = 'late';
    host().append(aside);
    await expect(() => Math.round(box('right').width)).toBe(240);
    aside.remove();
    await expect(() => box('right').width).toBe(0);
  });

  test('default fill: the whole window, and the document never scrolls', async ({ mount, expect }) => {
    await mount(`<div style="margin:40px;min-height:3000px"><forgo-layout>${FULL}</forgo-layout></div>`);
    const r = host().getBoundingClientRect();
    await expect(() => [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)])
      .toEqual([0, 0, document.documentElement.clientWidth, innerHeight]);
  });

  test('main keeps its minimum width: sides give way in a narrow layout', async ({ mount, expect }) => {
    await mount(`<div style="width:500px;height:300px;flex:none"><forgo-layout fill="container" left-size="300" right-size="300">${FULL}</forgo-layout></div>`);
    await expect(() => box('main').width >= 239).toBe(true);
    await expect(() => Math.round(box('left').width + box('right').width + box('main').width + 2)).toBe(500);
  });

  test('resize by keyboard: arrows ±10, Shift ×10, Home/End clamp; right side mirrors; input + change', async ({ mount, user, expect }) => {
    await mount(L('resizable left-min="150" left-max="400"', FULL));
    const ev = [];
    host().addEventListener('input', e => { if (e.target === host()) ev.push(['input', e.detail.side, e.detail.size]); });
    host().addEventListener('change', e => { if (e.target === host()) ev.push(['change', e.detail.side, e.detail.size]); });
    handle('left').focus();
    await user.press('ArrowRight');
    await expect(() => [host().getAttribute('left-size'), Math.round(box('left').width)]).toEqual(['250', 250]);
    await expect(() => handle('left').getAttribute('aria-valuenow')).toBe('250');
    await user.press('End');
    await expect(() => host().getAttribute('left-size')).toBe('400');
    await user.press('Home');
    await expect(() => host().getAttribute('left-size')).toBe('150');
    await expect(() => ev).toEqual([['input', 'left', 250], ['change', 'left', 250], ['input', 'left', 400], ['change', 'left', 400], ['input', 'left', 150], ['change', 'left', 150]]);
    handle('right').focus();
    await user.press('ArrowLeft');                     // the right column grows toward the start
    await expect(() => host().getAttribute('right-size')).toBe('250');
  });

  test('step sets the keyboard increment; left-label / right-label name the handles (i18n)', async ({ mount, user, expect }) => {
    await mount(L('resizable step="25" left-label="Seitenleiste anpassen" right-label="Details anpassen"', FULL));
    await expect(handle('left')).toHaveAccessibleName('Seitenleiste anpassen');
    await expect(handle('right')).toHaveAccessibleName('Details anpassen');
    handle('left').focus();
    await user.press('ArrowRight');
    await expect(() => host().getAttribute('left-size')).toBe('275');                // 240 + 25, onto the step grid
  });

  test('RTL mirrors the arrow keys', async ({ mount, user, expect }) => {
    await mount(`<div dir="rtl">${L('resizable', FULL)}</div>`);
    handle('left').focus();
    await user.press('ArrowLeft');
    await expect(() => host().getAttribute('left-size')).toBe('250');
  });

  test('resize by drag; Escape restores; published sizes follow', async ({ mount, user, expect }) => {
    await mount(L('resizable', FULL));
    await user.drag(handle('left'), { x: 60, y: 0 });
    await expect(() => Math.abs(Number(host().getAttribute('left-size')) - 300) <= 1).toBe(true);
    await expect(() => prop('--forgo-layout-left-size')).toBe(`${host().getAttribute('left-size')}px`);
    const r = handle('left').getBoundingClientRect();
    handle('left').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0, clientX: r.left, clientY: r.top + 20 }));
    window.dispatchEvent(new PointerEvent('pointermove', { clientX: r.left + 80, clientY: r.top + 20 }));
    await user.press('Escape');
    await expect(() => Math.abs(Number(host().getAttribute('left-size')) - 300) <= 1).toBe(true);
  });

  test('not resizable: the border is presentational (no separator, not focusable)', async ({ mount, expect }) => {
    await mount(L('resizable="right"', FULL));
    await expect(() => [handle('left').getAttribute('role'), handle('left').getAttribute('aria-hidden'), handle('left').tabIndex]).toEqual([null, 'true', -1]);
    await expect(() => handle('right').getAttribute('role')).toBe('separator');
    host().removeAttribute('resizable');
    await expect(() => handle('right').getAttribute('role')).toBe(null);
  });

  test('collapse: attribute, toggle(), Enter and double-click; content inert; the handle stays to reopen it', async ({ mount, user, expect }) => {
    await mount(L('resizable', FULL));
    const toggles = [];
    host().addEventListener('toggle', e => toggles.push([e.detail.side, e.detail.collapsed]));
    host().setAttribute('left-collapsed', '');
    await expect(() => [Math.round(box('left').width), part('left').inert]).toEqual([0, true]);
    document.getElementById('nav-a').focus();                                     // slotted content is inert too
    await expect(() => document.activeElement === document.getElementById('nav-a')).toBe(false);
    await expect(() => Math.round(handle('left').getBoundingClientRect().width)).toBe(1);
    host().toggle('left');
    await expect(() => Math.round(box('left').width)).toBe(240);                // restores the size
    handle('left').focus();
    await user.press('Enter');
    await expect(() => host().hasAttribute('left-collapsed')).toBe(true);
    await user.press('Enter');
    await expect(() => host().hasAttribute('left-collapsed')).toBe(false);
    handle('right').dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
    await expect(() => host().hasAttribute('right-collapsed')).toBe(true);
    await expect(() => toggles).toEqual([['left', true], ['left', false], ['left', true], ['left', false], ['right', true]]);
    await expect(() => prop('--forgo-layout-right-size')).toBe('240px');         // published even while collapsed
    await expect(() => prop('--forgo-layout-right-current')).toBe('0px');
  });

  test('collapsing the side that holds focus moves focus to its handle (never <body>)', async ({ mount, expect }) => {
    await mount(L('resizable', FULL));
    document.getElementById('nav-a').focus();
    host().toggle('left', true);
    await expect(() => host().shadowRoot.activeElement).toBe(handle('left'));
  });

  test('focus rescue works when the layout itself is inside a shadow root', async ({ mount, expect }) => {
    const outer = await mount('<div style="width:800px;height:400px;flex:none"></div>');
    const root = outer.attachShadow({ mode: 'open' });
    root.innerHTML = `<forgo-layout fill="container" resizable>${FULL}</forgo-layout>`;
    const layout = root.querySelector('forgo-layout');
    layout.querySelector('#nav-a').focus();
    layout.toggle('left', true);
    await expect(() => layout.shadowRoot.activeElement).toBe(layout.shadowRoot.querySelector('[part="left-handle"]'));
  });

  test('collapsing without a handle moves focus to main', async ({ mount, expect }) => {
    await mount(L('', FULL));
    document.getElementById('nav-a').focus();
    host().toggle('left', true);
    await expect(() => host().shadowRoot.activeElement).toBe(host().scrollerOf('main'));
  });

  test('publishes region sizes and viewport insets (inherited by descendants)', async ({ mount, expect }) => {
    await mount(L('left-size="200" right-size="150"', FULL));
    const b = host().getBoundingClientRect();
    const vw = document.documentElement.clientWidth, vh = document.documentElement.clientHeight;
    const px = n => `${Math.max(0, Math.round(n))}px`;                             // insets clamp to the visible viewport
    await expect(() => ['--forgo-layout-header-size', '--forgo-layout-footer-size', '--forgo-layout-left-current'].map(prop)).toEqual(['41px', '31px', '200px']);
    await expect(() => prop('--forgo-layout-body-top')).toBe(px(b.top + 41));
    await expect(() => prop('--forgo-layout-body-bottom')).toBe(px(vh - b.bottom + 31));
    await expect(() => prop('--forgo-layout-main-left')).toBe(px(b.left + 201));
    await expect(() => prop('--forgo-layout-main-right')).toBe(px(vw - b.right + 151));
    await expect(() => getComputedStyle(document.getElementById('main')).getPropertyValue('--forgo-layout-main-left').trim()).toBe(px(b.left + 201));
    await expect(() => host().hasAttribute('style')).toBe(false);                 // never via the host's style attribute
  });

  test('embedded in a scrolling shadow column, its published insets follow that scroll', async ({ mount, expect }) => {
    await mount(`<div style="width:800px;height:300px;flex:none"><forgo-layout fill="container" id="outer"><main>
      <div style="height:200px"></div>
      <div style="height:200px;flex:none"><forgo-layout fill="container" id="inner"><div slot="header" style="height:20px">h</div><main>x</main></forgo-layout></div>
      <div style="height:600px"></div></main></forgo-layout></div>`);
    const inner = document.getElementById('inner');
    const top = () => getComputedStyle(inner).getPropertyValue('--forgo-layout-body-top').trim();
    const expected = () => `${Math.round(inner.getBoundingClientRect().top + 21)}px`;
    await expect(() => top()).toBe(expected());
    document.getElementById('outer').scrollerOf('main').scrollTop = 150;      // a scroll inside another shadow root
    await expect(() => top()).toBe(expected());
  });

  test('the shadow adds no landmarks of its own', async ({ mount, expect }) => {
    await mount(L('', FULL));
    await expect(() => [...host().shadowRoot.querySelectorAll('[role]:not([part$="handle"])')].length).toBe(0);
    await expect(() => [...host().shadowRoot.querySelectorAll('header, footer, main, nav, aside')].length).toBe(0);
  });

  test('its columns don\'t trap scrolling: a pinch-zoomed page can still pan to its edges', async ({ mount, expect }) => {
    const host = await mount('<forgo-layout fill="container" style="height:200px"><p>x</p></forgo-layout>');
    await expect(() => [...host.shadowRoot.querySelectorAll('.scroller')].map(s => getComputedStyle(s).overscrollBehaviorY).filter(v => v !== 'auto')).toEqual([]);
  });

  test('a scrolled column says so, and its header can lift', async ({ mount, expect }) => {
    const box = await mount('<div style="height:200px;--forgo-layout-shadow-scrolled:0 4px 8px rgb(1, 2, 3)"><forgo-layout fill="container"><b slot="main-header">H</b><main style="height:900px">M</main></forgo-layout></div>'), l = box.firstElementChild;
    const shadow = () => getComputedStyle(l.shadowRoot.querySelector('.main > .col-header')).boxShadow;
    await expect(() => [l.matches(':state(main-scrolled)'), shadow()]).toEqual([false, 'none']);
    l.scrollerOf('main').scrollTop = 50;
    await expect(() => l.matches(':state(main-scrolled)')).toBe(true);
    await expect(() => shadow().includes('rgb(1, 2, 3)')).toBe(true);
    l.scrollerOf('main').scrollTop = 0;
    await expect(() => l.matches(':state(main-scrolled)')).toBe(false);
  });
});
