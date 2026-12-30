/**
 * playground.js — live props panels and variant grids for the component pages
 * (docs only; nothing here ships in src/).
 *
 * Playground — generated from the component's API (custom-elements.json, built
 * from the JSDoc headers), so every playground is complete by construction:
 *
 *   <div class="playground" data-tag="forgo-badge"
 *        data-attrs='{"intent": "accent"}'    initial attributes (optional)
 *        data-content="Beta"                      light-DOM content (optional, trusted demo markup)
 *        data-controls='[{"attr": "count", "min": 0}, {"attr": "max", "hide": true}]'
 *                                                 overrides / extras (optional)
 *        data-slots='{"left": "<forgo-icon name=\"star\"></forgo-icon>"}'
 *                                                 slot demo content (optional; presets otherwise)
 *        data-presets='{"Mail": {"attrs": {…}, "slots": ["left", …], "content": "…"}}'
 *                                                 whole set-ups to start from (optional)
 *        data-groups='{"Left side": ["left-size", "slot:left", …]}'
 *                                                 settings that belong together, attributes and slots (optional)
 *        data-style="height: 200px"               demo sizing (optional; kept out of the snippet)
 *        data-stage="height: 300px"               stage styling (optional)
 *   ></div>
 *
 * - Attributes: one control per documented attribute, by its type: boolean →
 *   switch, number → number field, a short union → segmented, a longer one →
 *   select, else a text field, applied as you type. `value` binds the property
 *   (so it follows the user). Attributes read only at connect ("read once"), `name`, `for` and
 *   aria-* are left out.
 * - Attributes that don't change what's shown at rest (validation, names for
 *   assistive tech, how it reacts) are folded under Behavior, so a control
 *   that seems to do nothing is never mixed in with the visible ones.
 * - What only shows in something's popup is grouped under Popup, with Open
 *   first; the popup stays open while you use the panel beside it.
 * - A setting that needs another one first (a badge's max: a count) is
 *   disabled until then, and says what it needs.
 * - Something that opens (modal, drawer) gets an Open button in the stage.
 * - Slots: a toggle per named slot inserts / removes demo content; text-only
 *   default content gets a text field.
 * - A form control can be put in a forgo-form-field, with a label and a hint.
 * - Methods: a button per documented no-argument method (open(), dismiss()…);
 *   what it returns (or resolves to) goes to the event log.
 * - Two-way: documented events and mutations re-read the element into the
 *   controls (the *StateDecorator pattern).
 * - The snippet is the *live* element, formatted (formatHTML) and highlighted
 *   (<forgo-code highlight>). `value` and `checked` are only starting values as
 *   attributes, so the snippet writes the current ones: the markup that would
 *   start where the demo is now; the event log follows the documented events.
 * - Page / Dark / Light scopes the stage with [data-theme].
 *
 * Variant grid — rows × columns × states of one component:
 *
 *   <div class="variant-grid" data-tag="forgo-button" data-content="Label"
 *        data-rows='{"size":["sm","","lg"]}'
 *        data-cols='{"variant":["solid","soft","outline","ghost"]}'
 *        data-states='["","disabled"]'></div>
 */
import { meta, unionValues } from './api.js';
import { formatSnippet, codeBlock } from './snippets.js';
import { frameThrottle } from '../src/shared/frame.js';
import { belongsTo } from '../src/shared/dismiss-controller.js';
import { icons } from '../src/components/icon/registry.js';

