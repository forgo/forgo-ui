/**
 * component.js — turns pages/<name>.html into a component's page (docs only).
 *
 * A page file is plain HTML; what every page has in common is added here:
 *
 *   <article data-tags="forgo-tabs-line, forgo-tab"      the elements it documents (none: a page of prose)
 *            data-related="segmented accordion">         pages worth knowing about too
 *     <h1>, <p class="doc-lede">
 *     <template class="hero">                            the opening demo: a small, real use, with nothing but defaults
 *                                                        (docs.spec.js holds it to that); its code is folded
 *     <div class="playground" …>                         one or more, see playground.js
 *     <section id="examples"> <div class="recipe"><h3>, <p>, <template>
 *     <section id="theming"> <template>                  shown in every look (looks.js);
 *                            <style data-look="Round">   lines a look needs for this component
 *     <section id="keyboard"> <table class="keys">       rows of key, what it does
 *     <section id="anything-else"> <h2> …
 *     (the API is added at the end)
 *     <header>                                           instead of the lede and all that: a page that's a tool, over the full width,
 *                                                        with this pinned above it (icon-browser.html)
 *
 * An example's <script type="module"> is the code that runs: what you read
 * can't differ from what you see. It imports "forgo-ui" as an app would (the
 * import map is in component.html).
 *
 * All text is set by forgo-prose; examples, playgrounds and looks opt out of it (not-prose).
 */
import { ForgoTable } from '../src/components/table/table.js';
import '../src/index.js';
import { formatSnippet, codeBlock } from './snippets.js';
import { meta, importLine } from './api.js';
import { apiPanel } from './api-panel.js';
import { initPlaygrounds } from './playground.js';
import { navLinks, PAGES, labelOf } from './nav.js';
import { LOOKS, lookCSS } from './looks.js';
import { addSearch, slug } from './search.js';
import { addLookSwitch } from './look-switch.js';
import { STEPS, type } from '../src/shared/type.js';
import { cleanVars, themeVars, PLAIN } from './theme-make.js';

const el = (tag, props = {}, ...kids) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) if (k === 'text') n.textContent = v; else n.setAttribute(k, v);
  n.append(...kids);
  return n;
};
const list = s => (s || '').split(/[\s,]+/).filter(Boolean);

/* the heading and opening line of the sections every page shares */
const SHARED = {
  playground: ['Playground', 'Every setting it has. The code below always matches what you see.'],
  examples: ['Examples', 'The code shown is the code that’s running.'],
  theming: ['Theming', 'Four looks, made by setting CSS variables and nothing else. Click one to see its CSS.'],
  keyboard: ['Keyboard', ''],
  api: ['API', ''],
};

/* ── examples ───────────────────────────────────────────────────────── */

/* Whether a <script> that was parsed elsewhere and copied here runs is up to the
   browser (Chrome: yes, Firefox: no). One made here runs, once, everywhere. */
const ran = [];
const freshScript = old => {
  const script = el('script', { type: 'module' });
  /* browsers say nothing when a script written in the page has run, so it says so itself */
  const said = `example-${ran.length}`;
  ran.push(new Promise(done => addEventListener(said, done, { once: true })));
  script.textContent = `${old.textContent}\ndispatchEvent(new Event('${said}'));`;
  old.replaceWith(script);
};

function example(tpl, { fold = false } = {}) {
  const preview = el('div', { class: 'example-preview not-prose' });
  const content = document.importNode(tpl.content, true);
  content.querySelectorAll('script').forEach(freshScript);      // before it's in the page
  preview.append(content);
  const code = codeBlock(formatSnippet(tpl.content, { width: 80 }));
  /* md: an example's words are as large as its controls, whatever the page around it */
  return [el('forgo-card', { size: 'md' }, preview), fold ? el('forgo-accordion-item', { class: 'example-fold', heading: 'Code' }, code) : code];
}

function recipe(box) {
  const tpl = box.querySelector('template');
  const about = [...box.children].filter(n => n !== tpl);
  box.id = slug(box.querySelector('h3').textContent);              // search links here
  box.replaceChildren(el('forgo-prose', { size: 'md' }, ...about), el('div', { class: 'example' }, ...example(tpl)));
}

/* ── looks: the same component, dressed by CSS variables only ───────── */

