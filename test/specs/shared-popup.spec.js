import '../../src/index.js';
import { suite } from '../harness/core.js';

/* every component with a popup: how to make one, and its panel */
const POPUPS = {
  'forgo-popover': ['<forgo-popover label="P"><button>Open</button><p>Hi</p></forgo-popover>', '.panel'],
  'forgo-menu': ['<forgo-menu><button>Open</button><forgo-menu-item>Edit</forgo-menu-item></forgo-menu>', '.panel'],
  'forgo-tooltip': ['<forgo-tooltip text="Hint"></forgo-tooltip>', '.tip'],
  'forgo-phone-input': ['<forgo-phone-input aria-label="P" country="GB"></forgo-phone-input>', '.forgo-combo-dropdown'],
  'forgo-select': ['<forgo-select aria-label="S"><option value=a>A</option><option value=b>B</option></forgo-select>', '.forgo-combo-dropdown'],
  'forgo-multiselect': ['<forgo-multiselect aria-label="M"><option value=a>A</option></forgo-multiselect>', '.forgo-combo-dropdown'],
  'forgo-tags': ['<forgo-tags aria-label="T"><option value=a>A</option></forgo-tags>', '.forgo-combo-dropdown'],
  'forgo-creatable': ['<forgo-creatable aria-label="C"></forgo-creatable>', '.forgo-combo-dropdown'],
  'forgo-combobox': ['<forgo-combobox aria-label="C"><option>Apple</option></forgo-combobox>', '.list'],
  'forgo-date-picker': ['<forgo-date-picker aria-label="D"></forgo-date-picker>', '.dialog'],
  'forgo-time-picker': ['<forgo-time-picker aria-label="T"></forgo-time-picker>', '.dialog'],
  'forgo-datetime-picker': ['<forgo-datetime-picker aria-label="M"></forgo-datetime-picker>', '.dialog'],
  'forgo-color-swatch': ['<forgo-color-swatch label="Color"></forgo-color-swatch>', '.panel'],
};
const FIELDS = new Set(['forgo-select', 'forgo-multiselect', 'forgo-tags', 'forgo-creatable', 'forgo-combobox', 'forgo-phone-input', 'forgo-date-picker', 'forgo-time-picker', 'forgo-datetime-picker']);
const rows = Object.entries(POPUPS).map(([tag, [html, panel]]) => ({ tag, html, panel }));
const frames = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));

/* room on every side; `css` goes on the wrapper */
const place = (mount, html, css = '') => mount(`<div style="padding:200px;${css}"><div style="width:240px">${html}</div></div>`);
const box = el => el.getBoundingClientRect();
/* gap between the panel and what it hangs from */
const gapOf = (host, panel) => {
  const a = host._floating || host._listbox._floating;
  const p = box(panel), t = box(a.anchor);
  return Math.round((panel.dataset.placement.startsWith('top') ? t.top - p.bottom : p.top - t.bottom) * 10) / 10;
};
const near = v => Math.round(v);

