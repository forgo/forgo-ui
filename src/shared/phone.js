/**
 * Phone numbers: read what people write, say what's wrong with it, and write it the way it's written there. Pure.
 *
 *   readPhone('020 7946 0958', { country: 'GB' })   → Phone
 *   readPhone('+44 (0)20 7946 0958')                → the same: a + always wins over the country you say
 *     { country: 'GB', code: 44, national: '2079460958', extension: '', e164: '+442079460958', error: null, kind: null, text }
 *     country   ISO 3166 letters. A code several places share (+1, +7, +44…) is told apart by how the number goes on.
 *               Where two could have it, the one you said. null when the code isn't known; '+800' and such for codes that belong to no country
 *     error     null, or why it can't be a number: 'empty' | 'no-country' | 'unknown-code' | 'too-short' | 'too-long' | 'not-in-use'
 *     kind      what it's for (KINDS), once the rules are there; null when nobody can say
 *   formatPhone(phone, 'international' | 'national' | 'e164' | 'uri')
 *   groupPhone(text, { country })                   → text, grouped as far as it goes, for while someone is typing
 *   placeCaret(before, at, after)                   → where the caret goes when `before` became `after`: behind the same digit
 *   COUNTRIES                                       every ISO code there's a plan for     callingCode('GB') → 44
 *   examplePhone('GB') → '07400 123456'             a number as it's written there, for a placeholder
 *
 * How strict: by itself it knows each place's lengths and how its numbers can begin, which finds nearly every slip. It
 * lets through a well-formed number nobody was ever given. For those, and to know mobile from fixed, import
 * forgo-ui/shared/phone-rules.js once, anywhere.
 * Neither can say whether a number is anyone's, or whose: only calling it can.
 *
 * It takes what people really write: any spaces, dots, dashes and brackets, 00 or 011 for +, the 0 left in after a
 * country's code, digits of other scripts (٠١٢, ０１２), letters on keys (1-800-FLOWERS), "ext. 12", and tel: links.
 * Keep numbers as text, as e164 plus the extension: leading zeros count, and no number stays in use for ever.
 */
import { PLANS, GROUPS } from './phone-plans.js';

export const KINDS = { f: 'fixed', m: 'mobile', t: 'free', p: 'premium', s: 'shared-cost', n: 'personal', v: 'voip', g: 'pager', u: 'company', x: 'voicemail' };
const plan = place => { const p = PLANS[place]; return p && { place, code: p[0], main: !!p[1], lengths: p[2], pattern: p[3], prefix: p[4], strip: p[5], put: p[6], abroad: p[7], begins: p[8], own: p[9], example: p[10] }; };
const whole = pattern => new RegExp(`^(?:${pattern})$`), start = pattern => new RegExp(`^(?:${pattern})`);
export const COUNTRIES = Object.keys(PLANS).filter(k => k.length === 2);
const SHARE = new Map();                                                    // code → its places, the main one first
for (const place of Object.keys(PLANS)) { const c = PLANS[place][0]; if (!SHARE.has(c)) SHARE.set(c, []); SHARE.get(c).push(place); }
export const callingCode = country => PLANS[country]?.[0] ?? null;

let rules = null;
/** phone-rules.js calls this; so can you, with rules of your own: { GB: { m: '7\\d{9}' } }, by the letters of KINDS. null forgets them all. */
export function useRules(more) { rules = more && { ...rules, ...more }; }