function looks(section) {
  const demo = section.querySelector('template');
  const own = Object.fromEntries([...section.querySelectorAll('style[data-look]')].map(s => [s.dataset.look, s.textContent]));
  const box = el('div', { class: 'looks not-prose' });
  const all = Object.keys(LOOKS).map((name, i) => {
    const card = el('div', { class: `look look-${name.toLowerCase()}`, role: 'group', 'aria-label': name, 'data-theme': '' }, document.importNode(demo.content, true));
    for (const type of ['focusin', 'pointerdown']) card.addEventListener(type, () => choose(i));
    return { name, css: lookCSS(name, own[name]), card };
  });
  const pick = el('forgo-segmented', { 'aria-label': 'Look', size: 'sm', value: '0' }, ...all.map((l, i) => el('option', { value: i, text: l.name })));
  const code = codeBlock(all[0].css, { language: 'css', label: 'All of its CSS' });
  function choose(i) {
    if (pick.value !== String(i)) pick.value = String(i);
    all.forEach((l, k) => l.card.toggleAttribute('data-current', k === i));
    code.setAttribute('code', all[i].css);
  }
  pick.addEventListener('change', () => choose(Number(pick.value)));
  /* each card starts from the library's own look, whatever the page wears */
  const plain = `.look {\n${Object.entries({ ...cleanVars(), ...themeVars(PLAIN), '--forgo-font-heading': 'initial' }).map(([k, v]) => `  ${k}: ${v};`).join('\n')}\n}`;
  box.append(el('style', { text: [plain, ...all.map(l => l.css)].join('\n') }), el('div', { class: 'look-grid' }, ...all.map(l => l.card)), pick, code);
  demo.replaceWith(box);
  section.querySelectorAll('style[data-look]').forEach(s => s.remove());
  choose(0);
}

/* ── the parts every page shares ────────────────────────────────────── */

function complete(article, tags, metas) {
  const lede = article.querySelector('.doc-lede');
  const related = list(article.dataset.related);
  if (related.length) {
    lede.after(el('p', { class: 'doc-related' }, el('small', {}, 'See also ', ...related.flatMap((name, i) => [i ? ', ' : '', el('a', { href: `?name=${name}`, text: labelOf(name) })]))));
  }
  if (metas.length) {
    const lines = [...new Set(metas.map(importLine))].join('\n');
    (article.querySelector('.doc-related') || lede).after(codeBlock(lines, { language: 'js', className: 'section-import', label: 'Import' }));
  }
  const hero = article.querySelector(':scope > template.hero');
  if (hero) hero.replaceWith(el('div', { class: 'doc-hero example' }, el('forgo-badge', { class: 'doc-cap', size: 'xs', text: 'In use' }), ...example(hero, { fold: true })));

  const grounds = [...article.querySelectorAll(':scope > .playground, :scope > .variant-grid')];
  if (grounds.length) {
    const section = el('section', { id: 'playground' });
    grounds[0].before(section);
    const several = grounds.filter(g => g.matches('.playground')).length > 1;
    for (const g of grounds) section.append(...(several && g.matches('.playground') ? [el('h3', { class: 'doc-tag' }, el('code', { text: `<${g.dataset.tag}>` }))] : []), g);
  }
  if (tags.length) article.append(el('section', { id: 'api' }, el('div', { 'data-api': tags.join(','), class: tags.length > 1 ? 'several' : '' })));
  for (const [id, [title, intro]] of Object.entries(SHARED)) {
    const section = article.querySelector(`:scope > #${id}`);
    if (!section || section.querySelector(':scope > h2')) continue;
    const said = section.firstElementChild?.matches('p');
    section.prepend(el('h2', { text: title }), ...(intro && !said ? [el('p', { text: intro })] : []));
  }
  /* the type scale, set in itself */
  article.querySelector('#type-steps')?.append(...STEPS.map(step => { const row = el('p', { class: 'type-step', style: type(step), text: `${step[0].toUpperCase()}${step.slice(1)}` }); return row; }));
  /* what a column can hold, as the types themselves say */
  const types = article.querySelector('#column-types');
  if (types) {
    const code = t => el('code', { text: t });
    const FIELD = { text: 'input, or textarea', number: 'number-field', date: 'date-picker', datetime: 'datetime-picker', time: 'time-picker', choice: 'select', choices: 'multiselect', boolean: 'checkbox' }, WORDS = { contains: 'a word in it', range: 'from and to', values: 'a list' };
    types.append(el('table', {}, el('thead', {}, el('tr', {}, ...['Type', 'Holds', 'Filter', 'Changed with'].map(text => el('th', { scope: 'col', text })))),
      el('tbody', {}, ...ForgoTable.types.filter(t => t.about).map(t => el('tr', {}, el('td', {}, code(t.name)), el('td', { text: t.about }), el('td', { text: WORDS[t.filter] ?? '' }), el('td', { text: FIELD[t.field] }))))));
  }
  /* every icon, to search: only that page loads them */
  const finder = article.querySelector('#icon-finder'), search = article.querySelector('#icon-search');
  if (finder) import('./icon-finder.js').then(({ iconFinder }) => iconFinder(finder, search));
  article.querySelectorAll('.recipe').forEach(recipe);
  article.querySelectorAll('#theming').forEach(looks);
  for (const table of article.querySelectorAll('table')) {
    if (table.closest('forgo-table')) continue;
    if (table.matches('.keys') && !table.tHead) table.prepend(el('thead', {}, el('tr', {}, el('th', { scope: 'col', text: 'Key' }), el('th', { scope: 'col', text: 'What it does' }))));
    const ours = el('forgo-table', { class: 'doc-table' });
    table.replaceWith(ours);
    ours.append(table);
  }
}

