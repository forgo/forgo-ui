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
  lifecycleContract(api, { markup: NAV('current="?p=1"'), works: async ({ expect }, h) => { h.setAttribute('current', '?p=2'); await expect(() => here(h)).toBe('Two'); } });

  test('a named landmark around your own links', async ({ mount, expect }) => {
    const h = await mount(NAV());
    await expect($(h, 'nav')).toHaveAccessibleName('Docs');
    h.setAttribute('aria-label', 'Pages');
    await expect(() => $(h, 'nav').getAttribute('aria-label')).toBe('Pages');
    await expect(h.links.length).toBe(2);
  });

  test('current: an address, your own aria-current, and links added later', async ({ mount, expect }) => {
    const h = await mount(NAV('current="?p=2"')), said = [];
    h.addEventListener('current-change', e => said.push(e.detail.link?.textContent));
    await expect(() => [here(h), h.currentLink.getAttribute('aria-current')]).toEqual(['Two', 'page']);
    h.setAttribute('current', '?p=9');
    await expect(() => here(h)).toBe(null);
    h.insertAdjacentHTML('beforeend', '<a href="?p=9">Nine</a>');
    await expect(() => here(h)).toBe('Nine');
    await expect(() => said).toEqual([undefined, 'Nine']);
    const own = await mount(NAV('', '<a href="?p=3" aria-current="page">Three</a>'));
    await expect(() => here(own)).toBe('Three');
  });

  test('current="auto" follows the address, back and forth', async ({ mount, expect }) => {
    const was = location.href, h = await mount(NAV('current="auto"'));
    await expect(() => here(h)).toBe(null);
    history.pushState(null, '', new URL('?p=1', document.baseURI));
    dispatchEvent(new PopStateEvent('popstate'));
    await expect(() => here(h)).toBe('One');
    history.replaceState(null, '', new URL('?p=2#part', document.baseURI));
    dispatchEvent(new PopStateEvent('popstate'));
    await expect(() => here(h)).toBe('Two');
    history.replaceState(null, '', was);
  });

  test('links that differ only in their part of the page', async ({ mount, expect }) => {
    const h = await mount('<forgo-nav aria-label="P" current="#b"><a href="#a">A</a><a href="#b">B</a></forgo-nav>');
    await expect(() => here(h)).toBe('B');
    h.setAttribute('current', '#c');
    await expect(() => here(h)).toBe(null);
    const p = await mount('<forgo-nav aria-label="P" current="?p=1#deep"><a href="?p=1#a">A</a><a href="?p=1">Page</a></forgo-nav>');
    await expect(() => here(p)).toBe('Page');
  });

  test('spy marks the part being read; a clicked one stays marked though the page can\'t scroll that far', async ({ mount, user, expect }) => {
    const box = await mount(`<div><forgo-nav aria-label="Parts" spy><a href="#s1">1</a><a href="#s2">2</a><a href="#s3">3</a></forgo-nav>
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
    h.setAttribute('current', '?p=4');
    await expect(() => [more.open, deep.open]).toEqual([true, true]);
    const left = n => parseFloat(getComputedStyle(n).paddingInlineStart);
    await expect(() => left(deep.querySelector('a')) > left(more.querySelector('a')) && left(more.querySelector('a')) > left(h.links[0])).toBe(true);
  });

  test('a page\'s own rules for links don\'t undo it; its variables do restyle it', async ({ mount, expect }) => {
    const style = document.head.appendChild(Object.assign(document.createElement('style'), { textContent: '* { margin: 0; padding: 0 } a { color: rgb(255, 0, 0); text-decoration: underline }' }));
    const h = await mount(NAV('current="?p=1"')), css = (i, p) => getComputedStyle(h.links[i])[p];
    await expect(() => [css(1, 'color') !== 'rgb(255, 0, 0)', css(1, 'textDecorationLine'), css(0, 'backgroundColor') !== css(1, 'backgroundColor'), parseFloat(css(0, 'paddingLeft')) >= 8]).toEqual([true, 'none', true, true]);
    h.style.setProperty('--forgo-nav-link-fg', 'rgb(1, 2, 3)');
    await expect(() => css(1, 'color')).toBe('rgb(1, 2, 3)');
    style.remove();
  });

  test('brings the current link into view in its own scroller, not the page', async ({ mount, expect }) => {
    const box = await mount(`<div style="height:120px;overflow:auto">${NAV('current="?p=40"', Array.from({ length: 40 }, (_, i) => `<a href="?p=${i + 3}">P ${i + 3}</a>`).join(''))}</div>`), y = scrollY;
    await expect(() => box.scrollTop > 200).toBe(true);
    await expect(scrollY).toBe(y);
    const among = await mount(`<div style="height:120px;overflow:auto"><p style="height:900px">Words</p>${NAV('current="?p=2"')}</div>`);
    await new Promise(r => setTimeout(r, 80));
    await expect(among.scrollTop).toBe(0);
  });
});
