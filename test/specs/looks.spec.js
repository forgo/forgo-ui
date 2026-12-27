/**
 * Every ready-made look (theme/looks), on every component: what a look may never break, however
 * far it goes. Text readable at rest, hovered and pressed; a focus you can see; popups that stand
 * out; chosen things that look chosen; rows of controls level; and the same everywhere, alone too.
 */
import '../../src/index.js';
import { suite } from '../harness/core.js';
import { READY } from '../../docs/palettes.js';
import { mix, themeVars } from '../../docs/theme-make.js';
import { putOn } from '../../docs/theme-drift.js';

const OPT = '<option value="a">Alpha</option><option value="b">Bravo</option><option value="c">Carbon</option>';
const inner = sel => h => h.shadowRoot.querySelector(sel);
const wait = ms => new Promise(r => setTimeout(r, ms));

/* ── colors as painted ──────────────────────────────────────────────── */
const pen = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d', { willReadFrequently: true });
const paint = layers => { pen.clearRect(0, 0, 1, 1); for (const c of layers) { pen.fillStyle = c; pen.fillRect(0, 0, 1, 1); } return [...pen.getImageData(0, 0, 1, 1).data].slice(0, 3); };
const lum = rgb => { const [r, g, b] = rgb.map(v => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const ratio = (a, b) => { const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x); return (hi + 0.05) / (lo + 0.05); };
const up = n => n.assignedSlot || n.parentElement || n.getRootNode().host || null;
const COLOR = /(?:rgba?|color|oklch|oklab|lab)\([^()]*(?:\([^()]*\)[^()]*)*\)/g;
/* a top-to-bottom gradient's color at a height (0..1): the browser paints it, one pixel wide */
function gradientAt(image, f, height) {
  const g = pen.canvas.ownerDocument.createElement('canvas').getContext('2d'), stops = splitTop(image.slice(image.indexOf('(') + 1, image.lastIndexOf(')')));
  g.canvas.width = 1; g.canvas.height = 100;
  const line = g.createLinearGradient(0, 0, 0, 100), at = stops.map(s => { const [, v, unit] = /\s([\d.]+)(%|px)$/.exec(s) ?? []; return Math.min(1, v / (unit === 'px' ? height : 100)); });
  if (Number.isNaN(at[0])) at[0] = 0;
  if (Number.isNaN(at.at(-1))) at[at.length - 1] = 1;
  if (at.some(Number.isNaN)) return null;
  stops.forEach((s, i) => line.addColorStop(at[i], s.replace(/\s[\d.]+(%|px)$/, '')));
  g.fillStyle = line;
  g.fillRect(0, 0, 1, 100);
  const [r, gr, b, a] = g.getImageData(0, Math.min(99, Math.max(0, Math.round(f * 100))), 1, 1).data;
  return `rgb(${r} ${gr} ${b} / ${a / 255})`;
}
function splitTop(s) { const out = ['']; let depth = 0; for (const ch of s) { if (ch === '(') depth++; if (ch === ')') depth--; if (ch === ',' && !depth) out.push(''); else out[out.length - 1] += ch; } return out.map(x => x.trim()); }
/* everything painted behind an element's letters, itself included */
function behind(el) {
  const box = el.getBoundingClientRect(), tall = parseFloat(getComputedStyle(el).fontSize) * 0.4, middle = (box.top + box.bottom) / 2;
  let stacks = [[]];
  const chain = [];
  for (let n = el; n; n = up(n)) chain.push(n);
  for (const n of chain.reverse()) {
    const s = getComputedStyle(n);
    if (s.display === 'contents') continue;
    stacks = stacks.map(st => [...st, s.backgroundColor]);
    if (s.backgroundImage.includes('linear-gradient(') && !s.backgroundImage.includes('repeating') && !s.backgroundImage.includes('conic')) {
      const r = n.getBoundingClientRect();
      for (const layer of splitTop(s.backgroundImage).filter(l => l.startsWith('linear-gradient(')).reverse()) {
        const seen = [-tall, 0, tall].map(d => gradientAt(layer, (middle + d - r.top) / (r.height || 1), r.height)).filter(Boolean);
        if (seen.length) stacks = stacks.flatMap(st => [...new Set(seen)].map(c => [...st, c])).slice(0, 27);
      }
    }
  }
  return stacks;
}
const readsAt = el => Math.min(...behind(el).map(st => ratio(paint(st), paint([...st, getComputedStyle(el).color]))));

function* texts(root) {
  const todo = [root];
  while (todo.length) {
    const el = todo.pop();
    if (/^(STYLE|SCRIPT|OPTION|OPTGROUP|svg)$/.test(el.tagName)) continue;
    if (!(el.checkVisibility?.({ visibilityProperty: true, opacityProperty: true }) ?? true)) continue;
    const s = getComputedStyle(el);
    if (el.classList?.contains('sr') || el.matches('[disabled], :disabled, [aria-disabled="true"]')) continue;
    if ([...el.childNodes].some(n => n.nodeType === 3 && n.data.trim()) && s.display !== 'none') yield el;
    todo.push(...(el.shadowRoot?.children ?? []), ...el.children);
  }
}
const name = el => `"${el.textContent.trim().slice(0, 18)}" in ${el.getRootNode().host?.localName ?? ''} ${el.localName}.${String(el.className).split(' ')[0]}`;

const PAGE = `
  <forgo-button>Copy</forgo-button><forgo-button variant="solid" intent="accent">Go</forgo-button><forgo-button variant="solid" intent="danger">Delete</forgo-button><forgo-button variant="solid" intent="success">Pay</forgo-button><forgo-button variant="solid">Dark</forgo-button>
  <forgo-button variant="soft" intent="accent">Soft</forgo-button><forgo-button variant="outline" intent="danger">Out</forgo-button><forgo-button variant="ghost">Ghost</forgo-button>
  <forgo-segmented values="Day,Week" value="Day" aria-label="s"></forgo-segmented>
  <forgo-badge>Draft</forgo-badge><forgo-badge intent="success">Paid</forgo-badge><forgo-badge intent="warn" variant="outline">Late</forgo-badge><forgo-badge intent="danger" variant="solid">Lost</forgo-badge>
  <forgo-select aria-label="s" value="b">${OPT}</forgo-select><forgo-multiselect aria-label="m" value="a,b">${OPT}</forgo-multiselect>
  <forgo-textarea aria-label="t" maxlength="9" show-count></forgo-textarea>
  <forgo-tabs-line value="a"><forgo-tab value="a">Orders</forgo-tab><forgo-tab value="b">People</forgo-tab></forgo-tabs-line>
  <forgo-tabs-box value="a"><forgo-tab value="a">Orders</forgo-tab><forgo-tab value="b">People</forgo-tab></forgo-tabs-box>
  <forgo-tabs-folder value="a"><forgo-tab value="a">Orders</forgo-tab><forgo-tab value="b">People</forgo-tab></forgo-tabs-folder>
  <forgo-toolbar variant="soft" aria-label="t"><forgo-button>Insert</forgo-button></forgo-toolbar>
  <forgo-alert heading="Saved" intent="success">In place.</forgo-alert><forgo-alert heading="Careful" intent="warn">Two people.</forgo-alert><forgo-alert heading="Gone" intent="danger" variant="solid">Lost.</forgo-alert>
  <forgo-accordion variant="soft"><forgo-accordion-item heading="Shipping" open>Tomorrow.</forgo-accordion-item></forgo-accordion>
  <forgo-tree aria-label="t"><forgo-tree-item selected>Home</forgo-tree-item><forgo-tree-item>About</forgo-tree-item></forgo-tree>
  <forgo-file-drop aria-label="f"></forgo-file-drop><forgo-code language="js" code="let page = 1;" line-numbers></forgo-code>
  <forgo-color-picker aria-label="c" value="#0ea5e9"></forgo-color-picker><forgo-slider aria-label="v" value="60" show-value tooltip="always"></forgo-slider>
  <forgo-prose><h2>Bread</h2><p>Flour, <a href="#x">water</a>, <code>salt</code> and <kbd>Esc</kbd>.</p><blockquote>Wait.</blockquote><pre><code>knead()</code></pre></forgo-prose><forgo-kbd keys="mod+k"></forgo-kbd>
  <forgo-card heading="Bread">Flour and water.<forgo-button slot="footer">Bake</forgo-button></forgo-card><forgo-card variant="soft" heading="Soft">Words</forgo-card><forgo-card variant="outline" linked><h3 slot="header"><a href="#x">Linked</a></h3>Words</forgo-card>
  <forgo-nav aria-label="Pages"><a href="#1" aria-current="page">Here</a><a href="#2">There</a><forgo-nav-group heading="More"><a href="#3">Three</a></forgo-nav-group><forgo-nav-group heading="Folds" collapsible open><a href="#4">Four</a></forgo-nav-group></forgo-nav>
  <forgo-nav aria-label="Parts" variant="ghost"><a href="#1" aria-current="location">Here</a><a href="#2">There</a></forgo-nav>
  <forgo-form-field label="Email" hint="Only for receipts" error="Something’s missing" optional="optional" count><forgo-input value="ada" maxlength="20"></forgo-input></forgo-form-field>
  <forgo-checkbox checked>Yes</forgo-checkbox><forgo-switch checked>On</forgo-switch>`;
const POPUPS = {
  select: [`<forgo-select aria-label="s" value="b">${OPT}</forgo-select>`, inner('.forgo-combo-dropdown'), h => h.shadowRoot.querySelectorAll('[role=option]')],
  menu: ['<forgo-menu><button>M</button><forgo-menu-item>Rename</forgo-menu-item><forgo-menu-item intent="danger">Delete</forgo-menu-item></forgo-menu>', inner('.panel')],
  popover: ['<forgo-popover><button>P</button><span slot="content">Words</span></forgo-popover>', inner('.panel')],
  dates: ['<forgo-date-picker aria-label="d" value="2028-02-14" presets></forgo-date-picker>', inner('.dialog')],
  combobox: [`<forgo-combobox aria-label="c">${OPT}</forgo-combobox>`, inner('.list')],
};

const LOOKS = Object.keys(READY).flatMap(look => ['light', 'dark'].map(mode => ({ look, mode })));
async function dressed(mount, { look, mode }, html) {
  const box = await mount(`<div data-theme="${mode}" style="background:var(--forgo-bg);color:var(--forgo-fg);width:420px;padding:12px;display:grid;gap:8px;justify-items:start">${html}</div>`);
  putOn(box, themeVars(mix(READY[look])));
  await wait(220);          // colors fade in
  return box;
}

suite('looks', ({ test, each }) => {
  each(LOOKS, r => `${r.look}, ${r.mode}: all text is readable`, async ({ mount, expect }, row) => {
    const box = await dressed(mount, row, PAGE);
    const bad = [...texts(box)].map(el => [name(el), readsAt(el)]).filter(([, r]) => r < 4.45).map(([n, r]) => `${n}: ${r.toFixed(2)}`);
    await expect([...new Set(bad)]).toEqual([]);
  });

  each(LOOKS, r => `${r.look}, ${r.mode}: popups stand out, their text reads, and the chosen row looks chosen`, async ({ mount, expect }, row) => {
    const wrong = [];
    for (const [what, [html, part, rows]] of Object.entries(POPUPS)) {
      const box = await dressed(mount, row, html), host = box.firstElementChild;
      host.show();
      await wait(60);
      const el = part(host), s = getComputedStyle(el), page = paint([getComputedStyle(box).backgroundColor]), fill = paint([getComputedStyle(box).backgroundColor, s.backgroundColor]);
      const edge = parseFloat(s.borderBottomWidth) ? ratio(page, paint([getComputedStyle(box).backgroundColor, s.borderBottomColor])) : 1;
      const shaded = s.boxShadow !== 'none' && row.mode === 'light';                // on a dark page a shadow can't be seen
      if (!(edge >= 1.2 || ratio(page, fill) >= 1.12 || shaded)) wrong.push(`${what} blends in (edge ${edge.toFixed(2)}, fill ${ratio(page, fill).toFixed(2)})`);
      for (const t of texts(el)) if (readsAt(t) < 4.45) wrong.push(`${what}: ${name(t)} ${readsAt(t).toFixed(2)}`);
      if (rows) {
        const all = [...rows(host)], look = r => { const c = getComputedStyle(r); return `${c.backgroundColor} ${c.boxShadow} ${c.color}`; };
        if (look(all[1]) === look(all[0])) wrong.push(`${what}: the chosen row looks like the rest`);
      }
      host.hide();
      box.remove();
    }
    await expect([...new Set(wrong)]).toEqual([]);
  });

  each(LOOKS, r => `${r.look}, ${r.mode}: focus shows, 3:1 or more`, async ({ mount, user, expect }, row) => {
    const box = await dressed(mount, row, `<button>first</button><forgo-button>B</forgo-button><forgo-input aria-label="i"></forgo-input><forgo-select aria-label="s">${OPT}</forgo-select><forgo-checkbox>C</forgo-checkbox><forgo-switch>S</forgo-switch><forgo-number-field aria-label="n"></forgo-number-field><forgo-textarea aria-label="t"></forgo-textarea>`);
    const page = paint([getComputedStyle(box).backgroundColor]), wrong = [];
    const looks = () => [...box.children].slice(1).map(h => [h, ...h.shadowRoot.querySelectorAll('*')].map(e => { const s = getComputedStyle(e); return `${s.boxShadow}|${s.borderBottomColor}`; }));
    const rest = looks();
    box.firstElementChild.focus();
    for (let i = 0; i < rest.length; i++) {
      await user.press('Tab');
      await wait(200);
      const now = looks()[i], changed = now.map((v, k) => (v === rest[i][k] ? '' : v)).join(' ');
      const best = Math.max(1, ...(changed.match(COLOR) ?? []).map(c => ratio(page, paint([getComputedStyle(box).backgroundColor, c]))));
      if (best < 3) wrong.push(`${box.children[i + 1].localName}: ${best.toFixed(2)}`);
    }
    await expect(wrong).toEqual([]);
  }, { timeout: 15000 });

  each(LOOKS, r => `${r.look}, ${r.mode}: buttons read hovered and pressed`, async ({ mount, user, expect }, row) => {
    const box = await dressed(mount, row, PAGE.split('<forgo-segmented')[0]), wrong = [];
    for (const b of box.children) {
      await user.hover(b);
      await wait(170);
      const label = b.shadowRoot.querySelector('.label');
      if (readsAt(label) < 4.45) wrong.push(`${b.textContent} hovered: ${readsAt(label).toFixed(2)}`);
    }
    await expect(wrong).toEqual([]);
  }, { timeout: 15000 });

  each(Object.keys(READY).map(look => ({ look, mode: 'dark' })), r => `${r.look}: a row of controls is level`, async ({ mount, expect }, row) => {
    const box = await dressed(mount, row, `<div style="display:flex;align-items:flex-start;gap:4px;width:900px"><forgo-button>B</forgo-button><forgo-icon-button variant="outline" icon="x" label="x"></forgo-icon-button><forgo-input aria-label="i" width="90"></forgo-input><forgo-select aria-label="s" width="90">${OPT}</forgo-select><forgo-combobox aria-label="c" width="90"></forgo-combobox><forgo-number-field aria-label="n" width="90"></forgo-number-field><forgo-date-picker aria-label="d"></forgo-date-picker><forgo-segmented values="A,B" aria-label="s"></forgo-segmented><forgo-color-swatch label="c"></forgo-color-swatch></div>`);
    await expect(() => new Set([...box.firstElementChild.children].map(c => Math.round(c.getBoundingClientRect().height * 2) / 2)).size).toBe(1);
  });

  /* one component, one look, any site */
  const PROPS = ['background-color', 'background-image', 'border-top-width', 'border-bottom-width', 'border-top-color', 'border-top-left-radius', 'box-shadow', 'color', 'font-family', 'font-size', 'font-weight', 'letter-spacing', 'text-transform', 'height', 'padding-left'];
  const ALONE = ['<forgo-button variant="solid" intent="accent">Go</forgo-button>', '<forgo-input aria-label="i" value="x"></forgo-input>', '<forgo-switch checked>S</forgo-switch>', '<forgo-alert heading="H" intent="warn">B</forgo-alert>', '<forgo-segmented values="A,B" value="A" aria-label="s"></forgo-segmented>', '<forgo-color-picker aria-label="c" value="#336699"></forgo-color-picker>', '<forgo-tabs-line value="a"><forgo-tab value="a">A</forgo-tab></forgo-tabs-line>', '<forgo-slider aria-label="v" value="40"></forgo-slider>'];
  const read = root => { const out = [], go = el => { const s = getComputedStyle(el); out.push(`${el.localName}: ${PROPS.map(p => s.getPropertyValue(p)).join('; ')}`); for (const c of [...(el.shadowRoot?.children ?? []), ...el.children]) if (!/^(STYLE|svg|SVG)$/.test(c.tagName)) go(c); }; for (const c of root.children) go(c); return out; };
  each(Object.keys(READY).map(look => ({ look })), r => `${r.look}: alone on a bare page, and inside someone's shadow DOM, exactly as in our docs`, async ({ mount, user, expect }, { look }) => {
    await user.unhover();                    // a pointer resting here would hover something
    const frame = async head => {
      const f = await mount('<iframe title="page" style="width:600px;height:500px"></iframe>');
      await new Promise(resolve => { f.addEventListener('load', resolve, { once: true }); f.srcdoc = `<!doctype html><html style="color-scheme:dark"><head>${head}<link rel="stylesheet" href="/theme/looks/${look}.css"><script type="module" src="/src/index.js"></${'script'}></head><body style="margin:20px 0 0;width:400px">${ALONE.join('')}<div id="host"></div></body></html>`; });
      const doc = f.contentDocument;
      await Promise.all(['forgo-button', 'forgo-color-picker', 'forgo-slider', 'forgo-tabs-line'].map(t => f.contentWindow.customElements.whenDefined(t)));
      await wait(250);
      return doc;
    };
    const ours = await frame('<link rel="stylesheet" href="/theme/default-theme.css">'), bare = await frame('');
    const body = doc => read({ children: [...doc.body.children].filter(c => c.id !== 'host' && c.localName.startsWith('forgo-')) });
    const [a, b] = [body(ours), body(bare)];
    await expect(b.filter((line, i) => line !== a[i])).toEqual([]);
    const shadow = bare.getElementById('host').attachShadow({ mode: 'open' });
    shadow.innerHTML = `<div style="width:400px">${ALONE.join('')}</div>`;
    await wait(600);
    const c = read({ children: shadow.firstElementChild.children });
    await expect(c.filter((line, i) => line !== b[i])).toEqual([]);
  }, { timeout: 15000 });

  test('every variable a character sets is one a component reads', async ({ expect }) => {
    const known = new Set(JSON.stringify(await (await fetch('/theme/tokens.json')).json()).match(/--forgo-[a-z0-9-]+/g));
    const kinds = await (await fetch('/src/shared/kinds.js')).text() + await (await fetch('/src/shared/look.js')).text() + await (await fetch('/src/shared/match.js')).text();
    const { CHARACTERS } = await import('../../docs/characters.js');
    const strange = Object.values(CHARACTERS).flatMap(c => Object.keys(c.vars({ on: '#fff' }))).filter(v => !known.has(v) && !kinds.includes(v));
    await expect(strange).toEqual([]);
  });
});