/* ── the page ───────────────────────────────────────────────────────── */

const main = document.getElementById('doc'), shell = document.getElementById('shell'), toc = document.querySelector('.doc-toc');

const pageName = () => new URLSearchParams(location.search).get('name') || PAGES[0];
let turn = 0;

async function build() {
  const name = pageName(), mine = ++turn;
  if (!document.querySelector('.showcase-nav').children.length) document.querySelector('.showcase-nav').append(...navLinks());
  if (!PAGES.includes(name)) {
    main.append(el('forgo-prose', { size: 'lg', lede: '' }, el('h1', { text: 'No such page' }), el('p', { text: 'Pick a component on the left.' })));
    return;
  }
  const html = await (await fetch(new URL(`./pages/${name}.html`, import.meta.url))).text();
  const article = document.importNode(new DOMParser().parseFromString(html, 'text/html').querySelector('article'), true);
  const tags = list(article.dataset.tags), metas = (await Promise.all(tags.map(meta))).filter(Boolean);
  if (mine !== turn) return;                    // another page was asked for since
  document.title = `${article.querySelector('h1').textContent} · forgo/ui`;
  complete(article, tags, metas);
  /* everything above happened out of sight: the last page stays until this one is ready */
  main.querySelectorAll(':scope > forgo-prose').forEach(old => old.remove());
  shell.querySelector(':scope > [slot=main-header]')?.remove();
  const bar = article.querySelector(':scope > header');
  main.classList.toggle('tool', !!bar);
  if (bar) shell.append(el('forgo-prose', { slot: 'main-header', class: 'doc-bar', size: 'sm' }, bar));
  main.prepend(el('forgo-prose', { size: 'lg' }, article));               // the examples' scripts run now
  for (const nav of document.querySelectorAll('.showcase-nav')) for (const a of nav.links) if (a.search === `?name=${name}`) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  await Promise.all([
    initPlaygrounds(article),
    ...[...article.querySelectorAll('[data-api]')].map(async box => box.append(await apiPanel(list(box.dataset.api)))),
  ]);
  contents(article);
}

/* On this page: the nav marks the section being read */
function contents(article) {
  const sections = [...article.querySelectorAll(':scope > section[id]')];
  const links = sections.map(s => {
    const h = s.querySelector('h2'), title = h.textContent.trim();
    h.append(' ', el('a', { class: 'doc-anchor', href: `#${s.id}`, 'aria-label': `Link to ${title}`, text: '#' }));
    return el('a', { href: `#${s.id}`, text: title });
  });
  const group = el('forgo-nav-group', { heading: 'On this page' }, ...links);
  toc.replaceChildren(group);
  if (sections.length) shell.append(toc); else toc.remove();          // nothing to list, no column
  const at = document.getElementById(location.hash.slice(1));
  if (at) at.scrollIntoView(); else shell.scrollerOf('main').scrollTop = 0;
}

/* narrow windows: the contents go first, then the nav moves into a drawer */
function fit() {
  const nav = document.querySelector('.showcase-nav');
  const drawer = el('forgo-drawer', { id: 'nav-drawer', side: 'left', within: '' }, el('span', { slot: 'header', text: 'Components' }));
  const copy = nav.cloneNode(true);
  copy.removeAttribute('slot');
  drawer.append(copy);
  main.append(drawer);
  for (const [query, side] of [['(max-width: 1180px)', 'right'], ['(max-width: 720px)', 'left']]) {
    const mq = matchMedia(query);
    const sync = () => { shell.toggle(side, mq.matches); if (side === 'left' && !mq.matches) drawer.hide(); };
    mq.addEventListener('change', sync);
    sync();
  }
}

addSearch(document.querySelector('.showcase-topbar-actions'));
addLookSwitch(document.querySelector('.showcase-topbar-actions'));

/* From one component to the next without loading the page again, so nothing flashes. A link opened
   in a new tab, or to anywhere else, is the browser's. */
addEventListener('click', e => {
  const link = e.target.closest?.('a[href]');
  if (!link || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || link.target) return;
  const to = new URL(link.href);
  if (to.origin !== location.origin || to.pathname !== location.pathname || to.search === location.search) return;
  e.preventDefault();
  history.pushState(null, '', to);
  shown = to.search;
  document.getElementById('nav-drawer')?.hide();
  build();
});
let shown = location.search;
addEventListener('popstate', () => { if (location.search !== shown) build(); shown = location.search; });

/* the examples work from here on (at the latest three seconds later: one may be broken). For tests */
export const examplesRan = () => Promise.race([Promise.all(ran), new Promise(done => setTimeout(done, 3000))]);
export const ready = customElements.whenDefined('forgo-layout').then(build).then(fit).finally(window.forgoTheme.ready);
