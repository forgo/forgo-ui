import '../../src/index.js';
import { suite } from '../harness/core.js';
import { a11yContract } from '../harness/conformance.js';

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
    await expect(() => [shown(), more().firstChild.textContent, more().lastChild.textContent]).toEqual([3, '+2', 'and 2 more: Radia Perlman, Alan Turing']);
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
});
