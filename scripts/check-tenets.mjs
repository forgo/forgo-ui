#!/usr/bin/env node
/**
 * check-tenets — mechanical guardrails for forgo-ui's core rules (see CLAUDE.md).
 *
 *   zero-deps        package.json declares no dependencies of any kind
 *   bare-import      browser code (src/, test/, docs/ *.js) imports only relative paths
 *   shadow           every customElements.define'd class attaches a shadow root
 *                    (createShadow / attachShadow) or renders via panelHost
 *   standalone       a component never imports, now or later with import(), a file outside its own folder
 *                    that defines an element; and nothing in components/ or shared/ imports a starting
 *                    point (src/index.js, src/fields.js…). Components meet through contracts in shared/
 *   form-contract    form controls (extends FormControl / formAssociated) implement
 *                    formDisabledCallback + formResetCallback
 *   html-sink        innerHTML/insertAdjacentHTML/outerHTML with a ${…} not wrapped in esc(…)
 *                    (line-level opt-out: a `tenet-ok: <reason>` comment)
 *   handler-return   `el.onX = e => expr` — an on* handler's return value leaks; `false`
 *                    cancels the event (this silently broke typing in select's search)
 *   aria-toggle      toggleAttribute('aria-…') writes aria-x="" — ARIA states need "true"/"false"
 *   author-data      src/ and theme/ never use data-size / data-variant / data-color (or
 *                    dataset.size…): the presentation switches are plain attributes
 *                    (size, variant, color) and data-* is the page author's namespace
 *   spec             every src/components/<name>/ has test/specs/<name>.spec.js
 *   shared-spec      every src/shared/<name>.js has test/specs/shared-<name>.spec.js
 *   spec-manifest    every test/specs/*.spec.js is imported by test/specs/index.js
 *
 * Ratchet: existing violations live in scripts/tenets-baseline.json as
 * { "<rule>|<file>": count }. A count above baseline fails (new violation);
 * a count below baseline also fails until the baseline is tightened, so fixes
 * are locked in. `--update-baseline` rewrites it from the current tree.
 *
 * Zero dependencies; run with `node scripts/check-tenets.mjs [--update-baseline]`.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const BASELINE = path.join(ROOT, 'scripts', 'tenets-baseline.json');
/* Calls whose output is trusted markup in an HTML sink. */
const SAFE_CALL = /^(esc|renderIcon)\(/;
const rel = p => path.relative(ROOT, p).split(path.sep).join('/');

function walk(dir, ext) {
  if (!fs.existsSync(dir)) return [];
  const out = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.name.startsWith('.')) continue;
    if (e.isDirectory()) out.push(...walk(p, ext));
    else if (e.name.endsWith(ext)) out.push(p);
  }
  return out;
}

const found = {};          // "<rule>|<file>" -> count
const detail = {};         // "<rule>|<file>" -> [messages]
function report(rule, file, msg) {
  const key = `${rule}|${file}`;
  found[key] = (found[key] || 0) + 1;
  (detail[key] ||= []).push(msg);
}

/* ── zero-deps ─────────────────────────────────────────────────────── */
const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
for (const f of ['dependencies', 'devDependencies', 'peerDependencies', 'optionalDependencies', 'bundledDependencies']) {
  for (const name of Object.keys(pkg[f] || {})) report('zero-deps', 'package.json', `${f}: ${name}`);
}

