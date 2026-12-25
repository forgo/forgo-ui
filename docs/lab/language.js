/**
 * language.js — throwaway lab page (docs/lab/language.html): theme models,
 * variant × color, popup gap, and what deriving states costs.
 */
const $ = (sel, root = document) => root.querySelector(sel);
const el = (tag, props = {}, ...kids) => {
  const n = Object.assign(document.createElement(tag), props);
  n.append(...kids);
  return n;
};
/* markup below is written in this file, never user input */
const fragment = html => { const t = document.createElement('template'); t.innerHTML = html; return t.content; }; // tenet-ok: static demo markup

/* ══ A. theme models ═══════════════════════════════════════════════ */

const block = (sel, lines) => `${sel} {\n${lines.map(l => `  ${l}`).join('\n')}\n}`;

/* A2 "today" is theme/tokens.css itself, so this can't drift from it */
async function todayExplicit() {
  const css = (await (await fetch('../../theme/tokens.css')).text()).replace(/\/\*[\s\S]*?\*\//g, '');
  const body = start => {
    const from = css.indexOf('{', css.indexOf(start)) + 1;
    return css.slice(from, css.indexOf('}', from)).split('\n').map(l => l.trim()).filter(l => l.startsWith('--'));
  };
  return `${block(':root', body(':root, [data-theme="dark"]'))}\n${block('[data-theme="light"]', body('\n[data-theme="light"]'))}`;
}

/* ember's 34, from its rest colors and hand-picked states */
const emberExplicit = () => {
  const status = (name, base, hover) => [`--forgo-color-${name}: ${base};`, `--forgo-color-${name}-hover: ${hover};`, `--forgo-color-${name}-bg: ${base}22;`, `--forgo-color-${name}-border: ${base}44;`];
  const mode = c => [
    `--forgo-shadow-sm: none;`, `--forgo-shadow-md: none;`, `--forgo-shadow-lg: none;`,
    `--forgo-color-overlay: ${c.overlay};`,
    `--forgo-focus-ring: 0 0 0 1px ${c.bg}, 0 0 0 3px ${c.accent[0]};`,
    `--forgo-focus-ring-danger: 0 0 0 1px ${c.bg}, 0 0 0 3px ${c.danger[0]};`,
    `--forgo-color-bg: ${c.bg};`, `--forgo-color-bg-1: ${c.sunken};`, `--forgo-color-bg-2: ${c.surface};`, `--forgo-color-bg-3: ${c.raised};`,
    `--forgo-color-border: ${c.border};`, `--forgo-color-border-hover: ${c.borderHover};`,
    `--forgo-color-fg: ${c.fg};`, `--forgo-color-fg-2: ${c.fg2};`, `--forgo-color-fg-3: ${c.muted};`,
    ...status('accent', ...c.accent), ...status('success', ...c.success), ...status('warn', ...c.warn), ...status('danger', ...c.danger),
    `--forgo-color-confidential: ${c.confidential};`, `--forgo-color-confidential-bg: ${c.confidential}22;`, `--forgo-color-confidential-border: ${c.confidential}44;`,
    `--forgo-accent-fg: ${c.on};`,
  ];
  return `${block(':root', [
    '--forgo-radius: 16px;', '--forgo-radius-sm: 10px;', '--forgo-control-h: 31px;',
    ...mode({ bg: '#14100e', sunken: '#1a1412', surface: '#201916', raised: '#2b221e', border: '#3a2e28', borderHover: '#5a4a41', overlay: 'rgba(0, 0, 0, 0.6)',
      fg: '#fbf3ec', fg2: '#c4b0a3', muted: '#a08b7e', accent: ['#ff7a45', '#f0662f'], success: ['#3fb27f', '#2f9d6c'], warn: ['#e8a33d', '#cf8b26'], danger: ['#f0524f', '#d93d3a'], confidential: '#b492f0', on: '#14100e' }),
  ])}\n${block('[data-theme="light"]', mode({ bg: '#fffaf5', sunken: '#fbf3ec', surface: '#f6ece3', raised: '#efe1d5', border: '#e6d5c7', borderHover: '#cdb7a6', overlay: 'rgba(42, 29, 22, 0.35)',
    fg: '#2a1d16', fg2: '#6b5548', muted: '#7d6557', accent: ['#c2410c', '#a33509'], success: ['#1f7a50', '#17623f'], warn: ['#9a5b00', '#7d4a00'], danger: ['#c02626', '#a11d1d'], confidential: '#6d3fc0', on: '#ffffff' }))}`;
};

const seeds = (accent, neutral, success, warn, danger, confidential, shape) => block(':root', [
  `--forgo-seed-accent: ${accent};`, `--forgo-seed-neutral: ${neutral};`, `--forgo-seed-success: ${success};`,
  `--forgo-seed-warn: ${warn};`, `--forgo-seed-danger: ${danger};`, `--forgo-seed-confidential: ${confidential};`, ...shape]);
const PLAIN = ['--forgo-radius-control: 4px;', '--forgo-radius-panel: 4px;', '--forgo-density: 1;', '--forgo-shadow-strength: 1;', '--forgo-soft-strength: 10%;'];
const WARM = ['--forgo-radius-control: 10px;', '--forgo-radius-panel: 16px;', '--forgo-density: 1.1;', '--forgo-shadow-strength: 0;', '--forgo-soft-strength: 13%;'];
const hybrid = (rows, shape) => block(':root', [...rows.map(([n, light, dark]) => `--forgo-${n}: light-dark(${light}, ${dark});`), ...shape]);

const THEMES = {
  Today: {
    seeds: async () => seeds('#6d9cff', '#71717a', '#22c55e', '#f59e0b', '#ef4444', '#a78bfa', PLAIN),
    explicit: todayExplicit,
    hybrid: async () => hybrid([
      ['bg', '#ffffff', '#09090b'], ['surface', '#f1f1f4', '#1a1a1f'], ['surface-raised', '#e7e7ea', '#232329'], ['surface-sunken', '#f9f9fb', '#111113'],
      ['border', '#e0e0e4', '#27272a'], ['fg', '#18181b', '#fafafa'], ['fg-2', '#52525b', '#a1a1aa'], ['fg-muted', '#8a8a93', '#71717a'],
      ['accent', '#2563eb', '#6d9cff'], ['success', '#16a34a', '#22c55e'], ['warn', '#d97706', '#f59e0b'], ['danger', '#dc2626', '#ef4444'], ['confidential', '#7c3aed', '#a78bfa'],
    ], PLAIN),
  },
  Ember: {
    seeds: async () => seeds('#ff7a45', '#8a7468', '#3fb27f', '#e8a33d', '#f0524f', '#b492f0', WARM),
    explicit: async () => emberExplicit(),
    hybrid: async () => hybrid([
      ['bg', '#fffaf5', '#14100e'], ['surface', '#f6ece3', '#201916'], ['surface-raised', '#efe1d5', '#2b221e'], ['surface-sunken', '#fbf3ec', '#1a1412'],
      ['border', '#e6d5c7', '#3a2e28'], ['fg', '#2a1d16', '#fbf3ec'], ['fg-2', '#6b5548', '#c4b0a3'], ['fg-muted', '#7d6557', '#a08b7e'],
      ['accent', '#c2410c', '#ff7a45'], ['success', '#1f7a50', '#3fb27f'], ['warn', '#9a5b00', '#e8a33d'], ['danger', '#c02626', '#f0524f'], ['confidential', '#6d3fc0', '#b492f0'],
    ], WARM),
  },
};

const MODELS = [
  { id: 'seeds', title: 'A1. Seeds', sub: 'Pick a few inputs. Formulas make every surface, border, text color and state.', accent: '--forgo-seed-accent' },
  { id: 'explicit', title: 'A2. Explicit', sub: 'Write every value, for each mode. This is how tokens.css works today.', accent: '--forgo-color-accent' },
  { id: 'hybrid', title: 'A3. Hybrid', sub: 'Write what you see at rest, light first, dark second. States are derived unless you set them.', accent: '--forgo-accent' },
];

const SCREEN = `
  <div class="row">
    <forgo-button variant="primary">Save changes</forgo-button>
    <forgo-button>Preview</forgo-button>
    <forgo-button variant="ghost">Cancel</forgo-button>
  </div>
  <div class="two">
    <label>Name<forgo-input aria-label="Name" value="Quarterly report"></forgo-input></label>
    <label>Role<forgo-select aria-label="Role" value="editor"><option value="admin">Admin</option><option value="editor">Editor</option><option value="viewer">Viewer</option></forgo-select></label>
  </div>
  <div class="row"><forgo-checkbox checked label="Notify me"></forgo-checkbox><forgo-switch checked>Public</forgo-switch></div>
  <forgo-slider aria-label="Amount" value="60"></forgo-slider>
  <div class="row">
    <forgo-badge color="accent">New</forgo-badge><forgo-badge color="success">Live</forgo-badge><forgo-badge color="warn">Draft</forgo-badge>
    <forgo-badge color="danger">Failed</forgo-badge><forgo-badge color="confidential">Private</forgo-badge>
  </div>
  <forgo-alert kind="warn" heading="Unsaved changes">Save before you leave.</forgo-alert>
  <div class="two">
    <div class="list"><div>Admin</div><div class="hover">Editor (hover)</div><div class="chosen">Viewer (chosen)</div></div>
    <div class="card"><strong>Delete project?</strong><span>This can't be undone.</span><div><forgo-button size="sm" variant="danger">Delete</forgo-button></div></div>
  </div>
  <div class="states"></div>`;

const STATES = [
  ['on accent', 'color', 'background: var(--forgo-accent); color: var(--forgo-accent-fg, var(--_on))', 'Aa'],
  ['hover', 'backgroundColor', 'background: var(--forgo-accent-hover)', ''],
  ['press', 'backgroundColor', 'background: var(--forgo-accent-active, var(--forgo-accent-hover))', ''],
  ['soft', 'backgroundColor', 'background: var(--forgo-accent-soft)', ''],
  ['border', 'borderTopColor', 'border: 2px solid var(--forgo-accent-soft-border)', ''],
  ['focus ring', 'boxShadow', 'box-shadow: var(--forgo-ring); width: 70%; height: 20px; margin: 3px', ''],
];

/* any CSS color → sRGB bytes, by drawing it */
const pen = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d', { willReadFrequently: true });
function rgb(color) {
  pen.clearRect(0, 0, 1, 1); pen.fillStyle = color; pen.fillRect(0, 0, 1, 1);
  return pen.getImageData(0, 0, 1, 1).data;
}
function contrast(a, b) {
  const lum = c => { const [r, g, bl] = [...rgb(c)].slice(0, 3).map(v => (v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4); return 0.2126 * r + 0.7152 * g + 0.0722 * bl; };
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

const views = [];
for (const m of MODELS) {
  const stages = ['dark', 'light'].map(mode => {
    const s = el('div', { className: 'stage', id: `stage-${m.id}-${mode}` });
    s.dataset.theme = mode;
    s.dataset.model = m.id;
    s.append(fragment(SCREEN));
    for (const [name, , style, text] of STATES) {
      const chip = el('i', { textContent: text });
      chip.style.cssText = style;
      $('.states', s).append(el('div', { className: 'state' }, chip, el('span', { textContent: name }), el('b')));
    }
    return s;
  });
  const editor = document.createElement('forgo-textarea');
  editor.className = 'theme-css';
  editor.setAttribute('aria-label', `${m.title} theme CSS`);
  editor.setAttribute('spellcheck', 'false');
  editor.setAttribute('rows', '22');
  const count = el('p', { className: 'count' });
  const sheet = document.head.appendChild(el('style'));
  $('#models').append(el('div', { className: 'model' }, el('h3', { textContent: m.title }), el('p', { className: 'sub', textContent: m.sub }), ...stages, count, editor));

  const view = {
    ...m, stages, editor,
    /* the text shown is the text applied: only its selectors are scoped to this column */
    apply(css) {
      view.css = css;
      sheet.textContent = css
        .replaceAll('[data-theme="light"]', `#stage-${m.id}-light`)
        .replaceAll(':root', `:is(#stage-${m.id}-dark, #stage-${m.id}-light)`);
      count.textContent = `${(css.match(/^\s*--/gm) || []).length} values, both modes`;
      for (const s of stages) {
        const on = getComputedStyle($('.states i', s));
        const ratio = contrast(on.color, on.backgroundColor);
        const b = $('.state b', s);
        b.textContent = `${ratio.toFixed(1)}:1${ratio < 4.5 ? ' low' : ''}`;
        b.className = ratio < 4.5 ? 'stale' : 'ok';
      }
    },
    show(css) { view.apply(css); editor.value = css; },
    states: () => stages.map(s => [...s.querySelectorAll('.states i')].map((c, i) => getComputedStyle(c)[STATES[i][1]])),
    mark(before) {
      const now = view.states();
      stages.forEach((s, k) => s.querySelectorAll('.state b').forEach((b, i) => {
        if (i === 0) return;                      // shows its contrast instead
        const stale = before && before[k][i] === now[k][i];
        b.textContent = !before ? '' : stale ? 'stale' : 'follows';
        b.className = stale ? 'stale' : 'ok';
      }));
    },
  };
  editor.addEventListener('input', () => { view.apply(editor.value); view.mark(null); });
  views.push(view);
}

async function load(look) {
  for (const v of views) { v.show(await THEMES[look][v.id]()); v.mark(null); }
}
const reload = () => { $('#white').checked = false; return load($('#look').value); };
$('#look').addEventListener('change', reload);
$('#reset').addEventListener('click', reload);
/* derived values are only defaults: one line in the theme wins */
$('#white').addEventListener('change', e => {
  const v = views.find(x => x.id === 'hybrid'), line = '  --forgo-accent-fg: white;\n';
  const css = v.css.replace(line, '');
  v.show(e.target.checked ? css.replace(/\}\s*$/, `${line}}`) : css);
});
$('#apply-accent').addEventListener('click', () => {
  const color = $('#accent').value;
  for (const v of views) {
    const before = v.states();
    v.show(v.css.replace(new RegExp(`(${v.accent}:\\s*)[^;]+;`, 'g'), `$1${color};`));
    v.mark(before);
  }
});

/* ══ B. variant and color ══════════════════════════════════════════ */

const btn = (attrs, text = 'Delete') => `<forgo-button${attrs && ' '}${attrs}>${text}</forgo-button>`;
const drawn = (cls, attrs, text) => `<span class="${cls}" ${attrs}>${text}</span>`;
/* need, proposed, today: markup, [markup shown, what's rendered], or { none: why } */
const both = m => [m, m];
const same = (tag, text, now) => [[`<${tag} intent="danger">${text}</${tag}>`, drawn('item', 'intent="danger"', text)], [`<${tag} ${now}>${text}</${tag}>`, drawn('item', '', text)]];
const NEEDS = [
  ['Main action', btn('variant="solid" intent="accent"', 'Save'), btn('variant="primary"', 'Save')],
  ['Strong, no meaning', btn('variant="solid"', 'Save'), { none: 'Not possible. The strong looks all come with a meaning attached.' }],
  ['Ordinary action', ...both(btn('', 'Preview'))],
  ['Main delete', btn('variant="solid" intent="danger"'), btn('variant="danger"')],
  ['Quiet delete', btn('variant="ghost" intent="danger"'), { none: 'Not possible. A button has one variant, so it can be "ghost" or "danger", never both.' }],
  ['Icon delete', '<forgo-icon-button intent="danger" icon="trash" label="Delete"></forgo-icon-button>', '<forgo-icon-button variant="danger" icon="trash" label="Delete"></forgo-icon-button>'],
  ['Delete in a menu (drawn)', ...same('forgo-menu-item', 'Delete', 'variant="danger"')],
  ['Status badge', '<forgo-badge intent="success">Live</forgo-badge>', '<forgo-badge color="success">Live</forgo-badge>'],
  ['Loud badge', '<forgo-badge variant="solid" intent="success">Live</forgo-badge>', '<forgo-badge variant="solid" color="success">Live</forgo-badge>'],
  ['Alert', ['<forgo-alert intent="warn">Unsaved changes</forgo-alert>', '<forgo-alert kind="warn" intent="warn">Unsaved changes</forgo-alert>'], '<forgo-alert kind="warn">Unsaved changes</forgo-alert>'],
  ['Confirm dialog', ...['intent="danger"', 'danger'].map(a => [`<forgo-modal heading="Delete project?" ${a}>`, '<forgo-button class="open-modal" size="sm">Open dialog</forgo-button>'])],
  ['A tag the user colored', '<forgo-badge color="teal">Research</forgo-badge>', { none: 'Not possible with an attribute. color only accepts six fixed words, so you set three CSS variables instead.' }],
  ['Calendar entry (drawn, doesn’t exist yet)', ['<forgo-event color="#7c5cff">Review</forgo-event>', drawn('event', 'color="#7c5cff"', 'Review')], { none: 'Not built yet, and there’s no rule for which attribute it should use.' }],
];
for (const [need, ...cells] of NEEDS) {
  const row = el('tr', {}, el('th', { scope: 'row', textContent: need }));
  cells.forEach((cell, i) => {
    const td = el('td', { className: i === 0 ? 'split' : '' });
    if (cell.none) td.append(el('span', { textContent: cell.none }));
    else {
      const [shown, live] = Array.isArray(cell) ? cell : [cell, cell];
      td.append(el('div', {}, fragment(live)), el('code', { textContent: shown }));
    }
    row.append(td);
  });
  $('#needs tbody').append(row);
}
$('#needs').addEventListener('click', e => { if (e.target.closest('.open-modal')) $('#lab-modal').open(); });

const VARIANTS = ['solid', 'soft', 'outline', 'ghost'];
const LOOKS = [...['neutral', 'accent', 'success', 'warn', 'danger', 'confidential'].map(t => `intent="${t}"`), 'color="teal"', 'color="#7c5cff"'];
const grid = $('#grid');
grid.classList.add('split');
grid.append(el('thead', {}, el('tr', {}, el('td'), ...VARIANTS.map(v => el('th', { scope: 'col', textContent: v })))));
const gridBody = grid.appendChild(el('tbody'));
for (const look of LOOKS) {
  gridBody.append(el('tr', {}, el('th', { scope: 'row', textContent: look }), ...VARIANTS.map(v => {
    const a = `variant="${v}" ${look}`;
    return el('td', {}, el('div', {}, fragment(`${btn(a, 'Button')}<forgo-icon-button ${a} icon="check" label="Check"></forgo-icon-button><forgo-badge ${a}>Badge</forgo-badge>`)));
  })));
}

for (const n of document.querySelectorAll('.split [color]')) n.style.setProperty('--forgo-intent', n.getAttribute('color'));

/* ══ C. popup gap ══════════════════════════════════════════════════ */

for (const pop of document.querySelectorAll('.pop')) {
  const menu = pop.dataset.kind === 'menu';
  const button = el('button', { type: 'button' }, el('span', { textContent: menu ? 'Actions' : 'Editor' }), el('span', { textContent: pop.matches('.up') ? '▴' : '▾', ariaHidden: 'true' }));
  const panel = el('div', { className: 'panel' }, ...(menu ? ['Rename', 'Duplicate', 'Move to folder'] : ['Admin', 'Editor', 'Viewer']).map(t => el('div', { textContent: t })));
  const toggle = open => { pop.classList.toggle('open', open); button.setAttribute('aria-expanded', String(open)); };
  button.addEventListener('click', () => toggle(!pop.classList.contains('open')));
  toggle(true);
  pop.append(button, panel);
}

const gaps = $('.gaps');
const instance = $('#gap-instance');
/* a layer is set by its switch and slider; off means "inherit from the layer below" */
for (const [name, prop, target, start] of [
  ['Whole theme', '--forgo-popup-gap', gaps, 0],
  ['Every select', '--forgo-select-popup-gap', gaps, 4],
  ['This instance', '--lab-offset', instance, 8],
]) {
  const box = el('div', { className: 'gap-ctl' }, fragment(
    `<forgo-switch size="sm">${name}</forgo-switch><forgo-slider aria-label="${name} gap" min="0" max="12" value="${start}" value-text="{value}px" show-value value-width="4ch"></forgo-slider><small></small>`));
  const [sw, slider, code] = box.children;
  const label = prop === '--lab-offset' ? v => `offset="${v}"` : v => `${prop}: ${v}px`;
  const sync = () => {
    if (sw.checked) target.style.setProperty(prop, `${slider.value}px`); else target.style.removeProperty(prop);
    code.textContent = sw.checked ? label(slider.value) : 'not set';
  };
  sw.addEventListener('change', sync);
  slider.addEventListener('input', () => { sw.checked = true; sync(); });
  $('#gap-controls').append(box);
  customElements.whenDefined('forgo-slider').then(sync);
}
const look = el('div', { className: 'gap-ctl' }, fragment(
  '<span>Corner radius</span><forgo-slider aria-label="Corner radius" min="0" max="16" value="6" value-text="{value}px" show-value value-width="4ch"></forgo-slider><forgo-switch size="sm" checked>Shadow</forgo-switch>'));
look.children[1].addEventListener('input', e => gaps.style.setProperty('--lab-radius', `${e.target.value}px`));
look.children[2].addEventListener('change', e => { if (e.target.checked) gaps.style.removeProperty('--lab-shadow'); else gaps.style.setProperty('--lab-shadow', 'none'); });
$('#gap-controls').append(look);
/* a labelled slider that writes one variable */
function knob(into, target, name, prop, { min = 0, max = 16, value = 0, unit = 'px' } = {}) {
  const box = el('div', { className: 'gap-ctl' }, fragment(
    `<span>${name}</span><forgo-slider aria-label="${name}" min="${min}" max="${max}" value="${value}" value-text="{value}${unit}" show-value value-width="5ch"></forgo-slider><small>${prop}: ${value}${unit}</small>`));
  box.children[1].addEventListener('input', e => {
    target.style.setProperty(prop, `${e.target.value}${unit}`);
    box.children[2].textContent = `${prop}: ${e.target.value}${unit}`;
  });
  $(into).append(box);
}
knob('#gap-controls', gaps, 'Facing corners', '--forgo-popup-joined-radius');
knob('#gap-controls', gaps, 'Count as joined up to', '--forgo-popup-joined-distance', { max: 12 });
knob('#press-controls', $('main'), 'Hover: shift by', '--forgo-hover-shift', { max: 40, value: 12, unit: '%' });
knob('#press-controls', $('main'), 'Press: shift by', '--forgo-active-shift', { max: 40, value: 24, unit: '%' });
/* an exact color for a state: it wins over the shift in every variant, and the text follows */
const exact = document.head.appendChild(el('style'));
const chosen = new Map();
const pick = el('div', { className: 'gap-ctl' }, fragment(
  `<span id="l-exact">Exact colors for</span><forgo-select id="exact-intent" aria-labelledby="l-exact" size="sm" value="accent">${
    ['neutral', 'accent', 'success', 'warn', 'danger', 'confidential'].map(i => `<option value="${i}">${i}</option>`).join('')}</forgo-select><span id="l-exact-variant">in</span><forgo-select id="exact-variant" aria-labelledby="l-exact-variant" size="sm" value="all"><option value="all">every variant</option>${['solid', 'soft', 'outline', 'ghost'].map(v => `<option value="${v}">only ${v}</option>`).join('')}</forgo-select>`));
$('#press-controls').append(pick);
const which = $('#exact-intent'), where = $('#exact-variant');
/* a component with no variant attribute has a default one; same for intent (neutral) */
const DEFAULTS = { solid: '', soft: ', forgo-badge:not([variant])', outline: ', forgo-button:not([variant])', ghost: ', forgo-icon-button:not([variant])' };
const selector = (intent, variant) => (variant === 'all' ? '#variant .split, #models [data-model="hybrid"]'
  : `#variant .split :is([variant="${variant}"]${DEFAULTS[variant]}):is([intent="${intent}"]${intent === 'neutral' ? ', :not([intent], [color])' : ''})`);
const rows = [['Hover color', 'hover', '#ffd166'], ['Press color', 'active', '#5b21b6']].map(([name, state, value]) => {
  const box = el('div', { className: 'gap-ctl' }, fragment(
    `<forgo-switch size="sm">${name}</forgo-switch><forgo-color-swatch label="${name}" value="${value}" alpha show-value></forgo-color-swatch><small>not set</small>`));
  const [sw, swatch, code] = box.children;
  const prop = () => `--forgo-${which.value}-${state}`;
  const key = () => `${which.value}/${where.value}/${state}`;
  const show = () => { sw.checked = chosen.has(key()); if (sw.checked) swatch.value = chosen.get(key()); code.textContent = sw.checked ? `${prop()}: ${swatch.value}` : 'not set'; };
  const sync = () => {
    if (sw.checked) chosen.set(key(), swatch.value); else chosen.delete(key());
    /* all-variant rules first: a single variant is more specific anyway */
    exact.textContent = [...chosen].map(([k, v]) => {
      const [intent, variant, st] = k.split('/');
      return `${selector(intent, variant)} { --forgo-${intent}-${st}: ${v}; }`;
    }).join('\n');
    show();
  };
  sw.addEventListener('change', sync);
  swatch.addEventListener('input', () => { sw.checked = true; sync(); });
  $('#press-controls').append(box);
  return show;
});
for (const s of [which, where]) s.addEventListener('change', () => rows.forEach(show => show()));
for (const [name, r] of [['Top', '14px 14px 0 0'], ['Bottom', '0 0 14px 14px'], ['Left', '14px 0 0 14px'], ['Right', '0 14px 14px 0'], ['One corner', '14px 0 0 0']])
  $('#corners').append(el('div', { className: 'ctl' }, fragment(`<forgo-button style="--forgo-button-radius: ${r}">${name}</forgo-button><code>${r}</code>`)));

/* ══ speed ═════════════════════════════════════════════════════════ */

const ON = c => `color(from ${c} xyz-d65 clamp(0, (0.179 - y) * 1000, 0.9505) clamp(0, (0.179 - y) * 1000, 1) clamp(0, (0.179 - y) * 1000, 1.089))`;
const DERIVE = {
  hover: c => `color-mix(in oklab, ${c} 88%, black)`,
  soft: c => `color-mix(in srgb, ${c} 13%, transparent)`,
  line: c => `color-mix(in srgb, ${c} 25%, transparent)`,
  on: ON,
  ring: c => `0 0 0 1px white, 0 0 0 3px ${c}`,
};
const INTENTS = ['accent', 'success', 'warn', 'danger', 'confidential'];
const derived = INTENTS.flatMap(i => Object.entries(DERIVE).map(([s, f]) => `--d-${i}-${s}: ${f(`var(--s-${i})`)};`)).join('');
/* each element reads four of them, like a button; `inline` works them out right there */
const read = inline => {
  const v = s => (inline ? DERIVE[s]('var(--s-accent)') : `var(--d-accent-${s})`);
  return `button { background: ${v('soft')}; color: ${v('on')}; border: 1px solid ${v('line')}; box-shadow: ${v('ring')}; } button:hover { background: ${v('hover')}; }`;
};
const WAYS = [
  { tag: 'lab-root', name: 'Once, at the top of the page', any: 'No', css: read(false), root: derived },
  { tag: 'lab-host', name: 'In every component, all 25', any: 'Yes', css: `:host { ${derived} } ${read(false)}`, root: '' },
  { tag: 'lab-inline', name: 'In every component, only the ones it uses', any: 'Yes', css: read(true), root: '' },
];
for (const w of WAYS) {
  const sheet = new CSSStyleSheet();
  sheet.replaceSync(w.css);
  customElements.define(w.tag, class extends HTMLElement {
    constructor() {
      super();
      const root = this.attachShadow({ mode: 'open' });
      root.adoptedStyleSheets = [sheet];
      root.append(el('button', { textContent: 'Item', tabIndex: -1 }));
    }
  });
}

const median = xs => xs.sort((a, b) => a - b)[xs.length >> 1];
const pause = () => new Promise(r => setTimeout(r, 0));
function flush(root) { void getComputedStyle(root.lastElementChild.shadowRoot.firstChild).backgroundColor; void root.offsetHeight; }

export async function measure(way, n, runs = 7) {
  const root = $('#speed-root');
  const base = INTENTS.map(i => `--s-${i}: #6d9cff;`).join('') + way.root;
  const create = [], retheme = [];
  for (let r = 0; r < runs; r++) {
    root.textContent = '';
    root.style.cssText = base;
    void root.offsetHeight;
    await pause();
    let t = performance.now();
    const frag = document.createDocumentFragment();
    for (let i = 0; i < n; i++) {
      const item = document.createElement(way.tag);
      item.style.setProperty('--n', i);          // all different, or the browser styles one and reuses it
      frag.append(item);
    }
    root.append(frag);
    flush(root);
    create.push(performance.now() - t);
    await pause();
    t = performance.now();
    root.style.setProperty('--s-accent', r % 2 ? '#c2410c' : '#e11d8f');
    flush(root);
    retheme.push(performance.now() - t);
  }
  root.textContent = '';
  return { create: median(create), retheme: median(retheme) };
}
export const ways = WAYS;

$('#run-speed').addEventListener('click', async e => {
  const button = e.currentTarget, status = $('#speed-status'), table = $('#speed-table');
  button.disabled = true;
  button.setAttribute('disabled', '');
  $('tbody', table).textContent = '';
  await measure(WAYS[0], 200, 3);                 // warm up
  for (const w of WAYS) {
    status.textContent = `Measuring: ${w.name.toLowerCase()}…`;
    const small = await measure(w, 1000), large = await measure(w, 5000);
    $('tbody', table).append(el('tr', {}, el('th', { scope: 'row', textContent: w.name }), el('td', { textContent: w.any }),
      ...[small.create, large.create, small.retheme, large.retheme].map(ms => el('td', { textContent: `${ms.toFixed(1)} ms` }))));
    table.hidden = false;
  }
  status.textContent = 'Done. Numbers are for this browser and computer.';
  button.removeAttribute('disabled');
});

await load('Today');
document.documentElement.dataset.labReady = '';
