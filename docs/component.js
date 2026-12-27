/**
 * component.js — turns pages/<name>.html into a component's page (docs only).
 *
 * A page file is plain HTML; what every page has in common is added here:
 *
 *   <article data-tags="forgo-tabs-line, forgo-tab"      the elements it documents (none: a page of prose)
 *            data-related="segmented accordion">         pages worth knowing about too
 *     <h1>, <p class="doc-lede">
 *     <template class="hero">                            the opening demo; its code is folded
 *     <div class="playground" …>                         one or more, see playground.js
 *     <section id="examples"> <div class="recipe"><h3>, <p>, <template>
 *     <section id="theming"> <template>                  shown in every look (looks.js);
 *                            <style data-look="Round">   lines a look needs for this component
 *     <section id="keyboard"> <table class="keys">       rows of key, what it does
 *     <section id="anything-else"> <h2> …
 *     (the API is added at the end)
 *
 * An example's <script type="module"> is the code that runs: what you read
 * can't differ from what you see. It imports "forgo-ui" as an app would (the
 * import map is in component.html).
 */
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
const freshScript = old => {
  const script = el('script', { type: 'module' });
  script.textContent = old.textContent;
  old.replaceWith(script);
};

function example(tpl, { fold = false } = {}) {
  const preview = el('div', { class: 'example-preview' });
  const content = document.importNode(tpl.content, true);
  content.querySelectorAll('script').forEach(freshScript);      // before it's in the page
  preview.append(content);
  const code = codeBlock(formatSnippet(tpl.content, { width: 80 }));
  return [preview, fold ? el('forgo-accordion-item', { class: 'example-fold', heading: 'Code' }, code) : code];
}

function recipe(box) {
  const tpl = box.querySelector('template');
  const about = [...box.children].filter(n => n !== tpl);
  box.id = slug(box.querySelector('h3').textContent);              // search links here
  box.replaceChildren(el('div', {}, ...about), el('div', { class: 'example' }, ...example(tpl)));
}

/* ── looks: the same component, dressed by CSS variables only ───────── */

function looks(section) {
  const demo = section.querySelector('template');
  const own = Object.fromEntries([...section.querySelectorAll('style[data-look]')].map(s => [s.dataset.look, s.textContent]));
  const box = el('div', { class: 'looks' });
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
    lede.after(el('p', { class: 'doc-related' }, 'See also ', ...related.flatMap((name, i) => [i ? ', ' : '', el('a', { href: `?name=${name}`, text: labelOf(name) })])));
  }
  if (metas.length) {
    const lines = [...new Set(metas.map(importLine))].join('\n');
    (article.querySelector('.doc-related') || lede).after(codeBlock(lines, { language: 'js', className: 'section-import', label: 'Import' }));
  }
  const hero = article.querySelector(':scope > template.hero');
  if (hero) hero.replaceWith(el('div', { class: 'doc-hero example' }, ...example(hero, { fold: true })));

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
  article.querySelectorAll('.recipe').forEach(recipe);
  article.querySelectorAll('#theming').forEach(looks);
  for (const table of article.querySelectorAll('table')) {
    table.classList.add('doc-table');
    if (table.matches('.keys') && !table.tHead) table.prepend(el('thead', {}, el('tr', {}, el('th', { scope: 'col', text: 'Key' }), el('th', { scope: 'col', text: 'What it does' }))));
    const scroll = el('div', { class: 'doc-scroll' });
    table.replaceWith(scroll);
    scroll.append(table);
  }
}

/* ── the page ───────────────────────────────────────────────────────── */

const main = document.getElementById('doc');

const pageName = () => new URLSearchParams(location.search).get('name') || PAGES[0];
let turn = 0, leaving = null;

async function build() {
  const name = pageName(), mine = ++turn;
  if (!document.querySelector('.showcase-nav').children.length) document.querySelector('.showcase-nav').append(...navLinks(name));
  if (!PAGES.includes(name)) {
    main.append(el('h1', { text: 'No such page' }), el('p', { class: 'doc-lede', text: 'Pick a component on the left.' }));
    return;
  }
  const html = await (await fetch(new URL(`./pages/${name}.html`, import.meta.url))).text();
  const article = document.importNode(new DOMParser().parseFromString(html, 'text/html').querySelector('article'), true);
  const tags = list(article.dataset.tags), metas = (await Promise.all(tags.map(meta))).filter(Boolean);
  if (mine !== turn) return;                    // another page was asked for since
  document.title = `${article.querySelector('h1').textContent} · forgo/ui`;
  complete(article, tags, metas);
  /* everything above happened out of sight: the last page stays until this one is ready */
  main.querySelectorAll(':scope > article').forEach(old => old.remove());
  main.prepend(article);               // the examples' scripts run now
  for (const a of document.querySelectorAll('.showcase-nav-link')) {
    const on = a.search === `?name=${name}`;
    a.classList.toggle('active', on);
    if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  }
  await Promise.all([
    initPlaygrounds(article),
    ...[...article.querySelectorAll('[data-api]')].map(async box => box.append(await apiPanel(list(box.dataset.api)))),
  ]);
  contents(article);
}

/* On this page: the section being read is marked */
function contents(article) {
  leaving?.abort();
  leaving = new AbortController();
  const toc = document.querySelector('.doc-toc');
  const sections = [...article.querySelectorAll(':scope > section[id]')];
  const links = sections.map(s => {
    const h = s.querySelector('h2'), title = h.textContent.trim();
    h.append(' ', el('a', { class: 'doc-anchor', href: `#${s.id}`, 'aria-label': `Link to ${title}`, text: '#' }));
    return el('a', { href: `#${s.id}`, text: title });
  });
  toc.replaceChildren(el('div', { class: 'showcase-nav-heading', text: 'On this page' }), ...links);
  const scroller = document.getElementById('shell').scrollerOf('main');
  const mark = () => {
    const line = scroller.getBoundingClientRect().top + scroller.clientHeight * 0.3;
    const end = scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 2;
    const at = end ? sections.length - 1 : Math.max(0, sections.findLastIndex(s => s.getBoundingClientRect().top <= line));
    links.forEach((a, i) => (i === at ? a.setAttribute('aria-current', 'location') : a.removeAttribute('aria-current')));
  };
  scroller.addEventListener('scroll', mark, { passive: true, signal: leaving.signal });
  const at = document.getElementById(location.hash.slice(1));
  if (at) at.scrollIntoView(); else scroller.scrollTop = 0;
  mark();
}

/* narrow windows: the contents go first, then the nav moves into a drawer */
function fit() {
  const shell = document.getElementById('shell'), nav = document.querySelector('.showcase-nav');
  nav.querySelector('[aria-current]')?.scrollIntoView({ block: 'nearest' });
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

export const ready = customElements.whenDefined('forgo-layout').then(build).then(fit);
