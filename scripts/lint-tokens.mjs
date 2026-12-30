#!/usr/bin/env node
/**
 * lint-tokens — the CSS custom-property contract for forgo-ui.
 *
 * Scans every module in src/ for the `--forgo-*` custom properties it
 * consumes, and:
 *   - emits theme/tokens.json (the tier-3 surface, per component)
 *   - enforces the three-tier contract (CLAUDE.md tenet 5):
 *       undefined-token  a theme name (reserved prefix) that theme/tokens.css
 *                        doesn't define — it would silently fall back forever
 *       fallback-drift   a literal fallback that differs from the token's value
 *                        in the default (dark) theme — standalone and themed
 *                        rendering must match
 *       derived          hover, press, tint, ring… come from shared/look.js, never
 *                        spelled out in a component or set in tokens.css
 *       prefix           a tier-3 name is --forgo-<tag>-<role> for a tag the file
 *                        defines (or its family, see FAMILY)
 *       bare-color       color literals only as var() fallbacks; mark deliberate
 *                        ones (gradients, masks) with a `lint-ok: …` comment
 *   - PUBLISHED names are a component's runtime geometry contract (set by it,
 *     read by others — e.g. forgo-drawer confining itself to a forgo-layout
 *     region): any component may read them; they aren't theming surface
 *   - in --check mode, also fails if tokens.json is stale
 *
 * Zero dependencies; `node scripts/lint-tokens.mjs [--check] [--report]`.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = path.join(ROOT, 'src');
const TOKENS_CSS = path.join(ROOT, 'theme', 'tokens.css');

/* first segment after --forgo- of theme names */
export const RESERVED = new Set([
  'space', 'font', 'weight', 'control', 'glyph', 'radius', 'density', 'shadow', 'soft', 'transition',
  'z', 'bg', 'surface', 'border', 'fg', 'neutral', 'accent', 'danger', 'success', 'warn', 'intent', 'focus', 'disabled',
  'hover', 'active', 'overlay', 'tracking', 'field', 'panel', 'row', 'mark', 'track', 'type', 'syntax', 'tip', 'match', 'popup', 'pill',
  /* retired in v0.4: reserved so an old name is reported, not taken for a component's */
  'color', 'text', 'confidential', 'focus',
]);

/* worked out by shared/look.js, or set exactly by a theme — never defined in
   tokens.css (a value there would freeze it for the whole page), and only
   look.js may spell them out, so there is one formula for each */
export const DERIVED = [
  /^--forgo-(neutral|accent|success|warn|danger|intent)-(hover|active|soft|border|fg|text)$/,
  /^--forgo-(intent|focus-(color|width|offset)|hover-bg|border-hover|overlay-bg)$/,
  /^--forgo-shadow-(sm|md|lg)$/,
  /^--forgo-tip-(bg|fg)$/,
  /^--forgo-popup-(gap|width|shadow|joined-(radius|distance))$/,
  /^--forgo-match-(bg|fg|radius|shadow|decoration|weight)$/,
  /^--forgo-(field|panel|popup|row|mark|track|pill)-[a-z-]+$/,      // the kinds: shared/kinds.js
  /^--forgo-type-(display|title|heading|subheading|lede|body|small|label)-(size|weight|leading|tracking|case)$/,      // shared/type.js
  /^--forgo-(radius-box|font-heading|tracking)$/,      // shared/shape.js (tracking: base.js)
  /^--forgo-syntax-(keyword|fn|type|tag|attr|property|string|number|entity|comment|punct)$/,
];
const isDerived = name => DERIVED.some(re => re.test(name));

/* files without their own customElements.define, or that style a family:
   file (relative to src/) → allowed tier-3 prefixes */
