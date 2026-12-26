/**
 * api-panel.js — an "API" reference at the end of every showcase section with
 * data-api="forgo-x[, forgo-y]", generated from custom-elements.json: tabs for
 * attributes, properties & methods, events, slots, parts, CSS variables and
 * states (empty ones omitted). Docs only; built with textContent.
 */
import { meta } from './api.js';

const el = (tag, props = {}, ...kids) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k === 'text') n.textContent = v; else if (v != null && v !== false) n.setAttribute(k, v === true ? '' : v);
  }
  n.append(...kids);
  return n;
};
const code = t => el('code', { text: t });
/* 'a'|'b'|'c' → each value its own chip, so long unions wrap between values */
const typeCell = t => {
  const parts = t.split('|');
  const cell = el('span', { class: 'api-type' });
  parts.forEach((p, i) => { if (i) cell.append(el('span', { class: 'api-sep', text: '|' })); cell.append(code(p.trim())); });
  return cell;
};

/* what a variable falls back to: names as code, the rest as words */
const otherwise = d => (!d ? '' : /^--[\w-]+$/.test(d) ? code(d)
  : /^(size|intent|variant and intent)$/.test(d) ? `the ${d}` : /^a tint of /.test(d) ? el('span', {}, 'a tint of ', code(d.slice(10))) : code(d));

function table(head, rows) {
  return el('table', { class: 'api-table' },
    el('thead', {}, el('tr', {}, ...head.map(h => el('th', { scope: 'col', text: h })))),
    el('tbody', {}, ...rows.map(r => el('tr', {}, ...r.map(c => el('td', {}, ...(c instanceof Node ? [c] : [String(c ?? '')])))))));
}

function categories(m) {
  const cats = [];
  if (m.attributes.length) cats.push(['Attributes', table(['Attribute', 'Type', 'Default', 'Description'],
    m.attributes.map(a => [code(a.name), a.type ? typeCell(a.type.text) : '', a.default != null ? code(a.default) : '', a.description]))]);
  if (m.members.length) cats.push(['Properties & methods', table(['Member', 'Type', 'Description'],
    m.members.map(x => [code(x.kind === 'method' ? x.signature || `${x.name}()` : x.name), x.type ? typeCell(x.type.text) : x.kind, x.description]))]);
  if (m.events.length) cats.push(['Events', table(['Event', 'Description'], m.events.map(e => [code(e.name), e.description]))]);
  if (m.commands?.length) cats.push(['Commands', table(['Command', 'What it does, from any button with commandfor'], m.commands.map(c => [code(c.name), c.description]))]);
  if (m.slots.length) cats.push(['Slots', table(['Slot', 'Description'], m.slots.map(s => [code(s.name || '(default)'), s.description]))]);
  if (m.cssParts.length) cats.push(['Parts', table(['Part', 'Description'], m.cssParts.map(p => [code(`::part(${p.name})`), p.description]))]);
  if (m.cssProperties.length) cats.push(['CSS variables', table(['Variable', 'Otherwise', 'Description'], m.cssProperties.map(p => [code(p.name), otherwise(p.default), p.description]))]);
  if (m.cssStates.length) cats.push(['States', table(['State', 'Description'], m.cssStates.map(s => [code(`:state(${s.name})`), s.description]))]);
  return cats;
}

let seq = 0;
export async function apiPanel(tags) {
  const box = el('section', { class: 'api', 'aria-label': 'API reference' }, el('h3', { class: 'api-title', text: 'API' }));
  for (const tag of tags) {
    const m = await meta(tag);
    if (!m) continue;
    const cats = categories(m);
    const tabs = el('forgo-tabs-line', { 'aria-label': `${tag} API`, value: '0', 'size': 'sm', justify: 'left', overflow: 'scroll', class: 'api-tabs' });
    const panels = el('div', { class: 'api-panels' });
    cats.forEach(([label, content], i) => {
      const id = `api-${++seq}`;
      tabs.append(el('forgo-tab', { value: String(i), panel: id, text: label }));
      panels.append(el('div', { id, class: 'api-panel' }, content));
    });
    box.append(el('div', { class: 'api-element' },
      el('h4', { class: 'api-tag' }, code(`<${tag}>`), el('span', { class: 'api-summary', text: m.summary })),
      tabs, panels));
  }
  return box;
}

export async function renderApiPanels(scope = document) {
  await Promise.all([...scope.querySelectorAll('.section[data-api]:not([data-api-ready])')].map(async section => {
    section.setAttribute('data-api-ready', '');
    const tags = section.dataset.api.split(',').map(s => s.trim()).filter(Boolean);
    section.append(await apiPanel(tags));
  }));
}
