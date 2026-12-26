/**
 * component.js — turns pages/<name>.html into a component's page (docs only).
 *
 * A page file is plain HTML with a few hooks:
 *   <article data-tag="forgo-select"> an <h1>, a .doc-lede, then <section id>s with an <h2> each
 *   .example > template.src [data-fold]   shown live and as code. Its <script type="module"> is the
 *                                         code that runs: what you read can't differ from what you see
 *   .playground, .variant-grid            see playground.js
 *   .looks > template[data-name]          a <style> whose rule is applied to a copy of .looks > template.demo;
 *                                         the code of the one you're using is shown below
 *   [data-api]                            the API tables of its tags
 */
import '../src/index.js';
import { formatSnippet, codeBlock } from './snippets.js';
import { meta, importLine } from './api.js';
import { apiPanel } from './api-panel.js';
import { initPlaygrounds } from './playground.js';
import { navLinks, PAGES } from './nav.js';

const el = (tag, props = {}, ...kids) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) if (k === 'text') n.textContent = v; else n.setAttribute(k, v);
  n.append(...kids);
  return n;
};

/* ── examples ───────────────────────────────────────────────────────── */

/* a parsed <script> never runs; a created one does */
function run(script) {
  const live = el('script', { type: 'module' });
  live.textContent = script.textContent;
  script.replaceWith(live);
}

function example(box) {
  const tpl = box.querySelector('template.src');
  const preview = el('div', { class: 'example-preview' });
  preview.append(document.importNode(tpl.content, true));
  const code = codeBlock(formatSnippet(tpl.content, { width: 80 }));
  tpl.replaceWith(preview, 'fold' in tpl.dataset ? el('forgo-accordion-item', { class: 'example-fold', heading: 'Code' }, code) : code);
  preview.querySelectorAll('script').forEach(run);
}

/* ── looks: the same component, dressed by CSS variables only ───────── */

function looks(box) {
  const demo = box.querySelector('template.demo');
  const all = [...box.querySelectorAll('template[data-name]')].map((t, i) => {
    const css = t.content.querySelector('style').textContent.trim(), cls = css.match(/^\.([\w-]+)/)[1];
    const card = el('div', { class: `look ${cls}`, role: 'group', 'aria-label': t.dataset.name }, document.importNode(demo.content, true));
    for (const type of ['focusin', 'pointerdown']) card.addEventListener(type, () => choose(i));
    return { name: t.dataset.name, css, card };
  });
  const pick = el('forgo-segmented', { 'aria-label': 'Look', size: 'sm', value: '0' }, ...all.map((l, i) => el('option', { value: i, text: l.name })));
  const code = codeBlock(all[0].css, { language: 'css', label: 'All of its CSS' });
  function choose(i) {
    if (pick.value !== String(i)) pick.value = String(i);
    all.forEach((l, k) => l.card.toggleAttribute('data-current', k === i));
    code.setAttribute('code', all[i].css);
  }
  pick.addEventListener('change', () => choose(Number(pick.value)));
  box.replaceChildren(el('style', { text: all.map(l => l.css).join('\n') }), el('div', { class: 'look-grid' }, ...all.map(l => l.card)), pick, code);
  choose(0);
}

/* ── the page ───────────────────────────────────────────────────────── */

const main = document.getElementById('doc');

async function build() {
  const name = new URLSearchParams(location.search).get('name') || PAGES[0];
  document.querySelector('.showcase-nav').append(...navLinks(name));
  if (!PAGES.includes(name)) {
    main.append(el('h1', { text: 'No such page' }), el('p', { class: 'doc-lede', text: 'Pick a component on the left.' }));
    return;
  }
  const html = await (await fetch(new URL(`./pages/${name}.html`, import.meta.url))).text();
  const article = document.importNode(new DOMParser().parseFromString(html, 'text/html').querySelector('article'), true);
  const { tag } = article.dataset, m = await meta(tag);
  document.title = `${article.querySelector('h1').textContent} · forgo/ui`;
  article.querySelector('.doc-lede').after(codeBlock(importLine(m), { language: 'js', className: 'section-import', label: 'Import' }));
  article.querySelectorAll('.looks').forEach(looks);
  main.append(article);
  article.querySelectorAll('.example').forEach(example);
  await Promise.all([
    initPlaygrounds(article),
    ...[...article.querySelectorAll('[data-api]')].map(async box => box.append(await apiPanel(box.dataset.api.split(',').map(t => t.trim())))),
  ]);
  contents(article);
}

/* On this page: the section being read is marked */
function contents(article) {
  const toc = document.querySelector('.doc-toc');
  const sections = [...article.querySelectorAll('section[id]')];
  const links = sections.map(s => {
    const h = s.querySelector('h2');
    h.append(' ', el('a', { class: 'doc-anchor', href: `#${s.id}`, 'aria-label': `Link to ${h.textContent.trim()}`, text: '#' }));
    return el('a', { href: `#${s.id}`, text: h.firstChild.textContent.trim() });
  });
  toc.append(el('div', { class: 'showcase-nav-heading', text: 'On this page' }), ...links);
  const scroller = document.getElementById('shell').scrollerOf('main');
  const mark = () => {
    const line = scroller.getBoundingClientRect().top + scroller.clientHeight * 0.3;
    const end = scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 2;
    const at = end ? sections.length - 1 : Math.max(0, sections.findLastIndex(s => s.getBoundingClientRect().top <= line));
    links.forEach((a, i) => (i === at ? a.setAttribute('aria-current', 'location') : a.removeAttribute('aria-current')));
  };
  scroller.addEventListener('scroll', mark, { passive: true });
  document.getElementById(location.hash.slice(1))?.scrollIntoView();
  mark();
}

/* narrow windows: the contents go first, then the nav moves into a drawer */
function fit() {
  const shell = document.getElementById('shell'), nav = document.querySelector('.showcase-nav');
  const drawer = el('forgo-drawer', { id: 'nav-drawer', side: 'left', within: '' }, el('span', { slot: 'header', text: 'Components' }));
  const copy = nav.cloneNode(true);
  copy.removeAttribute('slot');
  drawer.append(copy);
  main.append(drawer);
  document.getElementById('nav-toggle').addEventListener('click', () => drawer.toggle());
  for (const [query, side] of [['(max-width: 1180px)', 'right'], ['(max-width: 720px)', 'left']]) {
    const mq = matchMedia(query);
    const sync = () => { shell.toggle(side, mq.matches); if (side === 'left' && !mq.matches) drawer.hide(); };
    mq.addEventListener('change', sync);
    sync();
  }
}

export const ready = customElements.whenDefined('forgo-layout').then(build).then(fit);
