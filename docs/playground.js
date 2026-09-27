/**
 * playground.js — Storybook-style live props panels + variant grids for the
 * showcase (docs only; nothing here ships in src/).
 *
 * Playground — two-way bound controls around one live component:
 *
 *   <div class="playground" data-tag="forgo-slider"
 *        data-attrs='{"aria-label":"Volume","value":"40"}'
 *        data-content=""                       (optional light-DOM markup, trusted demo HTML)
 *        data-controls='[
 *          {"attr":"min","type":"number"},
 *          {"attr":"scale","type":"select","options":["linear","log"]},
 *          {"attr":"range","type":"boolean"},
 *          {"attr":"tooltip","type":"segmented","options":["none","always","drag","focus"]}
 *        ]'></div>
 *
 *   control types: boolean (switch), text (input), number (number-field),
 *   select, segmented. `"prop": true` sets a property instead of an attribute.
 *   - control → component: set/remove the attribute (or property)
 *   - component → controls: on input/change/toggle/open/close the panel re-reads
 *     the element (reflected attributes, and `value`) — the *StateDecorator pattern
 *   - a live, copyable snippet of the current markup, an event log, and a
 *     Page / Dark / Light switch that scopes the stage with [data-theme]
 *
 * Variant grid — rows × columns × states of one component:
 *
 *   <div class="variant-grid" data-tag="forgo-button" data-content="Label"
 *        data-rows='{"data-size":["sm","","lg"]}'
 *        data-cols='{"data-variant":["","primary","danger","ghost"]}'
 *        data-states='["","disabled"]'></div>
 */

const EVENTS = ['input', 'change', 'toggle', 'open', 'close', 'select'];

const el = (tag, attrs = {}, ...kids) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === false || v == null) continue;
    if (k === 'text') n.textContent = v;
    else n.setAttribute(k, v === true ? '' : v);
  }
  n.append(...kids);
  return n;
};

const esc = s => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;');

/* ── playground ─────────────────────────────────────────────────────── */

function buildPlayground(root) {
  const tag = root.dataset.tag;
  const attrs = JSON.parse(root.dataset.attrs || '{}');
  const controls = JSON.parse(root.dataset.controls || '[]');
  const content = root.dataset.content || '';

  /* the live component, in a theme-scopable stage */
  const target = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === true || v === '') target.setAttribute(k, '');
    else if (v !== false && v != null) target.setAttribute(k, String(v));
  }
  if (content) target.innerHTML = content; // tenet-ok: trusted demo markup from the page author
  const stage = el('div', { class: 'pg-stage' }, target);

  const themeSwitch = el('forgo-segmented', { 'aria-label': 'Preview theme', class: 'pg-theme' },
    el('option', { value: '', text: 'Page' }), el('option', { value: 'dark', text: 'Dark' }), el('option', { value: 'light', text: 'Light' }));
  themeSwitch.addEventListener('change', () => {
    if (themeSwitch.value) stage.setAttribute('data-theme', themeSwitch.value);
    else stage.removeAttribute('data-theme');
  });

  /* controls */
  const panel = el('div', { class: 'pg-controls', role: 'group', 'aria-label': `${tag} properties` });
  const bindings = [];
  for (const c of controls) {
    const id = `pg-${tag}-${c.attr}-${Math.random().toString(36).slice(2, 7)}`;
    const label = el('label', { for: id, text: c.label || c.attr });
    let ctl;
    const read = () => (c.prop ? target[c.attr] : target.getAttribute(c.attr));
    if (c.type === 'boolean') {
      ctl = el('forgo-switch', { id, 'aria-label': c.label || c.attr });
      ctl.addEventListener('change', () => { apply(c, ctl.checked); });
      bindings.push(() => { ctl.checked = c.prop ? !!target[c.attr] : target.hasAttribute(c.attr); });
    } else if (c.type === 'select' || c.type === 'segmented') {
      const opts = (c.options || []).map(o => el('option', { value: o, text: o === '' ? '(none)' : o }));
      ctl = el(c.type === 'select' ? 'forgo-select' : 'forgo-segmented', { id, search: 'false', 'aria-label': c.label || c.attr }, ...opts);
      ctl.addEventListener('change', () => { apply(c, ctl.value); });
      bindings.push(() => { const v = read() ?? ''; if (ctl.value !== v) ctl.value = v; });
    } else if (c.type === 'number') {
      ctl = el('forgo-number-field', { id, step: c.step ?? '0.001', min: c.min, max: c.max, placeholder: c.placeholder });
      ctl.addEventListener('change', () => { apply(c, ctl.value); });
      bindings.push(() => { const v = read(); if (v != null && ctl.value !== String(v)) ctl.value = String(v); });
    } else {
      ctl = el('forgo-input', { id, 'aria-label': c.label || c.attr });
      ctl.addEventListener('change', () => { apply(c, ctl.value); });
      bindings.push(() => { const v = read(); const s = Array.isArray(v) ? v.join(',') : (v ?? ''); if (ctl.value !== String(s)) ctl.value = String(s); });
    }
    ctl.dataset.attr = c.attr;
    panel.append(el('div', { class: 'pg-row' }, label, ctl));
  }

  function apply(c, v) {
    if (c.prop) target[c.attr] = v;
    else if (v === true) target.setAttribute(c.attr, '');
    else if (v === false || v === '' || v == null) target.removeAttribute(c.attr);
    else target.setAttribute(c.attr, String(v));
    refresh();
  }

  /* live snippet */
  const code = el('code');
  const copy = el('button', { type: 'button', class: 'copy-btn', text: 'Copy' });
  const snippet = () => {
    const a = [...target.attributes]
      .filter(x => !x.name.startsWith('data-pg'))
      .map(x => (x.value === '' ? ` ${x.name}` : ` ${x.name}="${esc(x.value)}"`)).join('');
    return `<${tag}${a}>${content}</${tag}>`;
  };
  copy.addEventListener('click', () => {
    navigator.clipboard?.writeText(snippet()).then(() => { copy.textContent = 'Copied'; setTimeout(() => { copy.textContent = 'Copy'; }, 1200); }, () => {});
  });
  const codeBox = el('div', { class: 'example-code pg-code' }, copy, el('pre', {}, code));

  /* event log */
  const log = el('ol', { class: 'pg-log', 'aria-label': 'Events', 'aria-live': 'off' });
  const logEvent = e => {
    const v = target.value;
    const li = el('li', { text: `${e.type}${v !== undefined ? ` → ${Array.isArray(v) ? v.join(', ') : v}` : ''}` });
    log.prepend(li);
    while (log.children.length > 6) log.lastChild.remove();
  };

  function refresh() {
    for (const b of bindings) b();
    code.textContent = snippet();
  }
  for (const type of EVENTS) target.addEventListener(type, e => { if (e.target === target) { logEvent(e); refresh(); } });
  new MutationObserver(refresh).observe(target, { attributes: true });

  root.append(
    el('div', { class: 'pg-main' }, el('div', { class: 'pg-toolbar' }, el('span', { class: 'pg-title', text: 'Playground' }), themeSwitch), stage, codeBox),
    el('div', { class: 'pg-side' }, panel, el('div', { class: 'pg-log-wrap' }, el('div', { class: 'pg-log-title', text: 'Events' }), log)),
  );
  Promise.all([tag, 'forgo-switch', 'forgo-select', 'forgo-segmented', 'forgo-number-field', 'forgo-input']
    .map(t => customElements.whenDefined(t))).then(refresh);
  root.playground = { target, refresh };
}

