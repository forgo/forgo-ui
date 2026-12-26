/**
 * studio.js — edit a theme and see it on real components; copy the CSS.
 *
 * The address holds the theme: #name=velvet-moss-42 makes it, and anything
 * changed by hand follows: &accent=ff0066-ff88aa&radius=12. So a link is a theme.
 */
import '../src/index.js';
import { buildStage } from './theme-stage.js';
import { themeDrift } from './theme-drift.js';
import { makeTheme, randomName, themeCSS, problems, PLAIN, FONTS } from './theme-make.js';
import { LOOKS } from './looks.js';
import { addSearch } from './search.js';

addSearch(document.querySelector('.showcase-topbar-actions'));

const $ = id => document.getElementById(id);
const COLORS = {
  bg: 'Page', surface: 'Controls', 'surface-raised': 'Highlights', 'surface-sunken': 'Panels', border: 'Borders',
  fg: 'Text', 'fg-2': 'Quieter text', 'fg-muted': 'Hints', accent: 'Accent', success: 'Success', warn: 'Warning', danger: 'Danger',
};
const SHAPE = {
  radius: ['Corners', 0, 24, 1, 'px'], panel: ['Panel corners', 0, 24, 1, 'px'], border: ['Border', 0, 4, 0.5, 'px'],
  density: ['Density', 0.8, 1.5, 0.05, ''], shadow: ['Shadow', 0, 2, 0.1, ''], gap: ['Popup gap', 0, 16, 1, 'px'],
};
const GROUPS = { colors: ['colors', 'scheme'], shape: Object.keys(SHAPE), type: ['font'] };

buildStage($('stage'));
const past = [];
let theme = PLAIN;

/* ── the controls ───────────────────────────────────────────────────── */
const make = (tag, attrs) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v); return e; };
for (const [role, label] of Object.entries(COLORS)) {
  $('colors').append(Object.assign(document.createElement('span'), { textContent: label }), ...['light', 'dark'].map((mode, i) => {
    const swatch = make('forgo-color-swatch', { size: 'sm', label: `${label}, ${mode}`, value: PLAIN.colors[role][i], 'data-role': role });
    swatch.addEventListener('input', () => {
      const pair = [...theme.colors[role]];
      pair[i] = swatch.value;
      edit({ colors: { ...theme.colors, [role]: pair } });
    });
    return swatch;
  }));
}
for (const [key, [label, min, max, step, unit]] of Object.entries(SHAPE)) {
  const slider = make('forgo-slider', { size: 'sm', 'aria-label': label, min, max, step, value: PLAIN[key], 'show-value': '', 'value-text': `{value}${unit}`, 'data-shape': key });
  slider.addEventListener('input', () => edit({ [key]: Number(slider.value) }));
  $('shape').append(Object.assign(document.createElement('span'), { textContent: label }), slider);
}
$('font').append(...Object.keys(FONTS).map(name => Object.assign(make('option', { value: name }), { textContent: name })));
$('font').addEventListener('change', () => edit({ font: $('font').value }));

/* ── wearing one ────────────────────────────────────────────────────── */
const drift = themeDrift($('stage'), { every: 5000, onChange: show });

function show(next) {
  theme = next;
  $('name').textContent = next.name;
  $('css').setAttribute('code', themeCSS(next));
  const hard = problems(next);
  $('health').classList.toggle('bad', hard.length > 0);
  $('health').textContent = hard.length
    ? `Hard to read: ${hard.slice(0, 2).map(p => `${p.what} in ${p.mode} (${p.ratio}, needs ${p.needs})`).join('; ')}${hard.length > 2 ? `, and ${hard.length - 2} more` : ''}`
    : 'All text is easy to read, light and dark.';
  for (const swatch of $('colors').querySelectorAll('[data-role]')) {
    const value = next.colors[swatch.dataset.role][swatch.getAttribute('label').endsWith('dark') ? 1 : 0];
    if (swatch.value !== value) swatch.value = value;
  }
  for (const slider of $('shape').querySelectorAll('[data-shape]')) {
    const value = Math.min(next[slider.dataset.shape], Number(slider.getAttribute('max')));
    if (Number(slider.value) !== value) slider.value = value;
  }
  if ($('font').value !== next.font) $('font').value = next.font;
  history.replaceState(null, '', toHash(next));
}

function edit(change) {
  stop();
  drift.wear({ ...theme, ...change }, { now: true });
}

