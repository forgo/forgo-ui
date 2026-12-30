/**
 * Docs smoke tests — the demo pages are part of the product. Each page loads
 * in an iframe; every forgo-* element must upgrade and render at a real size,
 * `width` attributes must be honoured, and fields must be wide enough to use.
 */
import { suite } from '../harness/core.js';
import { mix, advice, blend, surprise, distance, difference, colorfulness, hueOf, lookName, lookOf, themeVars, themeCSS, PLAIN } from '../../docs/theme-make.js';
import { PALETTES, TYPES, READY } from '../../docs/palettes.js';
import { parse, contrast, luminance } from '../../src/shared/color.js';
import { FONTS, fontFaces } from '../../docs/fonts.js';
import { KINDS, allowed, kindOf, refusal, settingsOf, settingsOfKind } from '../../docs/tune.js';
import { GROUPS, PAGES as COMPONENT_PAGES } from '../../docs/nav.js';

const PAGES = ['index.html', 'studio.html', 'palettes.html', 'fonts.html', 'forms-test.html', 'standalone.html'];

const until = async (what, ms = 5000) => { const end = Date.now() + ms; while (!what()) { if (Date.now() > end) throw new Error(`never: ${what}`); await new Promise(r => setTimeout(r, 30)); } };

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
const INVISIBLE = new Set(['forgo-command', 'forgo-toast', 'forgo-column', 'forgo-menu-item', 'forgo-modal', 'forgo-drawer', 'forgo-context-menu', 'forgo-level']);
const CLOSED_CONTAINERS = 'forgo-modal, forgo-drawer';
const FIELDS = 'forgo-input, forgo-textarea, forgo-select, forgo-multiselect, forgo-tags, forgo-creatable, forgo-combobox';

