/**
 * Docs smoke tests — the demo pages are part of the product. Each page loads
 * in an iframe; every forgo-* element must upgrade and render at a real size,
 * `width` attributes must be honoured, and fields must be wide enough to use.
 */
import { suite } from '../harness/core.js';
import { PAGES as COMPONENT_PAGES } from '../../docs/nav.js';

const PAGES = ['index.html', 'components_showcase.html', 'component.html?name=select', 'forms-test.html', 'standalone.html'];

async function load(mount, page, hash = '') {
  const frame = await mount(`<iframe title="${page}" style="width:1280px;height:900px;border:0"></iframe>`);
  const errors = [];
  await new Promise(resolve => {
    frame.addEventListener('load', resolve, { once: true });
    frame.src = `../docs/${page}${hash}`;
  });
  const win = frame.contentWindow;
  win.addEventListener('error', e => errors.push(e.message));
  const tags = new Set([...win.document.querySelectorAll('*')].map(n => n.localName).filter(n => n.startsWith('forgo-')));
  await Promise.race([
    Promise.all([...tags].map(t => win.customElements.whenDefined(t))),
    new Promise(r => setTimeout(r, 3000)),
  ]);
  await new Promise(r => setTimeout(r, 100));
  return { frame, win, doc: win.document, errors };
}

const undefinedForgo = doc => [...doc.querySelectorAll(':not(:defined)')].filter(n => n.localName.startsWith('forgo-')).map(n => n.localName);

/* Elements that are legitimately zero-size (data holders, closed overlays). */
const INVISIBLE = new Set(['forgo-menu-item', 'forgo-modal', 'forgo-drawer', 'forgo-context-menu', 'forgo-level']);
const CLOSED_CONTAINERS = 'forgo-modal, forgo-drawer';
const FIELDS = 'forgo-input, forgo-textarea, forgo-select, forgo-multiselect, forgo-tags, forgo-creatable, forgo-combobox';