/* demo content per slot name (a page can override with data-slots) */
const SLOT_PRESETS = {
  left: '<forgo-icon slot="left" name="check"></forgo-icon>',
  right: '<forgo-icon slot="right" name="chevron-right"></forgo-icon>',
  icon: '<forgo-icon slot="icon" name="folder"></forgo-icon>',
  end: '<forgo-badge slot="end" size="sm">3</forgo-badge>',
  actions: '<forgo-button slot="actions" size="sm">Undo</forgo-button>',
  heading: '<span slot="heading">A <b>rich</b> heading</span>',
  hint: '<span slot="hint">PDF or images · 5 MB max</span>',
  header: '<span slot="header">Settings</span>',
  footer: '<forgo-button slot="footer">Done</forgo-button>',
  loading: '<span slot="loading">Fetching…</span>',
};
const LEADING = /^(left|icon|start|header|heading|prefix)$/;
const SKIP_ATTRS = new Set(['name', 'for', 'commandfor', 'command']);      // they name something else on the page
const OPENS = new Set(['forgo-modal', 'forgo-drawer']);
/* no visible change at rest, by name, or by what the API says about them */
const BEHAVIOR = new Set(['required', 'pattern', 'minlength', 'readonly', 'autocomplete', 'inputmode', 'title', 'autofocus', 'spellcheck',
  'strict', 'open-on', 'limit', 'sort', 'async', 'debounce', 'emit', 'keyboard-mode', 'key-step-multiplier', 'output-step', 'snap', 'min-gap',
  'thumb-labels', 'heading-level', 'live', 'panel', 'persistent', 'track-items', 'native-wheel', 'copied-label', 'delimiter', 'search',
  'close-label', 'slide-from', 'step', 'collapsible', 'indent-tabs', 'tab-size', 'no-sticky', 'left-label', 'right-label', 'left-min', 'left-max',
  'right-min', 'right-max', 'resizable', 'scale-base', 'log-base', 'no-sniff', 'tooltip-placement', 'max-rows', 'first-day', 'locale', 'placement', 'alpha', 'format', 'eyedropper', 'enter-picks', 'close-on', 'no-tooltip', 'auto-submit', 'uppercase', 'characters', 'announce', 'recent', 'recent-label', 'source-mode', 'shortcut']);
/* the same, for one component */
const BEHAVIOR_OF = new Set(['forgo-button justify', 'forgo-tab justify', 'forgo-code wrap', 'forgo-textarea wrap', 'forgo-icon label', 'forgo-badge label',
  'forgo-tree selection', 'forgo-icon-button toggle', 'forgo-splitter min', 'forgo-splitter max', 'forgo-drawer modal', 'forgo-toast max', 'forgo-toast duration', 'forgo-table sticky', 'forgo-table narrow', 'forgo-table row-key', 'forgo-table empty-text', 'forgo-table query', 'forgo-table page', 'forgo-table page-size', 'forgo-table paging', 'forgo-table remember', 'forgo-table cells', 'forgo-table group-by',
  'forgo-column key', 'forgo-column pattern', 'forgo-column maxlength', 'forgo-column multiline', 'forgo-column readonly', 'forgo-column invalid-message', 'forgo-column step', 'forgo-column hide-first', 'forgo-column no-sort', 'forgo-column filter', 'forgo-column min', 'forgo-column max']);
/* only visible in the open popup (accordion items and drawers also have `open`, but no popup) */
const POPUP = new Set(['open', 'placement', 'offset', 'popup-width', 'trigger', 'hover-close-delay', 'presets', 'interval', 'first-day', 'palette', 'alpha',
  'eyedropper', 'search', 'limit', 'sort']);
