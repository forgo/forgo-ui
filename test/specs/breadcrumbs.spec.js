import '../../src/index.js';
import { suite } from '../harness/core.js';
import { a11yContract, lifecycleContract } from '../harness/conformance.js';

const $ = (h, s) => h.shadowRoot.querySelector(s);
const B = (a = '', mid = 1) => `<forgo-breadcrumbs ${a}><a href="#home">Home</a>${Array.from({ length: mid }, (_, i) => `<a href="#p${i}">Section ${i}</a>`).join('')}<span>Sourdough</span></forgo-breadcrumbs>`;
const shown = h => [...h.children].filter(c => c.checkVisibility()).map(c => c.textContent);
suite('forgo-breadcrumbs', api => {
  const { test } = api;
  a11yContract(api, { variants: { short: B(), long: `<div style="width:220px">${B('', 6)}</div>` } });
  lifecycleContract(api, { markup: B('', 2), works: async ({ expect }, h) => { await expect(() => shown(h).length).toBe(4); } });

  test('a list in a landmark; the last is the page you are on, also when it changes', async ({ mount, expect }) => {
    const h = await mount(B());
    await expect($(h, 'nav')).toHaveAccessibleName('Breadcrumbs');
    await expect(() => [h.lastElementChild.getAttribute('aria-current'), $(h, 'ol').querySelectorAll('li:not([hidden])').length]).toEqual(['page', 3]);
    h.insertAdjacentHTML('beforeend', '<span>Crumb</span>');
    await expect(() => [...h.children].map(c => c.getAttribute('aria-current'))).toEqual([null, null, null, 'page']);
    const own = await mount('<forgo-breadcrumbs><a href="#a">A</a><a href="#b" aria-current="page">B</a></forgo-breadcrumbs>');
    await expect(() => own.children[1].getAttribute('aria-current')).toBe('page');
  });

  test('without room the middle goes into a menu, and comes back', async ({ mount, user, expect }) => {
    const wrap = await mount(`<div style="width:900px">${B('', 6)}</div>`), h = wrap.firstElementChild, more = $(h, '.more');
    await expect(() => [shown(h).length, more.checkVisibility()]).toEqual([8, false]);
    wrap.style.width = '240px';
    await expect(() => [shown(h).at(0), shown(h).at(-1), shown(h).length < 5, more.checkVisibility()]).toEqual(['Home', 'Sourdough', true, true]);
    await expect(() => h.scrollWidth <= 241).toBe(true);
    let went = '';
    h.addEventListener('click', e => { const a = e.composedPath().find(n => n.localName === 'a'); if (a) { e.preventDefault(); went = a.getAttribute('href'); } });
    more.focus();
    await user.press('Enter');
    await expect(() => h.shadowRoot.activeElement?.textContent).toBe('Section 0');
    await user.press('ArrowDown');
    await user.press('Enter');
    await expect(() => [went, more.getAttribute('aria-expanded')]).toEqual(['#p1', 'false']);
    await user.click(more);
    await user.press('Escape');
    await expect(() => h.shadowRoot.activeElement === more).toBe(true);
    wrap.style.width = '900px';
    await expect(() => [shown(h).length, more.checkVisibility()]).toEqual([8, false]);
  });

  test('a page\'s own rules for links don\'t undo it; a long name ends in …', async ({ mount, expect }) => {
    const style = document.head.appendChild(Object.assign(document.createElement('style'), { textContent: 'a { color: rgb(255, 0, 0); text-decoration: underline }' }));
    const h = await mount(`<div style="width:200px"><forgo-breadcrumbs><a href="#a">Home</a><span>${'A very long name '.repeat(5)}</span></forgo-breadcrumbs></div>`).then(w => w.firstElementChild);
    await expect(() => [getComputedStyle(h.children[0]).color !== 'rgb(255, 0, 0)', h.scrollWidth <= 201, h.lastElementChild.scrollWidth > h.lastElementChild.clientWidth]).toEqual([true, true, true]);
    style.remove();
  });

  test('no room even for that: one link, back to the page above', async ({ mount, user, expect }) => {
    const wrap = await mount(`<div style="width:110px">${B('', 3)}</div>`), h = wrap.firstElementChild;
    await expect(() => [shown(h), h.matches(':state(back)'), h.scrollWidth <= 111, $(h, '.above .up').checkVisibility()]).toEqual([['Section 2'], true, true, true]);
    await expect(h).toHaveNoA11yViolations();
    let went = '';
    h.addEventListener('click', e => { e.preventDefault(); went = e.target.getAttribute('href'); });
    await user.click(h.children[3]);
    await expect(() => went).toBe('#p2');
    wrap.style.width = '900px';
    await expect(() => [shown(h).length, h.matches(':state(back)')]).toEqual([5, false]);
    const two = await mount('<div style="width:70px"><forgo-breadcrumbs><a href="#a">Home</a><span>Sourdough</span></forgo-breadcrumbs></div>').then(w => w.firstElementChild);
    await expect(() => shown(two)).toEqual(['Home']);
  });
});