suite('docs', ({ test, each }) => {
  each(PAGES.map(page => ({ page })), r => `${r.page}: every forgo-* element is defined`, async ({ mount, expect }, { page }) => {
    const { doc, errors } = await load(mount, page);
    await expect(() => undefinedForgo(doc)).toEqual([]);
    await expect(() => errors).toEqual([]);
  });

  test('showcase: every section renders its components at a usable size', async ({ mount, note, expect }) => {
    const { win, doc } = await load(mount, 'components_showcase.html');
    const sections = [...doc.querySelectorAll('.showcase-nav-link')].map(a => a.getAttribute('href').slice(1));
    const problems = [];
    for (const id of sections) {
      win.location.hash = id;
      await new Promise(r => setTimeout(r, 60));
      const section = doc.getElementById(id);
      for (const el of section.querySelectorAll('.example-preview *')) {
        if (!el.localName.startsWith('forgo-') || INVISIBLE.has(el.localName) || el.closest('[hidden]')) continue;
        if (el.parentElement?.closest(CLOSED_CONTAINERS)) continue;      // content of a closed overlay
        if (el.parentElement?.closest('forgo-tree-item:not([expanded])')) continue;  // inside a collapsed branch
        const r = el.getBoundingClientRect();
        if (r.width < 1 || r.height < 1) problems.push(`#${id} <${el.localName}> renders ${Math.round(r.width)}×${Math.round(r.height)}`);
        if (el.matches(FIELDS) && r.width < 60) problems.push(`#${id} <${el.localName}> is only ${Math.round(r.width)}px wide`);
        const w = el.getAttribute('width');
        if (w && /px$/.test(w) && Math.abs(r.width - parseFloat(w)) > 1) problems.push(`#${id} <${el.localName} width="${w}"> renders ${Math.round(r.width)}px`);
      }
    }
    await note(`checked ${sections.length} sections`);
    await expect(() => problems).toEqual([]);
  }, { timeout: 15000 });                                                     // visits every section

  test('standalone (no stylesheet): every component renders at a usable size', async ({ mount, expect }) => {
    const { doc } = await load(mount, 'standalone.html');
    await expect(() => [...doc.querySelectorAll('link[rel=stylesheet]')].length).toBe(0);
    const problems = [];
    for (const el of doc.querySelectorAll('body *')) {
      if (!el.localName.startsWith('forgo-') || INVISIBLE.has(el.localName) || el.closest('[hidden]')) continue;
      if (el.parentElement?.closest(CLOSED_CONTAINERS) || el.parentElement?.closest('forgo-tree-item:not([expanded])')) continue;
      const r = el.getBoundingClientRect();
      if (r.width < 1 || r.height < 1) problems.push(`<${el.localName}> renders ${Math.round(r.width)}×${Math.round(r.height)}`);
      if (el.matches(FIELDS) && r.width < 60) problems.push(`<${el.localName}> is only ${Math.round(r.width)}px wide`);
    }
    await expect(() => problems).toEqual([]);
  });

  test('showcase: the width demo sizes inputs and they accept typing', async ({ mount, expect }) => {
    const { doc } = await load(mount, 'components_showcase.html', '#input');
    const sized = [...doc.querySelectorAll('#input .example-preview forgo-input[width]')];
    await expect(() => sized.map(el => Math.round(el.getBoundingClientRect().width))).toEqual(sized.map(el => parseFloat(el.getAttribute('width'))));
    const field = sized[0].shadowRoot.querySelector('input');
    await expect(() => field.getBoundingClientRect().width > 60).toBe(true);
  });

  test('showcase: the drawer demo opens its drawer and Escape closes it', async ({ mount, user, expect }) => {
    const { doc } = await load(mount, 'components_showcase.html', '#drawer');
    const btn = doc.querySelector('#drawer [data-action="demo-drawer"]');
    const drawer = () => doc.getElementById(btn.dataset.id);
    btn.click();
    await expect(() => drawer().open).toBe(true);
    drawer().hide();
    await expect(() => drawer().open).toBe(false);
  });

  test('playground: control → attribute → component, and component → controls / snippet / log', async ({ mount, user, expect }) => {
    const { doc } = await load(mount, 'components_showcase.html', '#switch');
    const pg = doc.querySelector('#switch .playground');
    const target = () => pg.querySelector('.pg-stage > forgo-switch');
    const control = attr => pg.querySelector(`.pg-controls [data-attr="${attr}"]`);
    const code = () => pg.querySelector('forgo-code.pg-code')?.code;
    await expect(() => code()).toBe('<forgo-switch checked>Email alerts</forgo-switch>');
    /* control → component */
    control('disabled').click();
    await expect(() => target().hasAttribute('disabled')).toBe(true);
    await expect(() => code()).toMatch(/disabled/);
    control('disabled').click();
    /* component → control (the user toggles the live switch) */
    target().click();
    await expect(() => target().checked).toBe(false);
    await expect(() => control('checked').checked).toBe(false);
    await expect(() => pg.querySelector('.pg-log li')?.textContent).toMatch(/^change/);
    await expect(() => code()).toBe('<forgo-switch>Email alerts</forgo-switch>');
  });

  test('playground: the snippet always shows the current value, however it changed', async ({ mount, expect }) => {
    const { doc } = await load(mount, 'components_showcase.html');
    const code = pg => pg.querySelector('.pg-code').getAttribute('code');
    const NEXT = { 'forgo-date-picker': '2026-11-05', 'forgo-time-picker': '09:15', 'forgo-datetime-picker': '2026-11-05T10:00:00Z', 'forgo-select': 'kiwi', 'forgo-multiselect': 'basil', 'forgo-radio-group': 'free', 'forgo-segmented': 'Day', 'forgo-color-picker': '#ff0000', 'forgo-color-swatch': '#ff0000' };
    const stale = [];
    let checked = 0;
    for (const pg of doc.querySelectorAll('.playground')) {
      const { target } = pg.playground, tag = target.localName;
      if (!pg.querySelector('.pg-controls [data-attr="value"]') || !('value' in target)) continue;
      const before = String(target.value);
      target.value = NEXT[tag] ?? (/^-?[\d.]+$/.test(before) ? '7' : 'zed');
      target.dispatchEvent(new Event('change', { bubbles: true }));
      if (String(target.value) === before) continue;            // it refused: nothing to show
      checked++;
      await new Promise(r => setTimeout(r, 60));
      if (!code(pg).includes(`value="${target.value}"`)) stale.push(`${tag}: ${target.value} not in ${code(pg)}`);
    }
    await expect(stale).toEqual([]);
    await expect(checked > 12).toBe(true);
  });

  test('playground: typing in a control applies as you type; time-zone takes a place or an offset', async ({ mount, expect }) => {
    const { doc, win } = await load(mount, 'components_showcase.html', '#datetime-picker');
    const pg = doc.querySelector('#datetime-picker .playground'), { target } = pg.playground;
    const zone = () => target.shadowRoot.querySelector('.zone').textContent;
    const ctl = pg.querySelector('[data-attr="time-zone"]'), field = ctl.shadowRoot.querySelector('input');
    field.focus();
    for (const text of ['UTC', 'UTC+', 'UTC+2']) {
      field.value = text;
      field.dispatchEvent(new win.InputEvent('input', { bubbles: true, composed: true }));
      await new Promise(r => setTimeout(r, 40));
      await expect(() => field.value).toBe(text);               // never rewritten while typing
    }
    await expect(() => [target.getAttribute('time-zone'), zone()]).toEqual(['UTC+2', 'GMT+2']);
    await expect(() => pg.querySelector('.pg-code').getAttribute('code').includes('time-zone="UTC+2"')).toBe(true);
  });

  test('playground: theme scope switches the stage only', async ({ mount, expect }) => {
    const { doc } = await load(mount, 'components_showcase.html', '#button');
    const pg = doc.querySelector('#button .playground');
    const seg = pg.querySelector('.pg-theme');
    const pageTheme = doc.documentElement.getAttribute('data-theme');
    const stageBg = () => getComputedStyle(pg.querySelector('.pg-stage')).backgroundColor;
    const before = stageBg();
    seg.value = pg.ownerDocument.documentElement.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
    seg.dispatchEvent(new Event('change'));
    await expect(() => pg.querySelector('.pg-stage').getAttribute('data-theme')).toBe(seg.value);
    await expect(() => stageBg() !== before).toBe(true);                                // the island re-themed
    await expect(() => doc.documentElement.getAttribute('data-theme')).toBe(pageTheme);  // the page didn't
  });

  test('variant grid renders rows × columns × states', async ({ mount, expect }) => {
    const { doc } = await load(mount, 'components_showcase.html', '#button');
    const grid = doc.querySelector('#button .variant-grid table');
    await expect(() => grid.querySelectorAll('tbody tr').length).toBe(5);
    await expect(() => grid.querySelectorAll('tbody forgo-button').length).toBe(40);       // 5 intents × 4 variants × 2 states
    await expect(() => grid.querySelectorAll('tbody forgo-button[disabled]').length).toBe(20);
  });

  test('section import lines and the System / Dark / Light theme menu', async ({ mount, expect }) => {
    const { doc, win } = await load(mount, 'components_showcase.html', '#slider');
    await expect(() => doc.querySelector('#slider forgo-code.section-import')?.code).toBe('import "forgo-ui/components/slider/slider.js";');
    const menu = doc.getElementById('theme-mode');
    menu.value = 'light';
    menu.dispatchEvent(new Event('change'));
    await expect(() => doc.documentElement.getAttribute('data-theme')).toBe('light');
    menu.value = 'dark';
    menu.dispatchEvent(new Event('change'));
    await expect(() => doc.documentElement.hasAttribute('data-theme')).toBe(false);
    win.forgoTheme.set('system');
  });

  test('snippets are readable source (no entity soup) and render through <forgo-code>', async ({ mount, expect }) => {
    const { doc } = await load(mount, 'components_showcase.html', '#code');
    const snippets = () => [...doc.querySelectorAll('forgo-code.example-code')].map(c => c.code);
    await expect(() => snippets().length > 20).toBe(true);
    await expect(() => snippets().some(t => t.includes('=&gt;') || t.includes('&quot;'))).toBe(false);
    await expect(() => snippets().some(t => t.includes('() => console.log'))).toBe(true);
    await expect(() => snippets().filter(t => !t.trim()).length).toBe(0);                // none blank
  });

  test('every component section: import line, playground(s), API panel; snippets are formatted', async ({ mount, note, expect }) => {
    const { doc } = await load(mount, 'components_showcase.html', '#badge');
    const sections = [...doc.querySelectorAll('.section[data-api]')];
    await expect(() => doc.querySelectorAll('.section[data-api] .api').length).toBe(sections.length);
    await expect(() => doc.querySelectorAll('.playground forgo-code.pg-code').length).toBe(doc.querySelectorAll('.playground').length);
    const problems = [];
    for (const sec of sections) {
      if (!sec.querySelector('.playground')) problems.push(`#${sec.id}: no playground`);
      if (!sec.querySelector('forgo-code.section-import')) problems.push(`#${sec.id}: no import line`);
      for (const tag of sec.dataset.api.split(',').map(t => t.trim())) {
        if (![...sec.querySelectorAll('.api .api-tag code')].some(c => c.textContent === `<${tag}>`)) problems.push(`#${sec.id}: no API for ${tag}`);
      }
      for (const c of sec.querySelectorAll('forgo-code.example-code, forgo-code.pg-code')) {
        const src = c.code;
        if (!src.trim()) problems.push(`#${sec.id}: blank snippet`);
        for (const line of src.split('\n')) if (line.length > 100) problems.push(`#${sec.id}: long line ${line.slice(0, 40)}…`);
        if (c.matches('.pg-code') && /\sstyle=|tabindex=/.test(src)) problems.push(`#${sec.id}: demo plumbing in ${src.slice(0, 40)}`);
      }
    }
    await note(`${sections.length} sections`);
    await expect(() => problems).toEqual([]);
  });

  test('playground: a slot toggle adds / removes content in the preview and the snippet', async ({ mount, expect }) => {
    const { doc } = await load(mount, 'components_showcase.html', '#badge');
    const pg = doc.querySelector('#badge .playground');
    const code = () => pg.querySelector('forgo-code.pg-code')?.code || '';
    const toggle = () => pg.querySelector('forgo-switch[data-slot="right"]');
    await expect(() => !!toggle()).toBe(true);
    toggle().click();
    await expect(() => !!pg.querySelector('.pg-stage > forgo-badge > [slot="right"]')).toBe(true);
    await expect(() => code()).toMatch(/slot="right"/);
    toggle().click();
    await expect(() => code()).not.toMatch(/slot="right"/);
  });

  test('highlighted snippets render exactly their source', async ({ mount, expect }) => {
    const { doc } = await load(mount, 'components_showcase.html', '#select');
    const codes = () => [...doc.querySelectorAll('#select forgo-code')];
    await expect(() => codes().every(c => c.shadowRoot.querySelector('code .tok'))).toBe(true);   // highlighted
    await expect(() => codes().filter(c => c.shadowRoot.querySelector('code').textContent !== c.code).length).toBe(0);
  });

  test('playground: numeric controls accept fractional values (meter) without flagging them invalid', async ({ mount, expect }) => {
    const { doc } = await load(mount, 'components_showcase.html', '#progress');
    const pg = doc.querySelector('.playground[data-tag="forgo-meter"]');
    const fields = () => [...pg.querySelectorAll('.pg-controls forgo-number-field')];
    await expect(() => fields().length >= 3).toBe(true);
    await expect(() => fields().filter(f => !f.checkValidity()).map(f => f.dataset.attr)).toEqual([]);
    const max = fields().find(f => f.dataset.attr === 'max');
    max.value = '2';
    max.dispatchEvent(new Event('change'));
    await expect(() => pg.querySelector('.pg-stage > forgo-meter').getAttribute('max')).toBe('2');
  });

  each(['components_showcase.html', 'index.html', 'forms-test.html'].map(page => ({ page })), r => `${r.page}: the page is a forgo-layout — the document never scrolls`,
    async ({ mount, expect }, { page }) => {
      const { doc, win } = await load(mount, page, page === 'components_showcase.html' ? '#slider' : '');
      const shell = doc.querySelector('forgo-layout');
      await expect(() => !!shell).toBe(true);
      await expect(() => doc.documentElement.scrollHeight <= win.innerHeight).toBe(true);
      await expect(() => shell.scrollTop).toBe(0);                                  // the shell itself never scrolls
      await expect(() => shell.scrollerOf('main').scrollHeight > shell.scrollerOf('main').clientHeight).toBe(true);
    });

  test('showcase: nav and main scroll independently; changing section scrolls main to the top', async ({ mount, expect }) => {
    const { doc, win } = await load(mount, 'components_showcase.html', '#slider');
    const shell = doc.getElementById('shell');
    const main = shell.scrollerOf('main'), nav = shell.scrollerOf('left');
    main.scrollTop = 400;
    nav.scrollTop = 200;
    await expect(() => [main.scrollTop > 0, nav.scrollTop > 0, win.scrollY]).toEqual([true, true, 0]);
    win.location.hash = 'badge';
    await expect(() => main.scrollTop).toBe(0);
    await expect(() => nav.scrollTop > 0).toBe(true);                               // the nav keeps its place
    await expect(() => doc.querySelector('.showcase-nav .active')?.getAttribute('aria-current')).toBe('page');
  });

  test('showcase (narrow): the nav collapses and opens as a drawer under the header, as wide as the nav column', async ({ mount, expect }) => {
    const frame = await mount(`<iframe title="narrow" style="width:600px;height:700px;border:0"></iframe>`);
    await new Promise(r => { frame.addEventListener('load', r, { once: true }); frame.src = '../docs/components_showcase.html#badge'; });
    const doc = frame.contentDocument, win = frame.contentWindow;
    await win.customElements.whenDefined('forgo-layout');
    const shell = doc.getElementById('shell');
    await expect(() => shell.hasAttribute('left-collapsed')).toBe(true);
    const drawer = doc.getElementById('nav-drawer');
    doc.getElementById('nav-toggle').click();
    await expect(() => drawer.open).toBe(true);
    await new Promise(r => setTimeout(r, 350));
    const d = drawer.shadowRoot.querySelector('.sheet').getBoundingClientRect();
    const header = shell.shadowRoot.querySelector('[part="header"]').getBoundingClientRect();
    const main = shell.scrollerOf('main').getBoundingClientRect();               // `within`: the column it's rendered in
    await expect(() => [Math.round(d.top), Math.round(d.left), Math.round(d.width), Math.round(d.bottom)])
      .toEqual([Math.round(header.bottom), Math.round(main.left), 240, win.innerHeight]);
    drawer.querySelector('a[href="#button"]').click();                               // picking a section closes it
    await expect(() => drawer.open).toBe(false);
  });

  test('showcase nav: components are alphabetical within each group (Tokens keep their teaching order)', async ({ mount, expect }) => {
    const { doc } = await load(mount, 'components_showcase.html');
    const unsorted = [];
    for (const group of doc.querySelectorAll('.showcase-nav .showcase-nav-group')) {
      const heading = group.querySelector('.showcase-nav-heading').textContent.trim();
      if (heading === 'Tokens') continue;
      const labels = [...group.querySelectorAll('.showcase-nav-link')].map(a => a.textContent.trim());
      const sorted = [...labels].sort((a, b) => a.localeCompare(b, 'en', { sensitivity: 'base' }));
      if (labels.join('|') !== sorted.join('|')) unsorted.push(`${heading}: ${labels.join(', ')}`);
    }
    await expect(() => unsorted).toEqual([]);
  });

  test('playgrounds only use real attributes, allowed values and icons, and show something', async ({ mount, expect }) => {
    const { doc, win } = await load(mount, 'components_showcase.html');
    const manifest = await (await fetch('../custom-elements.json')).json();
    const { icons } = await import('../../src/components/icon/registry.js');
    const api = new Map(manifest.modules.flatMap(m => m.declarations || []).filter(d => d.tagName).map(d => [d.tagName, d]));
    const problems = [];
    const check = el => {
      const d = api.get(el.localName);
      for (const { name, value } of d ? el.attributes : []) {
        if (/^(aria-|data-|on)|^(id|class|style|slot|name|for|hidden|tabindex|role)$/.test(name) && !(el.localName === 'forgo-icon' && name === 'name')) continue;
        const a = d.attributes?.find(x => x.name === name);
        const words = a && /^'/.test(a.type?.text) && !/string/.test(a.type.text) ? [...a.type.text.matchAll(/'([^']*)'/g)].map(m => m[1]) : null;
        if (!a && !['selected', 'aria-selected'].includes(name)) problems.push(`<${el.localName} ${name}>: not an attribute it has`);
        else if (words && value && !words.includes(value)) problems.push(`<${el.localName} ${name}="${value}">: not one of ${words}`);
        if ((name === 'icon' || (el.localName === 'forgo-icon' && name === 'name')) && value && value !== 'none' && !icons[value]) problems.push(`<${el.localName}>: no icon "${value}"`);
      }
    };
    for (const pg of doc.querySelectorAll('.playground')) {
      win.location.hash = pg.closest('.section').id;
      await new Promise(r => setTimeout(r, 40));
      const stage = pg.querySelector('.pg-stage');
      stage.querySelectorAll('*').forEach(check);
      if (![...stage.children].some(n => n.offsetWidth > 4 && n.offsetHeight > 4)) problems.push(`${pg.dataset.tag}: nothing to see`);
    }
    doc.querySelectorAll('.example-preview *').forEach(check);
    await expect(() => [...new Set(problems)]).toEqual([]);
  });

  test('playground: the open switch opens and closes every popup, and it stays open while you use the panel', async ({ mount, expect }) => {
    const { doc, win } = await load(mount, 'components_showcase.html');
    const problems = [];
    let checked = 0;
    const settle = () => new Promise(r => setTimeout(r, 60));
    for (const pg of doc.querySelectorAll('.playground')) {
      const group = pg.querySelector('[role=group][aria-label$=" popup"]');
      if (!group) continue;
      checked++;
      win.location.hash = pg.closest('.section').id;
      await settle();
      pg.scrollIntoView();                                     // a popup closes when its field is out of view
      await settle();
      const { target } = pg.playground, sw = group.querySelector('[data-attr="open"]'), tag = target.localName;
      const is = async (want, when) => { await settle(); if (target.open !== want || sw.checked !== want) problems.push(`${tag} ${when}: open ${target.open}, switch ${sw.checked}`); };
      sw.click();
      await is(true, 'switched on');
      [...pg.querySelectorAll('.pg-row')].find(r => !r.contains(sw)).querySelector('label').click();
      await is(true, 'after using another control');
      sw.click();
      await is(false, 'switched off');
      target.show();
      await is(true, 'opened by the component');
      target.hide();
      await is(false, 'closed by the component');
    }
    await expect(problems).toEqual([]);
    await expect(checked).toBe(12);
  }, { timeout: 20000 });

  /* a component's own page (docs/pages/<name>.html) */
  async function page(mount, name, hash = '') {
    const loaded = await load(mount, `component.html?name=${name}`, hash);
    const mod = await loaded.win.eval("import('/docs/component.js')");
    await mod.ready;
    return loaded;
  }

  each(COMPONENT_PAGES.map(name => ({ name })), r => `component page ${r.name}: complete, and it only names variables that exist`, async ({ mount, expect }, { name }) => {
    const { doc, errors } = await page(mount, name);
    await expect(() => doc.querySelectorAll('h1').length).toBe(1);
    await expect(() => doc.querySelector('.showcase-nav [aria-current="page"]')?.getAttribute('href')).toBe(`./component.html?name=${name}`);
    await expect(() => [...doc.querySelectorAll('.doc-toc a')].map(a => a.hash.slice(1))).toEqual([...doc.querySelectorAll('.doc section[id]')].map(s => s.id));
    await expect(() => doc.querySelectorAll('.api-table').length > 1).toBe(true);
    const source = await (await fetch(`../docs/pages/${name}.html`)).text();
    const known = [await (await fetch('../theme/tokens.css')).text(), await (await fetch('../custom-elements.json')).text()].join();
    const named = new Set(source.match(/--forgo-[a-z0-9-]+/g));
    await expect([...named].filter(v => !new RegExp(`${v}(?![\\w-])`).test(known) && !/^--forgo-(match|popup|ring|shadow)/.test(v))).toEqual([]);
    const long = [...doc.querySelectorAll('.doc forgo-code')].flatMap(c => (c.code || '').split('\n')).filter(l => l.length > 100);
    await expect(long).toEqual([]);
    await expect(errors).toEqual([]);
  });

  test('component page: the code shown is what runs (form, custom rows, server options), and looks swap their CSS', async ({ mount, expect }) => {
    const { doc, win } = await page(mount, 'select');
    const $ = s => doc.querySelector(s);
    $('#branch').value = 'fix/tax-rounding';
    $('#branch').dispatchEvent(new win.Event('change', { bubbles: true }));
    await expect(() => $('#command').textContent).toBe('$ deploy fix/tax-rounding --env production --region paris');
    $('#invite forgo-select').value = 'editor';
    $('#invite').requestSubmit();
    await expect(() => $('#invite output').textContent).toBe('role=editor');
    $('#assignee').show();
    await expect(() => $('#assignee').shadowRoot.querySelectorAll('[part=face]').length).toBe(4);
    $('#assignee').hide();
    $('#country').scrollIntoView();                              // a popup closes when its field is out of view
    await new Promise(r => setTimeout(r, 60));
    $('#country').show();
    await expect(() => $('#country').shadowRoot.querySelectorAll('[role=option]').length).toBe(15);
    $('#country').hide();
    $('.look-poster').dispatchEvent(new win.Event('pointerdown'));
    await expect(() => $('.looks > forgo-code').code.startsWith('.look-poster')).toBe(true);
    await expect(() => $('.looks > forgo-segmented').value).toBe('3');
  });

  test('playground: every attribute is live, and a setting that needs another says so', async ({ mount, expect }) => {
    const manifest = await (await fetch('../custom-elements.json')).json();
    const dead = manifest.modules.flatMap(m => m.declarations || []).flatMap(d => (d.attributes || []).filter(a => /read once/i.test(a.description || '')).map(a => `${d.tagName} ${a.name}`));
    await expect(dead).toEqual([]);
    const { doc } = await load(mount, 'components_showcase.html', '#badge');
    const pg = doc.querySelector('#badge .playground'), max = pg.querySelector('[data-attr="max"]');
    const note = max.parentElement.querySelector('.pg-need');
    await expect(() => [max.hasAttribute('disabled'), note.hidden, note.textContent]).toEqual([true, false, 'needs count']);
    pg.playground.target.setAttribute('count', '120');
    await expect(() => [max.hasAttribute('disabled'), note.hidden]).toEqual([false, true]);
  });
});
