/**
 * The keyboard's focus, on everything you can tab to, in every look: one line, that you can see
 * (3:1 against what it's drawn on), never the browser's own, never two, never cut off.
 */
import '../../src/index.js';
import { suite } from '../harness/core.js';
import { READY } from '../../docs/palettes.js';
import { mix, themeVars } from '../../docs/theme-make.js';
import { putOn } from '../../docs/theme-drift.js';
import { deepActive } from '../../src/shared/tabbables.js';

const OPT = '<option value="a">Alpha</option><option value="b">Bravo</option>';
/* each in a box that scrolls and has no room to spare, as in a side bar or a narrow panel */
const PAGE = [
  '<forgo-button>Go</forgo-button>', '<forgo-avatar name="Ada" pressable></forgo-avatar>', '<forgo-table sortable striped variant="outline"><table><caption>Orders</caption><thead><tr><th>Typography</th><th>Total</th></tr></thead><tbody><tr><td>Gypsy</td><td>21</td></tr><tr><td>Jargon</td><td>9</td></tr></tbody></table></forgo-table>', '<forgo-button variant="solid" intent="accent">Go</forgo-button>', '<forgo-icon-button icon="x" label="x"></forgo-icon-button>', '<forgo-copy-button value="x"></forgo-copy-button>',
  '<forgo-input aria-label="i"></forgo-input>', '<forgo-textarea aria-label="t"></forgo-textarea>', '<forgo-number-field aria-label="n"></forgo-number-field>', '<forgo-phone-input aria-label="ph" country="GB"></forgo-phone-input>', '<forgo-pin-input aria-label="p"></forgo-pin-input>',
  `<forgo-select aria-label="s">${OPT}</forgo-select>`, `<forgo-multiselect aria-label="m">${OPT}</forgo-multiselect>`, `<forgo-combobox aria-label="c">${OPT}</forgo-combobox>`, '<forgo-tags aria-label="g"></forgo-tags>', `<forgo-creatable aria-label="r">${OPT}</forgo-creatable>`,
  '<forgo-date-picker aria-label="d"></forgo-date-picker>', '<forgo-checkbox checked>C</forgo-checkbox>', '<forgo-switch>S</forgo-switch>', `<forgo-radio-group aria-label="r" value="a">${OPT}</forgo-radio-group>`, `<forgo-segmented aria-label="v" value="a">${OPT}</forgo-segmented>`,
  '<forgo-slider aria-label="l" value="4"></forgo-slider>', '<forgo-color-swatch aria-label="w"></forgo-color-swatch>', '<forgo-color-picker aria-label="k" palette="red, blue"></forgo-color-picker>', '<forgo-file-drop aria-label="f"></forgo-file-drop>', '<forgo-code-editor aria-label="e" style="height:60px"></forgo-code-editor>',
  '<forgo-tabs-line value="a"><forgo-tab value="a">A</forgo-tab><forgo-tab value="b">B</forgo-tab></forgo-tabs-line>', '<forgo-tabs-box value="a"><forgo-tab value="a">A</forgo-tab><forgo-tab value="b">B</forgo-tab></forgo-tabs-box>', '<forgo-tabs-folder value="a"><forgo-tab value="a">A</forgo-tab><forgo-tab value="b">B</forgo-tab></forgo-tabs-folder>',
  '<forgo-tabs-line value="a"><forgo-tab value="a" panel="focus-panel">A</forgo-tab></forgo-tabs-line><div class="cuts" style="overflow:auto"><div id="focus-panel">Only words</div></div>',
  '<forgo-tree aria-label="t"><forgo-tree-item selected>One</forgo-tree-item><forgo-tree-item>Two</forgo-tree-item></forgo-tree>', '<forgo-accordion variant="outline"><forgo-accordion-item heading="H">B</forgo-accordion-item></forgo-accordion>',
  '<forgo-nav aria-label="n"><a href="#1" aria-current="page">Here</a><a href="#2">There</a><forgo-nav-group heading="F" collapsible open><a href="#3">Three</a></forgo-nav-group></forgo-nav>', '<forgo-pagination pages="9" page="3"></forgo-pagination>', '<forgo-breadcrumbs><a href="#a">Home</a><span>Page</span></forgo-breadcrumbs>', '<forgo-calendar aria-label="C" value="2026-03-10"></forgo-calendar>',
  '<forgo-card linked><a slot="header" href="#c">Card</a>Words</forgo-card>',
  '<forgo-splitter label="s" style="height:60px"><div slot="start">a</div><div slot="end">b</div></forgo-splitter>', '<forgo-tooltip text="tip"></forgo-tooltip>', '<forgo-prose><p>A <a href="#p">link</a></p></forgo-prose>',
  '<a href="#own">A link of yours</a>', '<button>A button of yours</button>',
].map(m => `<div class="tight">${m}</div>`).join('');

