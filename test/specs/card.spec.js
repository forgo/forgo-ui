import '../../src/index.js';
import { suite } from '../harness/core.js';
import { a11yContract } from '../harness/conformance.js';

const $ = (h, s) => h.shadowRoot.querySelector(s);
const gone = (h, s) => getComputedStyle($(h, s)).display === 'none';
const LINKED = '<forgo-card linked style="width:300px"><h3 slot="header"><a href="#bread">Bread</a></h3><p id=words>Flour, water, salt</p><button id=b>Save</button><forgo-button id=c slot="footer">Bake</forgo-button></forgo-card>';

suite('forgo-card', api => {
  const { test, each } = api;
  a11yContract(api, { variants: { linked: LINKED, full: '<forgo-card heading="Bread"><img slot="media" alt="" src="data:,">Words<button slot="actions">x</button><small slot="footer">Now</small></forgo-card>', bare: '<forgo-card>Words</forgo-card>' } });

  test('what you leave out takes no room; what you add shows', async ({ mount, expect }) => {
    const h = await mount('<forgo-card>Words</forgo-card>');
    await expect(() => ['.media', '.header', '.body', '.footer'].map(s => gone(h, s))).toEqual([true, true, false, true]);
    h.setAttribute('heading', 'Bread');
    h.insertAdjacentHTML('beforeend', '<span slot="footer">Now</span>');
    await expect(() => [gone(h, '.header'), gone(h, '.footer'), $(h, '.heading').getAttribute('role'), $(h, '.heading').getAttribute('aria-level')]).toEqual([false, false, 'heading', '3']);
    h.insertAdjacentHTML('beforeend', '<h2 slot="header">Mine</h2>');
    await expect(() => $(h, '.heading').hasAttribute('role')).toBe(false);
    const only = await mount('<forgo-card><img slot="media" alt="" src="data:,"></forgo-card>');
    await expect(() => gone(only, '.main')).toBe(true);
  });

  test('intent and color: its edge, or all of a soft one; a card inside it stays plain', async ({ mount, expect }) => {
    const edge = h => getComputedStyle($(h, '.card')).borderTopColor, fill = h => getComputedStyle($(h, '.card')).backgroundImage;
    const h = await mount('<forgo-card heading="Out"><forgo-card id="in">In</forgo-card></forgo-card>'), inside = h.querySelector('#in'), plain = edge(h);
    h.setAttribute('intent', 'danger');
    await expect(() => [edge(h) !== plain, edge(inside) === plain, h.matches(':state(danger)')]).toEqual([true, true, true]);
    h.setAttribute('variant', 'soft');
    await expect(() => [fill(h).includes('gradient'), fill(inside).includes('gradient')]).toEqual([true, false]);
    h.removeAttribute('variant');
    h.setAttribute('intent', 'neutral');
    await expect(() => edge(h)).toBe(plain);
    h.setAttribute('color', 'rgb(1, 2, 3)');
    await expect(() => edge(h)).toMatch(/0\.0039.* 0\.45|1, 2, 3, 0\.45/);
    h.removeAttribute('color');
    h.style.setProperty('--forgo-card-border', 'rgb(9, 9, 9)');
    h.setAttribute('intent', 'danger');
    await expect(() => edge(h)).toBe('rgb(9, 9, 9)');
  });

  test('a link as the header is the heading, and looks like one', async ({ mount, expect }) => {
    const style = document.head.appendChild(Object.assign(document.createElement('style'), { textContent: 'a { color: rgb(255, 0, 0) }' }));
    const h = await mount('<forgo-card linked><a slot="header" href="#b">Bread</a>Words</forgo-card>');
    await expect(() => [$(h, '.heading').getAttribute('role'), getComputedStyle(h.link).color === getComputedStyle($(h, '.heading')).color]).toEqual(['heading', true]);
    style.remove();
  });

  test('linked: anywhere on it presses the link, once; its other buttons don\'t', async ({ mount, user, expect }) => {
    const h = await mount(LINKED), said = [];
    h.link.addEventListener('click', e => { e.preventDefault(); said.push('link'); });
    h.querySelector('#b').addEventListener('click', () => said.push('b'));
    h.querySelector('#c').addEventListener('click', () => said.push('c'));
    await user.click(h.querySelector('#words'));
    await expect(() => said).toEqual(['link']);
    said.length = 0;
    await user.click(h.link);
    await expect(() => said).toEqual(['link']);
    said.length = 0;
    await user.click(h.querySelector('#b'));
    await user.click(h.querySelector('#c'));
    await expect(() => said).toEqual(['b', 'c']);
    said.length = 0;
    getSelection().selectAllChildren(h.querySelector('#words'));
    h.querySelector('#words').dispatchEvent(new MouseEvent('click', { bubbles: true, composed: true }));
    await expect(said).toEqual([]);
    getSelection().removeAllRanges();
    h.addEventListener('click', e => e.composedPath()[0] === h.link && said.push(`meta ${e.metaKey}`));
    h.querySelector('#words').dispatchEvent(new MouseEvent('click', { bubbles: true, composed: true, metaKey: true }));
    await expect(() => said).toEqual(['link', 'meta true']);
  });

  test('linked: the link is one stop for Tab, and the card shows it', async ({ mount, user, expect }) => {
    await mount(`<button id=before>b</button>${LINKED}`);
    const h = document.querySelector('forgo-card');
    await user.click('#before');
    await user.press('Tab');
    await expect(h.link).toBeFocused();
    await expect(() => [h.matches(':state(link-focused)'), getComputedStyle($(h, '.card')).outlineStyle]).toEqual([true, 'solid']);
    await user.press('Tab');
    await expect(() => h.matches(':state(link-focused)')).toBe(false);
  });

  test('without linked, a press is a press', async ({ mount, user, expect }) => {
    const h = await mount(LINKED.replace('linked', ''));
    let n = 0;
    h.link.addEventListener('click', () => n++);
    await user.click(h.querySelector('#words'));
    await expect(n).toBe(0);
  });

  test('wide actions go under a heading rather than break its words', async ({ mount, expect }) => {
    const h = await mount('<forgo-card heading="€12,480" style="width:380px"><div slot="actions" style="width:180px">x</div></forgo-card>'), box = s => $(h, s).getBoundingClientRect();
    await expect(() => [box('.heading').height < 30, box('.actions').left > box('.heading').left + 60]).toEqual([true, true]);
    h.style.width = '230px';
    await expect(() => [box('.heading').height < 30, box('.actions').top >= box('.heading').bottom]).toEqual([true, true]);
  });

  test('media at the bottom', async ({ mount, expect }) => {
    const h = await mount('<forgo-card media-position="bottom" style="width:300px"><div slot="media" style="min-height:40px"></div>Words</forgo-card>');
    await expect(() => $(h, '.media').getBoundingClientRect().top >= $(h, '.main').getBoundingClientRect().bottom - 1).toBe(true);
  });

  each([{ dir: 'ltr' }, { dir: 'rtl' }], r => `media at a side, and on top where it's narrow (${r.dir})`, async ({ mount, expect }, { dir }) => {
    const h = await mount(`<forgo-card dir="${dir}" media-position="start" style="width:600px"><div slot="media" style="background:red;min-height:40px"></div><p>Words and words</p></forgo-card>`);
    const box = s => $(h, s).getBoundingClientRect();
    await expect(() => (dir === 'rtl' ? box('.media').left >= box('.main').right - 1 : box('.media').right <= box('.main').left + 1)).toBe(true);
    h.setAttribute('media-position', 'end');
    await expect(() => (dir === 'rtl' ? box('.media').right <= box('.main').left + 1 : box('.media').left >= box('.main').right - 1)).toBe(true);
    h.setAttribute('media-position', 'start');
    h.style.width = '260px';
    await expect(() => box('.media').bottom <= box('.main').top + 1).toBe(true);
  });
});
