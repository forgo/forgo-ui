import '../../src/index.js';
import { suite } from '../harness/core.js';
import { cutTextTooltips, fullText, isCut } from '../../src/shared/cut-text.js';

const tip = () => [...document.body.children].map(n => n.shadowRoot?.querySelector('.tip.open')).find(Boolean);
const shows = () => tip()?.textContent ?? null;
const wait = ms => new Promise(r => setTimeout(r, ms));
const LONG = 'A name that is much too long for the room it has';
const CUT = 'white-space:nowrap;overflow:hidden;text-overflow:ellipsis';
const table = `<table style="table-layout:fixed;width:240px;margin:80px"><tr><td id=a style="${CUT}">${LONG}</td><td id=b style="${CUT}">Short</td></tr>
  <tr><td id=c style="${CUT}">Another one that is far too long</td><td id=d>x</td></tr></table>`;

suite('shared/cut-text', ({ test, each }) => {
  test('isCut: only while it really is; fullText reads slots, not buttons or icons', async ({ mount, expect }) => {
    const box = await mount(`<div><p id=p style="${CUT};width:80px">${LONG}</p><p id=q style="width:80px">${LONG}</p>
      <p id=r style="display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden;width:80px">${LONG}</p>
      <forgo-button style="width:80px"><forgo-icon slot="left" name="check"></forgo-icon>Save <b>all</b> of the files</forgo-button></div>`);
    const p = box.querySelector('#p');
    await expect(() => [p, box.querySelector('#q'), box.querySelector('#r')].map(isCut)).toEqual([true, false, true]);
    p.style.width = '600px';
    await expect(isCut(p)).toBe(false);
    p.style.width = `${Math.ceil(p.getBoundingClientRect().width)}px`;
    const label = box.querySelector('forgo-button').shadowRoot.querySelector('.label');
    await expect(() => [isCut(label), fullText(label)]).toEqual([true, 'Save all of the files']);
  });

  test('text half a pixel too wide already shows "…"', async ({ mount, expect }) => {
    const p = await mount(`<span style="display:inline-block;${CUT}">${LONG}</span>`);
    const w = p.getBoundingClientRect().width;
    p.style.width = `${w + 0.5}px`;
    await expect(isCut(p)).toBe(false);
    p.style.width = `${w - 0.4}px`;
    await expect(isCut(p)).toBe(true);
  });

  test('a table: one call covers every cell; the next one needs no wait; rows added later count', async ({ mount, user, expect }) => {
    const el = await mount(table);
    await user.hover('#a');
    await wait(500);
    await expect(shows()).toBe(null);                          // nothing until it's asked for
    const stop = cutTextTooltips(el);
    await user.hover('#d');
    await user.hover('#a');
    await expect(shows()).toBe(null);
    await expect(shows).toBe(LONG);
    await user.hover('#c');
    await wait(60);
    await expect(shows()).toBe('Another one that is far too long');
    await user.hover('#b');                                    // not cut: closes
    await expect(shows).toBe(null);
    el.querySelector('#d').textContent = LONG;
    el.querySelector('#d').style.cssText = CUT;
    await user.hover('#d');
    await expect(shows).toBe(LONG);
    stop();
    await user.hover('#b');
    await expect(shows).toBe(null);
    await wait(350);
    await user.hover('#a');
    await wait(500);
    await expect(shows()).toBe(null);
    await user.unhover();
  });

  test('in a row it sits above and lets the pointer through; elsewhere below; flips for room', async ({ mount, user, expect }) => {
    await mount(`${table}<forgo-button id=k style="width:80px">${LONG}</forgo-button><forgo-button id=low style="width:80px;position:fixed;bottom:0;left:0">${LONG}</forgo-button>`);
    cutTextTooltips(document.querySelector('table'));
    const side = async id => {
      await user.hover(id);
      await expect(() => !!tip()).toBe(true);
      const t = tip().getBoundingClientRect(), a = document.querySelector(id).getBoundingClientRect();
      const out = [t.bottom <= a.top ? 'above' : t.top >= a.bottom - 6 ? 'below' : 'over', getComputedStyle(tip()).pointerEvents];
      await user.press('Escape');
      await user.unhover();
      return out;
    };
    await expect(await side('#a')).toEqual(['above', 'none']);
    await expect(await side('#k')).toEqual(['below', 'auto']);
    await expect(await side('#low')).toEqual(['above', 'auto']);
  });

  each([
    { name: 'button', html: `<forgo-button style="width:90px">${LONG}</forgo-button>`, at: r => r.querySelector('.label') },
    { name: 'badge', html: `<forgo-badge style="width:90px">${LONG}</forgo-badge>`, at: r => r.querySelector('.text') },
    { name: 'tab', html: `<forgo-tab style="width:90px;max-width:90px">${LONG}</forgo-tab>`, at: r => r.querySelector('.label') },
    { name: 'segmented', html: `<forgo-segmented aria-label="S" style="width:120px"><option>${LONG}</option><option>B</option></forgo-segmented>`, at: r => r.querySelector('.label') },
    { name: 'select value', html: `<forgo-select aria-label="S" width="120" value="a"><option value="a">${LONG}</option></forgo-select>`, at: r => r.querySelector('.forgo-combo-value') },
    { name: 'pill', html: `<forgo-multiselect aria-label="S" value="a"><option value="a">${LONG}</option></forgo-multiselect>`, at: r => r.querySelector('.forgo-combo-pill-text') },
    { name: 'tree item', html: `<forgo-tree aria-label="T" style="width:120px"><forgo-tree-item value="a">${LONG}</forgo-tree-item></forgo-tree>`, at: (r, el) => el.querySelector('forgo-tree-item').shadowRoot.querySelector('.label') },
    { name: 'menu entry', html: `<forgo-menu open style="--forgo-menu-max-width:120px"><button>M</button><forgo-menu-item>${LONG}</forgo-menu-item></forgo-menu>`, at: r => r.querySelector('.forgo-menu-entry-label') },
    { name: 'combobox', html: `<forgo-combobox aria-label="C" width="120" value="a"><option value="a">${LONG}</option></forgo-combobox>`, at: r => r.querySelector('input') },
  ], r => `${r.name}: shows all of it; no-tooltip turns it off`, async ({ mount, user, expect }, { html, at }) => {
    const el = await mount(html);
    await wait(50);
    const target = at(el.shadowRoot, el);
    await expect(() => isCut(target)).toBe(true);
    await user.hover(target);
    await expect(shows).toBe(LONG);
    await user.unhover();
    await expect(shows).toBe(null);
    el.setAttribute('no-tooltip', '');
    await user.hover(target);
    await wait(500);
    await expect(shows()).toBe(null);
    await user.unhover();
  });

  test('from one to the next inside one component, whichever the pointer enters by', async ({ mount, user, expect }) => {
    const h = await mount(`<forgo-segmented aria-label="S" style="width:260px"><option>First</option><option>${LONG}</option><option>Other ${LONG}</option></forgo-segmented>`);
    const b = i => () => h.shadowRoot.querySelectorAll('button')[i];
    await user.hover(b(0));
    await expect(shows).toBe('First');
    await user.hover(b(1));
    await expect(shows).toBe(LONG);
    await user.hover(b(2));
    await expect(shows).toBe(`Other ${LONG}`);
    await user.unhover();
    await expect(shows).toBe(null);
  });

  test('keyboard: focus shows it, and a list shows the highlighted row; Escape closes the tip and the list', async ({ mount, user, expect }) => {
    await mount(`<button id=start>s</button><forgo-select aria-label="S" width="120"><option>One</option><option>${LONG}</option><option>Two</option></forgo-select>`);
    const el = document.querySelector('forgo-select');
    document.getElementById('start').focus();
    await user.press('Tab');
    await user.press('ArrowDown');
    await expect(() => el.open).toBe(true);
    await user.press('ArrowDown');
    await user.press('ArrowDown');
    if (!el.shadowRoot.querySelector('.active')?.textContent.includes(LONG)) await user.press('ArrowUp');
    await expect(shows).toBe(LONG);
    await user.press('Escape');
    await expect(shows).toBe(null);
    await expect(() => el.open).toBe(false);
  });

  test('a press closes it and keeps it closed until the pointer goes elsewhere', async ({ mount, user, expect }) => {
    await mount(`<forgo-button style="width:90px">${LONG}</forgo-button>`);
    let clicks = 0;
    const b = document.querySelector('forgo-button');
    b.addEventListener('click', () => clicks++);
    await user.hover(b);
    await expect(shows).toBe(LONG);
    await user.click(b);
    await wait(500);
    await expect([shows(), clicks]).toEqual([null, 1]);
    await user.unhover();
  });

  test("it takes the look from where the text is; hidden from screen readers; an own title wins; leaves nothing behind", async ({ mount, user, expect }) => {
    const before = document.body.children.length;
    await mount(`<div style="color-scheme:dark;--forgo-tooltip-bg:rgb(1, 2, 3)"><forgo-button id=x style="width:90px">${LONG}</forgo-button><forgo-button id=y title="Mine" style="width:90px">${LONG}</forgo-button></div>`);
    await user.hover('#x');
    await expect(shows).toBe(LONG);
    await expect(() => [getComputedStyle(tip()).backgroundColor, getComputedStyle(tip()).colorScheme, tip().getRootNode().host.getAttribute('aria-hidden')]).toEqual(['rgb(1, 2, 3)', 'dark', 'true']);
    document.getElementById('x').remove();
    await expect(shows).toBe(null);
    await user.hover('#y');
    await wait(500);
    await expect(shows()).toBe(null);
    await user.unhover();
    await expect(() => document.body.children.length <= before + 1).toBe(true);
  });
});