suite('docs', ({ test, each }) => {
  /* a component's own page (docs/pages/<name>.html) */
  async function page(mount, name, hash = '') {
    const loaded = await load(mount, `component.html?name=${name}`, hash);
    const mod = await loaded.win.eval("import('/docs/component.js')");
    await mod.ready;
    await mod.examplesRan();
    return loaded;
  }

  each(PAGES.map(page => ({ page })), r => `${r.page}: every forgo-* element is defined`, async ({ mount, expect }, { page }) => {
    const { doc, errors } = await load(mount, page);
    await expect(() => undefinedForgo(doc)).toEqual([]);
    await expect(() => errors).toEqual([]);
  });

  test('playground: control → attribute → component, and component → controls / snippet / log', async ({ mount, user, expect }) => {
    const { doc } = await page(mount, 'switch');
    const pg = doc.querySelector('.playground');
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

  test('playground: typing in a control applies as you type; time-zone takes a place or an offset', async ({ mount, expect }) => {
    const { doc, win } = await page(mount, 'datetime-picker');
    const pg = doc.querySelector('.playground'), { target } = pg.playground;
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
    const { doc } = await page(mount, 'button');
    const pg = doc.querySelector('.playground');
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
    const { doc } = await page(mount, 'button');
    const grid = doc.querySelector('.variant-grid table');
    await expect(() => grid.querySelectorAll('tbody tr').length).toBe(5);
    await expect(() => grid.querySelectorAll('tbody forgo-button').length).toBe(40);       // 5 intents × 4 variants × 2 states
    await expect(() => grid.querySelectorAll('tbody forgo-button[disabled]').length).toBe(20);
  });

  test('playground: a slot toggle adds / removes content in the preview and the snippet', async ({ mount, expect }) => {
    const { doc } = await page(mount, 'badge');
    const pg = doc.querySelector('.playground');
    const code = () => pg.querySelector('forgo-code.pg-code')?.code || '';
    const toggle = () => pg.querySelector('forgo-switch[data-slot="right"]');
    await expect(() => !!toggle()).toBe(true);
    toggle().click();
    await expect(() => !!pg.querySelector('.pg-stage > forgo-badge > [slot="right"]')).toBe(true);
    await expect(() => code()).toMatch(/slot="right"/);
    toggle().click();
    await expect(() => code()).not.toMatch(/slot="right"/);
  });

  test('playground: numeric controls accept fractional values (meter) without flagging them invalid', async ({ mount, expect }) => {
    const { doc } = await page(mount, 'meter');
    const pg = doc.querySelector('.playground[data-tag="forgo-meter"]');
    const fields = () => [...pg.querySelectorAll('.pg-controls forgo-number-field')];
    await expect(() => fields().length >= 3).toBe(true);
    await expect(() => fields().filter(f => !f.checkValidity()).map(f => f.dataset.attr)).toEqual([]);
    const max = fields().find(f => f.dataset.attr === 'max');
    max.value = '2';
    max.dispatchEvent(new Event('change'));
    await expect(() => pg.querySelector('.pg-stage > forgo-meter').getAttribute('max')).toBe('2');
  });

  each(['index.html', 'forms-test.html', 'component.html?name=slider'].map(page => ({ page })), r => `${r.page}: the page is a forgo-layout — the document never scrolls`,
    async ({ mount, expect }, { page }) => {
      const { doc, win } = await load(mount, page);
      const shell = doc.querySelector('forgo-layout');
      await expect(() => !!shell).toBe(true);
      await expect(() => doc.documentElement.scrollHeight <= win.innerHeight).toBe(true);
      await expect(() => shell.scrollTop).toBe(0);                                  // the shell itself never scrolls
      await expect(() => shell.scrollerOf('main').scrollHeight > shell.scrollerOf('main').clientHeight).toBe(true);
    });

  /* the rules every palette keeps, in every contrast it allows, light and dark */
  test('palettes: text reads everywhere, no muddy page, and the accent is not mistaken for a meaning', async ({ expect }) => {
    const wrong = [], ratio = (a, b) => contrast(parse(a), parse(b));
    for (const [palette, { mood, contrasts, types }] of Object.entries(PALETTES)) for (const strength of contrasts) {
      const { colors } = mix({ palette, contrast: strength }), needs = strength === 'bold' ? 7 : 4.5;
      for (const i of [0, 1]) {
        const c = role => colors[role][i], where = `${palette} ${strength} ${i ? 'dark' : 'light'}`;
        for (const text of ['fg', 'fg-2', 'fg-muted']) for (const on of ['bg', 'surface', 'surface-raised', 'surface-sunken']) if (ratio(c(text), c(on)) < needs) wrong.push(`${where}: ${text} on ${on}`);
        if (ratio(c('accent'), c('bg')) < 3) wrong.push(`${where}: the accent hardly shows`);
        for (const role of ['success', 'warn', 'danger']) if (difference(c('accent'), c(role)) < 0.09) wrong.push(`${where}: the accent looks like ${role}`);
        const color = colorfulness(c('bg')), hue = hueOf(c('bg'));
        if (color > 0.03 && hue > 85 && hue < 135 && !(i === 0 && ratio(c('bg'), '#ffffff') < 1.3)) wrong.push(`${where}: a muddy page`);
        if (mood !== 'vivid' && color > 0.06) wrong.push(`${where}: too colorful for ${mood}`);
      }
      if (types.some(t => !TYPES[t])) wrong.push(`${palette}: no such type`);
    }
    await expect(wrong).toEqual([]);
    await expect(Object.keys(PALETTES).length >= 40).toBe(true);
  });

  test('mixing: chance picks only what suits; a name is a look; a fade stays readable; advice comes with a fix that works', async ({ expect }) => {
    let seed = 1;
    const random = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
    const themes = [PLAIN];
    for (let i = 0; i < 300; i++) themes.push(surprise(themes.at(-1), random));
    await expect(themes.filter(t => advice(t).length).map(t => t.name)).toEqual([]);
    await expect(themes.slice(1).filter(({ look }) => { const p = PALETTES[look.palette]; return !p.types.includes(look.type) || !p.shapes.includes(look.shape) || !p.contrasts.includes(look.contrast); })).toEqual([]);
    await expect([new Set(themes.map(t => t.name)).size > 140, new Set(themes.slice(1).map(t => t.look.palette)).size > 35]).toEqual([true, true]);
    const halfway = themes.slice(1).filter((t, i) => advice(blend(themes[i], t, 0.5)).some(a => a.reading));
    await expect(halfway.length <= 3).toBe(true);
    const { palette, shape } = surprise(themes[5], random, { palette: 'Linen', shape: 'square' }).look;
    await expect([palette, shape]).toEqual(['Linen', 'square']);
    await expect(lookOf(lookName(themes[9].look))).toEqual(themes[9].look);
    await expect([lookOf('fern')?.palette, lookOf('velvet-moss-42')]).toEqual(['Fern', null]);
    await expect(themeVars(blend(themes[1], themes[2], 1))).toEqual(themeVars(themes[2]));
    await expect(distance(themes[2], themes[1]) > 0).toBe(true);

    let bad = { ...PLAIN, radius: 20, panel: 0, density: 0.7, colors: { ...PLAIN.colors, 'fg-muted': ['#c0c0c0', '#444444'], accent: ['#eeeeee', '#f04848'] } };
    const said = advice(bad).map(a => a.say);
    await expect(said.length >= 5).toBe(true);
    for (let i = 0; i < 12 && advice(bad).some(a => a.fix); i++) bad = advice(bad).find(a => a.fix).fix(bad);
    await expect(advice(bad).map(a => a.say)).toEqual([]);
  });

  test('theme/looks: the ready-made looks are what the studio makes', async ({ expect }) => {
    const css = await Promise.all(Object.keys(READY).map(name => fetch(`../theme/looks/${name}.css`).then(r => r.text())));
    await expect(Object.values(READY).filter((look, i) => !css[i].includes(themeCSS(mix(look)).split('\n').slice(1).join('\n')))).toEqual([]);
  });

  /* ── the fonts ── */
  const urls = css => [...css.matchAll(/url\("([^"]+)"\)/g)].map(m => m[1]);
  test('fonts: every file and its license are there, and every look names only fonts it brings', async ({ expect }) => {
    const wrong = [], there = async path => (await fetch(path)).ok || wrong.push(path);
    await Promise.all(Object.keys(FONTS).flatMap(name => [there(`../theme/fonts/${name}/LICENSE.txt`), ...urls(fontFaces([name], '../theme/fonts')).map(there)]));
    for (const name of Object.keys(READY)) {
      const css = await (await fetch(`../theme/looks/${name}.css`)).text();
      const brought = new Set([...css.matchAll(/@font-face \{ font-family: "([^"]+)"/g)].map(m => m[1]));
      const named = [...css.matchAll(/--forgo-font-(?:sans|heading|mono): ([^;]+);/g)].map(m => m[1]).join();
      for (const { family } of Object.values(FONTS)) if (named.includes(`"${family}"`) !== brought.has(family) || brought.has(family) !== brought.has(`${family} stand-in`)) wrong.push(`${name}: ${family}`);
      await Promise.all(urls(css).map(u => there(new URL(u, new URL('../theme/looks/', location.href)).href)));
    }
    await expect(wrong).toEqual([]);
  });

  each(Object.keys(FONTS).map(font => ({ font })), r => `fonts: nothing moves when ${r.font} arrives`, async ({ mount, expect }, { font }) => {
    const { family } = FONTS[font], words = 'The dough rests for eighteen hours, untouched, and then it goes into a very hot oven. '.repeat(4);
    const box = await mount(`<div style="width:420px"><style>${fontFaces([font], new URL('../theme/fonts', location.href).href)}</style><p></p><p></p><span></span><br><span></span></div>`);
    const [real, stand] = box.querySelectorAll('p'), [wide, wideStand] = box.querySelectorAll('span');
    for (const [n, f] of [[real, family], [stand, `${family} stand-in`], [wide, family], [wideStand, `${family} stand-in`]]) n.style.cssText = `font: 16px/normal "${f}"; margin: 0; white-space: ${n.localName === 'span' ? 'nowrap' : 'normal'}`;
    real.textContent = stand.textContent = words;
    wide.textContent = wideStand.textContent = words.slice(0, 85);
    await document.fonts.load(`16px "${family}"`);
    await expect(document.fonts.check(`16px "${family}"`)).toBe(true);
    await expect(Math.abs(wide.offsetWidth / wideStand.offsetWidth - 1) < 0.04).toBe(true);
    const line = n => { n.textContent = 'One line'; return n.offsetHeight; };
    await expect(Math.abs(line(real) - line(stand)) <= 1).toBe(true);
  });

  test('the plain theme is theme/tokens.css', async ({ expect }) => {
    await expect(advice(PLAIN)).toEqual([]);
    const tokens = await (await fetch('../theme/tokens.css')).text();
    await expect(Object.entries(PLAIN.colors).filter(([role, [l, d]]) => !new RegExp(`--forgo-${role}:\\s+light-dark\\(${l}, ${d}\\)`).test(tokens)).map(([r]) => r)).toEqual([]);
  });

  test('search: a button and a key; finds pages, examples and the API; the key can be changed', async ({ mount, expect }) => {
    const { doc, win } = await page(mount, 'select');
    win.localStorage.removeItem('forgo-search-key');
    const palette = doc.getElementById('site-search'), field = palette.shadowRoot.querySelector('.field');
    const rows = () => [...palette.shadowRoot.querySelectorAll('[role=option]')].map(r => r.textContent);
    doc.getElementById('search-button').button.click();
    await expect(() => [palette.open, rows()[0], rows().length > 30]).toEqual([true, 'Theme', true]);
    const type = text => { field.value = text; field.dispatchEvent(new win.InputEvent('input', { bubbles: true })); };
    type('slid');
    await expect(() => rows()[0]).toBe('Slider');
    type('popup-width');
    await expect(() => rows().some(r => r === 'popup-widthattribute of forgo-select')).toBe(true);
    type('options from a server');
    await expect(() => rows()[0]).toBe('Options from a serverSelect');
    await expect(() => !!doc.getElementById('options-from-a-server')).toBe(true);
    type('--forgo-slider-track-h');
    await expect(() => rows()[0]).toBe('--forgo-slider-track-hotherwise 4px');
    const pick = palette.querySelector('forgo-segmented');
    pick.value = '/';
    pick.dispatchEvent(new win.Event('change'));
    await expect(() => [palette.getAttribute('shortcut'), doc.querySelector('#search-button forgo-kbd').keys]).toEqual(['/', '/']);
    palette.hide();
    doc.body.dispatchEvent(new win.KeyboardEvent('keydown', { key: '/', bubbles: true, cancelable: true }));
    await expect(() => palette.open).toBe(true);
    win.localStorage.removeItem('forgo-search-key');
  });

  test('studio: the address is the theme; parts, edits, Keep, Back and Fix it', async ({ mount, expect }) => {
    const { doc, win } = await load(mount, 'studio.html', '#look=fern-editorial-pill&radius=12&accent=ff0066-ff88aa');
    const $ = id => doc.getElementById(id), css = () => $('css').getAttribute('code'), fire = (el, type) => el.dispatchEvent(new win.Event(type));
    await expect(() => [$('name').textContent, css().includes('--forgo-accent: light-dark(#ff0066, #ff88aa)'), css().includes('--forgo-radius-control: 12px')]).toEqual(['Fern, editorial, pill', true, true]);
    /* a part shows as chosen only while nothing it decides was changed */
    await expect(() => [$('type').value, $('density').value, $('shape').value || '', doc.querySelector('.su-chip :checked')]).toEqual(['Editorial', 'regular', '', null]);
    const slider = doc.querySelector('[data-number=radius]');
    slider.value = 3;
    fire(slider, 'input');
    await expect(() => [win.location.hash.includes('radius=3'), $('stage').style.getPropertyValue('--forgo-radius-control')]).toEqual([true, '3px']);
    /* another part leaves changes by hand alone */
    $('type').value = 'Mono';
    fire($('type'), 'change');
    await expect(() => [$('name').textContent, slider.value, css().includes('#ff0066')]).toEqual(['Fern, mono, pill', 3, true]);
    doc.querySelector('[data-keep=shape]').checked = true;
    doc.querySelector('[data-keep=type]').checked = true;
    $('random').click();
    await expect(() => [$('name').textContent.startsWith('Fern'), slider.value, $('type').value]).toEqual([false, 3, 'Mono']);
    $('back').click();
    await expect(() => $('name').textContent).toBe('Fern, mono, pill');
    doc.querySelector('.su-chip [value=Linen]').click();
    await expect(() => [doc.querySelector('.su-chip :checked')?.value, css().includes('#ff0066')]).toEqual(['Linen', false]);
    $('start').value = 'terminal';
    fire($('start'), 'change');
    await expect(() => [$('name').textContent, $('shape').value]).toEqual(['Terminal, mono, square', 'square']);
    await expect(() => $('advice').textContent).toBe('Easy to read, light and dark.');
    const hint = doc.querySelector('[data-role=fg-muted]');
    hint.value = '#dddddd';
    fire(hint, 'input');
    await expect(() => $('advice').textContent).toMatch(/Hints are hard to read on highlighted rows in light/);
    $('advice').querySelector('forgo-button').click();
    await expect(() => $('advice').textContent).toBe('Easy to read, light and dark.');
    /* an address from before looks had names still opens on something */
    win.location.hash = '#name=velvet-moss-42';
    await expect(() => /^\w+, \w+, \w+$/.test($('name').textContent)).toBe(true);
  });

  test('landing: the film plays every scene without a fault, never takes the focus, and pauses; another look, or plain', async ({ mount, note, expect }) => {
    const { doc, win } = await load(mount, 'index.html');
    const $ = id => doc.getElementById(id);
    await expect(() => !!win.forgoFilm).toBe(true);
    const { reel } = win.forgoFilm;
    if (!win.forgoFilm.playing) $('pause').click();                  // it doesn't start by itself for people who want less motion
    await expect(() => win.forgoFilm.playing).toBe(true);
    const link = doc.querySelector('.top-links a');
    link.focus();
    reel.speed = 40;
    reel.light = true;
    const seen = new Set(), taken = [];
    for (let i = 0; i < 900 && !(seen.size >= 12 && reel.scene === 'deploy'); i++) {
      seen.add(reel.scene);
      if (doc.activeElement !== link) taken.push(reel.scene);
      await new Promise(r => setTimeout(r, 30));
    }
    await note([...seen].join(' '));
    await expect([seen.size >= 12, reel.errors, taken]).toEqual([true, [], []]);
    $('pause').click();
    await expect(() => [win.forgoFilm.playing, $('pause').textContent]).toEqual([false, 'Play']);
    const worn = $('worn').textContent;
    $('another').click();
    await expect(() => $('worn').textContent !== worn).toBe(true);
    $('plain').click();
    await new Promise(r => setTimeout(r, 1900));
    await expect(() => doc.documentElement.style.getPropertyValue('--forgo-bg')).toBe('light-dark(#ffffff, #09090b)');
  }, { timeout: 40000 });

  each(['index.html', 'studio.html', 'palettes.html', 'fonts.html', 'component.html?name=select'].map(page => ({ page })), r => `${r.page}: while it loads only its color shows, then all of it at once`, async ({ mount, expect }, { page }) => {
    const frame = await mount('<iframe title="page" style="width:1280px;height:900px;border:0"></iframe>'), early = [];
    frame.src = `../docs/${page}`;
    const end = Date.now() + 8000;
    for (let doc = null; Date.now() < end;) {
      await new Promise(r => requestAnimationFrame(r));
      doc = frame.contentDocument;
      if (!doc?.body || !doc.URL.includes('/docs/') || !doc.querySelector('forgo-layout')) continue;
      if (doc.documentElement.hasAttribute('data-ready')) break;
      if (frame.contentWindow.getComputedStyle(doc.body).opacity !== '0') early.push(doc.readyState);
    }
    const doc = frame.contentDocument;
    await expect([early, doc.documentElement.hasAttribute('data-ready'), undefinedForgo(doc), !!doc.querySelector('h1').textContent]).toEqual([[], true, [], true]);
  });

  /* what the docs still draw by hand, by file: type, corners and borders are the components' job. Only ever lower these */
  test('hand-drawn rules in the docs only get fewer', async ({ expect }) => {
    const MOST = { 'style.css': 5, 'docs.css': 19, 'component.css': 10, 'landing.css': 5, 'studio.css': 20, 'theme-stage.css': 4 };
    const over = await Promise.all(Object.entries(MOST).map(async ([file, most]) => {
      const css = (await (await fetch(`../docs/${file}`)).text()).replace(/\/\*[\s\S]*?\*\//g, '');
      const n = (css.match(/[{;]\s*(font(-size|-weight|-family)?|letter-spacing|text-transform|line-height|border(-[a-z-]+)?|box-shadow)\s*:/g) ?? []).length;
      return n === most ? '' : `${file}: ${n}, ${n > most ? 'more than' : 'so lower'} ${most}`;
    }));
    await expect(over.filter(Boolean)).toEqual([]);
  });

  test('playground: a field shows its error, and can stand in a form field, in the code too', async ({ mount, expect }) => {
    const { doc, win } = await page(mount, 'select');
    const pg = doc.querySelector('.playground'), $ = a => pg.querySelector(`[data-attr="${a}"]`), code = () => pg.querySelector('.pg-code').getAttribute('code');
    const target = pg.querySelector('.pg-stage > forgo-select'), set = (el, prop, v) => { el[prop] = v; el.dispatchEvent(new win.Event('change', { bubbles: true })); };
    set($('error'), 'value', 'Taken');
    await expect(() => [target.shadowRoot.querySelector('.field-error')?.textContent, code().includes('error="Taken"')]).toEqual(['Taken', true]);
    set($('in-form-field'), 'checked', true);
    await expect(() => [target.parentElement.localName, target.parentElement.shown, target.getAttribute('aria-label')]).toEqual(['forgo-form-field', 'Taken', 'Label']);
    set($('field-label'), 'value', 'Plan');
    await expect(() => [/^<forgo-form-field\s+label="Plan"\s+hint="A hint"\s*>\s*<forgo-select/.test(code()), code().includes('aria-')]).toEqual([true, false]);
    set($('in-form-field'), 'checked', false);
    await expect(() => [target.parentElement.className, code().startsWith('<forgo-select')]).toEqual(['pg-stage', true]);
  });

  test('playgrounds: what a component writes on its content is not in the code to copy', async ({ mount, expect }) => {
    for (const name of ['form-field', 'nav']) {
      const { doc } = await page(mount, name);
      const code = () => doc.querySelector('.playground .pg-code').getAttribute('code') || '';
      await expect(() => [code().includes('</forgo-'), /aria-(description|current)|<forgo-input[^>]*aria-label/.test(code())]).toEqual([true, false]);
    }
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
    const same = [[...doc.querySelectorAll('.doc-toc a')].map(a => a.hash.slice(1)), [...doc.querySelectorAll('.doc article > section[id]')].map(s => s.id)];
    if (String(same[0]) !== String(same[1])) problems.push(`contents ${same[0]} for sections ${same[1]}`);
    const ids = [...doc.querySelectorAll('[id]')].map(n => n.id);
    problems.push(...ids.filter((id, i) => ids.indexOf(id) !== i).map(id => `id ${id} twice`));

    /* the variables, attributes and pages it names */
    const known = [await (await fetch('../theme/tokens.css')).text(), await (await fetch('../src/shared/kinds.js')).text(), JSON.stringify(manifest)].join();
    const derived = /^--forgo-(type|match|popup|focus|shadow|syntax|intent|layout|toast|density|space|control|glyph|(neutral|accent|success|warn|danger)-(hover|active|soft|border|fg|text))\b/;
    problems.push(...new Set(source.match(/--forgo-[a-z0-9-]+/g)?.filter(v => !v.endsWith('-') && !derived.test(v) && !new RegExp(`${v}(?![\\w-])`).test(known)).map(v => `no variable ${v}`)));
    problems.push(...[...doc.querySelectorAll('.pg-row [data-slot][disabled]')].map(n => `nothing to show in the ${n.dataset.slot} slot (data-slots)`));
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
      if (!d || INVISIBLE.has(el.localName) || el.closest('forgo-column') || el.matches('forgo-table > :is([slot=empty], [slot=selection])') || el.closest('[hidden], forgo-modal, forgo-drawer, forgo-popover > :not(:first-child), forgo-accordion-item:not([open])')) continue;
      if (el.parentElement.closest('forgo-tree-item:not([expanded])')) continue;
      if (el.parentElement.matches('forgo-avatar-group[max]') && !el.checkVisibility()) continue;      // behind "+2"
      const r = el.getBoundingClientRect();
      if (r.width < 1 || r.height < 1) problems.push(`<${el.localName}> renders ${Math.round(r.width)}×${Math.round(r.height)}`);
    }
    const { icons } = await win.eval("import('/src/components/icon/registry.js')");
    for (const el of doc.querySelectorAll('.doc forgo-icon[name], .doc [icon]')) {
      const icon = el.getAttribute(el.localName === 'forgo-icon' ? 'name' : 'icon');
      if (icon !== 'none' && !icons[icon]) problems.push(`no icon "${icon}"`);
    }
    for (const c of doc.querySelectorAll('.doc forgo-code')) {
      if (c.shadowRoot.querySelector('code').textContent !== c.code) problems.push(`shown code differs: ${c.code.slice(0, 40)}`);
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

  test('icon browser: finds one, gives its code, goes through them with the arrows, and its search stays in sight', async ({ mount, expect }) => {
    const { doc, win } = await page(mount, 'icon-browser');
    const grid = () => doc.querySelectorAll('.finder-grid forgo-button');
    await expect(() => grid().length > 100, { timeout: 15000 }).toBe(true);
    const search = doc.querySelector('[slot=main-header] forgo-input');
    const top = search.getBoundingClientRect().top, scroller = doc.getElementById('shell').scrollerOf('main');
    scroller.scrollTop = 900;
    await expect([scroller.scrollTop, search.getBoundingClientRect().top]).toEqual([900, top]);
    await expect(doc.querySelector('.doc-toc')).toBe(null);
    search.value = 'rocket';
    search.dispatchEvent(new win.Event('input', { bubbles: true }));
    await expect(() => grid()[0].dataset.name).toBe('rocket');
    await expect(() => grid().length < 40).toBe(true);
    grid()[0].click();
    const sheet = doc.querySelector('.finder-sheet');
    await expect(() => sheet.open).toBe(true);
    await expect(sheet.querySelector('forgo-code').code).toContain("import 'forgo-ui/icons/rocket.js';");
    await expect(grid()[0].variant).toBe('soft');
    sheet.hide();
    await expect(() => grid()[0].variant).toBe('ghost');
    grid()[0].dispatchEvent(new win.KeyboardEvent('keydown', { key: 'End', bubbles: true }));
    const stops = () => [...grid()].map((b, i) => [b.shadowRoot.querySelector('button').tabIndex, i]).filter(([t]) => t === 0).map(([, i]) => i);
    await expect(stops).toEqual([grid().length - 1]);
    search.value = 'qqqzz';
    search.dispatchEvent(new win.Event('input', { bubbles: true }));
    await expect(() => doc.querySelector('#icon-finder forgo-empty').hidden).toBe(false);
    [...doc.querySelectorAll('.showcase-nav a')].find(a => a.search === '?name=icons').click();
    await expect(() => [doc.querySelectorAll('h1').length, !!doc.querySelector('[slot=main-header]'), doc.querySelectorAll('.doc-toc a').length]).toEqual([1, false, 2]);
  });

  test('sizes page: has every control of the shared scale, and in each size they are all one height', async ({ mount, expect }) => {
    const { doc, win } = await page(mount, 'sizes');
    const all = [...doc.querySelectorAll('.line > *')], which = doc.getElementById('which');
    const sized = ['button', 'icon-button', 'copy-button', 'segmented', 'color-swatch', 'checkbox', 'switch', 'input', 'number-field', 'select', 'combobox', 'pin-input', 'multiselect', 'tags', 'creatable', 'phone-input', 'date-picker', 'time-picker', 'datetime-picker'];
    await expect(sized.filter(t => !all.some(c => c.localName === `forgo-${t}`))).toEqual([]);
    for (const [size, height] of [['sm', 28], ['md', 32], ['lg', 40]]) {
      which.value = size;
      which.dispatchEvent(new win.Event('change'));
      await expect(() => all.map(c => `${c.localName} ${c.getBoundingClientRect().height}`).filter(h => !h.endsWith(` ${height}`))).toEqual([]);
    }
  });

  /* The first thing on a page is what you get without writing any styles. Its CSS puts things in place; customizing is for Theming and the examples */
  const ART = { 'color-swatch': /^\.paper$/ };            // what someone made with it, not the look of anything of ours
  each(COMPONENT_PAGES.map(name => ({ name })), r => `component page ${r.name}: the opening demo has only defaults, and fields are labelled by forgo-form-field`, async ({ expect }, { name }) => {
    const html = new DOMParser().parseFromString(await (await fetch(`/docs/pages/${name}.html`)).text(), 'text/html'), wrong = [];
    const hero = html.querySelector('template.hero')?.content;
    if (hero) {
      const sheet = new CSSStyleSheet();
      sheet.replaceSync([...hero.querySelectorAll('style')].map(s => s.textContent).join('\n'));
      const rules = [...sheet.cssRules].map(r => [r.selectorText, r.style]);
      for (const el of hero.querySelectorAll('[style]')) rules.push([el.localName, el.style]);
      for (const [where, style] of rules) {
        const set = [...style], ours = /(^|[\s>+~,])forgo-[\w-]+[^\s>+~]*$/.test(where);
        for (const p of set) if (p.startsWith('--forgo-')) wrong.push(`${where} sets ${p}`);
        if (where.includes('::part')) wrong.push(`${where} restyles a part`);
        if (ours) for (const p of set) if (/^(background|color|border|box-shadow|font|padding|line-height|letter-spacing)/.test(p)) wrong.push(`${where} sets ${p}`);
        const size = style.getPropertyValue('font-size') || style.getPropertyValue('font');
        if (size && !size.includes('var(--forgo-') && !ART[name]?.test(where)) wrong.push(`${where} has a font size of its own: ${size}`);
      }
    }
    for (const tpl of html.querySelectorAll('template')) for (const label of tpl.content.querySelectorAll('label')) if ([...label.querySelectorAll('*')].some(n => n.localName.startsWith('forgo-'))) wrong.push(`<label> around <${[...label.querySelectorAll('*')].find(n => n.localName.startsWith('forgo-')).localName}>: use forgo-form-field`);
    await expect(wrong).toEqual([]);
  });

  /* one line per page: what its demos should do */
  const DEMOS = {
    'pin-input': async ($, fire, doc) => { const c = doc.querySelector('.verify forgo-pin-input'); c.value = '000000'; doc.querySelector('.verify').requestSubmit(); await new Promise(r => setTimeout(r, 900)); return c.validationMessage.startsWith('That code'); },
    checkbox: async ($, fire) => { $('#all').checked = true; fire($('#all'), 'change'); return $('.packing').querySelectorAll('forgo-checkbox:not([checked])').length === 0 || [...$('.packing').children].every(c => c.checked); },
    'number-field': async ($, fire) => { $('#loaves').value = '4'; fire($('#loaves'), 'input'); return $('#price').textContent === '€18.00'; },
    'radio-group': async ($, fire) => { $('#shipping').value = '12'; fire($('#shipping'), 'change'); return $('#total').textContent === 'Total: €48'; },
    segmented: async ($, fire) => { $('#period').value = 'Day'; fire($('#period'), 'change'); return $('#count').textContent === '109 visits' && $('.bars').children.length === 12; },
    multiselect: async ($, fire) => { $('#guests').value = 'ada'; fire($('#guests'), 'change'); return $('#table').textContent.startsWith('A table for 2'); },
    'date-picker': async ($, fire) => { $('#stay').value = '2026-10-02/2026-10-09'; fire($('#stay'), 'change'); return $('#nights').textContent === '7 nights'; },
    'datetime-picker': async ($, fire) => { const z = $('.zone'); z.value = '2026-10-02T15:00:00Z'; fire(z, 'change'); return $('[label="Tokyo"] .zone').value.startsWith('2026-10-02T15:00'); },
    'color-picker': async ($, fire) => { $('#brand').value = '#00ff00'; fire($('#brand'), 'input'); return $('#sample').style.getPropertyValue('--forgo-accent') === '#00ff00'; },
    slider: async ($, fire) => { const was = $('.tone path').getAttribute('d'); $('#pitch').value = '8000'; fire($('#pitch'), 'input'); return $('.tone path').getAttribute('d') !== was; },
    meter: async ($, fire) => { $('#secret').value = 'a much longer one'; fire($('#secret'), 'input'); await new Promise(r => setTimeout(r, 50)); return $('#verdict').textContent === 'Strong'; },
    tree: async $ => { const f = $('#remote').firstElementChild; f.toggle(true); await new Promise(r => setTimeout(r, 900)); return f.items.length === 3; },
    menu: async $ => { $('#actions forgo-menu-item').click(); return $('#last').textContent === 'You chose “Rename”'; },
    drawer: async $ => { $('[commandfor=cart]').button.click(); return $('#cart').open; },
    layout: async $ => { $('#flip').button.click(); return $('#panes-said').textContent.startsWith('toggle'); },
    sizes: async ($, fire) => { $('#which').value = 'lg'; fire($('#which'), 'change'); return [...new Set([...$('.line').children].slice(0, 5).map(c => c.offsetHeight))].join() === '40'; },
    popups: async ($, fire) => { $('#gap').value = '8'; fire($('#gap'), 'input'); return $('#try').style.getPropertyValue('--forgo-popup-gap') === '8px'; },
    alert: async $ => { $('#check').click(); return $('#result forgo-alert')?.textContent.startsWith('Connected'); },
    modal: async ($, fire, doc) => { $('#erase').click(); await new Promise(r => setTimeout(r, 80)); return [...doc.body.children].some(n => n.shadowRoot?.querySelector('dialog[open]')); },
    toast: async ($, fire, doc) => { $('#ok').click(); await new Promise(r => setTimeout(r, 120)); return [...doc.querySelectorAll('forgo-toast')].flatMap(t => [...t.shadowRoot.querySelectorAll('.toast')]).length === 1; },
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
    const { doc } = await page(mount, 'icons');
    const input = doc.getElementById('wanted'), box = doc.getElementById('found');
    await expect(() => box.children.length).toBe(8);
    let drawn = 0;
    const seen = new (doc.defaultView.MutationObserver)(all => { drawn += all.length; });
    seen.observe(box, { childList: true });
    input.dispatchEvent(new doc.defaultView.Event('input'));
    await expect(() => drawn).toBe(1);                 // one listener, so one script
    seen.disconnect();
  });

  test('component page: the code shown is what runs (form, custom rows, server options), and looks swap their CSS', async ({ mount, expect }) => {
    const { doc, win } = await page(mount, 'select');
    const $ = s => doc.querySelector(s);
    $('#zone').value = 'Asia/Tokyo';
    $('#zone').dispatchEvent(new win.Event('change', { bubbles: true }));
    await expect(() => /Saturday, March 6, 2027.*12:00/.test($('#sample').textContent)).toBe(true);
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

  test('playgrounds: the snippet always shows the current value, however it changed', async ({ mount, expect }) => {
    const NEXT = { 'forgo-phone-input': '+33612345678', 'forgo-calendar': '2026-11-05', 'forgo-date-picker': '2026-11-05', 'forgo-time-picker': '09:15', 'forgo-datetime-picker': '2026-11-05T10:00:00Z', 'forgo-select': 'kiwi', 'forgo-multiselect': 'basil', 'forgo-radio-group': 'free', 'forgo-segmented': 'Day', 'forgo-color-picker': '#ff0000', 'forgo-color-swatch': '#ff0000' };
    const stale = [];
    let checked = 0;
    for (const name of COMPONENT_PAGES) {
      const { doc, frame } = await page(mount, name);
      for (const pg of doc.querySelectorAll('.playground')) {
        const { target } = pg.playground, tag = target.localName, code = () => pg.querySelector('.pg-code').getAttribute('code');
        if (!pg.querySelector('.pg-controls [data-attr="value"]') || !('value' in target)) continue;
        const before = String(target.value);
        target.value = NEXT[tag] ?? (/^-?[\d.]+$/.test(before) ? '7' : 'zed');
        target.dispatchEvent(new Event('change', { bubbles: true }));
        if (String(target.value) === before) continue;            // it refused: nothing to show
        checked++;
        await new Promise(r => setTimeout(r, 60));
        if (!code().includes(`value="${target.value}"`)) stale.push(`${tag}: ${target.value} not in ${code()}`);
      }
      frame.remove();
    }
    await expect(stale).toEqual([]);
    await expect(checked > 12).toBe(true);
  }, { timeout: 60000 });

  each(['combobox', 'select', 'multiselect', 'tags', 'creatable', 'date-picker', 'time-picker', 'datetime-picker', 'color-swatch', 'popover', 'menu', 'tooltip'].map(name => ({ name })),
    r => `playground ${r.name}: the open switch opens and closes the popup, and it stays open while you use the panel`, async ({ mount, expect }, { name }) => {
      const { doc } = await page(mount, name);
      const pg = doc.querySelector('.playground'), sw = pg.querySelector('[role=group][aria-label$=" popup"] [data-attr="open"]'), { target } = pg.playground;
      pg.scrollIntoView();                                     // a popup closes when its field is out of view
      await new Promise(r => setTimeout(r, 80));
      const is = want => expect(() => [target.open, sw.checked]).toEqual([want, want]);
      sw.click();
      await is(true);
      [...pg.querySelectorAll('.pg-row')].find(r => !r.contains(sw)).querySelector('label').click();
      await new Promise(r => setTimeout(r, 60));
      await is(true);
      sw.click();
      await is(false);
      target.show();
      await is(true);
      target.hide();
      await is(false);
    });

  test('component pages: light and dark from the menu; nav and main scroll by themselves; groups are alphabetical', async ({ mount, expect }) => {
    const { doc, win } = await page(mount, 'slider');
    const menu = doc.getElementById('theme-mode');
    for (const [mode, attr] of [['light', 'light'], ['dark', 'dark']]) {
      menu.value = mode;
      menu.dispatchEvent(new Event('change'));
      await expect(() => doc.documentElement.getAttribute('data-theme')).toBe(attr);
    }
    win.forgoTheme.set('system');
    const shell = doc.getElementById('shell'), main = shell.scrollerOf('main'), nav = shell.scrollerOf('left');
    main.scrollTop = 400;
    nav.scrollTop = 60;
    await expect(() => [main.scrollTop > 0, nav.scrollTop > 0, win.scrollY]).toEqual([true, true, 0]);
    const unsorted = GROUPS.slice(1).filter(([, pages]) => { const l = Object.values(pages); return String(l) !== String([...l].sort((a, b) => a.localeCompare(b, 'en'))); }).map(([g]) => g);
    await expect(unsorted).toEqual([]);
  });

  test('component pages (narrow): the nav opens as a drawer under the header, from a button that needs no script', async ({ mount, expect }) => {
    const { frame, doc, win } = await page(mount, 'badge');
    frame.style.width = '600px';
    const shell = doc.getElementById('shell'), drawer = doc.getElementById('nav-drawer');
    await expect(() => shell.hasAttribute('left-collapsed')).toBe(true);
    doc.getElementById('nav-toggle').button.click();
    await expect(() => drawer.open).toBe(true);
    await new Promise(r => setTimeout(r, 400));
    const d = drawer.shadowRoot.querySelector('.sheet').getBoundingClientRect(), header = shell.shadowRoot.querySelector('[part="header"]').getBoundingClientRect();
    await expect(() => [Math.round(d.top), Math.round(d.bottom)]).toEqual([Math.round(header.bottom), win.innerHeight]);
  });

  test('playground: every attribute is live, and a setting that needs another says so', async ({ mount, expect }) => {
    const manifest = await (await fetch('../custom-elements.json')).json();
    const dead = manifest.modules.flatMap(m => m.declarations || []).flatMap(d => (d.attributes || []).filter(a => /read once/i.test(a.description || '')).map(a => `${d.tagName} ${a.name}`));
    await expect(dead).toEqual([]);
    const { doc } = await page(mount, 'badge');
    const pg = doc.querySelector('.playground'), max = pg.querySelector('[data-attr="max"]');
    const note = max.parentElement.querySelector('.pg-need');
    await expect(() => [max.hasAttribute('disabled'), note.hidden, note.textContent]).toEqual([true, false, 'needs count']);
    pg.playground.target.setAttribute('count', '120');
    await expect(() => [max.hasAttribute('disabled'), note.hidden]).toEqual([false, true]);
  });

  /* the docs are made of the components: whatever they wear, they must hold up */
  const WORN = ['button', 'creatable', 'layout', 'tabs', 'tree', 'color-picker', 'date-picker', 'theme'];
  each(['porcelain', 'midnight', 'newsprint', 'terminal', 'lemonade'].map((look, i) => ({ look, pages: WORN.filter((_, k) => k % 5 === i || (k + 2) % 5 === i) })), r => `docs wearing ${r.look}: ${r.pages.join(', ')} read well and fit`, async ({ mount, expect }, { look, pages }) => {
    const had = localStorage.getItem('forgo-look');
    localStorage.setItem('forgo-look', look);
    const wrong = [], lum = c => { const { r, g, b } = parse(c); return luminance({ r, g, b }); };
    try {
      for (const page of pages) {
        const { doc, win } = await load(mount, `component.html?name=${page}`);
        await until(() => doc.querySelector('.doc-toc a'));
        await new Promise(r => setTimeout(r, 300));
        if (![...doc.styleSheets].some(s => s.href?.endsWith(`/looks/${look}.css`))) wrong.push(`${page}: not wearing it`);
        const main = doc.getElementById('shell').scrollerOf('main');
        if (main.scrollWidth > main.clientWidth + 1) wrong.push(`${page}: too wide by ${main.scrollWidth - main.clientWidth}`);
        for (const el of doc.querySelectorAll('.doc :is(h1, h2, h3, p, td, th, code, label, .pg-group-title), .showcase-nav a, .doc-toc a')) {
          if (!el.checkVisibility() || el.closest('.look, .example-preview, .pg-stage')) continue;
          let fill = null;
          for (let n = el; n && !fill; n = n.parentElement ?? n.getRootNode().host) { const c = win.getComputedStyle(n).backgroundColor; if (!/, 0\)$|transparent/.test(c)) fill = c; }
          const text = win.getComputedStyle(el).color;
          if (!/^rgb/.test(text) || !/^rgb\(/.test(fill ?? '')) continue;
          const [hi, lo] = [lum(text), lum(fill)].sort((a, b) => b - a), ratio = (hi + 0.05) / (lo + 0.05);
          if (ratio < 4.4) wrong.push(`${page}: "${el.textContent.trim().slice(0, 20)}" ${ratio.toFixed(2)}`);
        }
      }
    } finally { if (had === null) localStorage.removeItem('forgo-look'); else localStorage.setItem('forgo-look', had); }
    await expect([...new Set(wrong)]).toEqual([]);
  }, { timeout: 30000 });

  test('the look switch dresses the docs, and is remembered', async ({ mount, expect }) => {
    const had = localStorage.getItem('forgo-look');
    localStorage.removeItem('forgo-look');
    try {
      const { doc, win } = await load(mount, 'component.html?name=badge');
      await until(() => doc.getElementById('look'));
      const pick = doc.getElementById('look'), radius = () => win.getComputedStyle(doc.documentElement).getPropertyValue('--forgo-radius-control').trim();
      await expect(radius).toBe('4px');
      pick.value = 'fern';
      pick.dispatchEvent(new win.Event('change'));
      await expect(radius).toBe('99px');
      await expect(() => localStorage.getItem('forgo-look')).toBe('fern');
      /* the four looks further down are still themselves */
      await expect(() => win.getComputedStyle(doc.querySelector('.look-terminal')).getPropertyValue('--forgo-radius-control').trim()).toBe('0px');
      pick.value = '';
      pick.dispatchEvent(new win.Event('change'));
      await expect(radius).toBe('4px');
    } finally { if (had === null) localStorage.removeItem('forgo-look'); else localStorage.setItem('forgo-look', had); }
  });

  /* ── tuning one component ── */
  test('tuning: what no value makes good is never offered, for any component', async ({ expect }) => {
    const all = (await (await fetch('../custom-elements.json')).json()).modules.flatMap(m => m.declarations), offered = all.flatMap(m => settingsOf(m)).concat(Object.keys(KINDS).flatMap(settingsOfKind));
    await expect(offered.length > 200).toBe(true);
    await expect([...new Set(offered.filter(s => refusal(s.name) || /-(h|w|font-size|pad|pad-y|day-size)$|focus-ring|transition/.test(s.name)).map(s => s.name))]).toEqual([]);
    /* one color for every variant and meaning */
    await expect(settingsOf(all.find(m => m.tagName === 'forgo-button')).map(s => s.name).filter(n => /^--forgo-button-(bg|fg|border)$/.test(n))).toEqual([]);
    await expect(['forgo-input', 'forgo-button', 'forgo-card', 'forgo-menu', 'forgo-nav', 'forgo-checkbox', 'forgo-slider', 'forgo-badge'].map(t => kindOf(all.find(m => m.tagName === t)))).toEqual(['field', 'button', 'panel', 'popup', 'row', 'mark', 'track', null]);
    const known = new Set(all.flatMap(m => m.cssProperties ?? []).map(p => p.name)), kinds = await (await fetch('../src/shared/kinds.js')).text();
    await expect(Object.keys(KINDS).flatMap(settingsOfKind).map(s => s.name).filter(n => !known.has(n) && !kinds.includes(n))).toEqual([]);
    await expect([allowed('--forgo-input-radius', '9px'), allowed('--forgo-input-h', '9px'), allowed('--forgo-input-bg', 'url(//x)'), allowed('--forgo-input-bg', 'red; } * {'), allowed('--other-bg', 'red'), allowed('--forgo-row-bg-selected', 'light-dark(#111111, #ffffff)')]).toEqual([true, false, false, false, false, true]);
  });

  test('studio: click a component, change it alone or its whole kind, put it back; the address and the CSS follow', async ({ mount, expect }) => {
    const { doc, win } = await load(mount, 'studio.html', '#look=graphite-system-soft-regular-balanced-plain');
    const $ = id => doc.getElementById(id), css = () => $('css').getAttribute('code'), fire = (el, type) => el.dispatchEvent(new win.Event(type, { bubbles: true }));
    const press = el => { for (const type of ['pointerdown', 'mousedown', 'pointerup', 'mouseup', 'click']) el.dispatchEvent(new win.MouseEvent(type, { bubbles: true, composed: true, cancelable: true })); };
    const row = name => doc.querySelector(`.tn-row[data-name="${name}"]`), radius = sel => win.getComputedStyle(doc.querySelector(sel).shadowRoot.querySelector('.control')).borderTopLeftRadius;
    $('tuning').checked = true;
    fire($('tuning'), 'change');
    const input = doc.querySelector('#stage forgo-input'), select = doc.querySelector('#stage forgo-select');
    press(select.shadowRoot.querySelector('.forgo-combo-trigger'));
    await until(() => $('tune-what').value === 'forgo-select' && row('--forgo-select-radius'));
    await expect([select.open, $('tune').hidden]).toEqual([false, false]);                // aimed at, not opened
    press(input);
    await until(() => row('--forgo-input-radius'));
    const slider = row('--forgo-input-radius').querySelector('forgo-slider');
    await expect(() => Number(slider.value)).toBe(parseInt(radius('#stage forgo-input'), 10));
    slider.value = 13;
    fire(slider, 'input');
    await expect(() => [radius('#stage forgo-input'), css().includes('--forgo-input-radius: 13px'), decodeURIComponent(win.location.hash).includes('--forgo-input-radius=13px')]).toEqual(['13px', true, true]);
    await expect(() => win.getComputedStyle(select.shadowRoot.querySelector('.forgo-combo')).borderTopLeftRadius !== '13px').toBe(true);
    /* the whole kind */
    $('tune-scope').value = 'kind';
    fire($('tune-scope'), 'change');
    await until(() => row('--forgo-field-radius'));
    const every = row('--forgo-field-radius').querySelector('forgo-slider');
    every.value = 2;
    fire(every, 'input');
    await expect(() => [win.getComputedStyle(select.shadowRoot.querySelector('.forgo-combo')).borderTopLeftRadius, radius('#stage forgo-input')]).toEqual(['2px', '13px']);
    $('tune-reset').click();
    await expect(() => [css().includes('--forgo-field-radius'), css().includes('--forgo-input-radius: 13px')]).toEqual([false, true]);
    /* off: it's a page again */
    $('tuning').checked = false;
    fire($('tuning'), 'change');
    press(select.shadowRoot.querySelector('.forgo-combo-trigger'));
    await expect(() => select.open).toBe(true);
  }, { timeout: 15000 });

  test('studio: a change that makes words hard to read is noticed on the component itself, and put right', async ({ mount, expect }) => {
    const { doc } = await load(mount, 'studio.html', '#look=graphite-system-soft-regular-balanced-plain&--forgo-field-bg=light-dark(%23222222, %23dddddd)&--forgo-row-bg-selected=transparent&--forgo-input-h=90px');
    const $ = id => doc.getElementById(id);
    await expect(() => $('css').getAttribute('code').includes('--forgo-input-h')).toBe(false);          // an address can't bring what isn't offered
    await expect(() => $('advice').textContent).toMatch(/hard to read in light/);
    for (let i = 0; i < 8 && $('advice').querySelector('forgo-button'); i++) { $('advice').querySelector('forgo-button').click(); await new Promise(r => setTimeout(r, 700)); }
    await expect(() => [$('advice').textContent, $('css').getAttribute('code').includes('--forgo-field-bg')]).toEqual(['Easy to read, light and dark.', false]);
  }, { timeout: 20000 });

  test('studio: a ready-made look brings its own details, and they go with it; yours stay', async ({ mount, expect }) => {
    const { doc, win } = await load(mount, 'studio.html', '#look=ink-system-square-regular-bold-plain');
    const $ = id => doc.getElementById(id), css = () => $('css').getAttribute('code'), hash = () => decodeURIComponent(win.location.hash);
    await expect(() => [css().includes('--forgo-badge-radius: 0px'), hash().includes('--forgo-')]).toEqual([true, false]);
    win.location.hash = `${win.location.hash}&--forgo-card-radius=20px&--forgo-badge-radius=`;
    await expect(() => [css().includes('--forgo-card-radius: 20px'), css().includes('--forgo-badge-radius')]).toEqual([true, false]);
    doc.querySelector('.su-chip [value=Linen]').click();
    await expect(() => [css().includes('--forgo-card-radius: 20px'), css().includes('--forgo-switch-radius: 0px')]).toEqual([true, false]);
  });

  test('studio: density and text size show on the stage', async ({ mount, expect }) => {
    const { doc, win } = await load(mount, 'studio.html', '#look=linen-system-soft-regular');
    const height = () => doc.querySelector('#stage forgo-input').getBoundingClientRect().height, size = () => parseFloat(win.getComputedStyle(doc.querySelector('#stage .st-hint')).fontSize);
    await expect(height).toBe(32);
    const pick = doc.getElementById('density'), was = size();
    pick.value = 'compact';
    pick.dispatchEvent(new win.Event('change'));
    await until(() => height() === 28);                    // it fades there
    pick.value = 'roomy';
    pick.dispatchEvent(new win.Event('change'));
    await until(() => height() === 36 && size() > was);
  }, { timeout: 12000 });

  test('component pages change without loading again; Back returns', async ({ mount, expect }) => {
    const { doc, win } = await load(mount, 'component.html?name=badge');
    await until(() => doc.querySelector('.doc-toc a'));
    win.stayed = true;
    const link = name => [...doc.querySelectorAll('.showcase-nav a')].find(a => a.search === `?name=${name}`);
    link('button').click();
    await expect(() => doc.querySelector('.doc h1').textContent).toBe('Button');
    await expect(() => [win.stayed, doc.querySelectorAll('.doc article').length, win.location.search, link('button').getAttribute('aria-current'), link('badge').hasAttribute('aria-current'), doc.title]).toEqual([true, 1, '?name=button', 'page', false, 'Button · forgo/ui']);
    await until(() => doc.querySelector('.playground').playground);
    win.history.back();
    await expect(() => doc.querySelector('.doc h1').textContent).toBe('Badge');
    /* asked twice in a row, the last one wins */
    link('tree').click(); link('menu').click();
    await expect(() => doc.querySelector('.doc h1').textContent).toBe('Menu');
    await new Promise(r => setTimeout(r, 300));
    await expect(() => [doc.querySelector('.doc h1').textContent, doc.querySelectorAll('.doc article').length]).toEqual(['Menu', 1]);
  }, { timeout: 15000 });
});
