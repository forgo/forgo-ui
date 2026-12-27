/**
 * studio-tune.js — click a component on the stage, and set what's its own (docs only).
 *
 *   const tuner = makeTuner({ stage, panel, shell, onChange(own), onAim() })
 *     .start() / .stop()        the mode: the stage is aimed at, not used
 *     .aim(tag)                 open a component's settings
 *     .show(theme, base)        the theme on the stage, and the own details it started with
 *     await .advice(theme, base)   what the changes made hard to read or see: [{ say, fix }], measured on the
 *                               components themselves, drawn out of sight in light and in dark
 *
 * Which settings there are, and which there never are, is tune.js; how things are measured, measure.js.
 */
import { meta, loadManifest } from './api.js';
import { KINDS, base, kindOf, settingsOf, settingsOfKind } from './tune.js';
import { nameOf, paint, ratio, readsAt, texts } from './measure.js';
import { themeVars } from './theme-make.js';
import { putOn } from './theme-drift.js';
import { toHex } from '../src/shared/color.js';

const make = (tag, attrs = {}, ...kids) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(attrs)) if (v != null && v !== false) e.setAttribute(k, v === true ? '' : v); e.append(...kids); return e; };
const titled = tag => { const t = base(tag).replace(/-/g, ' '); return t[0].toUpperCase() + t.slice(1); };
/* what a kind falls back to (kinds.js), to show what's there before it's changed */
const REST = {
  'field-bg': 'bg', 'field-border': 'border', 'field-border-focus': 'accent', 'panel-bg': 'surface-sunken', 'panel-border': 'border', 'popup-bg': 'surface-sunken', 'popup-border': 'border', 'row-bg-highlighted': 'surface-raised', 'row-fg-highlighted': 'fg',
  'row-bg-selected': 'accent', 'row-fg-selected': 'fg', 'mark-bg': 'bg', 'mark-border': 'fg-muted', 'mark-bg-checked': 'accent', 'track-bg': 'surface-raised', 'button-plain-bg': 'surface', 'button-plain-border': 'border',
};
const chain = (name, otherwise) => {
  const next = otherwise?.startsWith('--') ? otherwise : null, rest = REST[(next ?? name).replace('--forgo-', '')];
  return `var(${name}, ${next ? (rest ? `var(${next}, var(--forgo-${rest}))` : `var(${next}, transparent)`) : rest ? `var(--forgo-${rest})` : 'transparent'})`;
};