const POPUP_OF = new Set(['forgo-tooltip text', 'forgo-color-swatch format']);
const NOT_POPUPS = new Set(['forgo-accordion-item', 'forgo-drawer', 'forgo-modal']);
/* needs another setting first: an attribute, attribute=value, slot:name or an empty value (any of them, separated by |) */
const NEEDS = {
  ...Object.fromEntries(['time-picker', 'datetime-picker', 'date-picker', 'number-field', 'creatable'].map(t => [`forgo-${t} placeholder`, 'empty'])),
  'forgo-badge max': 'count',
  'forgo-column currency': 'type=currency',
  'forgo-column decimals': 'type=number|type=currency|type=percent',
  'forgo-column format': 'type=date|type=datetime|type=time',
  'forgo-column values': 'type=choice|type=choices',
  'forgo-avatar target': 'href',
  'forgo-card media-position': 'slot:media',
  'forgo-card heading': '!slot:header',
  'forgo-form-field label': '!slot:label',
  'forgo-form-field hint': '!slot:hint',
  'forgo-combobox debounce': 'async',
  'forgo-popover hover-close-delay': 'trigger=hover|trigger=click hover',
  'forgo-textarea max-rows': 'autogrow',
  'forgo-slider tick-labels': 'ticks|tick-preset|scale=log',
  'forgo-slider tick-preset': 'scale=log',
  'forgo-slider log-base': 'scale=log',
  'forgo-slider min-gap': 'range',
  'forgo-slider thumb-labels': 'range',
  'forgo-slider tooltip-placement': 'tooltip=drag|tooltip=always|tooltip=focus',
  ...Object.fromEntries(['slider', 'progress', 'meter'].flatMap(t => [
    [`forgo-${t} value-position`, 'show-value'], [`forgo-${t} value-width`, 'show-value'], [`forgo-${t} value-align`, 'value-position=top|value-position=bottom'],
  ])),
  ...Object.fromEntries(['line', 'box', 'folder'].map(t => [`forgo-tabs-${t} overflow`, 'orientation!=vertical'])),
  ...Object.fromEntries(['right-size', 'right-collapsed', 'right-label', 'right-min', 'right-max'].map(a => [`forgo-layout ${a}`, 'slot:right'])),
};
const met = (target, need) => need.split('|').some(n => {
  if (n === 'empty') return !target.value;
  if (n.startsWith('!slot:')) return ![...target.children].some(k => k.slot === n.slice(6));
  if (n.startsWith('slot:')) return [...target.children].some(k => k.slot === n.slice(5));
  if (n.includes('!=')) { const [a, not] = n.split('!='); return target.getAttribute(a) !== not; }
  const [name, value] = n.split('=');
  return value === undefined ? target.hasAttribute(name) : target.getAttribute(name) === value;
});
const needText = need => {
  if (need === 'empty') return 'shows while empty';
  const first = need.split('|')[0];
  if (first.startsWith('!slot:')) return `the ${first.slice(6)} slot is used instead`;
  if (first.includes('!=')) return `not when ${first.replace('!=', ' = ')}`;
  return `needs ${first.startsWith('slot:') ? `the ${first.slice(5)} slot` : first.replace('=', ' = ')}`;
};
const VALUE_IS_DATA = new Set(['forgo-checkbox', 'forgo-switch', 'forgo-copy-button', 'forgo-tab']);
const INPUT_LIMITS = new Set(['min', 'max', 'maxlength', 'type']);
const isBehavior = (tag, a) => BEHAVIOR.has(a.attr) || BEHAVIOR_OF.has(`${tag} ${a.attr}`) || (a.attr === 'value' && VALUE_IS_DATA.has(tag)) ||
  (INPUT_LIMITS.has(a.attr) && /^forgo-(input|button|number-field|(date|time|datetime)-picker)$/.test(tag) && !(tag === 'forgo-input' && a.attr === 'type')) ||
  (a.attr === 'label' && /accessible name|names the|\bnames\b/i.test(a.help || '') && !/^A title/.test(a.help || ''));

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
const fromHTML = html => {
  const t = document.createElement('template');
  t.innerHTML = html; // tenet-ok: trusted demo markup from the page author
  return t.content.firstElementChild;
};
const json = (s, fallback) => { try { return s ? JSON.parse(s) : fallback; } catch { return fallback; } };
let seq = 0;
const uid = () => `pg-${++seq}`;

/* ── controls ───────────────────────────────────────────────────────── */

/* a document where copies of components stay plain markup */
const inert = document.implementation.createHTMLDocument('');

