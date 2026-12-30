/**
 * studio.js — mix a theme from parts that suit each other, see it on real components, copy the CSS.
 *
 * The address holds the theme: #look=fern-editorial-pill-regular-balanced-flat names its parts, and
 * anything changed by hand follows: &accent=ff0066-ff88aa&radius=12&--forgo-input-radius=9px. So a link is a theme.
 * Tuning one component or one kind is studio-tune.js.
 */
import '../src/index.js';
import { buildStage } from './theme-stage.js';
import { themeDrift } from './theme-drift.js';
import { mix, surprise, themeCSS, advice, lookName, lookOf, PLAIN } from './theme-make.js';
import { PALETTES, TYPES, SHAPES, DENSITIES, CONTRASTS, READY } from './palettes.js';
import { CHARACTERS } from './characters.js';
import { makeTuner } from './studio-tune.js';
import { allowed } from './tune.js';
import { FONTS, fontStack } from './fonts.js';
import { addSearch } from './search.js';

addSearch(document.querySelector('.showcase-topbar-actions'));

const $ = id => document.getElementById(id);
const capital = word => word[0].toUpperCase() + word.slice(1);
const COLORS = {
  bg: 'Page', surface: 'Controls', 'surface-raised': 'Highlights', 'surface-sunken': 'Panels', border: 'Borders',
  fg: 'Text', 'fg-2': 'Quieter text', 'fg-muted': 'Hints', accent: 'Accent', success: 'Success', warn: 'Warning', danger: 'Danger',
};
/* label, min, max, step, unit, and the range most themes stay in */
const NUMBERS = {
  radius: ['Corners', 0, 24, 1, 'px', 0, 14], panel: ['Panel corners', 0, 32, 1, 'px', 0, 24], border: ['Border', 0, 4, 0.5, 'px', 1, 2],
  density: ['Density', 0.75, 1.5, 0.025, '', 0.85, 1.2], text: ['Text size', 0.85, 1.4, 0.01, '', 0.95, 1.15],
  shadow: ['Shadow', 0, 2, 0.1, '', 0, 1.4], gap: ['Popup gap', 0, 16, 1, 'px', 0, 8], soft: ['Tints', 0, 40, 1, '%', 6, 20],
};
/* what each part decides */
const PARTS = {
  palette: ['colors', 'scheme'], contrast: ['colors', 'soft'], type: ['font'], shape: Object.keys(SHAPES.soft), density: Object.keys(DENSITIES.regular), character: ['character'],
};

buildStage($('stage'));
const past = [];
let theme = PLAIN;

/* ── the parts ──────────────────────────────────────────────────────── */
const make = (tag, attrs, text) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v); if (text) e.textContent = text; return e; };

/* another palette, type… and everything it doesn't decide stays, changes by hand too */
function choose(part, value) {
  const look = { ...(theme.look ?? mix({}).look), [part]: value }, made = madeOf(look), next = { ...theme, look, name: made.name };
  for (const key of PARTS[part]) next[key] = made[key];
  /* a ready-made look's own details go with it; yours stay */
  const was = baseOf(theme).own, yours = Object.entries(theme.own ?? {}).filter(([k, v]) => was[k] !== v);
  next.own = { ...made.own, ...Object.fromEntries(yours) };
  stop();
  wear(next);
}

const chips = Object.entries(PALETTES).map(([name, { mood, light, dark }]) => {
  const label = make('label', { class: 'su-chip', 'data-mood': mood }), input = make('input', { type: 'radio', name: 'palette', value: name });
  const half = ([page, ink, accent]) => { const i = make('i', {}); i.style.background = `linear-gradient(${ink}, ${ink}) 6px 7px / 14px 3px no-repeat, radial-gradient(circle at 13px 19px, ${accent} 5px, transparent 5.5px), ${page}`; return i; };
  const art = make('span', { class: 'su-art', 'aria-hidden': 'true' });
  art.append(half(light), half(dark));
  label.append(input, art, make('span', {}, name));
  input.addEventListener('change', () => choose('palette', name));
  return label;
});
$('palettes').append(...chips);
$('mood').addEventListener('change', () => { const mood = $('mood').value; for (const c of chips) c.hidden = mood !== 'all' && c.dataset.mood !== mood; });

$('type').append(...Object.keys(TYPES).map(name => make('option', { value: name }, name)));
$('type').renderOption = option => { const s = make('span', {}, option.label); const font = TYPES[option.value].heading ?? TYPES[option.value].sans;
  s.style.fontFamily = FONTS[font] ? fontStack(font) : font; return s; };