export function makeTuner({ stage, panel, shell, onChange }) {
  let theme = null, start = {}, tag = null, scope = 'own', on = false;
  const probe = make('i', { hidden: true });
  probe.style.cssText = 'position:absolute;visibility:hidden;display:block;width:0;height:0';
  stage.append(probe);
  const backdrop = mode => { probe.style.colorScheme = mode; probe.style.color = 'var(--forgo-bg)'; return getComputedStyle(probe).color; };
  const colorNow = (setting, mode) => { const under = backdrop(mode); probe.style.colorScheme = mode; probe.style.color = chain(setting.name, setting.otherwise); const c = getComputedStyle(probe).color; const [r, g, b] = paint([under, c]); return /, 0\)$|\/ 0\)$/.test(c) ? null : toHex({ r, g, b, a: 1 }); };

  /* ── aiming ── */
  const box = make('div', { class: 'su-aim', hidden: true, 'aria-hidden': 'true' });
  stage.append(box);
  const known = new Map();                       // tag → has settings
  const at = e => e.composedPath().find(n => n instanceof Element && stage.contains(n) && known.get(n.localName));
  const outline = el => {
    box.hidden = !el;
    if (!el) return;
    const r = el.getBoundingClientRect(), s = stage.getBoundingClientRect();
    box.style.cssText = `left:${r.left - s.left - 4}px;top:${r.top - s.top - 4}px;width:${r.width + 8}px;height:${r.height + 8}px`;
    box.dataset.name = titled(el.localName);
  };
  const hold = e => { if (!on) return; e.preventDefault(); e.stopImmediatePropagation(); if (e.type === 'click') { const el = at(e); if (el) aim(el.localName); } };
  for (const type of ['pointerdown', 'mousedown', 'pointerup', 'mouseup', 'click', 'dblclick']) stage.addEventListener(type, hold, true);
  stage.addEventListener('pointermove', e => { if (on) outline(at(e)); });
  stage.addEventListener('pointerleave', () => outline(null));

  /* ── the panel ── */
  const pick = make('forgo-select', { 'aria-label': 'Component', id: 'tune-what' }), where = make('forgo-segmented', { 'aria-label': 'What it applies to', id: 'tune-scope', size: 'sm' }), rows = make('div', { class: 'tn-rows' }), about = make('p'), all = make('forgo-button', { size: 'sm', id: 'tune-reset' }, 'Put all of it back');
  panel.append(make('forgo-prose', { size: 'sm' }, make('h2', {}, 'Tune'), about), pick, where, rows, all);
  pick.addEventListener('change', () => aim(pick.value));
  where.addEventListener('change', () => { scope = where.value; draw(); });
  let list = [];
  all.addEventListener('click', () => { const own = { ...theme.own }; for (const s of list) if (s.name in start) own[s.name] = start[s.name]; else delete own[s.name]; onChange(own); all.focus(); });

  const set = (name, value) => { const own = { ...theme.own }; if (value == null) { if (name in start) own[name] = start[name]; else delete own[name]; } else own[name] = value; onChange(own); };
  const changed = name => (theme.own[name] ?? null) !== (start[name] ?? null);

  function control(s) {
    const back = make('forgo-icon-button', { class: 'tn-back', size: 'sm', icon: 'undo', label: `Put back: ${s.label}` });
    back.addEventListener('click', () => { set(s.name, null); row.querySelector('forgo-color-swatch, forgo-slider, forgo-select')?.focus(); });
    const row = make('div', { class: 'tn-row', 'data-name': s.name }, make('span', { class: 'tn-label' }, s.label));
    let read;
    if (s.type === 'color') {
      const pair = ['light', 'dark'].map(mode => make('forgo-color-swatch', { size: 'sm', label: `${s.label}, ${mode}`, value: '#808080' }));
      pair.forEach((w, i) => w.addEventListener('input', () => { const now = pair.map(x => x.value); now[i] = w.value; set(s.name, `light-dark(${now.join(', ')})`); }));
      read = () => pair.forEach((w, i) => { const v = colorNow(s, ['light', 'dark'][i]); w.classList.toggle('unset', !v); if (v && w.value !== v) w.value = v; });
      row.append(...pair);
    } else if (s.type === 'length') {
      const slider = make('forgo-slider', { size: 'sm', 'aria-label': s.label, min: s.min, max: s.max, step: s.step, 'show-value': true, 'value-text': '{value}px' });
      slider.addEventListener('input', () => set(s.name, `${slider.value}px`));
      read = () => { probe.style.width = `var(${s.name}, ${s.otherwise?.startsWith('--') ? `var(${s.otherwise}, var(--forgo-radius-control))` : /^[\d.]+px$/.test(s.otherwise ?? '') ? s.otherwise : s.name.endsWith('width') ? 'var(--forgo-border-width)' : s.name.endsWith('radius') ? 'var(--forgo-radius-control)' : '0px'})`; const v = Math.min(s.max, Math.round(parseFloat(getComputedStyle(probe).width) / s.step) * s.step || 0); probe.style.width = '0'; if (Number(slider.value) !== v) slider.value = v; };
      row.append(slider);
    } else {
      const choice = make('forgo-select', { size: 'sm', 'aria-label': s.label, search: 'false', placeholder: 'As it is' }, ...s.options.map(([value, label]) => make('option', { value }, label)));
      choice.addEventListener('change', () => set(s.name, choice.value));
      read = () => { const v = theme.own[s.name]; choice.value = s.options.some(([x]) => x === v) ? v : ''; };
      row.append(choice);
    }
    row.append(back);
    return { row, read: () => { read(); const is = changed(s.name); back.style.visibility = is ? '' : 'hidden'; } };
  }

  let readers = [];
  async function draw() {
    const m = await meta(tag), kind = m && kindOf(m), own = m ? settingsOf(m) : [];
    if (!kind) scope = 'own'; else if (!own.length) scope = 'kind';
    /* a button is its own kind */
    const same = kind && own.length && base(tag) === kind;
    if (same) scope = 'own';
    where.hidden = !kind || !own.length || same;
    where.replaceChildren(make('option', { value: 'own' }, titled(tag)), ...(kind ? [make('option', { value: 'kind' }, KINDS[kind].label)] : []));
    where.value = scope;
    about.textContent = scope === 'kind' ? `Changes ${KINDS[kind].one}, inside other components too.` : `Changes only this kind of component, wherever it is: ${titled(tag)}.`;
    list = scope === 'kind' ? settingsOfKind(kind) : own;
    const made = list.map(s => ({ s, ...control(s) }));
    readers = made.map(x => x.read);
    rows.replaceChildren(...[...new Set(list.map(s => s.group))].map(g => make('div', { class: 'tn-group', role: 'group', 'aria-label': g }, make('div', { class: 'pg-group-title', 'aria-hidden': 'true' }, g), ...made.filter(x => x.s.group === g).map(x => x.row))));
    await Promise.all(['forgo-color-swatch', 'forgo-slider', 'forgo-select'].map(t => customElements.whenDefined(t)));
    refresh();
  }
  function refresh() { for (const read of readers) read(); all.toggleAttribute('disabled', !list.some(s => changed(s.name))); }

  async function aim(t) {
    if (!known.get(t)) return;
    if (t !== tag) { tag = t; scope = 'own'; }
    if (pick.value !== t) pick.value = t;
    panel.hidden = false;
    shell.toggle?.('right', false);
    await draw();
  }

  const ready = loadManifest().then(all => {
    const seen = new Set();
    for (const [t, m] of all) if (settingsOf(m).length || kindOf(m)) known.set(t, true);
    const here = [...new Set([...stage.querySelectorAll('*')].map(n => n.localName))].filter(t => known.get(t) && !seen.has(base(t)) && seen.add(base(t))).sort((a, b) => titled(a).localeCompare(titled(b)));
    pick.append(...here.map(t => make('option', { value: t }, titled(t))));
  });

  /* ── measuring what was changed ── */
  const relatesTo = (name, m, kind) => name.startsWith(`--forgo-${base(m.tagName)}-`) || !!kind && name.startsWith(`--forgo-${kind}-`);
  function drawn(html, t, mode) {
    const host = make('div', { 'data-theme': mode, inert: true, 'aria-hidden': 'true' });
    host.style.cssText = 'position:fixed;left:-5000px;top:0;width:600px;background:var(--forgo-bg);color:var(--forgo-fg)';
    putOn(host, themeVars(t));
    host.style.colorScheme = mode;
    host.append(html.cloneNode(true));
    document.body.append(host);
    return host;
  }
  const worst = (sample, t, mode) => { const host = drawn(sample, t, mode); try { const all = [...texts(host.firstElementChild)].map(el => [readsAt(el), nameOf(el)]).sort((a, b) => a[0] - b[0]); return all[0] ?? [21, '']; } finally { host.remove(); } };
  const solid = (t, css, mode) => { const host = drawn(make('i'), t, mode); try { host.firstElementChild.style.color = css; return paint([getComputedStyle(host).backgroundColor, getComputedStyle(host.firstElementChild).color]); } finally { host.remove(); } };
  const without = (t, names) => { const own = { ...t.own }; for (const n of names) if (n in start) own[n] = start[n]; else delete own[n]; return { ...t, own }; };

  async function advice(t, from) {
    await ready;
    const names = Object.keys({ ...t.own, ...from }).filter(n => (t.own[n] ?? null) !== (from[n] ?? null));
    if (!names.length) return [];
    const all = await loadManifest(), out = [], modes = ['light', 'dark'].filter(m => !t.scheme || t.scheme === m), done = new Set();
    for (const el of stage.querySelectorAll('*')) {
      const m = all.get(el.localName);
      if (!m || done.has(base(el.localName)) || el.localName === 'forgo-card') continue;
      const kind = kindOf(m), mine = names.filter(n => relatesTo(n, m, kind)).reverse();
      if (!mine.length) continue;
      done.add(base(el.localName));
      /* one like it, where every one of them on the stage is: a button may be plain, solid or a warning */
      const like = make('div', {}, ...[...stage.querySelectorAll(el.localName)].slice(0, 6).map(x => x.cloneNode(true)));
      for (const mode of modes) {
        if (worst(like, t, mode)[0] >= 4.45) continue;
        if (worst(like, { ...t, own: from }, mode)[0] < 4.45) continue;          // it was like that before
        const fix = now => { for (const n of mine) { const less = without(now, [n]); if (worst(like, less, mode)[0] >= 4.45) return less; } return without(now, mine); };
        out.push({ reading: true, say: `${titled(el.localName)}: its words are hard to read in ${mode}`, fix });
        break;
      }
    }
    const rows = names.filter(n => n.startsWith('--forgo-row-')), pops = names.filter(n => n.startsWith('--forgo-popup-'));
    for (const mode of modes) {
      if (pops.length) {
        const page = solid(t, 'var(--forgo-bg)', mode), fill = solid(t, 'var(--forgo-popup-bg, var(--forgo-surface-sunken))', mode), edge = solid(t, 'var(--forgo-popup-border, var(--forgo-border))', mode);
        if (ratio(page, fill) < 1.12 && (ratio(page, edge) < 1.2 || t.own['--forgo-popup-border-width'] === '0px') && mode === 'dark') out.push({ say: `Popups blend in with the page in ${mode}`, fix: now => without(now, pops) });
      }
      if (rows.length) {
        const under = solid(t, 'var(--forgo-popup-bg, var(--forgo-surface-sunken))', mode), chosen = solid(t, 'var(--forgo-row-bg-selected, color-mix(in srgb, var(--forgo-accent) 20%, transparent))', mode);
        if (ratio(under, chosen) < 1.08) out.push({ say: `A chosen row looks like the others in ${mode}`, fix: now => without(now, rows) });
      }
    }
    return out;
  }

  return {
    ready, aim, advice,
    show(t, from) { theme = t; start = from; if (tag) refresh(); },
    get on() { return on; },
    start() { on = true; stage.classList.add('tuning'); ready.then(() => { if (!tag) aim(pick.querySelector('option[value="forgo-button"]') ? 'forgo-button' : pick.querySelector('option')?.value); else { panel.hidden = false; shell.toggle?.('right', false); } }); },
    stop() { on = false; stage.classList.remove('tuning'); outline(null); shell.toggle?.('right', true); panel.hidden = true; },
  };
}
