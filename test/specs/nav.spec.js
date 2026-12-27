import '../../src/index.js';
import { suite } from '../harness/core.js';
import { a11yContract, lifecycleContract } from '../harness/conformance.js';

const $ = (h, s) => h.shadowRoot.querySelector(s);
const here = h => h.currentLink?.textContent ?? null;
const NAV = (a = '', links = '') => `<forgo-nav aria-label="Docs" style="width:200px" ${a}><a href="?p=1">One</a><a href="?p=2">Two</a>${links}</forgo-nav>`;
const GROUPS = '<forgo-nav-group heading="More" collapsible><a href="?p=3">Three</a><forgo-nav-group heading="Deep" collapsible><a href="?p=4">Four</a></forgo-nav-group></forgo-nav-group>';

suite('forgo-nav', api => {
  const { test, each } = api;
  a11yContract(api, { variants: { plain: NAV(), groups: NAV('', GROUPS), row: NAV('orientation="horizontal" variant="ghost"') } });
  lifecycleContract(api, { markup: NAV('follow="page"'), works: async ({ expect }, h) => { h.links[1].href = location.href; await expect(() => here(h)).toBe('Two'); } });

  test('a named landmark around your own links', async ({ mount, expect }) => {
    const h = await mount(NAV());
    await expect($(h, 'nav')).toHaveAccessibleName('Docs');
    h.setAttribute('aria-label', 'Pages');
    await expect(() => $(h, 'nav').getAttribute('aria-label')).toBe('Pages');
    await expect(h.links.length).toBe(2);
  });

  test('without follow, the one you mark is current, and you hear when it changes', async ({ mount, expect }) => {
    const h = await mount(NAV('', '<a href="?p=3" aria-current="page">Three</a>')), said = [];
    h.addEventListener('current-change', e => said.push(e.detail.link?.textContent));
    await expect(() => here(h)).toBe('Three');
    h.links[2].removeAttribute('aria-current');
    h.links[0].setAttribute('aria-current', 'page');
    await expect(() => [here(h), said]).toEqual(['One', ['One']]);
  });

  /* every way to write the address you're at */
  each([
    { at: '/shop/orders', href: '/shop/orders' }, { at: '/shop/orders', href: '/shop/orders/' }, { at: '/shop/', href: '/shop/index.html' }, { at: '/shop/orders', href: 'ORIGIN/shop/orders' },
    { at: '/shop/orders?p=2', href: '/shop/orders?p=2' }, { at: '/shop/orders#top', href: '/shop/orders' }, { at: '/app#/orders', href: '/app#/orders' },
    { at: '/shop/orders', href: '/shop', not: true }, { at: '/shop/orders?p=2', href: '/shop/orders', not: true }, { at: '/shop/orders', href: 'https://example.com/shop/orders', not: true },
  ], r => `follow="page": at ${r.at}, ${r.href} is ${r.not ? 'another page' : 'current'}`, async ({ mount, expect }, { at, href, not }) => {
    const was = location.href;
    history.replaceState(null, '', at);
    try {
      const h = await mount(`<forgo-nav aria-label="N" follow="page"><a href="/elsewhere">No</a><a href="${href.replace('ORIGIN', location.origin)}">Yes</a></forgo-nav>`);
      await expect(() => [here(h), h.currentLink?.getAttribute('aria-current') ?? null]).toEqual(not ? [null, null] : ['Yes', 'page']);
    } finally { history.replaceState(null, '', was); }
  });

  test('follow="page" keeps up: an app that changes the address, links added later', async ({ mount, expect }) => {
    const was = location.href, h = await mount('<forgo-nav aria-label="N" follow="page"><a href="/a">One</a><a href="/b">Two</a></forgo-nav>');
    try {
      history.replaceState(null, '', '/a');
      dispatchEvent(new PopStateEvent('popstate'));
      await expect(() => here(h)).toBe('One');
      history.replaceState(null, '', '/c');
      dispatchEvent(new PopStateEvent('popstate'));
      await expect(() => here(h)).toBe(null);
      h.insertAdjacentHTML('beforeend', '<a href="/c">Three</a>');
      await expect(() => here(h)).toBe('Three');
    } finally { history.replaceState(null, '', was); }
  });

  test('follow="section" marks the part being read; a clicked one stays marked though the page can\'t scroll that far', async ({ mount, user, expect }) => {
    const box = await mount(`<div><forgo-nav aria-label="Parts" follow="section"><a href="#s1">1</a><a href="#s2">2</a><a href="#s3">3</a></forgo-nav>
      <div id=scroll style="height:200px;overflow:auto"><div id=s1 style="height:300px">1</div><div id=s2 style="height:300px">2</div><div id=s3 style="height:50px">3</div><div style="height:120px"></div></div></div>`);
    const h = box.querySelector('forgo-nav'), scroll = box.querySelector('#scroll');
    await expect(() => [here(h), h.currentLink.getAttribute('aria-current')]).toEqual(['1', 'location']);
    scroll.scrollTop = 280;
    await expect(() => here(h)).toBe('2');
    const was = location.href;
    await user.click(h.links[2]);
    await expect(() => here(h)).toBe('3');
    history.replaceState(null, '', was);
  });

  test('groups: the heading folds them, focus never gets stuck in one, and the current page opens its own', async ({ mount, user, expect }) => {
    const h = await mount(NAV('', GROUPS)), [more, deep] = h.querySelectorAll('forgo-nav-group'), said = [];
    h.addEventListener('toggle', e => said.push(e.detail.open));
    await expect(() => [more.open, $(more, 'button').getAttribute('aria-expanded'), $(more, '.items').inert]).toEqual([false, 'false', true]);
    await user.click($(more, 'button'));
    await expect(() => [more.open, $(more, '.items').inert]).toEqual([true, false]);
    more.querySelector('a').focus();
    more.toggle(false);
    await expect(() => more.shadowRoot.activeElement === $(more, 'button')).toBe(true);
    await expect(said).toEqual([true]);
    deep.querySelector('a').setAttribute('aria-current', 'page');
    await expect(() => [more.open, deep.open]).toEqual([true, true]);
    const left = n => parseFloat(getComputedStyle(n).paddingInlineStart);
    await expect(() => left(deep.querySelector('a')) > left(more.querySelector('a')) && left(more.querySelector('a')) > left(h.links[0])).toBe(true);
  });

  test('a page\'s own rules for links don\'t undo it; its variables do restyle it', async ({ mount, expect }) => {
    const style = document.head.appendChild(Object.assign(document.createElement('style'), { textContent: '* { margin: 0; padding: 0 } a { color: rgb(255, 0, 0); text-decoration: underline }' }));
    const h = await mount(NAV('', '').replace('<a href="?p=1"', '<a aria-current="page" href="?p=1"')), css = (i, p) => getComputedStyle(h.links[i])[p];
    await expect(() => [css(1, 'color') !== 'rgb(255, 0, 0)', css(1, 'textDecorationLine'), css(0, 'backgroundColor') !== css(1, 'backgroundColor'), parseFloat(css(0, 'paddingLeft')) >= 8]).toEqual([true, 'none', true, true]);
    h.insertAdjacentHTML('beforeend', '<forgo-nav-group heading="More"><a href="#m">M</a></forgo-nav-group>');
    await expect(() => $(h.lastElementChild, '.heading').getBoundingClientRect().top - h.links[1].getBoundingClientRect().bottom > 10).toBe(true);
    h.style.setProperty('--forgo-row-inset', '6px');
    const start = n => n.getBoundingClientRect().left + parseFloat(getComputedStyle(n).paddingInlineStart);
    await expect(() => Math.abs(start($(h.lastElementChild, '.heading')) - start(h.links[0])) < 0.5).toBe(true);
    h.style.setProperty('--forgo-nav-link-fg', 'rgb(1, 2, 3)');
    await expect(() => css(1, 'color')).toBe('rgb(1, 2, 3)');
    style.remove();
  });

  test('brings the current link into view in its own scroller, not the page', async ({ mount, expect }) => {
    const box = await mount(`<div style="height:120px;overflow:auto">${NAV('', Array.from({ length: 40 }, (_, i) => `<a href="?p=${i + 3}"${i === 37 ? ' aria-current="page"' : ''}>P ${i + 3}</a>`).join(''))}</div>`), y = scrollY;
    await expect(() => box.scrollTop > 200).toBe(true);
    await expect(scrollY).toBe(y);
    const among = await mount(`<div style="height:120px;overflow:auto"><p style="height:900px">Words</p>${NAV('', '<a href="#z" aria-current="page">Z</a>')}</div>`);
    await new Promise(r => setTimeout(r, 80));
    await expect(among.scrollTop).toBe(0);
  });

  /* ── in a row, groups open below ── */
  const ROW = '<forgo-nav aria-label="Main" orientation="horizontal"><a href="#h">Home</a><forgo-nav-group heading="Shop"><a href="#b">Bread</a><a href="#p" aria-current="page">Pastry</a></forgo-nav-group><forgo-nav-group heading="More" collapsible open><a href="#m">Map</a></forgo-nav-group></forgo-nav>';
  const panel = g => $(g, '.items'), button = g => $(g, 'button.heading'), shown = g => panel(g).checkVisibility();

  test('in a row: groups are buttons, closed at first, level with the links; the one with the current page shows it', async ({ mount, expect }) => {
    const h = await mount(ROW), [shop, more] = h.querySelectorAll('forgo-nav-group');
    await expect(() => [shown(shop), shown(more), more.open, button(shop).classList.contains('holds'), button(more).classList.contains('holds')]).toEqual([false, false, false, true, false]);
    const mid = n => { const r = n.getBoundingClientRect(); return r.top + r.height / 2; };
    await expect(() => Math.abs(mid(h.links[0]) - mid(button(shop))) < 1.5 && Math.abs(mid(button(more)) - mid(button(shop))) < 1.5).toBe(true);
    await expect(h).toHaveNoA11yViolations();
  });

  test('in a row: a click opens one below, another closes it; a link, a click outside and Escape close', async ({ mount, user, expect }) => {
    await mount(`${ROW}<button id=out style="position:fixed;bottom:5px;right:5px">out</button>`);
    const h = document.querySelector('forgo-nav'), [shop, more] = h.querySelectorAll('forgo-nav-group');
    await user.click(button(shop));
    await expect(() => [shown(shop), button(shop).getAttribute('aria-expanded'), panel(shop).getBoundingClientRect().top >= button(shop).getBoundingClientRect().bottom]).toEqual([true, 'true', true]);
    await user.click(button(more));
    await expect(() => [shown(shop), shown(more)]).toEqual([false, true]);
    await user.click('#out');
    await expect(() => shown(more)).toBe(false);
    await user.click(button(shop));
    h.addEventListener('click', e => { if (e.target.localName === 'a') e.preventDefault(); });
    await user.click(shop.querySelector('a'));
    await expect(() => shown(shop)).toBe(false);
  });

  test('in a row: the keyboard gets everywhere and focus is never lost', async ({ mount, user, expect }) => {
    await mount(`<button id=before>b</button>${ROW}<button id=after>a</button>`);
    const [shop, more] = document.querySelectorAll('forgo-nav-group'), [bread, pastry] = shop.querySelectorAll('a');
    await user.click('#before');
    await user.press('Tab');
    await user.press('Tab');
    await user.press('ArrowDown');
    await expect(bread).toBeFocused();
    await user.press('ArrowDown');
    await expect(pastry).toBeFocused();
    await user.press('Escape');
    await expect(() => [shown(shop), shop.shadowRoot.activeElement === button(shop)]).toEqual([false, true]);
    await user.press('Enter');
    await expect(() => shown(shop)).toBe(true);
    await user.press('Tab');
    await expect(bread).toBeFocused();
    await user.press('Tab');
    await user.press('Tab');
    await expect(() => [shown(shop), more.shadowRoot.activeElement === button(more)]).toEqual([false, true]);
  });

  test('turned into a column and back, groups go with it', async ({ mount, user, expect }) => {
    const h = await mount(ROW), [shop, more] = h.querySelectorAll('forgo-nav-group');
    await user.click(button(shop));
    h.setAttribute('orientation', 'vertical');
    await expect(() => [shown(shop), !!button(shop), !!button(more), panel(shop).hasAttribute('popover')]).toEqual([true, false, true, false]);
    h.setAttribute('orientation', 'horizontal');
    await expect(() => [shown(shop), !!button(shop)]).toEqual([false, true]);
    await user.click(button(shop));
    await expect(() => shown(shop)).toBe(true);
    h.remove();
    await expect(() => shop.shadowRoot.querySelector('.items.open')).toBe(null);
  });
});