/* ── bare-import ───────────────────────────────────────────────────── */
const browserFiles = ['src', 'test', 'docs'].flatMap(d => walk(path.join(ROOT, d), '.js'));
const IMPORT_RE = /(?:^|[\s;])(?:import|export)\s[^'"`]*?from\s*['"]([^'"]+)['"]|(?:^|[\s;(])import\s*\(?\s*['"]([^'"]+)['"]/gm;
for (const file of browserFiles) {
  const text = fs.readFileSync(file, 'utf8');
  let m;
  while ((m = IMPORT_RE.exec(text))) {
    const spec = m[1] || m[2];
    if (!/^(\.\.?\/|\/|https?:)/.test(spec)) report('bare-import', rel(file), spec);
  }
}

/* ── author-data (also in theme/*.css) ─────────────────────────────── */
const AUTHOR_DATA = /\bdata-(size|variant|color)\b|dataset\??\.(size|variant|color)\b|dataset\[['"](size|variant|color)['"]\]/;
for (const file of walk(path.join(ROOT, 'theme'), '.css')) {
  fs.readFileSync(file, 'utf8').split('\n').forEach((line, i) => {
    if (AUTHOR_DATA.test(line)) report('author-data', rel(file), `L${i + 1}: ${line.trim().slice(0, 70)}`);
  });
}

/* ── shadow / form-contract / html-sink ────────────────────────────── */
const srcFiles = walk(path.join(ROOT, 'src'), '.js');
for (const file of srcFiles) {
  const text = fs.readFileSync(file, 'utf8');
  const f = rel(file);

  for (const m of text.matchAll(/customElements\.define\(\s*['"]([^'"]+)['"]\s*,\s*(\w+)/g)) {
    const [, tag, cls] = m;
    if (!/createShadow\(|attachShadow\(|panelHost\(/.test(text) && !inheritsShadow(text, cls))
      report('shadow', f, `<${tag}> (${cls}) never attaches a shadow root`);
  }

  /* form controls: `extends FormControl` (form-control.js), or a hand-declared formAssociated */
  const formControl = /extends\s+FormControl\b/.test(text) || (/static\s+formAssociated\s*=\s*true/.test(text) && !f.endsWith('components/form-control.js'));
  if (formControl) {
    for (const cb of ['formDisabledCallback', 'formResetCallback'])
      if (!new RegExp(`\\b${cb}\\s*\\(`).test(text)) report('form-contract', f, `missing ${cb}`);
  }

  text.split('\n').forEach((line, i) => {
    if (/toggleAttribute\(\s*['"]aria-/.test(line)) report('aria-toggle', f, `L${i + 1}: ${line.trim().slice(0, 70)}`);
  });

  text.split('\n').forEach((line, i) => {
    if (AUTHOR_DATA.test(line)) report('author-data', f, `L${i + 1}: ${line.trim().slice(0, 70)}`);
  });

  text.split('\n').forEach((line, i) => {
    const m = line.match(/\.on[a-z]+\s*=\s*\(?\w*\)?\s*=>\s*(?![\s{])(.*)/);
    if (m && !/^\w+\.(preventDefault|stopPropagation)\(\)/.test(m[1].trim()))
      report('handler-return', f, `L${i + 1}: ${line.trim().slice(0, 70)}`);
  });

  for (const m of text.matchAll(/(?:innerHTML|outerHTML)\s*\+?=(?!=)|insertAdjacentHTML\(\s*['"][\w-]+['"]\s*,/g)) {
    const lineNo = text.slice(0, m.index).split('\n').length;
    const lineText = text.split('\n')[lineNo - 1];
    if (/tenet-ok:/.test(lineText)) continue;
    for (const part of unsafeParts(statementAfter(text, m.index + m[0].length)))
      report('html-sink', f, `L${lineNo}: ${part}`);
  }
}

/* The expression text from `start` to the first top-level `;` / `)` / newline-terminated statement. */
/* ── standalone ────────────────────────────────────────────────────── */
{
  const src = path.join(ROOT, 'src'), parts = f => path.relative(src, f).split(path.sep);
  const defines = f => fs.existsSync(f) && /customElements\.define\(/.test(blankComments(fs.readFileSync(f, 'utf8')));
  for (const file of [...walk(path.join(src, 'components'), '.js'), ...walk(path.join(src, 'shared'), '.js')]) {
    const text = blankComments(fs.readFileSync(file, 'utf8')), own = parts(file);
    for (const [, now, later] of text.matchAll(/(?:^\s*(?:import|export)\s+(?:[^'"]*?\sfrom\s+)?['"](\.[^'"]+)['"])|(?:\bimport\(\s*['"`](\.[^'"`]+)['"`])/gm)) {
      const to = path.resolve(path.dirname(file), now ?? later), at = parts(to);
      if (at.length === 1) report('standalone', rel(file), `${rel(to)} is a starting point: it imports components, never the other way round`);
      else if (at[0] === 'components' && !(own[0] === 'components' && own[1] === at[1]) && defines(to)) report('standalone', rel(file), `${rel(to)} defines an element of another component: meet it through a contract in src/shared`);
    }
  }
}
function blankComments(text) { return text.replace(/\/\*[\s\S]*?\*\//g, c => c.replace(/[^\n]/g, ' ')); }

function statementAfter(text, start) {
  /* stack of contexts: 'code' | "'" | '"' | '`'; '${' pushes code inside a template */
  const stack = ['code'];
  let depth = 0, i = start;
  for (; i < text.length; i++) {
    const c = text[i], top = stack[stack.length - 1];
    if (top === "'" || top === '"') {
      if (c === '\\') i++; else if (c === top) stack.pop();
      continue;
    }
    if (top === '`') {
      if (c === '\\') i++;
      else if (c === '`') stack.pop();
      else if (c === '$' && text[i + 1] === '{') { stack.push('code'); i++; }
      continue;
    }
    /* code */
    if (c === "'" || c === '"' || c === '`') { stack.push(c); continue; }
    if (c === '}' && stack.length > 1) { stack.pop(); continue; }   // end of ${…}
    if (stack.length > 1) continue;
    if ('([{'.includes(c)) depth++;
    else if (')]}'.includes(c)) { if (depth === 0) break; depth--; }
    else if (c === ';' && depth === 0) break;
  }
  return text.slice(start, i).trim();
}

/* Split on top-level `+`; flag operands that aren't literals / esc() / renderIcon(),
   and every `${…}` inside template literals not starting with esc(. */
function unsafeParts(expr) {
  const bad = [];
  for (const m of expr.matchAll(/\$\{([^}]*)\}/g))
    if (!SAFE_CALL.test(m[1].trim())) bad.push('${' + m[1].trim() + '}');
  const noTpl = expr.replace(/`(?:\\.|[^`\\])*`/g, "''");
  const parts = []; let depth = 0, q = null, cur = '';
  for (let i = 0; i < noTpl.length; i++) {
    const c = noTpl[i];
    if (q) { cur += c; if (c === '\\') { cur += noTpl[++i]; continue; } if (c === q) q = null; continue; }
    if (c === "'" || c === '"') q = c;
    else if ('([{'.includes(c)) depth++;
    else if (')]}'.includes(c)) depth--;
    else if (c === '+' && depth === 0) { parts.push(cur.trim()); cur = ''; continue; }
    cur += c;
  }
  parts.push(cur.trim());
  for (const p of parts) {
    if (!p || /^(['"])(?:\\.|(?!\1).)*\1$/s.test(p) || SAFE_CALL.test(p)) continue;
    if (/^html$/.test(p)) continue;            // bare tag; its ${} were checked above
    if (/^html\s*''$/.test(p)) continue;       // html`…` after template stripping
    bad.push(p.replace(/\s+/g, ' ').slice(0, 60));
  }
  return bad;
}

/* A class extending a local base that itself attaches a shadow root. */
function inheritsShadow(text, cls) {
  const m = text.match(new RegExp(`class\\s+${cls}\\s+extends\\s+(\\w+)`));
  return !!m && /^(ForgoBase|ForgoTabsBase|DateField)$/.test(m[1]);
}

/* ── spec ──────────────────────────────────────────────────────────── */
const compDir = path.join(ROOT, 'src', 'components');
for (const e of fs.readdirSync(compDir, { withFileTypes: true })) {
  if (e.name.startsWith('.')) continue;
  if (!e.isDirectory()) continue;
  const spec = path.join(ROOT, 'test', 'specs', `${e.name}.spec.js`);
  if (!fs.existsSync(spec)) report('spec', `src/components/${e.name}/`, `no test/specs/${e.name}.spec.js`);
}

/* Every shared module has its own pure-function spec (shared-<name>.spec.js). */
for (const f of fs.readdirSync(path.join(ROOT, 'src', 'shared')).filter(f => f.endsWith('.js'))) {
  const spec = path.join(ROOT, 'test', 'specs', `shared-${f.replace(/\.js$/, '')}.spec.js`);
  if (!fs.existsSync(spec)) report('shared-spec', `src/shared/${f}`, `no test/specs/shared-${f.replace(/\.js$/, '')}.spec.js`);
}

/* Every spec file must be imported by the manifest (static hosts can't list dirs). */
const specDir = path.join(ROOT, 'test', 'specs');
if (fs.existsSync(specDir)) {
  const manifest = fs.existsSync(path.join(specDir, 'index.js')) ? fs.readFileSync(path.join(specDir, 'index.js'), 'utf8') : '';
  for (const f of fs.readdirSync(specDir).filter(f => f.endsWith('.spec.js')))
    if (!manifest.includes(`'./${f}'`)) report('spec-manifest', 'test/specs/index.js', `missing import './${f}'`);
}

/* ── ratchet against baseline ──────────────────────────────────────── */
const sorted = Object.fromEntries(Object.keys(found).sort().map(k => [k, found[k]]));

if (process.argv.includes('--update-baseline')) {
  fs.writeFileSync(BASELINE, JSON.stringify(sorted, null, 2) + '\n');
  console.log(`check-tenets: wrote baseline (${Object.keys(sorted).length} known violations)`);
  process.exit(0);
}

const baseline = fs.existsSync(BASELINE) ? JSON.parse(fs.readFileSync(BASELINE, 'utf8')) : {};
const errors = [];
for (const [key, n] of Object.entries(sorted)) {
  const allowed = baseline[key] || 0;
  if (n > allowed) errors.push(`NEW  ${key} (${n} > baseline ${allowed})\n       ${detail[key].join('\n       ')}`);
}
for (const [key, allowed] of Object.entries(baseline)) {
  const n = sorted[key] || 0;
  if (n < allowed) errors.push(`FIXED ${key} (${n} < baseline ${allowed}) — tighten: node scripts/check-tenets.mjs --update-baseline`);
}

if (errors.length) {
  console.error('check-tenets: FAIL');
  errors.forEach(e => console.error('  ' + e));
  process.exit(1);
}
const debt = Object.values(baseline).reduce((a, b) => a + b, 0);
console.log(`check-tenets: OK (${browserFiles.length} browser files; ${debt} baselined violations remaining)`);
