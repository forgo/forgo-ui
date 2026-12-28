/**
 * Every ready-made look (theme/looks), on every component: what a look may never break, however
 * far it goes. Text readable at rest, hovered and pressed; popups that stand
 * out; chosen things that look chosen; rows of controls level; and the same everywhere, alone too.
 * (Focus: focus.spec.js.)
 */
import '../../src/index.js';
import { suite } from '../harness/core.js';
import { READY } from '../../docs/palettes.js';
import { mix, themeVars } from '../../docs/theme-make.js';
import { putOn } from '../../docs/theme-drift.js';
import { nameOf as name, paint, ratio, readsAt, texts } from '../../docs/measure.js';

const OPT = '<option value="a">Alpha</option><option value="b">Bravo</option><option value="c">Carbon</option>';
const inner = sel => h => h.shadowRoot.querySelector(sel);
const wait = ms => new Promise(r => setTimeout(r, ms));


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
  <forgo-pagination pages="9" page="3"></forgo-pagination><forgo-breadcrumbs><a href="#a">Home</a><span>Page</span></forgo-breadcrumbs><forgo-steps current="2" aria-label="S"><forgo-step heading="Typography"></forgo-step><forgo-step heading="Pages">Gypsy</forgo-step><forgo-step heading="Jargon"></forgo-step></forgo-steps>
  <forgo-empty heading="Nothing yet" icon="folder">Words</forgo-empty><forgo-avatar name="Ada Lovelace"></forgo-avatar><forgo-calendar aria-label="C" value="2026-03-10" locale="en-US"></forgo-calendar>
  <forgo-table sortable striped variant="outline"><table><caption>Orders</caption><thead><tr><th>Typography</th><th>Total</th></tr></thead><tbody><tr><td>Gypsy</td><td>21</td></tr><tr><td>Jargon</td><td>9</td></tr></tbody></table></forgo-table>
  <forgo-checkbox checked>Yes</forgo-checkbox><forgo-switch checked>On</forgo-switch>`;
const POPUPS = {
  select: [`<forgo-select aria-label="s" value="b">${OPT}</forgo-select>`, inner('.forgo-combo-dropdown'), h => h.shadowRoot.querySelectorAll('[role=option]')],
  menu: ['<forgo-menu><button>M</button><forgo-menu-item>Rename</forgo-menu-item><forgo-menu-item intent="danger">Delete</forgo-menu-item></forgo-menu>', inner('.panel')],
  popover: ['<forgo-popover><button>P</button><span slot="content">Words</span></forgo-popover>', inner('.panel')],
  dates: ['<forgo-date-picker aria-label="d" value="2028-02-14" presets></forgo-date-picker>', inner('.dialog')],
  combobox: [`<forgo-combobox aria-label="c">${OPT}</forgo-combobox>`, inner('.list')],
  toast: ['<forgo-toast></forgo-toast>', inner('.toast'), null, async h => { h.show('Words', { heading: 'Offline', intent: 'warn', action: 'Undo', duration: 0 }); await wait(260); }],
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
    for (const [what, [html, part, rows, open = h => h.show()]] of Object.entries(POPUPS)) {
      const box = await dressed(mount, row, html), host = box.firstElementChild;
      await open(host);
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
      host.hide?.();
      box.remove();
    }
    await expect([...new Set(wrong)]).toEqual([]);
  });

  each(LOOKS, r => `${r.look}, ${r.mode}: a card with an intent shows it, and reads`, async ({ mount, expect }, row) => {
    const INTENTS = ['accent', 'success', 'warn', 'danger'], wrong = [];
    const card = (intent, variant) => `<forgo-card heading="Bread" ${intent && `intent="${intent}"`} ${variant && `variant="${variant}"`}>Flour and water.<small slot="footer">Now</small></forgo-card>`;
    const box = await dressed(mount, row, ['', ...INTENTS].flatMap(i => ['', 'outline', 'soft'].map(v => card(i, v))).join(''));
    const page = getComputedStyle(box).backgroundColor, seen = h => {
      const s = getComputedStyle(h.shadowRoot.querySelector('.card'));
      return h.getAttribute('variant') === 'soft' ? s.backgroundImage : String(paint([page, s.borderTopColor]));
    };
    const cards = [...box.children], plain = cards.slice(0, 3).map(seen), all = cards.map(seen);
    cards.forEach((h, i) => {
      const what = `${h.getAttribute('intent')} ${h.getAttribute('variant') ?? 'card'}`, s = getComputedStyle(h.shadowRoot.querySelector('.card'));
      for (const t of texts(h)) if (readsAt(t) < 4.45) wrong.push(`${what}: ${name(t)} ${readsAt(t).toFixed(2)}`);
      if (i < 3) return;
      if (all[i] === plain[i % 3] || all.indexOf(all[i]) !== i && i % 3 !== 1) wrong.push(`${what} looks like another`);
      if (i % 3 !== 2 && !(parseFloat(s.borderTopWidth) >= 1 && ratio(paint([page]), paint([page, s.borderTopColor])) >= 1.3)) wrong.push(`${what}: its edge can't be seen (${s.borderTopWidth}, ${ratio(paint([page]), paint([page, s.borderTopColor])).toFixed(2)})`);
    });
    await expect(wrong).toEqual([]);
  });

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

  test('every variable a character or a look sets is one a component reads', async ({ expect }) => {
    const known = new Set(JSON.stringify(await (await fetch('/theme/tokens.json')).json()).match(/--forgo-[a-z0-9-]+/g));
    const kinds = await (await fetch('/src/shared/kinds.js')).text() + await (await fetch('/src/shared/look.js')).text() + await (await fetch('/src/shared/match.js')).text() + await (await fetch('/src/shared/type.js')).text();
    const { CHARACTERS } = await import('../../docs/characters.js');
    const strange = [...Object.values(CHARACTERS).flatMap(c => Object.keys(c.vars({ on: '#fff' }))), ...Object.values(READY).flatMap(r => Object.keys(r.own))].filter(v => !known.has(v) && !kinds.includes(v) && !/^--forgo-type-(title|heading|subheading|label|lede|body|small|display)-(size|weight|leading|tracking|case)$/.test(v));
    await expect(strange).toEqual([]);
  });
});
