#!/usr/bin/env node
/**
 * get-fonts — fetches the open-license fonts our looks use into theme/fonts/, once. They're committed:
 * nobody who uses the library downloads anything from anywhere but their own site.
 *
 *   node scripts/get-fonts.mjs            those not here yet
 *   node scripts/get-fonts.mjs figtree    just these (again)
 *
 * From Fontsource's packages on jsDelivr, which repackage Google Fonts: variable fonts, Latin and extended
 * Latin apart (a page fetches the second only when it has such letters), each with its license.
 * Writes theme/fonts/<name>/ (woff2 files, LICENSE.txt), and which version each is to theme/fonts/versions.json.
 * What the looks need to know about each font is docs/fonts.js. No dependencies; Node 18+.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'theme', 'fonts');
/* name → what it's for; `italic`: fetched too, where text is set in it */
const FONTS = {
  figtree: {}, nunito: {}, 'source-sans-3': {}, 'bricolage-grotesque': {}, literata: { italic: true }, fraunces: {}, bitter: {}, 'jetbrains-mono': {},
};
const SUBSETS = ['latin', 'latin-ext'];

const get = async url => {
  const answer = await fetch(url);
  if (!answer.ok) throw new Error(`${answer.status} for ${url}`);
  return answer;
};

const asked = process.argv.slice(2), list = asked.length ? asked : Object.keys(FONTS).filter(name => !fs.existsSync(path.join(DIR, name, 'LICENSE.txt')));
const index = path.join(DIR, 'versions.json'), known = fs.existsSync(index) ? JSON.parse(fs.readFileSync(index, 'utf8')) : {};
let total = 0;

for (const name of list) {
  if (!FONTS[name]) { console.error(`not on the list: ${name}`); process.exitCode = 1; continue; }
  try {
    const { version } = await (await get(`https://cdn.jsdelivr.net/npm/@fontsource-variable/${name}@5/package.json`)).json();
    const base = `https://cdn.jsdelivr.net/npm/@fontsource-variable/${name}@${version}`, to = path.join(DIR, name);
    fs.mkdirSync(to, { recursive: true });
    const faces = [];
    for (const style of FONTS[name].italic ? ['normal', 'italic'] : ['normal']) for (const subset of SUBSETS) {
      const file = `${name}-${subset}-wght-${style}.woff2`;
      const bytes = Buffer.from(await (await get(`${base}/files/${file}`)).arrayBuffer());
      fs.writeFileSync(path.join(to, file), bytes);
      total += bytes.length;
      faces.push({ style, subset, bytes: bytes.length });
    }
    fs.writeFileSync(path.join(to, 'LICENSE.txt'), await (await get(`${base}/LICENSE`)).text());
    known[name] = version;
    console.log(`${name.padEnd(22)} ${version.padEnd(8)} ${faces.map(f => `${f.subset}${f.style === 'italic' ? ' italic' : ''} ${Math.round(f.bytes / 1024)} KB`).join(', ')}`);
  } catch (e) { console.error(`${name}: ${e.message}`); process.exitCode = 1; }
}
fs.mkdirSync(DIR, { recursive: true });
fs.writeFileSync(index, `${JSON.stringify(Object.fromEntries(Object.entries(known).sort()), null, 2)}\n`);
console.log(list.length ? `get-fonts: ${Math.round(total / 1024)} KB in theme/fonts` : 'get-fonts: everything is here');