/** documented attribute → control spec */
function specFor(attr) {
  const values = unionValues(attr.type);
  const type = attr.type?.text || 'string';
  const base = { attr: attr.name, label: attr.name, help: attr.description, prop: attr.name === 'value', fallback: attr.default ?? '' };
  if (type === 'boolean') return { ...base, type: 'boolean' };
  if (type === 'number') return { ...base, type: 'number' };
  if (values) {
    const options = attr.default != null ? values : ['', ...values];
    /* side by side only where every word fits: about 7px a letter and 24px around each */
    const short = options.length <= 4 && options.join('').length * 7 + options.length * 24 <= 204;
    return { ...base, type: short ? 'segmented' : 'select', options };
  }
  return { ...base, type: 'text' };
}

function apply(target, c, v) {
  if (c.prop) { target[c.attr] = v; return; }
  if (v === true) target.setAttribute(c.attr, '');
  else if (v === false || v === '' || v == null || (c.fallback !== '' && v === c.fallback)) target.removeAttribute(c.attr);
  else target.setAttribute(c.attr, String(v));
}

/* a combobox control's suggestions, by name */
const SUGGESTIONS = {
  'time-zones': () => ['UTC', 'local', 'none', ...Intl.supportedValuesOf('timeZone').filter(z => z !== 'UTC')],
};

/** → { row, read } — read() pulls the element's current state into the control */
function makeControl(c, target, changed) {
  const id = uid();
  const current = () => (c.prop ? target[c.attr] : target.getAttribute(c.attr));
  const asText = v => (Array.isArray(v) ? v.join(',') : v == null ? '' : String(v));
  let ctl, read;
  /* typed text applies as you type; what's being typed is never rewritten under the caret */
  const live = () => {
    for (const type of ['input', 'change']) ctl.addEventListener(type, () => changed(c, ctl.value));
    ctl.addEventListener('focusout', () => queueMicrotask(read));
    return () => { const v = asText(current()); if (document.activeElement !== ctl && ctl.value !== v) ctl.value = v; };
  };
  if (c.type === 'suggest') {
    ctl = el('forgo-combobox', { id, 'size': 'sm', placeholder: c.placeholder ?? (c.fallback || null) }, ...SUGGESTIONS[c.options]().map(o => el('option', { value: o, text: o })));
    read = live();
  } else if (c.type === 'icon') {
    ctl = el('forgo-select', { id, 'size': 'sm' }, ...Object.keys(icons).sort().map(n => el('option', { value: n, text: n })));
    ctl.addEventListener('change', () => changed(c, ctl.value));
    read = () => { const v = current() ?? ''; if (ctl.value !== v) ctl.value = v; };
  } else if (c.type === 'boolean') {
    ctl = el('forgo-switch', { id, 'size': 'sm' });
    ctl.addEventListener('change', () => changed(c, ctl.checked));
    read = () => { ctl.checked = c.prop ? !!target[c.attr] : target.hasAttribute(c.attr); };
  } else if (c.type === 'select' || c.type === 'segmented') {
    const opts = c.options.map(o => el('option', { value: o, text: o === '' ? '—' : o }));
    ctl = el(c.type === 'select' ? 'forgo-select' : 'forgo-segmented', { id, 'size': 'sm' }, ...opts);
    ctl.addEventListener('change', () => changed(c, ctl.value));
    read = () => { const v = current() ?? c.fallback; if (ctl.value !== v) ctl.value = v; };
  } else if (c.type === 'number') {
    ctl = el('forgo-number-field', { id, step: c.step ?? 'any', min: c.min, max: c.max, 'size': 'sm', placeholder: c.placeholder ?? (c.fallback || null) });
    read = live();
  } else {
    ctl = el('forgo-input', { id, 'size': 'sm', placeholder: c.placeholder ?? (c.fallback || null) });
    read = live();
  }
  ctl.dataset.attr = c.attr;
  const row = el('div', { class: 'pg-row' }, el('label', { for: id, text: c.label, title: c.help || null }), ctl);
  /* sides: only those of the axis it's on */
  if (c.attr === 'tab-position') {
    const was = read;
    let shown = '';
    read = () => {
      const sides = target.getAttribute('orientation') === 'vertical' ? 'left right' : 'top bottom';
      if (sides !== shown) { shown = sides; ctl.replaceChildren(...['', ...sides.split(' ')].map(o => el('option', { value: o, text: o || '—' }))); }
      was();
    };
  }
  const need = NEEDS[`${target.localName} ${c.attr}`];
  if (!need) return { row, read };
  const note = row.appendChild(el('span', { class: 'pg-need', text: needText(need) }));
  return { row, read() { read(); const ok = met(target, need); ctl.toggleAttribute('disabled', !ok); note.hidden = ok; } };
}