/* ── reading ────────────────────────────────────────────────────────── */
/* where the digits of other scripts begin: Arabic, Persian, Devanagari, Bengali, Thai, full width */
const ZEROS = [0x660, 0x6f0, 0x966, 0x9e6, 0xe50, 0xff10];
const latin = s => s.replace(/[^\0-\x7f]/g, c => { const n = c.codePointAt(0), z = ZEROS.find(z => n >= z && n < z + 10); return z ? String(n - z) : c === '＋' ? '+' : c; });
const KEYS = 'ABC2DEF3GHI4JKL5MNO6PQRS7TUV8WXYZ9';
const onKey = letter => KEYS.slice(KEYS.indexOf(letter.toUpperCase())).match(/\d/)[0];
const EXTENSION = /(?:;\s*ext=|[,;\s]*(?:e?xt(?:n|ension)?\.?|доб\.?|int\.?|anexo|x|#)[:.\s]*)(\d{1,9})#?\s*$/i;

/** What's in a text: its digits, whether it says +, and the extension. */
function digitsOf(input) {
  let s = latin(String(input ?? '')).trim().replace(/^tel:/i, ''), extension = '';
  const ext = EXTENSION.exec(s);
  if (ext && /\d/.test(s.slice(0, ext.index))) { extension = ext[1]; s = s.slice(0, ext.index); }
  s = s.replace(/;.*$/, '');
  /* letters count when they stand for digits: a few digits, then a word */
  if (/\d[\s().-]*\d[\s().-]*\d[\s\w().-]*[a-z]{3}/i.test(s)) s = s.replace(/[a-z]/gi, onKey);
  return { plus: /^[^\d]*\+/.test(s), digits: s.replace(/\D/g, ''), extension };
}
/** Takes off what's only dialled at home (the 0 of 020), if it isn't part of the number. */
function atHome(p, digits) {
  if (!p.strip) return digits;
  const m = start(p.strip).exec(digits);
  if (!m || !m[0]) return digits;
  const kept = p.put && m.slice(1).some(Boolean) ? p.put.replace(/\$(\d)/g, (_, i) => m[i] ?? '') + digits.slice(m[0].length) : digits.slice(m[0].length);
  return whole(p.pattern).test(digits) && !whole(p.pattern).test(kept) ? digits : kept;
}
/** Which of the places sharing a code: by how the number begins, or whose ranges it's in (the main one's first), else the main one. */
function placeOf(code, national) {
  const places = SHARE.get(code) ?? [];
  if (places.length < 2) return places[0] ?? null;
  return places.find(k => { const p = plan(k); return p.begins ? start(p.begins).test(national) : inRules(k, national) ?? (p.own && whole(p.own).test(national)); }) ?? places[0];
}
const inRules = (place, national) => (rules?.[place] ? Object.values(rules[place]).some(r => whole(r).test(national)) : null);
const FILL = [...'0123456789'];
function wrong(p, national) {
  const n = national.length, { lengths } = p;
  if (!n || n < lengths[0]) return 'too-short';
  if (n > lengths.at(-1)) return 'too-long';
  if (!lengths.includes(n)) return 'too-short';
  if (inRules(p.place, national) ?? whole(p.pattern).test(national)) return null;
  /* Britain has numbers of 9 digits, but none of them begins like a mobile: the ones that do have 10 */
  const fits = digits => whole(p.pattern).test(digits);
  if (!fits(national)) {
    if (lengths.some(l => l > n && FILL.some(d => fits(national + d.repeat(l - n))))) return 'too-short';
    if (lengths.some(l => l < n && fits(national.slice(0, l)))) return 'too-long';
  }
  return 'not-in-use';
}

export function readPhone(text, { country = null } = {}) {
  const { plus, digits, extension } = digitsOf(text), home = plan(country);
  const phone = { country: country && home ? country : null, code: home?.code ?? null, national: '', extension, e164: '', error: null, kind: null, text: String(text ?? '') };
  if (!digits) return { ...phone, error: 'empty' };
  let abroad = plus ? digits : null;
  if (!plus && home?.abroad) { const m = start(home.abroad).exec(digits); if (m?.[0]) abroad = digits.slice(m[0].length); }
  if (!plus && !home && digits.startsWith('00')) abroad = digits.slice(2);
  if (abroad !== null) {
    const code = [1, 2, 3].map(n => Number(abroad.slice(0, n))).find((c, i) => SHARE.has(c) && abroad.length > i);
    if (!code) return { ...phone, country: null, code: null, error: abroad.length < 3 ? 'too-short' : 'unknown-code' };
    const rest = abroad.slice(String(code).length);
    return settle(phone, code, rest, home?.code === code ? country : null);
  }
  if (!home) return { ...phone, error: 'no-country' };
  /* the country's code written without its + */
  const said = String(home.code);
  if (digits.startsWith(said) && !whole(home.pattern).test(atHome(home, digits))) { const rest = atHome(home, digits.slice(said.length)); if (whole(home.pattern).test(rest)) return settle(phone, home.code, rest, country); }
  return settle(phone, home.code, digits, country);
}
function settle(phone, code, digits, hint) {
  const main = plan(SHARE.get(code)[0]), national = atHome(hint ? plan(hint) : main, digits), found = placeOf(code, national);
  /* two places may both have it (Åland and Finland): then it's where you said it is */
  const place = hint && hint !== found && (inRules(hint, national) ?? (plan(hint).own && whole(plan(hint).own).test(national))) ? hint : found, p = plan(place);
  const kind = rules?.[place] ? KINDS[Object.keys(rules[place]).find(k => whole(rules[place][k]).test(national))] ?? null : null;
  return { ...phone, country: place, code, national, e164: national ? `+${code}${national}` : '', error: wrong(p, national), kind };
}

/* ── writing ────────────────────────────────────────────────────────── */
const groupsFor = (code, national) => (GROUPS[code] ?? []).find(([digits, , begins]) => (!begins || start(begins).test(national)) && whole(digits).test(national));

export function formatPhone(phone, how = 'international') {
  const { code, national, extension, e164 } = phone;
  if (!national) return phone.text;
  if (how === 'e164') return e164;
  if (how === 'uri') return `tel:${e164}${extension ? `;ext=${extension}` : ''}`;
  const g = groupsFor(code, national), end = extension ? ` ext. ${extension}` : '';
  if (how === 'national') return (g ? national.replace(whole(g[0]), g[3] ? g[1].replace('$1', g[3]) : g[1]) : national) + end;
  const shape = g && (g[4] ?? g[1]);
  return `+${code} ${shape && shape !== 'NA' ? national.replace(whole(g[0]), shape).replace(/^[\s-]+/, '') : national}${end}`;
}

/* how many digits each group of a pattern takes at most: (\d{2})(\d{3,4}) → [2, 4] */
const sizes = new Map();
function sizesOf(pattern) {
  if (!sizes.has(pattern)) sizes.set(pattern, [...pattern.matchAll(/\((?!\?)((?:[^()]|\(\?:[^()]*\))*)\)/g)].map(([, body]) => widest(body)));
  return sizes.get(pattern);
}
const widest = body => Math.max(...split(body).map(b => { let n = 0; for (const [, inner, , many] of b.matchAll(/(?:\(\?:([^()]*)\)|(\\d|\d|\[[^\]]*\]))(?:\{(?:\d+,)?(\d+)\})?/g)) n += (inner != null ? widest(inner) : 1) * Number(many ?? 1); return n; }));
const split = s => { const out = ['']; let deep = 0; for (const c of s) { if (c === '(') deep++; if (c === ')') deep--; if (c === '|' && !deep) out.push(''); else out[out.length - 1] += c; } return out; };

/** Fills a number's groups as far as its digits go, with nothing left hanging after the last one. */
function fill(national, [digits, groups], shape = groups) {
  const size = sizesOf(digits), parts = [];
  let at = 0;
  for (const n of size) { parts.push(national.slice(at, at + n)); at += n; }
  if (at < national.length) return null;
  let out = '';
  for (const piece of shape.split(/(\$\d)/)) {
    if (/^\$\d$/.test(piece)) { const part = parts[piece[1] - 1]; if (!part) break; out += part; } else out += piece;
  }
  return out.replace(/[\s\-/.(]+$/, '');
}

/** Only ever moves what's between the digits: what reading would add or take off (an area code, a 0) stays as it's typed. */
export function groupPhone(text, { country = null } = {}) {
  const out = grouped(text, country), { plus, digits } = digitsOf(text);
  return /[a-z#*;,]/i.test(out) || digitsOf(out).digits === digits ? out : (plus ? '+' : '') + digits;
}
function grouped(text, country) {
  const raw = String(text ?? ''), { plus, digits, extension } = digitsOf(raw);
  /* letters, an extension, something nobody can group: as it is */
  if (!digits || extension || /[a-z#*;,]/i.test(raw)) return raw;
  const read = readPhone(raw, { country }), away = plus;
  if (!read.code) return plus ? `+${digits}` : raw;
  const { code, national } = read, home = plan(read.country), g = national && (groupsFor(code, national) ?? (GROUPS[code] ?? []).find(f => fits(f, national)));
  if (away) { const rest = digits.slice(String(code).length); if (!rest) return `+${code}`; const body = g && national === rest && fill(national, g, g[4] && g[4] !== 'NA' ? g[4] : g[1]); return `+${code} ${(body || rest).replace(/^[\s-]+/, '')}`; }
  /* with the prefix people dial at home, if that's how it's being written */
  const said = digits.length > national.length && digits.endsWith(national) ? digits.slice(0, digits.length - national.length) : '';
  if (!national) return digits;
  const body = g && fill(national, g, said && g[3] ? g[1].replace('$1', g[3]) : g[1]);
  if (!body) return digits;
  return said && (!g[3] || !g[3].includes(home.prefix)) ? `${said} ${body}` : body;
}
const fits = (f, national) => sizesOf(f[0]).reduce((a, b) => a + b, 0) >= national.length && (!f[2] || start(f[2]).test(national));

export function placeCaret(before, at, after) {
  const left = latin(before.slice(0, at)).replace(/[^\d+]/g, '').length, right = latin(before.slice(at)).replace(/[^\d+]/g, '').length;
  if (!right) return after.length;
  let i = 0;
  for (let seen = 0; i < after.length && seen < left; i++) if (/[\d+]/.test(after[i])) seen++;
  return i;
}

export function examplePhone(country, how = 'national') {
  const p = plan(country);
  return p?.example ? formatPhone(readPhone(`+${p.code}${p.example}`), how) : '';
}
