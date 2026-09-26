#!/usr/bin/env node
/**
 * lint-tokens — the CSS custom-property contract for forgo-ui.
 *
 * Scans every component module for the `--forgo-*` custom properties it
 * consumes, classifies them into tiers, and:
 *   - emits theme/tokens.json (machine-readable surface, per component)
 *   - enforces the naming convention --forgo-<component>-<role>[-state]
 *   - in --check mode, fails if tokens.json is stale or a name is malformed
 *
 * Zero dependencies; run with `node scripts/lint-tokens.mjs [--check]`.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = path.join(ROOT, 'src');

/* tier-1 primitives + tier-2 aliases: the first segment after --forgo- that is
   NOT a component name. Everything else is a tier-3 component variable. */
const RESERVED = new Set([
  'color', 'space', 'text', 'font', 'control', 'radius', 'shadow', 'transition',
  'focus', 'z', 'bg', 'surface', 'border', 'accent', 'danger', 'success', 'warn', 'ring', 'disabled',
]);

/* Recommended role vocabulary (warn-only; not enforced hard). */
const ROLES = new Set(['bg', 'fg', 'border', 'radius', 'text', 'gap', 'pad', 'h',
  'min', 'max', 'width', 'size', 'shadow', 'focus', 'transition', 'placeholder', 'weight', 'font']);

function walk(dir) {
  const out = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...walk(p));
    else if (e.name.endsWith('.js')) out.push(p);
  }
  return out;
}

/* Names actually consumed via var(--forgo-…) — precise, ignores comments. */
function extractVars(text) {
  const re = /var\(\s*(--forgo-[a-z0-9]+(?:-[a-z0-9]+)*)/g;
  const out = new Set();
  let m;
  while ((m = re.exec(text))) out.add(m[1]);
  return out;
}

const files = walk(SRC);
const manifest = {};   // component -> sorted [vars]
const allComponentVars = new Set();
const problems = [];

for (const file of files) {
  const text = fs.readFileSync(file, 'utf8');
  const vars = [...extractVars(text)].filter(v => {
    const seg = v.slice('--forgo-'.length).split('-')[0];
    return !RESERVED.has(seg);
  });
  if (!vars.length) continue;
  const name = path.basename(file, '.js');
  const key = name === 'combo-helpers' ? 'combo' : name;
  const set = new Set(manifest[key] || []);
  vars.forEach(v => { set.add(v); allComponentVars.add(v); });
  manifest[key] = [...set].sort();
}

/* Naming check: --forgo-<component>-<role...> (at least 3 segments). */
for (const v of allComponentVars) {
  const segs = v.slice('--forgo-'.length).split('-');
  if (segs.length < 2) problems.push(`malformed (needs --forgo-<component>-<role>): ${v}`);
}

const ordered = Object.fromEntries(Object.keys(manifest).sort().map(k => [k, manifest[k]]));
const json = JSON.stringify(ordered, null, 2) + '\n';
const outPath = path.join(ROOT, 'theme', 'tokens.json');
const check = process.argv.includes('--check');

if (check) {
  const current = fs.existsSync(outPath) ? fs.readFileSync(outPath, 'utf8') : '';
  if (current !== json) problems.push('theme/tokens.json is stale — run `node scripts/lint-tokens.mjs`');
}

if (problems.length) {
  console.error('lint-tokens: FAIL');
  problems.forEach(p => console.error('  - ' + p));
  process.exit(1);
}

if (!check) {
  fs.writeFileSync(outPath, json);
  console.log(`lint-tokens: wrote theme/tokens.json (${Object.keys(ordered).length} components, ${allComponentVars.size} variables)`);
} else {
  console.log(`lint-tokens: OK (${Object.keys(ordered).length} components, ${allComponentVars.size} variables)`);
}