const FAMILY = {
  'components/select/combo-helpers.js': ['listbox'],
  'components/toast/toast.js': ['toast'],
  'components/select/listbox.js': ['listbox'],
  'components/color-picker/color-panel.js': ['color-picker'],
  'components/color-picker/color-swatch.js': ['color-swatch', 'color-picker'],
  'components/date-picker/date-field.js': ['date-picker'],
  'components/date-picker/date-styles.js': ['date-picker'],
  'components/tabs/tabs-base.js': ['tabs', 'tab', 'menu'],      // its overflow menu
  'components/tabs/tabs-line.js': ['tabs', 'tab'],
  'components/tabs/tabs-box.js': ['tabs', 'tab'],
  'components/tabs/tabs-folder.js': ['tabs', 'tab'],
  'components/tabs/tab.js': ['tab'],
  'components/nav/links.js': ['nav'],
  'components/calendar/calendar.js': ['calendar', 'date-picker'],
  'components/nav/nav-group.js': ['nav', 'nav-group'],
  'components/avatar/avatar-group.js': ['avatar', 'avatar-group'],
  'components/breadcrumbs/breadcrumbs.js': ['breadcrumbs', 'menu'],
  'shared/spinner.js': ['spinner'],
  'components/menu/menu.js': ['menu'],
  'components/menu/context-menu.js': ['menu'],
  'shared/menu-panel.js': ['menu'],
  'components/modal/modal.js': ['modal', 'confirm', 'prompt'],
  'components/progress/progress.js': ['progress', 'meter'],
  'shared/tip.js': ['tooltip'],
  'components/table/sheet.js': ['table'],
  'components/table/cells.js': ['table'],
  'shared/calendar-panel.js': ['date-picker'],
  'shared/cut-text.js': ['tooltip'],
  'components/base.js': [],
};

/* runtime contracts: variables a component publishes for others to read */
export const PUBLISHED = [
  /^--forgo-layout-(header|footer)-size$/,
  /^--forgo-layout-(left|right)-(size|current)$/,
  /^--forgo-layout-(body|main)-(top|right|bottom|left)$/,
];
const isPublished = name => PUBLISHED.some(re => re.test(name));

/* ── parsing ─────────────────────────────────────────────────────────── */

function walk(dir) {
  const out = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...walk(p));
    else if (e.name.endsWith('.js')) out.push(p);
  }
  return out;
}

