/**
 * search.js — this site's search: a <forgo-command> and a button for it, in the
 * top bar of every page. What it knows is read when it's first opened: each
 * page's headings, and the API from custom-elements.json.
 *
 * The key is ⌘K / Ctrl+K unless a reader chose another (kept in localStorage).
 */
import '../src/components/command/command.js';
import { GROUPS, PAGES, labelOf } from './nav.js';
import { loadManifest } from './api.js';
import { filterOptions } from '../src/shared/option-query.js';

const KEY = 'forgo-search-key';
const here = file => new URL(file, import.meta.url).href;
const stored = () => { try { return localStorage.getItem(KEY); } catch { return null; } };
export const slug = text => text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

const pages = [
  ...GROUPS.flatMap(([group, items]) => Object.entries(items).map(([name, label]) => ({ value: name, label, group, href: here(`component.html?name=${name}`) }))),
  { value: 'studio', label: 'Theme studio', group: 'Foundations', href: here('studio.html') },
  { value: 'fonts', label: 'Fonts', group: 'Foundations', href: here('fonts.html') },
  { value: 'palettes', label: 'Palettes', group: 'Foundations', href: here('palettes.html') },
];

let known;
function learn() {
  known ??= Promise.all([
    Promise.all(PAGES.map(async name => {
      const page = new DOMParser().parseFromString(await (await fetch(here(`pages/${name}.html`))).text(), 'text/html');
      const at = (label, id) => ({ value: `${name}#${id}`, label, description: labelOf(name), group: 'On the pages', href: here(`component.html?name=${name}#${id}`) });
      return [...page.querySelectorAll('.recipe > h3')].map(h => at(h.textContent.trim(), slug(h.textContent)))
        .concat([...page.querySelectorAll('section[id] > h2')].map(h => at(h.textContent.trim(), h.parentElement.id)));
    })),
    loadManifest(),
  ]).then(([headings, manifest]) => {
    const pageOf = new Map(), api = [];
    /* the page that documents an element: read from the pages themselves */
    return Promise.all(PAGES.map(async name => { for (const tag of (await (await fetch(here(`pages/${name}.html`))).text()).match(/data-tags="([^"]*)"/)?.[1].split(/[\s,]+/) ?? []) if (!pageOf.has(tag)) pageOf.set(tag, name); })).then(() => {
      for (const [tag, m] of manifest) {
        const href = here(`component.html?name=${pageOf.get(tag)}#api`), add = (label, description) => api.push({ value: `${tag} ${label}`, label, description, group: 'API', href });
        for (const a of m.attributes) add(a.name, `attribute of ${tag}`);
        for (const x of m.members) add(x.kind === 'method' ? `${x.name}()` : x.name, `${x.kind === 'method' ? 'method' : 'property'} of ${tag}`);
        for (const e of m.events) add(e.name, `event of ${tag}`);
        for (const v of m.cssProperties) add(v.name, v.default ? `otherwise ${v.default}` : `variable of ${tag}`);
      }
      return [...pages, ...headings.flat(), ...api];
    });
  });
  return known;
}

/** Puts the button in `bar`, first, and the palette at the end of the page. */
export function addSearch(bar) {
  const palette = document.createElement('forgo-command');
  palette.setAttribute('recent', 'docs');
  palette.id = 'site-search';
  palette.setAttribute('placeholder', 'Search components, attributes, variables…');
  palette.setAttribute('label', 'Search the docs');
  palette.setAttribute('limit', '40');
  palette.setAttribute('debounce', '0');
  palette.source = query => (query.trim() ? learn().then(all => filterOptions(all, query, { limit: 40 }).items) : pages);

  const keys = document.createElement('label');
  keys.slot = 'footer';
  keys.style.cssText = 'display:flex;align-items:center;gap:10px;justify-content:flex-end';
  const pick = document.createElement('forgo-segmented');
  for (const [k, v] of Object.entries({ size: 'sm', 'aria-label': 'Key that opens search', value: stored() ?? 'mod+k' })) pick.setAttribute(k, v);
  const mod = /^(Mac|iP)/.test(navigator.platform) ? '⌘K' : 'Ctrl+K';
  pick.append(...[['mod+k', mod], ['/', '/'], ['none', 'No key']].map(([value, text]) => Object.assign(document.createElement('option'), { value, textContent: text })));
  keys.append('Open search with', pick);
  palette.append(keys);
  document.body.append(palette);

  const button = document.createElement('forgo-button');
  button.id = 'search-button';
  button.setAttribute('size', 'sm');
  button.setAttribute('commandfor', 'site-search');
  button.setAttribute('command', '--show');
  const icon = document.createElement('forgo-icon'), hint = document.createElement('forgo-kbd');
  icon.slot = 'left';
  icon.setAttribute('name', 'search');
  hint.slot = 'right';
  button.append(icon, 'Search', hint);
  bar.prepend(button);

  const use = key => { palette.setAttribute('shortcut', key); hint.keys = key; hint.hidden = key === 'none'; };
  pick.addEventListener('change', () => { try { localStorage.setItem(KEY, pick.value); } catch { /* private window */ } use(pick.value); });
  use(stored() ?? 'mod+k');
  return palette;
}