const pen = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d', { willReadFrequently: true });
const paint = layers => { pen.clearRect(0, 0, 1, 1); for (const c of layers) { pen.fillStyle = c; pen.fillRect(0, 0, 1, 1); } return [...pen.getImageData(0, 0, 1, 1).data]; };
const lum = rgb => { const [r, g, b] = rgb.map(v => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const ratio = (a, b) => { const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x); return (hi + 0.05) / (lo + 0.05); };
const up = n => n.assignedSlot || n.parentElement || n.getRootNode().host || null;
const backs = el => { const out = []; for (let n = el; n; n = up(n)) if (getComputedStyle(n).display !== 'contents') out.unshift(getComputedStyle(n).backgroundColor); return out; };
const COLOR = /(?:rgba?|color|oklch|oklab|lab)\([^()]*(?:\([^()]*\)[^()]*)*\)/g;
const CSSOF = ['boxShadow', 'borderTopColor', 'borderBottomColor', 'borderBottomWidth', 'backgroundColor'];
const styleOf = n => { const s = getComputedStyle(n); return CSSOF.map(p => s[p]); };

/* everything near the focused thing that could show it: itself, what's around it in its component, what it marks */
function near(a) {
  const out = [];
  for (let n = a; n && !n.classList?.contains('tight'); n = up(n)) out.push(n);
  for (const root of [a, a.shadowRoot, a.getRootNode()]) if (root && root !== document) out.push(...(root.querySelectorAll?.('[data-focus-ring], .tab, .row, .box') ?? []));
  return [...new Set(out)];
}
function judge(a, rest) {
  const wrong = [], all = near(a);
  const lines = all.filter(n => { const s = getComputedStyle(n); return s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) > 0 && paint([s.outlineColor])[3] > 0; });
  if (lines.some(n => getComputedStyle(n).outlineStyle === 'auto')) wrong.push('the browser\'s own ring');
  const changed = all.filter(n => rest.has(n) && styleOf(n).join() !== rest.get(n).join());
  if (lines.length > 1) wrong.push(`${lines.length} lines`);
  if (lines.length && changed.some(n => styleOf(n)[0] !== rest.get(n)[0])) wrong.push('a line and a shadow');
  let best = 1;
  for (const n of lines) {
    const s = getComputedStyle(n), off = parseFloat(s.outlineOffset), out = off + parseFloat(s.outlineWidth), behind = backs(off < 0 ? n : up(n));
    best = Math.max(best, ratio(paint(behind), paint([...behind, s.outlineColor])));
    const r = n.getBoundingClientRect();
    for (let c = up(n); c && !c.classList?.contains('page'); c = up(c)) {
      const cs = getComputedStyle(c);
      if (cs.display === 'contents' || cs.overflow === 'visible' || cs.overflow === 'visible visible') continue;
      const b = c.getBoundingClientRect(), slack = 0.6;
      if (r.left - out < b.left - slack || r.right + out > b.right + slack || r.top - out < b.top - slack || r.bottom + out > b.bottom + slack) { if (!c.classList.contains('tight')) wrong.push(`cut off by .${c.className || c.localName}`); break; }
    }
  }
  for (const n of changed) { const behind = backs(up(n)); for (const c of styleOf(n).join(' ').match(COLOR) ?? []) best = Math.max(best, ratio(paint(behind), paint([...behind, c]))); }
  if (best < 2.95) wrong.push(`can't be seen (${best.toFixed(1)}:1)`);
  return wrong;
}