suite('shared/popup', ({ test, each }) => {
  each(rows, r => `${r.tag}: show / hide / toggle, the open property and attribute, one event each`, async ({ mount, expect }, { tag, html }) => {
    const wrap = await place(mount, html);
    const host = wrap.querySelector(tag), log = [], outside = [];
    for (const t of ['open', 'close']) { host.addEventListener(t, () => log.push(t)); wrap.addEventListener(t, () => outside.push(t)); }
    host.show();
    await expect(() => [host.open, host.hasAttribute('open'), host.matches(':state(open)')]).toEqual([true, true, true]);
    host.hide();
    await expect(() => [host.open, host.hasAttribute('open')]).toEqual([false, false]);
    host.toggle();
    await expect(() => host.open).toBe(true);
    host.open = false;
    host.setAttribute('open', '');
    await expect(() => host.open).toBe(true);
    host.removeAttribute('open');
    await expect(() => host.open).toBe(false);
    await expect(() => log).toEqual(['open', 'close', 'open', 'close', 'open', 'close']);
    await expect(() => outside).toEqual([]);                       // like a dialog's, they stay on the element
  });

  each(rows, r => `${r.tag}: the gap is the theme's, then its own; built in, fields touch`, async ({ mount, expect }, { tag, html, panel }) => {
    const wrap = await place(mount, html);
    const host = wrap.querySelector(tag);
    const at = async () => { host.show(); await frames(); const p = host.shadowRoot.querySelector(panel), g = gapOf(host, p); host.hide(); return g; };
    await expect(near(await at())).toBe(FIELDS.has(tag) ? -1 : tag === 'forgo-tooltip' ? 6 : 4);     // -1: the borders share a line
    wrap.style.setProperty('--forgo-popup-gap', '10px');
    await expect(near(await at())).toBe(10);
    wrap.style.setProperty(`--${/^forgo-(date|time|datetime)-picker$/.test(tag) ? 'forgo-date-picker' : tag}-popup-gap`, '1rem');
    await expect(near(await at())).toBe(16);
  });

  each(['forgo-select', 'forgo-multiselect', 'forgo-tags', 'forgo-creatable', 'forgo-combobox'].map(tag => ({ tag })), r => `${r.tag}: popup-width — the field's, wider, narrower, its content's, or the theme's`, async ({ mount, expect }, { tag }) => {
    const long = 'A rather long option that needs far more room than its field has';
    const wrap = await place(mount, `<${tag} aria-label="X" width="120" value=""><option value="a">${long}</option></${tag}>`);
    const host = wrap.querySelector(tag), p = host.shadowRoot.querySelector(POPUPS[tag][1]);
    const at = async w => { if (w == null) host.removeAttribute('popup-width'); else host.setAttribute('popup-width', w); host.show(); await frames(); const r = Math.round(box(p).width); host.hide(); return r; };
    await expect([await at(null), await at('match'), await at('260'), await at('90px')]).toEqual([120, 120, 260, 90]);
    if (tag !== 'forgo-creatable') await expect((await at('content')) > 260).toBe(true);     // it lists what was typed, not options
    wrap.style.setProperty('--forgo-popup-width', '200px');
    await expect(await at(null)).toBe(200);
    wrap.style.setProperty(`--${tag}-popup-width`, '220px');
    await expect(await at(null)).toBe(220);
  });

  test('joined: only corners that face each other go square; past the joined distance none do', async ({ mount, expect }) => {
    const wrap = await place(mount, POPUPS['forgo-select'][0], '--forgo-radius-control:6px;--forgo-radius-panel:6px');
    const host = wrap.querySelector('forgo-select');
    const corners = el => { const s = getComputedStyle(el); return [s.borderTopLeftRadius, s.borderTopRightRadius, s.borderBottomRightRadius, s.borderBottomLeftRadius].map(parseFloat).join(' '); };
    const both = async () => { host.show(); await frames(); const r = [corners(host.shadowRoot.querySelector('.forgo-combo')), corners(host.shadowRoot.querySelector('.forgo-combo-dropdown'))]; host.hide(); return r; };
    await expect(await both()).toEqual(['6 6 0 0', '0 0 6 6']);
    wrap.style.setProperty('--forgo-popup-gap', '4px');
    await expect(await both()).toEqual(['6 6 6 6', '6 6 6 6']);
    wrap.style.setProperty('--forgo-popup-joined-distance', '4px');
    await expect(await both()).toEqual(['6 6 0 0', '0 0 6 6']);
    wrap.style.setProperty('--forgo-popup-joined-radius', '2px');
    await expect(await both()).toEqual(['6 6 2 2', '2 2 6 6']);
    await expect(() => corners(host.shadowRoot.querySelector('.forgo-combo'))).toBe('6 6 6 6');      // closed: its own again
  });

  test('joined, opening upward: the other corners; a panel wider than its field keeps its far corner', async ({ mount, expect }) => {
    const wrap = await mount(`<div style="position:fixed;left:200px;bottom:4px;--forgo-radius-control:6px;--forgo-radius-panel:6px"><forgo-date-picker aria-label="D"></forgo-date-picker></div>`);
    const host = wrap.querySelector('forgo-date-picker');
    host.show();
    await frames();
    const s = getComputedStyle(host.shadowRoot.querySelector('.dialog'));
    await expect(() => host.shadowRoot.querySelector('.dialog').dataset.placement).toBe('top-start');
    await expect([s.borderBottomLeftRadius, s.borderBottomRightRadius]).toEqual(['0px', '6px']);
  });

  test('the shadow stops at the field: the panel is clipped along the edge that faces it', async ({ mount, expect }) => {
    const wrap = await place(mount, POPUPS['forgo-select'][0], '--forgo-popup-gap: 5px');
    const host = wrap.querySelector('forgo-select');
    host.show();
    await expect(() => getComputedStyle(host.shadowRoot.querySelector('.forgo-combo-dropdown')).clipPath).toBe('inset(-5px -64px -64px)');
    const tip = await mount('<forgo-tooltip text="Said" style="--forgo-popup-shadow:0 10px 32px black"><button>x</button></forgo-tooltip>');
    tip.show();
    await expect(() => [tip.open, getComputedStyle(tip._panel).clipPath]).toEqual([true, 'none']);       // it floats over things: no straight edge in its shadow
  });

  test('a list held to the room below scrolls inside instead of covering its field', async ({ mount, expect }) => {
    const opts = Array.from({ length: 40 }, (_, i) => `<option>Item ${i}</option>`).join('');
    const wrap = await mount(`<div style="position:fixed;left:100px;top:45vh;width:240px;--forgo-combobox-list-max-h:2000px"><forgo-combobox aria-label="C">${opts}</forgo-combobox></div>`);
    const host = wrap.querySelector('forgo-combobox');
    host.show();
    await frames();
    const p = box(host.shadowRoot.querySelector('.list')), f = box(host), list = host.shadowRoot.querySelector('.listbox');
    await expect(p.top >= f.bottom - 1 || p.bottom <= f.top + 1).toBe(true);
    await expect(p.bottom <= innerHeight && p.top >= 0).toBe(true);
    await expect(list.scrollHeight > list.clientHeight).toBe(true);
  });

  test('a select inside a popover: Escape closes the select first, then the popover', async ({ mount, user, expect }) => {
    await place(mount, `<forgo-popover label="P"><button id=t>Open</button><div style="width:200px">${POPUPS['forgo-select'][0]}</div></forgo-popover>`);
    const pop = document.querySelector('forgo-popover'), sel = document.querySelector('forgo-select');
    await user.click('#t');
    await user.click(() => sel);
    await expect(() => [pop.open, sel.open]).toEqual([true, true]);
    await user.press('Escape');
    await expect(() => [pop.open, sel.open]).toEqual([true, false]);
    await user.press('Escape');
    await expect(() => pop.open).toBe(false);
  });

  test('<forgo-popover open> in the markup starts open; a disabled select refuses', async ({ mount, expect }) => {
    const wrap = await place(mount, '<forgo-popover open label="P"><button>x</button><p>Hi</p></forgo-popover><forgo-select disabled aria-label="S"><option>A</option></forgo-select>');
    await expect(() => wrap.querySelector('forgo-popover').open).toBe(true);
    const sel = wrap.querySelector('forgo-select');
    sel.setAttribute('open', '');
    await expect(() => [sel.open, sel.hasAttribute('open')]).toEqual([false, false]);
  });
});
