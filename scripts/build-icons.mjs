#!/usr/bin/env node
/**
 * build-icons — Lucide's icons (ISC license) as files of their own, each to be imported by itself.
 *
 *   node scripts/build-icons.mjs <folder>
 *   (the source of a release, unpacked: https://github.com/lucide-icons/lucide/releases; download it yourself:
 *    nothing here goes online, and the library never does)
 *
 * Writes  src/icons/<name>.js    one icon: importing it adds it
 *         src/icons/all.js       every drawing at once, for a page that shows them all
 *         src/icons/names.js     their names, categories, words to search by and former names; no drawings
 *         src/icons/LICENSE-lucide.txt
 * and takes away the icons that are no longer Lucide's. src/icons/auto.js and find.js are written by hand.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { icons as builtIn } from '../src/components/icon/registry.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), OUT = path.join(ROOT, 'src/icons');
const source = process.argv[2];
if (!source) { console.error('build-icons: which folder? See the top of this script.'); process.exit(2); }
const read = file => fs.readFileSync(path.join(source, file), 'utf8'), json = file => JSON.parse(read(file));
const fail = why => { throw new Error(`build-icons: ${why}`); };

/* These are put into pages as markup, so only what a drawing is made of gets in. */
const SHAPE = /^<(path|rect|circle|line|ellipse|polyline|polygon)((?: [a-z][a-z\d]*="[\w .,+-]*")+) ?\/>$/, ATTRS = new Set(['d', 'x', 'y', 'width', 'height', 'rx', 'ry', 'cx', 'cy', 'r', 'x1', 'x2', 'y1', 'y2', 'fill', 'points']);
function drawing(name) {
  const inner = /<svg[^>]*>([\s\S]*)<\/svg>\s*$/.exec(read(`icons/${name}.svg`))?.[1] ?? fail(`${name} isn't an <svg>`);
  return inner.trim().split(/\s*\n\s*/).map(line => {
    const [, tag, attrs] = SHAPE.exec(line) ?? fail(`${name} has more than shapes: ${line}`);
    for (const [, attr] of attrs.matchAll(/ ([a-z\d]+)=/g)) if (!ATTRS.has(attr)) fail(`${name}: ${attr}?`);
    return `<${tag}${attrs}/>`;
  }).join('');
}
const plain = (s, what) => (/^[^\t\n,]+$/.test(s) ? s : fail(`${what}: ${JSON.stringify(s)}`));

const about = Object.fromEntries(fs.readdirSync(path.join(source, 'icons')).filter(f => f.endsWith('.json')).map(f => [f.slice(0, -5), json(`icons/${f}`)]));
const titles = Object.fromEntries(fs.readdirSync(path.join(source, 'categories')).map(f => [f.slice(0, -5), json(`categories/${f}`).title]));
/* "$extends:bell" is whatever bell is in */
const categories = (name, seen = new Set()) => {
  if (seen.has(name)) return [];
  seen.add(name);
  const own = about[name] ?? fail(`no ${name} to take categories from`);
  return [...new Set(own.categories.flatMap(c => (c.startsWith('$extends:') ? categories(c.slice(9), seen) : [titles[c] ? c : fail(`category ${c}?`)])))].sort();
};

/* words come from others the same way, and "$group:letter" has those of a group */
const words = (tags, seen = new Set()) => [...new Set(tags.flatMap(t => {
  const [, kind, from] = /^\$(group|extends):(.+)$/.exec(t) ?? [];
  if (!kind) return [plain(t.replaceAll(',', ' ').trim(), 'a word')];
  if (seen.has(t)) return [];
  seen.add(t);
  return words(kind === 'group' ? json(`groups/${from}.json`).tags : (about[from] ?? fail(`no ${from} to take words from`)).tags, seen);
}))];

const names = Object.keys(about).filter(n => !about[n].deprecated).sort();
for (const n of names) if (!/^[a-z\d]+(-[a-z\d]+)*$/.test(n) || ['all', 'auto', 'find', 'names'].includes(n)) fail(`can't name a file ${n}`);
const former = n => (about[n].aliases ?? []).map(a => a.name);
const row = (name, from, old) => [name, categories(from).join(' '), words(about[from].tags).join(','), old.join(' ')].join('\t');

/* Some that are built in have the names Lucide gave them once, one a name of ours. */
const OURS = { 'dots-vertical': 'ellipsis-vertical' };
const rows = [
  ...names.map(n => row(n, n, former(n).filter(a => !builtIn[a]))),
  ...Object.keys(builtIn).filter(n => !names.includes(n)).map(n => row(n, OURS[n] ?? names.find(x => former(x).includes(n)) ?? fail(`what is ${n} at Lucide?`), [])),
].sort();

const version = json('package.json').version, from = `Lucide${/^\d+\.[1-9]/.test(version) ? ` ${version}` : ''} (https://lucide.dev), ISC license: LICENSE-lucide.txt`;
fs.mkdirSync(OUT, { recursive: true });
for (const f of fs.readdirSync(OUT)) if (/^\/\* Lucide/.test(fs.readFileSync(path.join(OUT, f), 'utf8'))) fs.rmSync(path.join(OUT, f));
const write = (file, text) => { fs.writeFileSync(path.join(OUT, file), text); return Buffer.byteLength(text); };

let small = 0;
for (const n of names) small += write(`${n}.js`, builtIn[n]
  ? `/* Lucide has a "${n}" and so do we, built in: there's nothing to add. */\nimport { icons } from '../components/icon/registry.js';\nexport default icons['${n}']();\n`
  : `/* Lucide, ISC license: LICENSE-lucide.txt */\nimport { addIcons } from '../components/icon/draw.js';\nconst drawing = '${drawing(n)}';\naddIcons({ '${n}': drawing });\nexport default drawing;\n`);
const all = write('all.js', `/**
 * all.js — every icon at once, for a page that shows them all: a picker, say. Anywhere else import the ones you use, or auto.js.
 * Written by scripts/build-icons.mjs from ${from}
 */
import { addIcons } from '../components/icon/draw.js';
import { icons } from '../components/icon/registry.js';
const ALL = {
${names.filter(n => !builtIn[n]).map(n => `'${n}':'${drawing(n)}',`).join('\n')}
};
/* one that's there already may be your own */
addIcons(Object.fromEntries(Object.entries(ALL).filter(([name]) => !Object.hasOwn(icons, name))));
`);
const list = write('names.js', `/**
 * names.js — the icons' names, categories and words to search by. find.js reads it for you.
 * Written by scripts/build-icons.mjs from ${from}
 */
export const CATEGORIES = ${JSON.stringify(titles, null, 2)};
/* those that need no import */
export const BUILT_IN = ${JSON.stringify(Object.keys(builtIn).sort())};
/* name, categories, words and former names, with tabs between */
export const ROWS = \`${rows.join('\n').replace(/[`\\$]/g, '\\$&')}\`;
`);
fs.copyFileSync(path.join(source, 'LICENSE'), path.join(OUT, 'LICENSE-lucide.txt'));
const kb = bytes => `${Math.round(bytes / 1024)} KB`;
console.log(`build-icons: ${names.length} icons, ${kb(small)}; all.js ${kb(all)}; names.js ${kb(list)}`);
