/**
 * check-size — what it costs a page to import one component: its file and everything that imports,
 * each compressed as a server sends it.
 *
 * Ratchet: scripts/size-baseline.json has the size of each component's folder in KB. More than 5% (and
 * 0.5 KB) over it fails, so that a convenience can't make them heavy unseen. If it's worth it, say so in
 * the pull request and run with --update-baseline. A component without a size there fails too.
 *
 * Zero dependencies; run with `node scripts/check-size.mjs [--list] [--update-baseline]`.
 */
import fs from 'node:fs';
import path from 'node:path';
import { gzipSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const COMPONENTS = path.join(ROOT, 'src/components'), BASELINE = path.join(ROOT, 'scripts/size-baseline.json');
const args = process.argv.slice(2), sizes = new Map(), imports = new Map();

function sizeOf(file) {
  if (!sizes.has(file)) sizes.set(file, gzipSync(fs.readFileSync(file), { level: 9 }).length);
  return sizes.get(file);
}
/* what loads with it; import() is for later, when it's needed */
function importsOf(file) {
  if (!imports.has(file)) {
    const text = fs.readFileSync(file, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    imports.set(file, [...text.matchAll(/^\s*(?:import|export)\s+(?:[^'"]*?\sfrom\s+)?['"](\.[^'"]+)['"]/gm)].map(m => path.resolve(path.dirname(file), m[1])));
  }
  return imports.get(file);
}
function weigh(entries) {
  const seen = new Set(), queue = [...entries];
  for (const file of queue) if (!seen.has(file)) { seen.add(file); queue.push(...importsOf(file)); }
  return { files: seen.size, kb: Math.round([...seen].reduce((sum, f) => sum + sizeOf(f), 0) / 102.4) / 10 };
}

const now = {};
for (const dir of fs.readdirSync(COMPONENTS, { withFileTypes: true }).filter(d => d.isDirectory() && !d.name.startsWith('.'))) {
  const files = fs.readdirSync(path.join(COMPONENTS, dir.name)).filter(f => f.endsWith('.js')).map(f => path.join(COMPONENTS, dir.name, f));
  now[dir.name] = weigh(files.filter(f => /customElements\.define\(/.test(fs.readFileSync(f, 'utf8'))));
}
now['(everything)'] = weigh([path.join(ROOT, 'src/index.js')]);

if (args.includes('--list')) for (const [name, { files, kb }] of Object.entries(now).sort((a, b) => a[1].kb - b[1].kb)) console.log(`${String(kb).padStart(7)} KB  ${String(files).padStart(3)} files  ${name}`);
if (args.includes('--update-baseline')) {
  fs.writeFileSync(BASELINE, JSON.stringify(Object.fromEntries(Object.entries(now).map(([name, { kb }]) => [name, kb])), null, 2) + '\n');
  console.log('check-size: baseline updated');
} else {
  const was = fs.existsSync(BASELINE) ? JSON.parse(fs.readFileSync(BASELINE, 'utf8')) : {};
  const wrong = Object.entries(now).filter(([name, { kb }]) => !(name in was) || (kb > was[name] * 1.05 && kb > was[name] + 0.5)).map(([name, { kb }]) => `  ${name}: ${kb} KB, ${name in was ? `was ${was[name]}` : 'new'}`);
  wrong.push(...Object.keys(was).filter(name => !(name in now)).map(name => `  ${name}: gone`));
  if (wrong.length) { console.error(`check-size: FAIL\n${wrong.join('\n')}\n  If that's worth it: node scripts/check-size.mjs --update-baseline`); process.exit(1); }
  console.log(`check-size: OK (${Object.keys(now).length - 1} components, everything is ${now['(everything)'].kb} KB)`);
}