/** Every var(--forgo-name[, fallback]) with its (raw) fallback, nested ones included. */
export function parseVars(text) {
  const out = [];
  const re = /var\(\s*(--forgo-[a-z0-9]+(?:-[a-z0-9]+)*)\s*(,)?/g;
  let m;
  while ((m = re.exec(text))) {
    if (text.startsWith('-${', m.index + m[0].length)) continue;   // a name built at run time (shared/look.js)
    let fallback = null;
    if (m[2]) {
      let depth = 1, i = re.lastIndex;
      const start = i;
      for (; i < text.length && depth; i++) {
        if (text[i] === '(') depth++;
        else if (text[i] === ')') depth--;
      }
      fallback = text.slice(start, i - 1).trim();
    }
    out.push({ name: m[1], fallback, index: m.index });
  }
  return out;
}

/** tokens.css → Map name → value, resolved in the default (dark) theme. */
export function readTokens(css) {
  const raw = new Map();
  const noComments = css.replace(/\/\*[\s\S]*?\*\//g, '');
  for (const block of noComments.matchAll(/([^{}]+)\{([^}]*)\}/g)) {
    const selector = block[1].trim();
    if (/data-theme="light"/.test(selector)) continue;        // default theme only
    for (const d of block[2].matchAll(/(--forgo-[a-z0-9-]+)\s*:\s*([^;]+);/g)) raw.set(d[1], d[2].trim());
  }
  const resolved = new Map();
  const resolve = (name, seen = new Set()) => {
    if (resolved.has(name)) return resolved.get(name);
    if (!raw.has(name) || seen.has(name)) return null;
    seen.add(name);
    let v = raw.get(name);
    /* density and text scale are 1 unless a theme sets them */
    v = v.replace(/(?:calc|round)\(([\d.]+px) \* var\(--forgo-density, 1\)(?:, \dpx)?\)/g, '$1')
      .replace(/max\(12px, round\((max\([\d.]+rem, \d+px\)) \* var\(--forgo-text-scale, 1\), 1px\)\)/g, '$1');
    const inner = /^var\(\s*(--forgo-[a-z0-9-]+)\s*(?:,\s*([\s\S]*))?\)$/.exec(v);
    if (inner) v = resolve(inner[1], seen) ?? (inner[2] || '').trim();
    resolved.set(name, v);
    return v;
  };
  for (const name of raw.keys()) resolve(name);
  return resolved;
}

const expandHex = h => (h.length === 4 || h.length === 5 ? '#' + [...h.slice(1)].map(c => c + c).join('') : h);
export const normalize = v => String(v).toLowerCase()
  .replace(/#[0-9a-f]{3,8}\b/g, expandHex)
  .replace(/(^|[^\d])0\.(\d)/g, '$1.$2')
  .replace(/\s*,\s*/g, ',').replace(/\s*\/\s*/g, '/').replace(/\s+/g, ' ').trim();

const COLOR_LITERAL = /#[0-9a-fA-F]{3,8}\b|\b(?:rgba?|hsla?)\(/;

/** CSS inside css`…` template literals (and plain template strings passed to sheets). */
function cssBlocks(text) {
  const out = [];
  for (const m of text.matchAll(/(?:css|sheet\()\s*`([\s\S]*?)`/g)) out.push({ css: m[1], offset: m.index + m[0].indexOf('`') + 1 });
  return out;
}

/** Strip var(...) spans (balanced) so what's left is outside any fallback. */
function stripVars(css) {
  let out = '', i = 0;
  while (i < css.length) {
    const j = css.indexOf('var(', i);
    if (j < 0) { out += css.slice(i); break; }
    out += css.slice(i, j);
    let depth = 0, k = j + 3;
    for (; k < css.length; k++) {
      if (css[k] === '(') depth++;
      else if (css[k] === ')' && --depth === 0) break;
    }
    out += ' '.repeat(k + 1 - j);
    i = k + 1;
  }
  return out;
}

/* ── run ─────────────────────────────────────────────────────────────── */

export function lint() {
  const tokens = readTokens(fs.readFileSync(TOKENS_CSS, 'utf8'));
  const files = walk(SRC);
  /* every component tag: --forgo-<tag>-… is tier-3 even when the tag starts
     like a reserved prefix (color-picker vs color) */
  const allTags = new Set(Object.values(FAMILY).flat());
  for (const f of files) for (const m of fs.readFileSync(f, 'utf8').matchAll(/customElements\.define\(\s*['"]forgo-([a-z0-9-]+)['"]/g)) allTags.add(m[1]);
  const isTier3 = name => [...allTags].some(t => name.startsWith(`--forgo-${t}-`));
  const manifest = {};
  const allTier3 = new Set();
  const problems = [];
  for (const name of tokens.keys()) if (isDerived(name)) problems.push({ rule: 'derived', file: 'theme/tokens.css', line: 0, msg: `${name} is derived — setting it here would freeze it for the whole page` });
  const lineOf = (text, idx) => text.slice(0, idx).split('\n').length;

  for (const file of files) {
    const rel = path.relative(SRC, file).split(path.sep).join('/');
    const text = fs.readFileSync(file, 'utf8');
    const lines = text.split('\n');
    const ok = idx => /lint-ok:/.test(lines[lineOf(text, idx) - 1] || '');
    const report = (rule, idx, msg) => { if (!ok(idx)) problems.push({ rule, file: `src/${rel}`, line: lineOf(text, idx), msg }); };
    const inComponents = rel.startsWith('components/') || rel === 'shared/menu-panel.js';
    const tags = [...text.matchAll(/customElements\.define\(\s*['"]forgo-([a-z0-9-]+)['"]/g)].map(m => m[1]);
    const prefixes = FAMILY[rel] ?? tags;

    const tier3 = new Set();
    /* comments blanked (same length, so offsets → line numbers stay right) */
    const code = text.replace(/\/\*[\s\S]*?\*\//g, c => c.replace(/[^\n]/g, ' '));
    for (const v of parseVars(code)) {
      const seg = v.name.slice('--forgo-'.length).split('-')[0];
      if (isPublished(v.name)) continue;
      if (RESERVED.has(seg) && !isTier3(v.name)) {
        if (isDerived(v.name)) {
          if (rel !== 'shared/look.js' && rel !== 'shared/shape.js' && rel !== 'shared/kinds.js' && rel !== 'shared/type.js' && !(rel === 'components/base.js' && v.name === '--forgo-tracking') && !(rel === 'shared/match.js' && v.name.startsWith('--forgo-match-')) && !/^--forgo-popup-(gap|width|joined)/.test(v.name)) report('derived', v.index, `${v.name} is worked out in shared/look.js, shape.js, kinds.js or type.js — use its helper`);
          continue;
        }
        if (!tokens.has(v.name)) { report('undefined-token', v.index, `${v.name} is not defined in theme/tokens.css`); continue; }
        if (v.fallback && !v.fallback.startsWith('var(') && normalize(v.fallback) !== normalize(tokens.get(v.name)))
          report('fallback-drift', v.index, `${v.name} falls back to "${v.fallback}" but is "${tokens.get(v.name)}"`);
      } else {
        tier3.add(v.name);
        allTier3.add(v.name);
        if (inComponents && !prefixes.some(p => v.name.startsWith(`--forgo-${p}-`)))
          report('prefix', v.index, `${v.name} should start with ${prefixes.map(p => `--forgo-${p}-`).join(' or ') || '(no tier-3 here)'}`);
      }
    }
    if (inComponents) {
      for (const { css, offset } of cssBlocks(text)) {
        const bare = stripVars(css.replace(/\/\*[\s\S]*?\*\//g, s => ' '.repeat(s.length)));
        for (const m of bare.matchAll(new RegExp(COLOR_LITERAL, 'g'))) report('bare-color', offset + m.index, `color literal "${m[0]}" outside a var() fallback`);
      }
    }
    if (tier3.size) {
      const key = rel.startsWith('shared/') ? path.basename(file, '.js') : (tags[0] || path.basename(file, '.js'));
      manifest[key] = [...new Set([...(manifest[key] || []), ...tier3])].sort();
    }
  }
  return { manifest, allTier3, problems };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const { manifest, allTier3, problems } = lint();
  const ordered = Object.fromEntries(Object.keys(manifest).sort().map(k => [k, manifest[k]]));
  const json = JSON.stringify(ordered, null, 2) + '\n';
  const outPath = path.join(ROOT, 'theme', 'tokens.json');
  const check = process.argv.includes('--check');

  if (check) {
    const current = fs.existsSync(outPath) ? fs.readFileSync(outPath, 'utf8') : '';
    if (current !== json) problems.push({ rule: 'stale', file: 'theme/tokens.json', line: 0, msg: 'stale — run `npm run tokens`' });
  }
  if (process.argv.includes('--report')) {
    const by = {};
    for (const p of problems) (by[p.rule] ||= []).push(p);
    for (const [rule, list] of Object.entries(by)) console.log(`${rule}: ${list.length}`);
  }
  if (problems.length) {
    console.error(`lint-tokens: FAIL (${problems.length})`);
    for (const p of problems.slice(0, process.argv.includes('--all') ? Infinity : 60)) console.error(`  ${p.rule}  ${p.file}:${p.line}  ${p.msg}`);
    if (!check) fs.writeFileSync(outPath, json);
    process.exit(1);
  }
  if (!check) fs.writeFileSync(outPath, json);
  console.log(`lint-tokens: ${check ? 'OK' : 'wrote theme/tokens.json'} (${Object.keys(ordered).length} components, ${allTier3.size} variables)`);
}
