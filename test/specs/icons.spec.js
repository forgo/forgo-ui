/**
 * The icons that aren't built in: src/icons (Lucide's, auto.js, find.js) and components/icon/draw.js (added ones, also late).
 */
import '../../src/index.js';
import { addIcons, loadIcons, renderIcon } from '../../src/index.js';
import { icons } from '../../src/components/icon/registry.js';
import { findIcons, formerly, CATEGORIES } from '../../src/icons/find.js';
import { suite } from '../harness/core.js';

const DOT = '<circle cx="12" cy="12" r="3"/>';
let made = 0;
const fresh = () => `test-icon-${made++}`;
const svg = host => host.shadowRoot.querySelector('svg');
const heard = async run => { const warn = console.warn, said = []; console.warn = (...a) => said.push(a.join(' ')); try { await run(said); } finally { console.warn = warn; } return said; };

suite('icons', ({ test, each }) => {
  test('one imported by itself can be used by name, and gives its drawing', async ({ mount, expect }) => {
    const { default: drawing } = await import('../../src/icons/rocket.js');
    const host = await mount('<forgo-icon name="rocket"></forgo-icon>');
    await expect(svg(host).childElementCount).toBe(4);
    await expect(renderIcon('rocket')).toContain(drawing);
  });

  test('one that is built in as well changes nothing', async ({ expect }) => {
    const before = icons.trash();
    await expect((await import('../../src/icons/trash.js')).default).toBe(before);
    await expect(icons.trash()).toBe(before);
  });

  /* every component that draws an icon by a name of yours */
  const TAKERS = {
    'forgo-icon': n => `<forgo-icon name="${n}"></forgo-icon>`,
    'forgo-icon-button': n => `<forgo-icon-button icon="${n}" label="A"></forgo-icon-button>`,
    'forgo-alert': n => `<forgo-alert icon="${n}">A</forgo-alert>`,
    'forgo-avatar': n => `<forgo-avatar icon="${n}" name="A"></forgo-avatar>`,
    'forgo-empty': n => `<forgo-empty icon="${n}" heading="A"></forgo-empty>`,
    'forgo-step': n => `<forgo-steps aria-label="A"><forgo-step icon="${n}" heading="A"></forgo-step></forgo-steps>`,
  };
  each(Object.keys(TAKERS).map(tag => ({ tag })), r => `${r.tag}: an icon added later shows then, and nothing moves`, async ({ mount, expect }, { tag }) => {
    const name = fresh(), box = await mount(`<div>${TAKERS[tag](name)}</div>`), host = box.querySelector(tag), before = host.getBoundingClientRect();
    const drawn = () => [...host.shadowRoot.querySelectorAll('svg')].some(s => s.innerHTML.includes('r="3"'));
    await expect(drawn).toBe(false);
    addIcons({ [name]: DOT });
    await expect(drawn).toBe(true);
    const after = host.getBoundingClientRect();
    await expect([after.width, after.height]).toEqual([before.width, before.height]);
  });

  test('an open menu shows a late one too', async ({ mount, expect }) => {
    const name = fresh(), menu = await mount(`<forgo-menu><button>Menu</button><forgo-menu-item icon="${name}">A</forgo-menu-item></forgo-menu>`);
    menu.show();
    addIcons({ [name]: DOT });
    await expect(() => menu.shadowRoot.querySelectorAll('circle').length).toBe(1);
    menu.hide();
  });

  test('made and named before it is in the page, drawn while it is not', async ({ mount, expect }) => {
    const name = fresh(), box = await mount('<div></div>'), icon = document.createElement('forgo-icon');
    icon.setAttribute('name', name);
    box.append(icon);
    icon.remove();
    addIcons({ [name]: DOT });
    await expect(svg(icon).childElementCount).toBe(1);
  });

  test('a name changed while its icon was awaited keeps the new one', async ({ mount, expect }) => {
    const name = fresh(), host = await mount(`<forgo-icon name="${name}"></forgo-icon>`);
    host.setAttribute('name', 'check');
    addIcons({ [name]: DOT });
    await expect(svg(host).innerHTML).toContain('M20 6');
  });

  test('fit holds for one that comes late', async ({ mount, expect }) => {
    const name = fresh(), host = await mount(`<forgo-icon name="${name}" fit="contain"></forgo-icon>`);
    addIcons({ [name]: DOT });
    await expect(svg(host).getAttribute('preserveAspectRatio')).toBe('xMidYMid meet');
  });

  test('loadIcons: asked once for each name, the newest first, and the next one if it has none', async ({ mount, expect }) => {
    const name = fresh(), asked = [];
    loadIcons(n => { if (n === name) asked.push('old'); return n === name ? DOT : undefined; });
    loadIcons(async n => { if (n === name) asked.push('new'); });
    const box = await mount(`<div><forgo-icon name="${name}"></forgo-icon><forgo-icon name="${name}"></forgo-icon></div>`);
    await expect(() => [...box.children].map(i => svg(i).childElementCount)).toEqual([1, 1]);
    await expect(asked).toEqual(['new', 'old']);
  });

  test('loadIcons: a loader that comes later still gets the names that wait, and one that throws stops nobody', async ({ mount, expect }) => {
    const said = await heard(async () => {
      const name = fresh(), host = await mount(`<forgo-icon name="${name}"></forgo-icon>`);
      loadIcons(n => { if (n === name) throw new Error('offline'); });
      loadIcons(n => (n === name ? DOT : undefined));
      await expect(() => svg(host).childElementCount).toBe(1);
      await expect(() => host.isConnected).toBe(true);
    });
    await expect(said.filter(s => /offline/.test(s)).length).toBe(1);
  });

  test('a name nobody has is said once, in the console', async ({ mount, expect }) => {
    const name = fresh();
    const said = await heard(async list => {
      await mount(`<div><forgo-icon name="${name}"></forgo-icon><forgo-icon name="${name}"></forgo-icon></div>`);
      await expect(() => list.filter(s => s.includes(name)).length, { timeout: 5000 }).toBe(1);
    });
    await expect(said.filter(s => s.includes(name)).length).toBe(1);
  });

  test('names every object has are no icons', async ({ mount, expect }) => {
    const host = await mount('<forgo-icon name="constructor"></forgo-icon>');
    await expect(svg(host).childElementCount).toBe(0);
  });

  test('auto.js: any name loads its file; an old name says the new one; a path goes nowhere', async ({ mount, expect }) => {
    const said = await heard(async list => {
      await import('../../src/icons/auto.js');
      const box = await mount('<div><forgo-icon name="telescope"></forgo-icon><forgo-icon name="home"></forgo-icon><forgo-icon name="../components/icon/icon"></forgo-icon></div>');
      await expect(() => svg(box.children[0]).childElementCount).toBe(7);
      await expect(() => list.some(s => s.includes('"home" is called "house"')), { timeout: 5000 }).toBe(true);
      await expect([1, 2].map(i => svg(box.children[i]).childElementCount)).toEqual([0, 0]);
    });
    await expect(said.some(s => /Failed to fetch/.test(s))).toBe(false);
  });

  test('all.js: has the drawing of every name, and leaves yours alone', async ({ expect }) => {
    addIcons({ ghost: DOT });
    await import('../../src/icons/all.js');
    await expect(findIcons().filter(i => !Object.hasOwn(icons, i.name)).map(i => i.name)).toEqual([]);
    await expect(icons.ghost()).toBe(DOT);
  });

  test('every drawing is only shapes', async ({ expect }) => {
    await import('../../src/icons/all.js');
    const box = document.createElement('template'), odd = [];
    for (const { name } of findIcons()) {
      box.innerHTML = renderIcon(name);
      for (const n of box.content.querySelectorAll('svg *')) if (!/^(path|rect|circle|line|ellipse|polyline|polygon)$/.test(n.localName) || [...n.attributes].some(a => /^on|href|style/.test(a.name))) odd.push(name);
      if (!box.content.querySelector('svg > *')) odd.push(name);
    }
    await expect(odd).toEqual([]);
  });

  each([['money', 'wallet'], ['HOME', 'house'], ['arrow up', 'arrow-up'], ['rocket', 'rocket'], ['settings', 'settings'], ['$', 'dollar']].map(([q, name]) => ({ q, name })), r => `findIcons("${r.q}") has ${r.name} near the top`, async ({ expect }, { q, name }) => {
    await expect(findIcons(q).slice(0, 5).some(i => i.name.includes(name) || i.words.includes(name))).toBe(true);
  });

  test('findIcons: by category, nothing for nonsense, all of them without a word', async ({ expect }) => {
    await expect(findIcons('', { category: 'weather' }).every(i => i.categories.includes('weather'))).toBe(true);
    await expect(Object.keys(CATEGORIES).filter(category => !findIcons('', { category }).length)).toEqual([]);
    await expect(findIcons('qqqzz')).toEqual([]);
    await expect(findIcons().length > 2000).toBe(true);
    await expect(formerly('home')).toBe('house');
    await expect(formerly('house')).toBe(undefined);
  });
});
