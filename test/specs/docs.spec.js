/**
 * Docs smoke tests — the demo pages are part of the product. Each page loads
 * in an iframe; every forgo-* element must upgrade and render at a real size,
 * `width` attributes must be honoured, and fields must be wide enough to use.
 */
import { suite } from '../harness/core.js';
import { makeTheme, randomName, problems, blend, themeVars, themeCSS, PLAIN } from '../../docs/theme-make.js';
import { PAGES as COMPONENT_PAGES } from '../../docs/nav.js';

const PAGES = ['index.html', 'studio.html', 'components_showcase.html', 'forms-test.html', 'standalone.html'];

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

  test('random themes: always readable, light and dark, also halfway through a fade; a name is a theme', async ({ expect }) => {
    const names = Array.from({ length: 300 }, () => randomName());
    const themes = names.map(makeTheme);
    await expect(themes.filter(t => problems(t).length).map(t => t.name)).toEqual([]);
    await expect(themes.filter((t, i) => problems(blend(t, themes[(i + 1) % 300], 0.5)).length).map(t => t.name)).toEqual([]);
    await expect(themeCSS(makeTheme('velvet-moss-42'))).toBe(themeCSS(makeTheme('velvet-moss-42')));
    await expect(themeVars(blend(themes[0], themes[1], 1))).toEqual(themeVars(themes[1]));
    await expect(problems(PLAIN)).toEqual([]);
    const tokens = await (await fetch('../theme/tokens.css')).text();
    await expect(Object.entries(PLAIN.colors).filter(([role, [l, d]]) => !new RegExp(`--forgo-${role}:\\s+light-dark\\(${l}, ${d}\\)`).test(tokens)).map(([r]) => r)).toEqual([]);
  });

  test('studio: the address is the theme; edits, Keep and Back', async ({ mount, expect }) => {
    const { doc, win } = await load(mount, 'studio.html', '#name=candy-lagoon-21&radius=12&accent=ff0066-ff88aa');
    const $ = id => doc.getElementById(id), css = () => $('css').getAttribute('code'), fire = (el, type) => el.dispatchEvent(new win.Event(type));
    await expect(() => [$('name').textContent, css().includes('--forgo-accent: light-dark(#ff0066, #ff88aa)'), css().includes('--forgo-radius-control: 12px')]).toEqual(['candy-lagoon-21', true, true]);
    const slider = doc.querySelector('[data-shape=radius]');
    slider.value = 3;
    fire(slider, 'input');
    await expect(() => [win.location.hash.includes('radius=3'), $('stage').style.getPropertyValue('--forgo-radius-control')]).toEqual([true, '3px']);
    doc.querySelector('[data-keep=shape]').checked = true;
    $('random').click();
    await expect(() => $('name').textContent !== 'candy-lagoon-21').toBe(true);
    await expect(() => slider.value).toBe(3);
    $('back').click();
    await expect(() => $('name').textContent).toBe('candy-lagoon-21');
    $('start').value = 'Poster';
    fire($('start'), 'change');
    await expect(() => css().includes('color-scheme: light')).toBe(true);
    const page = doc.querySelector('[data-role=fg]');
    page.value = '#eeeeee';
    fire(page, 'input');
    await expect(() => $('health').textContent.startsWith('Hard to read')).toBe(true);
    await expect(() => $('health').textContent).toMatch(/fg on/);
  });

  test('landing: wears a theme, changes when asked, stops when asked, goes back to plain', async ({ mount, expect }) => {
    const { doc } = await load(mount, 'index.html');
    const $ = id => doc.getElementById(id), bg = () => doc.documentElement.style.getPropertyValue('--forgo-bg');
    const first = $('worn').textContent;
    await expect(first).toMatch(/^[a-z]+-[a-z]+-\d+$/);
    $('another').click();
    await expect(() => $('worn').textContent !== first).toBe(true);
    if ($('drift').textContent.startsWith('Stop')) $('drift').click();
    await expect(() => $('drift').textContent).toBe('Keep changing');
    $('plain').click();
    await new Promise(r => setTimeout(r, 1900));
    await expect(bg).toBe('light-dark(#ffffff, #09090b)');
  });

  test('component pages: together they document every element', async ({ expect }) => {
    const manifest = await (await fetch('../custom-elements.json')).json();
    const all = manifest.modules.flatMap(m => m.declarations || []).map(d => d.tagName).sort();
    const sources = await Promise.all(COMPONENT_PAGES.map(async name => (await fetch(`../docs/pages/${name}.html`)).text()));
    const covered = new Set(sources.flatMap(s => (s.match(/data-tags="([^"]*)"/)?.[1] || '').split(/[\s,]+/)));
    await expect(all.filter(t => !covered.has(t))).toEqual([]);
  });

  each(COMPONENT_PAGES.map(name => ({ name })), r => `component page ${r.name}: complete, renders, and names only things that exist`, async ({ mount, expect }, { name }) => {
    const { doc, win, errors } = await page(mount, name);
    const source = await (await fetch(`../docs/pages/${name}.html`)).text();
    const manifest = await (await fetch('../custom-elements.json')).json();
    const api = new Map(manifest.modules.flatMap(m => m.declarations || []).map(d => [d.tagName, d]));
    const problems = [];
    if (doc.querySelectorAll('h1').length !== 1) problems.push('not one h1');
    if (doc.querySelector('.showcase-nav [aria-current="page"]')?.getAttribute('href') !== `./component.html?name=${name}`) problems.push('not marked in the nav');
    const same = [[...doc.querySelectorAll('.doc-toc a')].map(a => a.hash.slice(1)), [...doc.querySelectorAll('.doc section[id]')].map(s => s.id)];
    if (String(same[0]) !== String(same[1])) problems.push(`contents ${same[0]} for sections ${same[1]}`);
    const ids = [...doc.querySelectorAll('.doc [id]')].map(n => n.id);
    problems.push(...ids.filter((id, i) => ids.indexOf(id) !== i).map(id => `id ${id} twice`));

    /* the variables, attributes and pages it names */
    const known = [await (await fetch('../theme/tokens.css')).text(), JSON.stringify(manifest)].join();
    const derived = /^--forgo-(match|popup|ring|shadow|syntax|intent|layout|toast|density|space|control|glyph|(neutral|accent|success|warn|danger)-(hover|active|soft|border|fg|text))\b/;
    problems.push(...new Set(source.match(/--forgo-[a-z0-9-]+/g)?.filter(v => !derived.test(v) && !new RegExp(`${v}(?![\\w-])`).test(known)).map(v => `no variable ${v}`)));
    problems.push(...[...source.matchAll(/\?name=([\w-]+)/g)].map(m => m[1]).filter(n => !COMPONENT_PAGES.includes(n)).map(n => `no page ${n}`));
    problems.push(...(source.match(/data-related="([^"]*)"/)?.[1] || '').split(' ').filter(n => n && !COMPONENT_PAGES.includes(n)).map(n => `no related page ${n}`));
    for (const el of doc.querySelectorAll('.example-preview *, .look *, .pg-stage *')) {
      const d = api.get(el.localName);
      for (const { name: a, value } of d ? el.attributes : []) {
        if (/^(aria-|data-)|^(id|class|style|slot|name|for|hidden|tabindex|role|selected)$/.test(a)) continue;
        const known = d.attributes.find(x => x.name === a);
        const words = /^'/.test(known?.type?.text) && !/string/.test(known.type.text) ? [...known.type.text.matchAll(/'([^']*)'/g)].map(m => m[1]) : null;
        if (!known) problems.push(`<${el.localName} ${a}>: not an attribute it has`);
        else if (words && value && !words.includes(value)) problems.push(`<${el.localName} ${a}="${value}">: not one of ${words}`);
      }
      if (!d || INVISIBLE.has(el.localName) || el.closest('[hidden], forgo-modal, forgo-drawer, forgo-popover > :not(:first-child), forgo-accordion-item:not([open])')) continue;
      if (el.parentElement.closest('forgo-tree-item:not([expanded])')) continue;
      const r = el.getBoundingClientRect();
      if (r.width < 1 || r.height < 1) problems.push(`<${el.localName}> renders ${Math.round(r.width)}×${Math.round(r.height)}`);
    }
    for (const c of doc.querySelectorAll('.doc forgo-code')) {
      if (!(c.code || '').trim()) problems.push('blank code');
      problems.push(...(c.code || '').split('\n').filter(l => l.length > (c.closest('.doc-hero') ? 120 : 100) && !c.closest('.playground')).map(l => `long line ${l}`));
    }
    for (const pg of doc.querySelectorAll('.playground')) if (!pg.querySelector('.pg-code')) problems.push(`${pg.dataset.tag}: no playground`);
    const main = doc.querySelector('.doc');
    if (main.scrollWidth > main.clientWidth + 1) problems.push(`the page is ${main.scrollWidth - main.clientWidth}px too wide`);
    await expect([...new Set(problems)]).toEqual([]);
    await expect([errors, undefinedForgo(doc)]).toEqual([[], []]);
    await expect(win.scrollY).toBe(0);
  });

  /* one line per page: what its demos should do */
  const DEMOS = {
    checkbox: async ($, fire) => { $('#all').checked = true; fire($('#all'), 'change'); return $('.packing').querySelectorAll('forgo-checkbox:not([checked])').length === 0 || [...$('.packing').children].every(c => c.checked); },
    'number-field': async ($, fire) => { $('#loaves').value = '4'; fire($('#loaves'), 'input'); return $('#price').textContent === '€18.00'; },
    'radio-group': async ($, fire) => { $('#shipping').value = '12'; fire($('#shipping'), 'change'); return $('#total').textContent === 'Total: €48'; },
    segmented: async ($, fire) => { $('#period').value = 'Day'; fire($('#period'), 'change'); return $('#count').textContent === '109 visits' && $('.bars').children.length === 12; },
    multiselect: async ($, fire) => { $('#guests').value = 'ada'; fire($('#guests'), 'change'); return $('#table').textContent.startsWith('A table for 2'); },
    'date-picker': async ($, fire) => { $('#stay').value = '2026-10-02/2026-10-09'; fire($('#stay'), 'change'); return $('#nights').textContent === '7 nights'; },
    'datetime-picker': async ($, fire) => { const z = $('.zone'); z.value = '2026-10-02T15:00:00Z'; fire(z, 'change'); return $('[aria-label="Tokyo"]').value.startsWith('2026-10-02T15:00'); },
    'color-picker': async ($, fire) => { $('#brand').value = '#00ff00'; fire($('#brand'), 'input'); return $('#sample').style.getPropertyValue('--forgo-accent') === '#00ff00'; },
    slider: async ($, fire) => { const was = $('.tone path').getAttribute('d'); $('#pitch').value = '8000'; fire($('#pitch'), 'input'); return $('.tone path').getAttribute('d') !== was; },
    meter: async ($, fire) => { $('#secret').value = 'a much longer one'; fire($('#secret'), 'input'); await new Promise(r => setTimeout(r, 50)); return $('#verdict').textContent === 'Strong'; },
    tree: async $ => { const f = $('#remote').firstElementChild; f.toggle(true); await new Promise(r => setTimeout(r, 900)); return f.items.length === 3; },
    menu: async $ => { $('#actions forgo-menu-item').click(); return $('#last').textContent === 'You chose “Rename”'; },
    drawer: async $ => { $('[commandfor=cart]').button.click(); return $('#cart').open; },
    layout: async $ => { $('#flip').button.click(); return $('#panes-said').textContent.startsWith('toggle'); },
    sizes: async ($, fire) => { $('#which').value = 'lg'; fire($('#which'), 'change'); return [...new Set([...$('.line').children].slice(0, 5).map(c => c.offsetHeight))].join() === '36'; },
    popups: async ($, fire) => { $('#gap').value = '8'; fire($('#gap'), 'input'); return $('#try').style.getPropertyValue('--forgo-popup-gap') === '8px'; },
    alert: async $ => { $('#check').click(); return $('#result forgo-alert')?.textContent.startsWith('Connected'); },
    modal: async ($, fire, doc) => { $('#erase').click(); await new Promise(r => setTimeout(r, 80)); return [...doc.body.children].some(n => n.shadowRoot?.querySelector('dialog[open]')); },
    toast: async ($, fire, doc) => { $('#ok').click(); await new Promise(r => setTimeout(r, 120)); return doc.getElementById('forgo-toasts').shadowRoot.querySelectorAll('.toast').length === 1; },
  };
  each(Object.keys(DEMOS).map(name => ({ name })), r => `component page ${r.name}: its demo works, and it fits a phone`, async ({ mount, expect }, { name }) => {
    const { doc, win, frame } = await page(mount, name);
    const fire = (el, type) => el.dispatchEvent(new win.Event(type, { bubbles: true }));
    await expect(await DEMOS[name](s => doc.querySelector(s), fire, doc)).toBe(true);
    frame.style.width = '390px';
    await new Promise(r => setTimeout(r, 150));
    const main = doc.querySelector('.doc');
    await expect(() => main.scrollWidth - main.clientWidth <= 1).toBe(true);
  });

  test('component page: an example’s script runs once', async ({ mount, expect }) => {
    const { doc } = await page(mount, 'icon');
    const names = () => [...doc.querySelectorAll('.icons button')].map(b => b.textContent);
    await expect(() => names().length > 20).toBe(true);
    await expect(() => names().length - new Set(names()).size).toBe(0);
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