/** the Slots group: a toggle per named slot, a text field for text-only default content */
function slotControls(m, target, slotDemos) {
  const rows = [], readers = [];
  const own = name => [...target.children].filter(n => n.slot === name);
  for (const slot of m.slots) {
    const id = uid();
    if (!slot.name) {
      const textOnly = ![...target.children].some(n => !n.slot);
      if (!textOnly) continue;
      const input = el('forgo-input', { id, 'size': 'sm', 'data-slot': '' });
      input.addEventListener('change', () => {
        for (const n of [...target.childNodes]) if (n.nodeType === Node.TEXT_NODE) n.remove();
        if (input.value) target.prepend(input.value);
      });
      readers.push(() => {
        const t = [...target.childNodes].filter(n => n.nodeType === Node.TEXT_NODE).map(n => n.textContent).join('').trim();
        if (input.value !== t) input.value = t;
      });
      rows.push(el('div', { class: 'pg-row' }, el('label', { for: id, text: 'text', title: slot.description }), input));
      continue;
    }
    const demo = slotDemos[slot.name];
    const toggle = el('forgo-switch', { id, 'size': 'sm', 'data-slot': slot.name, disabled: !demo && !own(slot.name).length });
    toggle.addEventListener('change', () => {
      if (!toggle.checked) { own(slot.name).forEach(n => n.remove()); return; }
      if (own(slot.name).length || !demo) return;
      const node = fromHTML(demo);
      node.slot = slot.name;
      if (LEADING.test(slot.name)) target.prepend(node); else target.append(node);
    });
    readers.push(() => { toggle.checked = own(slot.name).length > 0; });
    rows.push(el('div', { class: 'pg-row' }, el('label', { for: id, text: slot.name, title: slot.description }), toggle));
  }
  return { rows, readers };
}

/* ── playground ─────────────────────────────────────────────────────── */

