import '../../src/index.js';
import { suite } from '../harness/core.js';
import { a11yContract, disabledContract, lifecycleContract } from '../harness/conformance.js';

const $ = (h, s) => h.shadowRoot.querySelector(s), box = h => $(h, '.avatar'), letters = h => $(h, '.letters').textContent;
const PIC = 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" width="8" height="8"><rect width="8" height="8" fill="red"/></svg>';
const PEOPLE = ['Ada Lovelace', 'Grace Hopper', 'Linus Torvalds', 'Radia Perlman', 'Alan Turing'];
const GROUP = (a = '') => `<forgo-avatar-group ${a}>${PEOPLE.map(n => `<forgo-avatar name="${n}"></forgo-avatar>`).join('')}</forgo-avatar-group>`;
const pen = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d', { willReadFrequently: true });
const lum = c => { pen.fillStyle = c; pen.fillRect(0, 0, 1, 1); const [r, g, b] = [...pen.getImageData(0, 0, 1, 1).data].map(v => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const ratio = el => { const s = getComputedStyle(el), [a, b] = [lum(s.color), lum(s.backgroundColor)].sort((x, y) => y - x); return (a + 0.05) / (b + 0.05); };

suite('forgo-avatar', api => {
  const { test, each } = api;
  a11yContract(api, { variants: { letters: '<forgo-avatar name="Ada Lovelace"></forgo-avatar>', nobody: '<forgo-avatar></forgo-avatar>', group: GROUP('max="3" aria-label="Team"') }, focusVisible: false });

  test('initials and a name; your own letters; an icon; nobody is silent', async ({ mount, expect }) => {
    const h = await mount('<forgo-avatar name="Ada Lovelace"></forgo-avatar>');
    await expect(() => letters(h)).toBe('AL');
    await expect(box(h)).toHaveRole('img');
    await expect(box(h)).toHaveAccessibleName('Ada Lovelace');
    h.setAttribute('initials', 'x');
    await expect(() => letters(h)).toBe('x');
    h.setAttribute('icon', 'user');
    await expect(() => !!$(h, '.letters svg')).toBe(true);
    const none = await mount('<forgo-avatar></forgo-avatar>');
    await expect(() => [!!$(none, '.letters svg'), box(none).getAttribute('aria-hidden')]).toEqual([true, 'true']);
  });

  test('the picture takes over when it is there, and never if it is not', async ({ mount, expect }) => {
    const h = await mount(`<forgo-avatar name="Ada"></forgo-avatar>`);
    h.setAttribute('src', PIC);
    await expect(() => $(h, 'img')?.classList.contains('here')).toBe(true);
    h.setAttribute('src', 'data:image/png;base64,AAAA');
    await expect(() => [$(h, 'img'), letters(h)]).toEqual([null, 'A']);
  });

  each(['light', 'dark'].map(mode => ({ mode })), r => `letters can be read on every color (${r.mode})`, async ({ mount, expect }, { mode }) => {
    const wrap = await mount(`<div style="color-scheme:${mode}"></div>`), low = [];
    for (let i = 0; i < 48; i++) { const h = document.createElement('forgo-avatar'); h.setAttribute('name', `Person ${i} ${i * 7}`); wrap.append(h); if (ratio(box(h)) < 4.5) low.push([i, ratio(box(h)).toFixed(2)]); }
    for (const color of ['#ffd400', '#0a0a0a', '#7f7f7f', 'rebeccapurple']) { const h = document.createElement('forgo-avatar'); h.setAttribute('color', color); h.setAttribute('initials', 'A'); wrap.append(h); if (ratio(box(h)) < 4.5) low.push([color, ratio(box(h)).toFixed(2)]); }
    await expect(low).toEqual([]);
  });

  test('a status dot, and what it means', async ({ mount, expect }) => {
    const h = await mount('<forgo-avatar name="Ada" status="success" status-label="Online"></forgo-avatar>');
    await expect(() => $(h, '.status').checkVisibility()).toBe(true);
    await expect(box(h)).toHaveAccessibleName('Ada, Online');
    h.removeAttribute('status');
    await expect(box(h)).toHaveAccessibleName('Ada');
  });

  test('a group: only so many, then a number that says who; live', async ({ mount, expect }) => {
    const g = await mount(GROUP('max="3" aria-label="Team"')), shown = () => [...g.children].filter(a => a.checkVisibility()).length, more = () => $(g, '.more');
    await expect(() => [shown(), more().firstChild.textContent, more().getAttribute('aria-label')]).toEqual([3, '+2', '+2 more: Radia Perlman, Alan Turing']);
    await expect($(g, '.group')).toHaveAccessibleName('Team');
    g.firstElementChild.remove();
    await expect(() => more().firstChild.textContent).toBe('+1');
    g.removeAttribute('max');
    await expect(() => [shown(), more().hidden]).toEqual([4, true]);
    const [a, b] = [...g.children].map(n => n.getBoundingClientRect());
    await expect([a.right > b.left, Math.abs(a.left - g.getBoundingClientRect().left) < 1]).toEqual([true, true]);
    g.setAttribute('size', 'lg');
    await expect(() => g.children[0].offsetHeight).toBe(40);
  });

  const PRESS = a => `<forgo-avatar name="Ada Lovelace" pressable ${a}></forgo-avatar>`;
  disabledContract(api, { markup: PRESS, part: h => h.button });
  lifecycleContract(api, { markup: PRESS(''), works: async ({ user, expect }, h) => { let n = 0; h.addEventListener('click', () => n++); await user.click(h); await expect(() => n).toBe(1); } });
  lifecycleContract(api, { markup: GROUP('max="2"'), open: async ({ user }, h) => user.click($(h, '.more')), isOpen: h => $(h, '.panel').classList.contains('open') });

  test('a picture until it has something to do; then a link or a button with its name', async ({ mount, user, expect }) => {
    const h = await mount('<forgo-avatar name="Ada Lovelace" status="success" status-label="Online"></forgo-avatar>');
    await expect(() => [h.button, box(h).getAttribute('role')]).toEqual([null, 'img']);
    h.setAttribute('href', '#ada');
    await expect(() => [h.button.localName, h.button.getAttribute('href'), box(h).hasAttribute('role')]).toEqual(['a', '#ada', false]);
    await expect(h.button).toHaveAccessibleName('Ada Lovelace, Online');
    h.setAttribute('disabled', '');
    await expect(() => [h.button.hasAttribute('href'), h.button.getAttribute('aria-disabled')]).toEqual([false, 'true']);
    h.removeAttribute('disabled');
    h.removeAttribute('href');
    h.setAttribute('pressable', '');
    let n = 0;
    h.addEventListener('click', () => n++);
    await user.click(h);
    h.focus();
    await user.press('Enter');
    await expect(() => [h.button.localName, n]).toEqual(['button', 2]);
    await expect(h).toHaveNoA11yViolations();
  });

  test('opens a drawer without script, and a menu', async ({ mount, user, expect }) => {
    const wrap = await mount('<div><forgo-avatar name="Ada" commandfor="who" command="--toggle"></forgo-avatar><forgo-drawer id="who" modal="false" size="200" label="Ada">Words</forgo-drawer><forgo-menu><forgo-avatar name="You" pressable></forgo-avatar><forgo-menu-item>Sign out</forgo-menu-item></forgo-menu></div>');
    const [a, d, m] = wrap.children;
    await user.click(a);
    await expect(() => [d.open, a.button.getAttribute('aria-expanded')]).toEqual([true, 'true']);
    d.hide();
    await user.click(m.firstElementChild);
    await expect(() => [m.open, m.firstElementChild.button.getAttribute('aria-expanded'), m.firstElementChild.button.getAttribute('aria-haspopup')]).toEqual([true, 'true', 'menu']);
    await user.press('Escape');
    await expect(() => m.firstElementChild.shadowRoot.activeElement === m.firstElementChild.button).toBe(true);
  });

  each(['light', 'dark'].map(mode => ({ mode })), r => `hovered and pressed it changes, and its letters can still be read (${r.mode})`, async ({ mount, user, expect }, { mode }) => {
    const wrap = await mount(`<div style="color-scheme:${mode};--forgo-transition:0s;color:CanvasText"></div>`), low = [];
    const add = attrs => { const h = document.createElement('forgo-avatar'); h.setAttribute('pressable', ''); for (const [k, v] of Object.entries(attrs)) h.setAttribute(k, v); wrap.append(h); return h; };
    const all = [...Array.from({ length: 10 }, (_, i) => ({ name: `Person ${i} ${i * 7}` })), ...['#ffd400', '#0a0a0a', '#7f7f7f', '#777777', 'rebeccapurple'].map(color => ({ color, initials: 'A' }))].map(add);
    for (const h of all) {
      const rest = getComputedStyle(box(h)).backgroundColor;
      await user.hover(h);
      const over = getComputedStyle(box(h)).backgroundColor;
      if (over === rest || ratio(box(h)) < 4.5) low.push([h.getAttribute('name') ?? h.getAttribute('color'), over === rest ? 'same' : ratio(box(h)).toFixed(2)]);
    }
    await expect(low).toEqual([]);
  });

  test('the pointer resting on it shows the name; not when it is hidden or told not to', async ({ mount, user, expect }) => {
    const tip = () => [...document.body.children].map(n => n.shadowRoot?.querySelector('.tip.open')).find(Boolean)?.textContent ?? null;
    const wrap = await mount('<div><forgo-avatar name="Ada Lovelace"></forgo-avatar> <forgo-avatar name="Grace" aria-hidden="true"></forgo-avatar> <forgo-avatar name="Alan" no-tooltip></forgo-avatar></div>'), [a, b, c] = wrap.children;
    await user.hover(a);
    await expect(tip).toBe('Ada Lovelace');
    await user.hover(b);
    await expect(tip).toBe(null);
    await user.hover(c);
    await new Promise(r => setTimeout(r, 500));
    await expect(tip).toBe(null);
  });

  test('"+2" shows the others with their names; Escape goes back; they stay what they are', async ({ mount, user, expect }) => {
    const g = await mount(GROUP('max="3" aria-label="Team"')), more = $(g, '.more'), panel = $(g, '.panel');
    let pressed = '';
    g.children[4].setAttribute('pressable', '');
    g.addEventListener('click', e => { if (e.target.localName === 'forgo-avatar') pressed = e.target.getAttribute('name'); });
    more.focus();
    await user.press('Enter');
    await expect(() => [more.getAttribute('aria-expanded'), [...panel.querySelectorAll('.person > span')].map(s => s.textContent), g.children[3].checkVisibility()]).toEqual(['true', ['Radia Perlman', 'Alan Turing'], true]);
    await expect(g).toHaveNoA11yViolations();
    await user.press('Escape');
    await expect(() => [more.getAttribute('aria-expanded'), g.shadowRoot.activeElement === more]).toEqual(['false', true]);
    await user.click(more);
    await user.click(panel.querySelectorAll('.person > span')[1]);
    await expect(() => pressed).toBe('Alan Turing');
    g.children[4].remove();
    g.children[3].remove();
    await expect(() => [more.hidden, more.getAttribute('aria-expanded')]).toEqual([true, 'false']);
  });
});