/* ── variant grid ───────────────────────────────────────────────────── */

function buildVariantGrid(root) {
  const tag = root.dataset.tag;
  const content = root.dataset.content || '';
  const [[rowAttr, rows]] = Object.entries(JSON.parse(root.dataset.rows || '{"":[""]}'));
  const [[colAttr, cols]] = Object.entries(JSON.parse(root.dataset.cols || '{"":[""]}'));
  const states = JSON.parse(root.dataset.states || '[""]');
  const extra = JSON.parse(root.dataset.attrs || '{}');

  const table = el('table', { class: 'vg' });
  const head = el('tr', {}, el('th', { scope: 'col', text: `${rowAttr || ''} \\ ${colAttr || ''}` }));
  for (const c of cols) for (const s of states) head.append(el('th', { scope: 'col', text: [c || 'default', s].filter(Boolean).join(' · ') }));
  table.append(el('thead', {}, head));
  const body = el('tbody');
  for (const r of rows) {
    const tr = el('tr', {}, el('th', { scope: 'row', text: r || 'default' }));
    for (const c of cols) for (const s of states) {
      const n = document.createElement(tag);
      for (const [k, v] of Object.entries(extra)) n.setAttribute(k, v);
      if (rowAttr && r) n.setAttribute(rowAttr, r);
      if (colAttr && c) n.setAttribute(colAttr, c);
      if (s) n.setAttribute(s, '');
      if (content) n.innerHTML = content; // tenet-ok: trusted demo markup from the page author
      tr.append(el('td', {}, n));
    }
    body.append(tr);
  }
  table.append(body);
  root.append(el('div', { class: 'vg-scroll' }, table));
}

export function initPlaygrounds(scope = document) {
  scope.querySelectorAll('.playground:not([data-pg-ready])').forEach(n => { n.setAttribute('data-pg-ready', ''); buildPlayground(n); });
  scope.querySelectorAll('.variant-grid:not([data-pg-ready])').forEach(n => { n.setAttribute('data-pg-ready', ''); buildVariantGrid(n); });
}

initPlaygrounds();