async function buildPlayground(root) {
  const tag = root.dataset.tag;
  await customElements.whenDefined(tag);
  const m = await meta(tag) || { attributes: [], members: [], events: [], slots: [] };

  /* the live component, in a theme-scopable stage */
  const target = document.createElement(tag);
  for (const [k, v] of Object.entries(json(root.dataset.attrs, {}))) {
    if (v === true || v === '') target.setAttribute(k, '');
    else if (v !== false && v != null) target.setAttribute(k, String(v));
  }
  const demoStyle = root.dataset.style || '';
  if (demoStyle) target.setAttribute('style', demoStyle);
  const omit = (n, name) => n === target && name === 'style' && n.getAttribute('style') === demoStyle;
  if (root.dataset.content) target.innerHTML = root.dataset.content; // tenet-ok: trusted demo markup from the page author
  const stage = el('div', { class: 'pg-stage', style: root.dataset.stage || null }, target);
  if (OPENS.has(tag)) {
    const open = el('forgo-button', { text: 'Open' });
    open.addEventListener('click', () => target.show());
    stage.prepend(open);
  }
  if (tag === 'forgo-column') {
    /* it describes a column: shown in a table around it */
    const around = el('forgo-table', { edit: 'cell', sortable: true, filterable: true, 'aria-label': 'Prices', style: 'width: 100%' }, el('forgo-column', { key: 'bread' }), target);
    around.rows = [{ id: 1, bread: 'Sourdough', price: 6.5 }, { id: 2, bread: 'Brioche', price: 12 }, { id: 3, bread: 'Rye', price: 1204.75 }];
    stage.replaceChildren(around);
  }
  if (tag === 'forgo-toast') {
    const show = el('forgo-button', { text: 'Show one' });
    show.addEventListener('click', () => target.show('Album deleted', { action: 'Undo', onAction: () => target.show('Back again', { intent: 'success' }) }));
    stage.prepend(show);
  }

  const themeSwitch = el('forgo-segmented', { 'aria-label': 'Preview theme', class: 'pg-theme', 'size': 'sm' },
    el('option', { value: '', text: 'Page' }), el('option', { value: 'dark', text: 'Dark' }), el('option', { value: 'light', text: 'Light' }));
  themeSwitch.addEventListener('change', () => {
    if (themeSwitch.value) stage.setAttribute('data-theme', themeSwitch.value);
    else stage.removeAttribute('data-theme');
  });

  /* attribute controls: the API, then the page's overrides / extras */
  const specs = m.attributes
    .filter(a => !SKIP_ATTRS.has(a.name) && !a.name.startsWith('aria-') && !/read once/i.test(a.description || ''))
    .map(specFor)
    .map(s => ({ ...s, prop: s.prop && s.attr in customElements.get(tag).prototype }));
  for (const o of json(root.dataset.controls, [])) {
    const i = specs.findIndex(s => s.attr === o.attr);
    if (o.hide) { if (i >= 0) specs.splice(i, 1); }
    else if (i >= 0) specs[i] = { ...specs[i], ...o };
    else specs.push({ label: o.attr, fallback: '', type: 'text', ...o });
  }
  const changed = (c, v) => { apply(target, c, v); refresh(); };
  const attrRows = [], popupRows = [], behaviorRows = [], readers = [];
  const hasPopup = !NOT_POPUPS.has(tag) && specs.some(s => s.attr === 'open');
  for (const s of specs) {
    const { row, read } = makeControl(s, target, changed);
    if (hasPopup && (POPUP.has(s.attr) || POPUP_OF.has(`${tag} ${s.attr}`))) popupRows[s.attr === 'open' ? 'unshift' : 'push'](row);
    else (isBehavior(tag, s) ? behaviorRows : attrRows).push(row);
    readers.push(read);
  }
  const slots = slotControls(m, target, { ...SLOT_PRESETS, ...json(root.dataset.slots, {}) });
  readers.push(...slots.readers);

  /* methods: the documented ones that take no arguments */
  const methodRows = m.members.filter(x => x.kind === 'method' && /^\w+\(\)$/.test(x.signature || '')).map(x =>
    el('forgo-button', { 'size': 'sm', 'data-method': x.name, title: x.description || null, text: `${x.name}()` }));
  for (const b of methodRows) {
    b.addEventListener('click', async () => {
      const result = await target[b.dataset.method]();
      log.prepend(el('li', { text: `${b.dataset.method}() → ${result === undefined ? 'done' : JSON.stringify(show(result))}` }));
      refresh();
    });
  }

  /* a field as it usually stands: with a label, a hint, and its error shown by the form field around it */
  const fieldRows = [];
  let field = null;
  if (tag !== 'forgo-form-field' && m.attributes.some(a => a.name === 'error')) {
    const around = el('forgo-form-field', { label: 'Label', hint: 'A hint' }), id = uid(), name = target.getAttribute('aria-label');
    const toggle = el('forgo-switch', { id, size: 'sm', 'data-attr': 'in-form-field' });
    toggle.addEventListener('change', () => {
      field = toggle.checked ? around : null;
      if (field) { target.removeAttribute('aria-label'); target.replaceWith(field); field.append(target); } else { around.replaceWith(target); if (name) target.setAttribute('aria-label', name); }
      refresh();
    });
    fieldRows.push(el('div', { class: 'pg-row' }, el('label', { for: id, text: 'on' }), toggle));
    for (const spec of [{ attr: 'label', label: 'label', fallback: '', type: 'text' }, { attr: 'hint', label: 'hint', fallback: '', type: 'text' }]) {
      const { row, read } = makeControl(spec, around, (c, v) => { apply(around, c, v); refresh(); });
      row.querySelector('[data-attr]').dataset.attr = `field-${spec.attr}`;
      fieldRows.push(row);
      readers.push(() => { read(); row.hidden = !field; });
    }
  }

  const code = codeBlock('', { className: 'example-code pg-code', label: `${tag} markup` });

  /* event log: the documented events (+ input/change, which form controls fire) */
  const log = el('ol', { class: 'pg-log', 'aria-label': 'Events', 'aria-live': 'off' });
  const show = v => (v instanceof File ? v.name : v instanceof Element ? `<${v.localName}>` : v);
  const logEvent = e => {
    let detail = '';
    if (e.detail && typeof e.detail === 'object') detail = JSON.stringify(e.detail, (k, v) => (k === '' ? v : show(v)));
    else if (target.value !== undefined) detail = [].concat(target.value).map(show).join(', ');
    log.prepend(el('li', { text: `${e.type}${detail ? ` → ${detail}` : ''}` }));
    while (log.children.length > 6) log.lastChild.remove();
  };

  /* the live value, where it has moved on from the attribute it started as */
  const started = {};
  /* what the component writes on what's in it isn't yours to copy */
  const itself = () => (tag === 'forgo-form-field' ? ['aria-label', 'aria-description', 'aria-invalid'] : tag === 'forgo-indicator' ? ['aria-description'] : tag === 'forgo-nav' && target.hasAttribute('follow') ? ['aria-current'] : []);
  const snippet = () => {
    const copy = inert.importNode(target, true);
    for (const name of itself()) for (const n of copy.querySelectorAll(`[${name}]`)) n.removeAttribute(name);
    for (const [name, was] of Object.entries(started)) {
      const now = target[name];
      if (String(now) === was) continue;
      if (now === true) copy.setAttribute(name, '');
      else if (now === false || now == null || String(now) === '') copy.removeAttribute(name);
      else copy.setAttribute(name, String(now));
    }
    let whole = copy;
    if (field) {
      for (const name of ['aria-label', 'aria-description', 'aria-invalid']) copy.removeAttribute(name);
      whole = inert.importNode(field, false);
      whole.append(copy);
    }
    return formatSnippet(whole, { omit: (n, name) => n === copy && omit(target, name) });
  };
  const refresh = frameThrottle(() => {
    for (const read of readers) read();
    code.setAttribute('code', snippet());
  });
  for (const type of new Set([...m.events.map(e => e.name), 'input', 'change'])) {
    target.addEventListener(type, e => { if (e.target === target) { logEvent(e); refresh(); } });
  }
  new MutationObserver(refresh).observe(target, { attributes: true, childList: true, subtree: true, characterData: true });

  /* what belongs together, side by side */
  const grouped = Object.entries(json(root.dataset.groups, {})).map(([title, names]) => {
    const rows = names.map(n => {
      const at = r => (n.startsWith('slot:') ? r.querySelector(`[data-slot="${n.slice(5)}"]`) : r.querySelector(`[data-attr="${n}"]`));
      for (const from of [attrRows, behaviorRows, slots.rows]) { const i = from.findIndex(at); if (i >= 0) return from.splice(i, 1)[0]; }
      return null;
    }).filter(Boolean);
    return [title, rows];
  });

  /* whole set-ups: what it's for, before its settings one by one */
  const presets = Object.entries(json(root.dataset.presets, {}));
  const start = presets.length ? el('forgo-segmented', { 'aria-label': 'Start from', size: 'sm', class: 'pg-presets', value: presets[0][0] }, ...presets.map(([name]) => el('option', { value: name, text: name }))) : null;
  const wear = name => {
    const { attrs = {}, content = '' } = Object.fromEntries(presets)[name];
    for (const s of specs) if (!s.prop) target.removeAttribute(s.attr);
    for (const [k, v] of Object.entries(attrs)) target.setAttribute(k, v === true ? '' : String(v));
    target.innerHTML = content; // tenet-ok: trusted demo markup from the page author
    refresh();
  };
  start?.addEventListener('change', () => wear(start.value));
  if (start) wear(presets[0][0]);

  const group = (title, rows) => (rows.length
    ? [el('div', { class: 'pg-group', role: 'group', 'aria-label': `${tag} ${title.toLowerCase()}` },
        el('div', { class: 'pg-group-title', 'aria-hidden': 'true', text: title }), ...rows)]
    : []);
  root.classList.add('not-prose');
  root.append(el('forgo-card', {}, el('div', { class: 'pg-grid' },
    el('div', { class: 'pg-main' },
      el('div', { class: 'pg-toolbar' }, start ?? el('span', { class: 'pg-title', text: 'Playground' }), themeSwitch),
      stage, code),
    el('div', { class: 'pg-side' },
      el('div', { class: 'pg-controls' },
        ...(attrRows.length || popupRows.length || behaviorRows.length || slots.rows.length ? [] : [el('p', { class: 'pg-note', text: 'Configured by its children — edit them in the examples below.' })]),
        ...group('Attributes', attrRows), ...grouped.flatMap(([title, rows]) => group(title, rows)), ...group('Popup', popupRows), ...group('In a form field', fieldRows), ...group('Slots', slots.rows),
        ...(behaviorRows.length ? [el('forgo-accordion-item', { class: 'pg-behavior', heading: `Behavior (${behaviorRows.length})`, open: !attrRows.length && !popupRows.length && !slots.rows.length },
          el('div', { class: 'pg-group', role: 'group', 'aria-label': `${tag} behavior` }, ...behaviorRows))] : []),
        ...(methodRows.length ? group('Methods', [el('div', { class: 'pg-methods' }, ...methodRows)]) : [])),
      el('div', { class: 'pg-log-wrap' }, el('div', { class: 'pg-group-title', text: 'Events' }), log)),
  )));
  /* the panel is part of the demo: using it neither closes the target's popup nor counts as leaving it */
  const side = root.querySelector('.pg-side');
  let pressed = false;
  side.addEventListener('pointerdown', () => { pressed = true; setTimeout(() => { pressed = false; }); }, true);
  if (hasPopup) {
    belongsTo(side, target);
    stage.addEventListener('focusout', e => { if (target.open && (pressed || side.contains(e.relatedTarget))) e.stopPropagation(); }, true);
  }
  root.playground = { target, refresh };
  await Promise.all([tag, 'forgo-switch', 'forgo-select', 'forgo-segmented', 'forgo-number-field', 'forgo-input', 'forgo-code']
    .map(t => customElements.whenDefined(t)));
  for (const name of ['value', 'checked']) if (name in target && m.attributes.some(a => a.name === name)) started[name] = String(target[name]);
  refresh();
}

/* ── variant grid ───────────────────────────────────────────────────── */

function buildVariantGrid(root) {
  const tag = root.dataset.tag;
  const content = root.dataset.content || '';
  const [[rowAttr, rows]] = Object.entries(json(root.dataset.rows, { '': [''] }));
  const [[colAttr, cols]] = Object.entries(json(root.dataset.cols, { '': [''] }));
  const states = json(root.dataset.states, ['']);
  const extra = json(root.dataset.attrs, {});

  root.classList.add('not-prose');
  const table = el('table');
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
  root.append(el('forgo-table', { variant: 'outline' }, table));
}

/** → a promise that settles once every playground in scope has rendered */
export function initPlaygrounds(scope = document) {
  const built = [];
  scope.querySelectorAll('.playground:not([data-pg-ready])').forEach(n => { n.setAttribute('data-pg-ready', ''); built.push(buildPlayground(n)); });
  scope.querySelectorAll('.variant-grid:not([data-pg-ready])').forEach(n => { n.setAttribute('data-pg-ready', ''); buildVariantGrid(n); });
  return Promise.all(built);
}

export const playgroundsReady = initPlaygrounds();