for (const [id, all] of [['shape', SHAPES], ['density', DENSITIES], ['contrast', CONTRASTS], ['character', CHARACTERS]]) $(id).append(...Object.keys(all).map(key => make('option', { value: key }, capital(key))));
$('character').renderOption = option => {
  const box = make('span', { style: 'display: grid; padding-block: 5px; white-space: normal' }, option.label);
  box.append(make('small', {}, CHARACTERS[option.value].say));
  return box;
};
for (const part of ['type', 'shape', 'density', 'contrast', 'character']) $(part).addEventListener('change', () => choose(part, $(part).value));

/* ── fine-tuning ────────────────────────────────────────────────────── */
for (const [role, label] of Object.entries(COLORS)) {
  $('colors').append(make('span', {}, label), ...['light', 'dark'].map((mode, i) => {
    const swatch = make('forgo-color-swatch', { size: 'sm', label: `${label}, ${mode}`, value: PLAIN.colors[role][i], 'data-role': role });
    swatch.addEventListener('input', () => {
      const pair = [...theme.colors[role]];
      pair[i] = swatch.value;
      edit({ colors: { ...theme.colors, [role]: pair } });
    });
    return swatch;
  }));
}
for (const [key, [label, min, max, step, unit, from, to]] of Object.entries(NUMBERS)) {
  const slider = make('forgo-slider', { size: 'sm', 'aria-label': label, min, max, step, value: PLAIN[key], 'show-value': '', 'value-text': `{value}${unit}`, 'data-number': key });
  const usual = make('span', { slot: 'track', class: 'su-usual' }), at = v => `${(v - min) / (max - min) * 100}%`;
  usual.style.background = `linear-gradient(to right, transparent ${at(from)}, var(--su-usual) ${at(from)} ${at(to)}, transparent ${at(to)})`;
  slider.append(usual);
  slider.addEventListener('input', () => edit({ [key]: Number(slider.value) }));
  $('numbers').append(make('span', {}, label), slider);
}

/* ── tuning one component ───────────────────────────────────────────── */
const tuner = makeTuner({ stage: $('stage'), panel: $('tune'), shell: $('shell'), onChange: own => edit({ own }) });
$('tuning').addEventListener('change', () => { if ($('tuning').checked) tuner.start(); else tuner.stop(); });

/* ── wearing one ────────────────────────────────────────────────────── */
const drift = themeDrift($('stage'), { every: 5000, onChange: show });
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

function show(next) {
  theme = next;
  $('name').textContent = next.name;
  $('css').setAttribute('code', themeCSS(next));
  tuner.show(next, baseOf(next).own);
  advise(next);

  const made = next.look && madeOf(next.look);
  /* a part is marked only while all it decides is still as it made it */
  const intact = part => (made && PARTS[part].every(key => same(made[key], next[key])) ? next.look[part] : '');
  for (const c of chips) {
    const input = c.firstChild, on = intact('palette') === input.value;
    if (on && !input.checked) $('palettes').scrollTop = c.offsetTop - $('palettes').offsetTop - 90;
    input.checked = on;
  }
  $('character-say').textContent = `${CHARACTERS[next.character].say}.`;
  for (const part of ['type', 'shape', 'density', 'contrast', 'character']) if (($(part).value ?? '') !== intact(part)) $(part).value = intact(part);

  for (const swatch of $('colors').querySelectorAll('[data-role]')) {
    const value = next.colors[swatch.dataset.role][swatch.getAttribute('label').endsWith('dark') ? 1 : 0];
    if (swatch.value !== value) swatch.value = value;
  }
  for (const slider of $('numbers').children) if (slider.dataset.number) {
    const value = Math.min(next[slider.dataset.number], Number(slider.getAttribute('max')));
    if (Number(slider.value) !== value) slider.value = value;
  }
  history.replaceState(null, '', toHash(next));
}

/* what the colors say at once, what the components say once they've been drawn and measured */
let asked = 0;
function advise(next) {
  const known = advice(next), mine = ++asked;
  showAdvice(known);
  setTimeout(async () => { if (mine !== asked) return; const more = await tuner.advice(next, baseOf(next).own); if (mine === asked && more.length) showAdvice([...known, ...more]); }, 250);
}

function showAdvice(list) {
  if (!list.length) { $('advice').replaceChildren(make('p', { class: 'su-fine' }, 'Easy to read, light and dark.')); return; }
  const rows = list.slice(0, 3).map(({ say, fix }) => {
    const row = make('p', {}, say), button = fix && make('forgo-button', { size: 'sm', 'aria-label': `Fix it: ${say}` }, 'Fix it');
    button?.addEventListener('click', () => { stop(); wear(fix(theme)); $('random').focus(); });
    if (button) row.append(button);
    return row;
  });
  if (list.length > 3) rows.push(make('p', {}, `And ${list.length - 3} more.`));
  $('advice').replaceChildren(...rows);
}

function edit(change) {
  stop();
  drift.wear({ ...theme, ...change }, { now: true });
}
function wear(next, options) {
  past.push(theme);
  $('back').removeAttribute('disabled');
  drift.wear(next, options);
}

