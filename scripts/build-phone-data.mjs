#!/usr/bin/env node
/**
 * build-phone-data — the world's numbering plans, from Google's libphonenumber metadata (Apache-2.0), as small tables.
 *
 *   node scripts/build-phone-data.mjs <PhoneNumberMetadata.xml>
 *   (https://github.com/google/libphonenumber/blob/master/resources/PhoneNumberMetadata.xml; download it yourself:
 *    nothing here goes online, and the library never does)
 *
 * Writes  src/shared/phone-plans.js       what every phone field needs: codes, lengths, groups, prefixes
 *         src/shared/phone-rules.js       which ranges are really in use, and for what: only for those who import it
 *         test/fixtures/phone-examples.js   Google's own example numbers, for the tests
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const source = process.argv[2];
if (!source) { console.error('build-phone-data: which file? See the top of this script.'); process.exit(2); }
const xml = fs.readFileSync(source, 'utf8').replace(/<!--[\s\S]*?-->/g, '');

const text = s => s.replace(/\s+/g, '').replace(/&amp;/g, '&');                                  // patterns are laid out over lines
const attrs = s => Object.fromEntries([...s.matchAll(/([\w:]+)="([^"]*)"/g)].map(([, k, v]) => [k, v]));
const all = (s, tag) => [...s.matchAll(new RegExp(`<${tag}(\\s[^>]*)?>([\\s\\S]*?)</${tag}>`, 'g'))].map(([, a, body]) => ({ ...attrs(a ?? ''), body }));
const one = (s, tag) => all(s, tag)[0]?.body;

/* the letters say what a range is for (KINDS in shared/phone.js) */
const TYPES = { fixedLine: 'f', mobile: 'm', tollFree: 't', premiumRate: 'p', sharedCost: 's', personalNumber: 'n', voip: 'v', pager: 'g', uan: 'u', voicemail: 'x' };
/* "[4-7],9" → [4, 5, 6, 7, 9] */
const lengths = s => (s && s !== '-1' ? s.split(',').flatMap(p => { const r = /^\[(\d+)-(\d+)\]$/.exec(p); return r ? Array.from({ length: r[2] - r[1] + 1 }, (_, i) => +r[1] + i) : [+p]; }) : []);
/* only the pieces a pattern of digits is made of get into the library */
const safe = p => { if (p && !/^[\d\\d[\](){}|?:,\-^$!=*+.x]*$/.test(p)) throw new Error(`not a pattern of digits: ${p}`); return p ?? ''; };