/* a new one, less what's being kept */
const kept = next => {
  const out = { ...next };
  for (const keep of document.querySelectorAll('.keep')) if (keep.checked) for (const key of GROUPS[keep.dataset.keep]) out[key] = theme[key];
  return out;
};
function wear(next) {
  past.push(theme);
  $('back').removeAttribute('disabled');
  drift.wear(next);
}
const surprise = () => wear(kept(makeTheme(randomName())));

let timer = 0;
const stop = () => { clearInterval(timer); timer = 0; $('drift').textContent = 'Keep changing'; };
$('random').addEventListener('click', surprise);
$('back').addEventListener('click', () => {
  stop();
  if (past.length) drift.wear(past.pop());
  $('back').toggleAttribute('disabled', !past.length);
});
$('drift').addEventListener('click', () => {
  if (timer) { stop(); return; }
  surprise();
  timer = setInterval(() => { if (!document.hidden) surprise(); }, 5000);
  $('drift').textContent = 'Stop changing';
});

/* the four looks of the docs: whatever they don't say is the library's own */
function fromLook(name) {
  if (name === 'plain') return PLAIN;
  const said = Object.fromEntries([...LOOKS[name].matchAll(/--forgo-([\w-]+):\s*([^;]+);/g)].map(m => [m[1], m[2]]));
  const pair = (value, usual) => { const both = value?.match(/#[0-9a-f]{6}/gi); return both ? [both[0], both[1] ?? both[0]] : usual; };
  const px = (key, usual) => (said[key] === undefined ? usual : parseFloat(said[key]));
  return {
    ...PLAIN, name: name.toLowerCase(), scheme: /color-scheme: (\w+)/.exec(LOOKS[name])?.[1],
    colors: Object.fromEntries(Object.entries(PLAIN.colors).map(([role, usual]) => [role, pair(said[role], usual)])),
    radius: px('radius-control', 4), panel: px('radius-panel', 4), border: px('border-width', 1), shadow: px('shadow-strength', 1), gap: px('popup-gap', 0),
    font: { Paper: 'Serif', Terminal: 'Mono' }[name] ?? 'System',
  };
}
$('start').addEventListener('change', () => { stop(); wear(fromLook($('start').value)); });

/* ── the address ────────────────────────────────────────────────────── */
const base = name => (name === 'plain' ? PLAIN : LOOKS[name[0].toUpperCase() + name.slice(1)] ? fromLook(name[0].toUpperCase() + name.slice(1)) : makeTheme(name));

function toHash(t) {
  const from = base(t.name), out = new URLSearchParams({ name: t.name });
  for (const role of Object.keys(COLORS)) if (String(t.colors[role]) !== String(from.colors[role])) out.set(role, t.colors[role].map(c => c.slice(1)).join('-'));
  for (const key of [...Object.keys(SHAPE), 'font', 'scheme']) if (t[key] !== from[key]) out.set(key, t[key] ?? 'both');
  return `#${out}`;
}
function fromHash() {
  const said = new URLSearchParams(location.hash.slice(1));
  const from = base(said.get('name')?.replace(/[^\w-]/g, '').slice(0, 60) || 'plain');
  const t = { ...from, colors: { ...from.colors } };
  for (const role of Object.keys(COLORS)) { const m = /^([0-9a-f]{6})-([0-9a-f]{6})$/i.exec(said.get(role) ?? ''); if (m) t.colors[role] = [`#${m[1]}`, `#${m[2]}`]; }
  for (const [key, [, min, max]] of Object.entries(SHAPE)) { const v = parseFloat(said.get(key)); if (Number.isFinite(v)) t[key] = Math.min(Math.max(v, min), key === 'radius' ? 99 : max); }
  if (said.has('scheme')) t.scheme = ['light', 'dark'].find(s => s === said.get('scheme'));
  if (FONTS[said.get('font')]) t.font = said.get('font');
  return t;
}
addEventListener('hashchange', () => drift.wear(fromHash()));

/* narrow windows: the controls first, then the stage under them */
const narrow = matchMedia('(max-width: 720px)');
const fit = () => { const side = document.querySelector('.su-side'), main = document.querySelector('.su-main'); if (narrow.matches) { side.removeAttribute('slot'); main.append(side); } else { side.setAttribute('slot', 'left'); $('shell').prepend(side); } };

customElements.whenDefined('forgo-layout').then(() => {
  drift.wear(location.hash ? fromHash() : makeTheme(randomName()), { now: true });
  narrow.addEventListener('change', fit);
  if (narrow.matches) fit();
});