const LOOKS = [['as shipped', 'light'], ['as shipped', 'dark'], ...Object.keys(READY).flatMap(l => [[l, 'light'], [l, 'dark']])].map(([look, mode]) => ({ look, mode }));
suite('focus', ({ test, each }) => {
  each(LOOKS, r => `${r.look}, ${r.mode}: one line wherever you tab, seen and whole`, async ({ mount, user, expect }, { look, mode }) => {
    const own = document.head.appendChild(Object.assign(document.createElement('link'), { rel: 'stylesheet', href: '../theme/default-theme.css' }));
    await new Promise(r => { own.onload = own.onerror = r; });
    try {
      const box = await mount(`<div class="page" data-theme="${mode}" style="color-scheme:${mode};padding:12px;width:420px;background:var(--forgo-bg)"><button id=first>first</button>${PAGE}<button id=last>last</button></div>`);
      if (READY[look]) putOn(box, themeVars(mix(READY[look])));
      box.style.colorScheme = mode;
      await new Promise(r => setTimeout(r, 300));
      const rest = new Map(), wrong = [];
      const walk = n => { for (const k of (n.shadowRoot ?? n).querySelectorAll('*')) { rest.set(k, styleOf(k)); if (k.shadowRoot) walk(k); } };
      walk(box);
      box.querySelector('#first').focus();
      let stops = 0;
      for (; stops < 100; stops++) {
        if (deepActive().getRootNode().host?.localName === 'forgo-code-editor') await user.press('Escape');      // Tab writes a tab in there
        await user.press('Tab');
        const a = deepActive();
        if (a.id === 'last') break;
        await Promise.all(near(a).flatMap(n => n.getAnimations()).map(x => { x.finish?.(); }));
        await new Promise(r => setTimeout(r, 20));
        const said = judge(a, rest), host = a.closest('.tight') ? a : a.getRootNode().host;
        for (const w of said) wrong.push(`${host?.localName ?? ''} ${a.className || a.localName}: ${w}`);
      }
      if (stops < 40 || stops > 99) wrong.push(`${stops} stops`);
      await expect([...new Set(wrong)]).toEqual([]);
    } finally { own.remove(); }
  }, { timeout: 30000 });

  /* Firefox makes any box that scrolls a stop for Tab: in a list, its rows are the stop */
  const LONG = Array.from({ length: 60 }, (_, i) => `<option value="${i}">Row ${i}</option>`).join('');
  const LISTS = {
    select: `<forgo-select aria-label="s">${LONG}</forgo-select>`, multiselect: `<forgo-multiselect aria-label="m">${LONG}</forgo-multiselect>`, combobox: `<forgo-combobox aria-label="c">${LONG}</forgo-combobox>`, tags: `<forgo-tags aria-label="t">${LONG}</forgo-tags>`,
    'time-picker': '<forgo-time-picker aria-label="t" range></forgo-time-picker>', 'datetime-picker': '<forgo-datetime-picker aria-label="d" range></forgo-datetime-picker>', command: `<forgo-command>${LONG}</forgo-command>`,
    menu: `<forgo-menu><button>Go</button>${'<forgo-menu-item>Row</forgo-menu-item>'.repeat(60)}</forgo-menu>`,
    tabs: `<forgo-tabs-line value="1" overflow="scroll">${Array.from({ length: 30 }, (_, i) => `<forgo-tab value="${i}">Tab number ${i}</forgo-tab>`).join('')}</forgo-tabs-line>`,
  };
  each(Object.keys(LISTS).flatMap(name => ['Tab', 'Shift+Tab'].map(key => ({ name, key }))), r => `${r.name}, long: ${r.key} never stops at the box that scrolls`, async ({ mount, user, expect }, { name, key }) => {
    await mount(`<div style="width:400px"><button id=before>b</button>${LISTS[name]}<button id=after>a</button><button>z</button></div>`);
    const h = document.querySelector(`forgo-${name === 'tabs' ? 'tabs-line' : name}`), stops = [];
    if (h.show) h.show(); else h.querySelector('[selected]').focus();
    await new Promise(r => setTimeout(r, 120));
    for (let i = 0; i < 7; i++) {
      const a = deepActive();
      if (a.id === 'before' || a.id === 'after') break;
      if (/auto|scroll/.test(getComputedStyle(a).overflowY) && a.localName !== 'textarea') stops.push(a.className);
      await user.press(key);
    }
    await expect(stops).toEqual([]);
  });

  test('one color, width and distance for all of it, on any element', async ({ mount, user, expect }) => {
    const box = await mount('<div style="--forgo-focus-color: rgb(1, 2, 3); --forgo-focus-width: 5px; --forgo-focus-offset: 7px"><button id=first>x</button><forgo-button>B</forgo-button><forgo-checkbox>C</forgo-checkbox><forgo-input aria-label="i"></forgo-input></div>');
    box.firstElementChild.focus();
    for (const sel of ['button', '.control']) {
      await user.press('Tab');
      const s = getComputedStyle(deepActive());
      await expect([s.outlineColor, s.outlineWidth, s.outlineOffset]).toEqual(['rgb(1, 2, 3)', '5px', '7px']);
    }
    await user.press('Tab');
    await expect(() => getComputedStyle(box.lastElementChild.shadowRoot.querySelector('.control')).borderTopColor).toBe('rgb(1, 2, 3)');
  });

  test('a search inside a list is a row of it: no box, no ring of its own', async ({ mount, user, expect }) => {
    const h = await mount(`<forgo-multiselect searchable aria-label="m">${OPT}</forgo-multiselect>`);
    await user.click(h.shadowRoot.querySelector('[role=combobox]'));
    const field = h.shadowRoot.querySelector('.forgo-combo-search-field');
    await expect(() => h.shadowRoot.activeElement?.getRootNode() === h.shadowRoot && field.contains(h.shadowRoot.activeElement)).toBe(true);
    const s = () => [getComputedStyle(field), getComputedStyle(h.shadowRoot.activeElement)];
    await expect(() => s().map(x => [x.boxShadow, x.outlineStyle, x.borderTopWidth])).toEqual([['none', 'none', '0px'], ['none', 'none', '0px']]);
  });
});