/* codes where some place can't be told by how its numbers begin: there the ranges have to say */
const unsaid = new Set(all(xml, 'territory').filter(t => t.mainCountryForCode !== 'true' && !t.leadingDigits).map(t => t.countryCode));
const shared = new Set(all(xml, 'territory').filter(t => t.mainCountryForCode === 'true').map(t => t.countryCode));
const plans = {}, formats = {}, rules = {}, examples = [];
for (const t of all(xml, 'territory')) {
  const { id, countryCode: code } = t, key = id === '001' ? `+${code}` : id, np = t.nationalPrefix ?? '';
  const types = Object.entries(TYPES).flatMap(([tag, letter]) => { const b = one(t.body, tag), a = b && attrs(/<possibleLengths([^>]*)\/>/.exec(b)?.[1] ?? ''), pattern = b && one(b, 'nationalNumberPattern'); return pattern && a.national !== '-1' ? [{ letter, pattern: safe(text(pattern)), lengths: lengths(a.national), local: lengths(a.localOnly), example: one(b, 'exampleNumber')?.trim() }] : []; });
  const long = [...new Set(types.flatMap(x => x.lengths))].sort((a, b) => a - b), main = t.mainCountryForCode === 'true';
  const rule = r => (r ?? '').replace('$NP', np).replace('$FG', '$1');
  /* and a place whose numbers don't all begin as it says (Åland's mobiles are Finland's) */
  const lead = t.leadingDigits && new RegExp(`^(?:${text(t.leadingDigits)})`), half = lead && types.some(x => x.letter === 'm' && x.example && !lead.test(x.example));
  const own = half || (shared.has(code) && unsaid.has(code) && !t.leadingDigits) ? types.filter(x => 'fm'.includes(x.letter)).map(x => x.pattern) : [];
  plans[key] = [
    +code, main ? 1 : 0, long, safe(text(one(one(t.body, 'generalDesc'), 'nationalNumberPattern'))), np,
    safe(t.nationalPrefixForParsing ? text(t.nationalPrefixForParsing) : np), t.nationalPrefixTransformRule ?? '', safe(text(t.internationalPrefix ?? '')),
    safe(text(t.leadingDigits ?? '')), [...new Set(own)].join('|'),
    (types.find(x => x.letter === 'm' && x.example) ?? types.find(x => x.example))?.example ?? '',
  ];
  rules[key] = Object.fromEntries(types.map(x => [x.letter, x.pattern]));
  for (const x of types) if (x.example) examples.push([key, +code, x.letter, x.example]);
  const f = all(one(t.body, 'availableFormats') ?? '', 'numberFormat').map(n => {
    const lead = all(n.body, 'leadingDigits').map(l => text(l.body)).at(-1), intl = one(n.body, 'intlFormat');
    const row = [safe(n.pattern), one(n.body, 'format').trim(), safe(lead), rule(n.nationalPrefixFormattingRule ?? t.nationalPrefixFormattingRule)];
    if (intl) row.push(intl.trim());
    return row;
  });
  if (f.length) formats[code] ??= f;
}
/* a code several places share: the first is the one it's named after */
const list = Object.entries(plans).sort(([a, x], [b, y]) => x[0] - y[0] || y[1] - x[1] || (a < b ? -1 : 1));

const about = what => `/**\n * ${what}\n * Written by scripts/build-phone-data.mjs from Google's libphonenumber metadata (Apache License 2.0,\n * https://github.com/google/libphonenumber; its license: LICENSE-libphonenumber.txt): change the script, not this file.\n`;
const js = v => JSON.stringify(v);
const write = (file, body) => { fs.writeFileSync(path.join(ROOT, file), body); console.log(`build-phone-data: ${file}, ${(Buffer.byteLength(body) / 1024).toFixed(1)} KB`); };

write('src/shared/phone-plans.js', `${about('phone-plans.js — the numbering plan of every place that has one. Data for shared/phone.js, which says how to read it.')} *
 * PLANS    place → [calling code, is it the code's main place, lengths, pattern, prefix at home, what to take off when reading,
 *          and put in its place, prefix to call abroad, how its numbers begin (for a shared code), its own ranges (the same), an example]
 * GROUPS   calling code → [[digits, groups, how they begin, with the prefix at home, groups from abroad if different]]
 */
export const PLANS = {
${list.map(([k, v]) => `  ${/^\w+$/.test(k) ? k : js(k)}: ${js(v)},`).join('\n')}
};
export const GROUPS = {
${Object.entries(formats).map(([k, v]) => `  ${k}: ${js(v)},`).join('\n')}
};
`);
write('src/shared/phone-rules.js', `${about('phone-rules.js — which numbers are really in use, and for what. Import it, and shared/phone.js checks as strictly as it can.')} */
import { useRules } from './phone.js';

/* f fixed, m mobile, t free to call, p premium, s shared cost, n personal, v internet, g pager, u company-wide, x voicemail */
export const RULES = {
${list.map(([k]) => `  ${/^\w+$/.test(k) ? k : js(k)}: ${js(rules[k])},`).join('\n')}
};
useRules(RULES);
`);
write('test/fixtures/phone-examples.js', `${about('phone-examples.js — example numbers: [place, calling code, what for, digits].')} */
export const EXAMPLES = ${js(examples).replaceAll('],[', '],\n  [').replace('[[', '[\n  [').replace(/\]\]$/, '],\n]')};
`);
console.log(`build-phone-data: ${list.length} places, ${examples.length} examples`);
