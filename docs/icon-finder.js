/**
 * icon-finder.js — finds an icon among all of them, and gives its code (docs/pages/icon-browser.html).
 *
 * It's made of what the library ships: icons/find.js to search, icons/all.js for the drawings. Only this page loads them.
 */
import '../src/icons/all.js';
import { findIcons, CATEGORIES } from '../src/icons/find.js';
import { renderIcon } from '../src/index.js';
import { controlOf } from '../src/shared/trigger.js';

const AT_ONCE = 240;
const el = (tag, props = {}, ...kids) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) if (k === 'text') n.textContent = v; else if (v != null) n.setAttribute(k, v);
  n.append(...kids);
  return n;
};
const icon = (name, size) => el('forgo-icon', { name, size });
const number = n => n.toLocaleString('en');

export const codeOf = ({ name, builtIn }) => ({
  tag: `<forgo-icon name="${name}"></forgo-icon>`,
  line: builtIn ? '' : `import 'forgo-ui/icons/${name}.js';`,
});

/** `bar` gets the fields, `box` the icons. */
export function iconFinder(box, bar) {
  const every = findIcons(), count = c => every.filter(i => i.categories.includes(c)).length;
  const search = el('forgo-input', { type: 'search', placeholder: 'Search: money, arrow up, warning…', 'aria-label': 'Search', autocomplete: 'off' });
  const category = el('forgo-select', { value: '', 'aria-label': 'Category' }, el('option', { value: '', text: `Every category (${number(every.length)})` }), el('option', { value: 'built-in', text: `Built in (${every.filter(i => i.builtIn).length})` }),
    ...Object.entries(CATEGORIES).sort((a, b) => a[1].localeCompare(b[1])).map(([value, label]) => el('option', { value, text: `${label} (${count(value)})` })));
  const said = el('span', { class: 'finder-count', role: 'status' }), grid = el('div', { class: 'finder-grid', role: 'group', 'aria-label': 'Icons' }), more = el('div', { class: 'finder-more' });
  const none = el('forgo-empty', { icon: 'search', heading: 'No icon like that', hidden: '' }, 'Try what it shows, or what it’s for.');
  const sheet = el('forgo-drawer', { class: 'finder-sheet', side: 'bottom', within: '', modal: 'false' });
  bar.append(search, category, said);
  box.append(grid, more, none, sheet);

  let found = [], current = 0, chosen = null;
  const buttons = grid.children;
  const cell = one => {
    const b = el('forgo-button', { variant: one.name === chosen ? 'soft' : 'ghost', type: 'button', 'full-width': '', 'no-tooltip': '', 'data-name': one.name }, el('span', {}, icon(one.name, 'lg'), one.name));
    controlOf(b).tabIndex = -1;
    return b;
  };
  /* rows come as they're scrolled to, or as the keys get there */
  function grow(upTo = grid.childElementCount + AT_ONCE) {
    grid.append(...found.slice(grid.childElementCount, upTo).map(cell));
    more.hidden = grid.childElementCount >= found.length;
  }
  function at(i, focus) {
    if (i >= buttons.length) grow(i + AT_ONCE);
    if (buttons[current]) controlOf(buttons[current]).tabIndex = -1;
    current = i;
    if (buttons[i]) controlOf(buttons[i]).tabIndex = 0;
    if (focus) buttons[i]?.focus();
  }
  function show() {
    const only = category.value, all = findIcons(search.value, { category: only === 'built-in' ? '' : only });
    found = only === 'built-in' ? all.filter(i => i.builtIn) : all;
    grid.replaceChildren();
    current = 0;
    grow(AT_ONCE);
    at(0);
    box.closest('forgo-layout').scrollerOf('main').scrollTop = 0;
    said.textContent = `${number(found.length)} ${found.length === 1 ? 'icon' : 'icons'}`;
    none.hidden = found.length > 0;
  }

  let wait;
  search.addEventListener('input', () => { clearTimeout(wait); wait = setTimeout(show, 80); });
  category.addEventListener('change', show);
  new IntersectionObserver(seen => { if (seen.some(e => e.isIntersecting) && !more.hidden) grow(); }, { rootMargin: '600px' }).observe(more);

  grid.addEventListener('keydown', e => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const columns = getComputedStyle(grid).gridTemplateColumns.split(' ').length;
    const to = { ArrowRight: current + 1, ArrowLeft: current - 1, ArrowDown: current + columns, ArrowUp: current - columns, Home: 0, End: found.length - 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    if (to >= 0 && to < found.length) at(to, true);
  });
  grid.addEventListener('click', e => {
    const b = e.target.closest('forgo-button');
    if (!b) return;
    at([...buttons].indexOf(b));
    open(found[current]);
  });
  const press = name => { chosen = name; for (const b of buttons) b.variant = b.dataset.name === name ? 'soft' : 'ghost'; };
  sheet.addEventListener('close', () => { press(null); box.style.removeProperty('--sheet'); });

  function open(one) {
    press(one.name);
    const code = codeOf(one), copy = (label, value) => el('forgo-copy-button', { value, size: 'sm', text: label });
    const go = c => { const b = el('forgo-button', { size: 'sm', variant: 'soft', text: CATEGORIES[c] }); b.addEventListener('click', () => { search.value = ''; category.value = c; show(); sheet.hide(); }); return b; };
    sheet.replaceChildren(
      el('span', { slot: 'header', text: one.name }),
      el('div', { class: 'finder-one' },
        el('forgo-card', { class: 'finder-big' }, icon(one.name, 'lg')),
        el('div', { class: 'finder-about' },
          el('forgo-code', { language: 'html', code: code.line ? `<script type="module">\n  ${code.line}\n</script>\n${code.tag}` : code.tag, label: 'Its code', highlight: '' }),
          el('div', { class: 'finder-row' }, copy('Name', one.name), copy('Tag', code.tag), ...(code.line ? [copy('Import', code.line)] : []), copy('SVG', renderIcon(one.name))),
          el('div', { class: 'finder-row' }, ...(one.builtIn ? [el('forgo-badge', { intent: 'success', text: 'Built in: nothing to load' })] : []), ...one.categories.map(go)),
          el('forgo-prose', {}, el('p', { text: `${one.words.join(', ')}${one.former.length ? `. Once called ${one.former.join(', ')}.` : ''}` })))));
    sheet.show();
    /* the sheet leaves the icon in sight, and the last ones can be scrolled out from under it */
    requestAnimationFrame(() => {
      box.style.setProperty('--sheet', `${sheet.shadowRoot.querySelector('dialog').offsetHeight}px`);
      buttons[current].scrollIntoView({ block: 'nearest' });
    });
  }
  show();
}