/* a new one: only parts that suit each other, less what's being kept (with the changes made to it) */
function another() {
  const kept = [...document.querySelectorAll('.keep')].filter(k => k.checked).map(k => k.dataset.keep), look = theme.look ?? {};
  const next = surprise(theme, Math.random, Object.fromEntries(kept.map(part => [part, look[part]])));
  for (const part of kept) for (const key of PARTS[part]) {
    /* the palette and the contrast both decide the colors: keeping one leaves the other free */
    if (key !== 'colors' || part === 'palette' && kept.includes('contrast') || !theme.look) next[key] = theme[key];
  }
  wear(next);
}

let timer = 0;
const stop = () => { clearInterval(timer); timer = 0; $('drift').textContent = 'Keep changing'; };
$('random').addEventListener('click', another);
$('back').addEventListener('click', () => {
  stop();
  if (past.length) drift.wear(past.pop());
  $('back').toggleAttribute('disabled', !past.length);
});
$('drift').addEventListener('click', () => {
  if (timer) { stop(); return; }
  another();
  timer = setInterval(() => { if (!document.hidden) another(); }, 5000);
  $('drift').textContent = 'Stop changing';
});

$('start').append(make('option', { value: 'plain' }, 'Plain'), ...Object.keys(READY).map(name => make('option', { value: name }, capital(name))));
$('start').addEventListener('change', () => { stop(); wear($('start').value === 'plain' ? PLAIN : madeOf(mix(READY[$('start').value]).look)); });

/* ── the address ────────────────────────────────────────────────────── */
/* a word nobody made a look for (the studio's older addresses) still gives one, always the same */
function named(word) {
  let h = 7;
  for (const ch of word) h = (h * 31 + ch.codePointAt(0)) >>> 0;
  return surprise(PLAIN, () => ((h = (h * 1664525 + 1013904223) >>> 0) / 4294967296));
}
/* parts that make up a ready-made look bring its own details along */
function madeOf(look) { const name = lookName(look), ready = Object.values(READY).find(r => lookName(r) === name); return mix(ready ?? look); }
function baseOf(t) { return t.look ? madeOf(t.look) : PLAIN; }

function toHash(t) {
  const from = baseOf(t), out = new URLSearchParams({ look: t.look ? lookName(t.look) : 'plain' });
  for (const role of Object.keys(COLORS)) if (!same(t.colors[role], from.colors[role])) out.set(role, t.colors[role].map(c => c.slice(1)).join('-'));
  for (const key of [...Object.keys(NUMBERS), 'font', 'character']) if (t[key] !== from[key]) out.set(key, t[key]);
  for (const name of new Set([...Object.keys(t.own ?? {}), ...Object.keys(from.own)])) if (t.own?.[name] !== from.own[name]) out.set(name, t.own?.[name] ?? '');
  return `#${out}`;
}
function fromHash() {
  const said = new URLSearchParams(location.hash.slice(1)), word = (said.get('look') ?? said.get('name') ?? 'plain').slice(0, 80).toLowerCase();
  const look = word === 'plain' ? null : lookOf(word), from = word === 'plain' ? PLAIN : look ? madeOf(look) : named(word);
  const t = { ...from, colors: { ...from.colors }, own: { ...from.own } };
  for (const [name, value] of said) if (name.startsWith('--')) { if (!value) delete t.own[name]; else if (allowed(name, value)) t.own[name] = value; }
  for (const role of Object.keys(COLORS)) { const m = /^([0-9a-f]{6})-([0-9a-f]{6})$/i.exec(said.get(role) ?? ''); if (m) t.colors[role] = [`#${m[1]}`, `#${m[2]}`]; }
  for (const [key, [, min, max]] of Object.entries(NUMBERS)) { const v = parseFloat(said.get(key)); if (Number.isFinite(v)) t[key] = Math.min(Math.max(v, min), key === 'radius' ? 99 : max); }
  if (CHARACTERS[said.get('character')]) t.character = said.get('character');
  if (TYPES[said.get('font')]) t.font = said.get('font');
  return t;
}
addEventListener('hashchange', () => drift.wear(fromHash()));

/* narrow windows: the controls first, then the stage under them */
const narrow = matchMedia('(max-width: 720px)');
const fit = () => { const side = document.querySelector('.su-side'), main = document.querySelector('.su-main'); if (narrow.matches) { side.removeAttribute('slot'); main.append(side); } else { side.setAttribute('slot', 'left'); $('shell').prepend(side); } };

customElements.whenDefined('forgo-layout').then(() => {
  drift.wear(location.hash ? fromHash() : surprise(), { now: true });
  narrow.addEventListener('change', fit);
  if (narrow.matches) fit();
});

window.forgoTheme.ready();
