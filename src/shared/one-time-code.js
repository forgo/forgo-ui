/**
 * One-time code — the code in whatever was pasted, typed or filled in: "123 456",
 * "G-123456", or the whole message it came in.
 *
 *   allowed(text, { characters, uppercase })   only the characters that count: other scripts'
 *                                              digits become 0–9, spaces and dashes go
 *   extractCode(text, { length, characters, uppercase }) → string
 *                                              a code of that length if there is one in it, else
 *                                              what could be the start of one ('' when nothing fits)
 *   characters: 'digits' (default) | 'letters' | 'any' (both) | 'hex' (0–9, A–F)
 *   separators: what else may stand between its characters, such as '/', besides spaces and dashes
 *
 *   readGroups('8-4-4-4-12') → { length: 32, groups: [{ size: 8, after: '-', line: false }, …] }
 *                                              how a code is divided, written as it looks. Fewer numbers than `length`
 *                                              needs start over: readGroups('3', 6), readGroups('5-', 25).
 *                                              A line break in it, or \\n, starts a new line: that group has `line: true`
 *   withSeparators('123456', groups) → '12-34-56'   as far as it's there
 */
const SETS = { digits: '0-9', letters: 'A-Za-z', any: 'A-Za-z0-9', hex: '0-9A-Fa-f' };
const GAP = '\\s\\-\\u2010-\\u2015._', literal = s => s.replace(/[\\\]^-]/g, '\\$&');

/* full-width, Arabic, Persian and other decimal digits: each script's ten are in a row */
const plainDigits = text => text.normalize('NFKC').replace(/\p{Nd}/gu, d => {
  const at = d.codePointAt(0);
  if (at < 128) return d;
  let zero = at;
  while (/\p{Nd}/u.test(String.fromCodePoint(zero - 1)) && at - zero < 9) zero--;
  return String(at - zero);
});

export function allowed(text, { characters = 'digits', uppercase = false } = {}) {
  const kept = plainDigits(String(text ?? '')).replace(new RegExp(`[^${SETS[characters] ?? SETS.digits}]`, 'g'), '');
  return uppercase ? kept.toUpperCase() : kept;
}

export function extractCode(text, { length = 6, characters = 'digits', uppercase = false, separators = '' } = {}) {
  const gap = `[${GAP}${literal(separators)}]`, dash = `[-${literal(separators.replace(/\s/g, ''))}]`, set = SETS[characters] ?? SETS.digits, options = { characters, uppercase }, plain = plainDigits(String(text ?? '')).trim();
  /* nothing but the code, however it's grouped */
  const only = allowed(plain, options), spaced = /\s/.test(plain);
  if (new RegExp(`^(?:[${set}]|${gap})*$`).test(plain) && (characters === 'digits' || !spaced || only.length <= length)) return only.slice(0, length);
  /* in a message: a run of exactly that many, on its own (so not part of a phone number or an order id) */
  const runs = [...plain.matchAll(new RegExp(`(?<![${set}])[${set}](?:${characters === 'digits' ? `${gap}?` : `${dash}?`}[${set}]){${length - 1}}(?![${set}])`, 'g'))]
    .map(m => ({ said: m[0], code: allowed(m[0], options), before: plain.slice(Math.max(0, m.index - 40), m.index) }))
    /* with letters allowed any word fits: a code has a digit in it, or is written in capitals */
    .filter(r => characters === 'digits' || /\d/.test(r.said) || r.said === r.said.toUpperCase());
  const near = runs.find(r => /(code|pin|otp|password|token|kode|código|codice)\W{0,3}(is|:|=)?\W*$/i.test(r.before));
  if (near || runs.length) return (near ?? runs[0]).code;
  /* no run of that length: digits in a sentence may still be the start of one; words are not */
  const loose = characters === 'digits' ? allowed(plain, options) : '';
  return loose.length <= length ? loose : '';
}

export function readGroups(text, length) {
  const said = [...String(text ?? '').matchAll(/(\d+)(\D*)/g)].map(([, size, after]) => ({ size: Number(size), after: after.replaceAll('\\n', '').trim(), line: /\n|\\n/.test(after) })).filter(g => g.size > 0);
  const wanted = length || (said.length > 1 ? said.reduce((sum, g) => sum + g.size, 0) : 6);
  if (!said.length) return { length: wanted, groups: [{ size: wanted, after: '', line: false }] };
  /* starting over, what stands after the last one is what stood before it, unless it says */
  if (said.length > 1 && !said.at(-1).after && !said.at(-1).line) said.at(-1).after = said.at(-2).after;
  const groups = [];
  for (let left = wanted, i = 0; left > 0; i++) { const { size, after, line } = said[i % said.length]; groups.push({ size: Math.min(size, left), after, line }); left -= size; }
  Object.assign(groups.at(-1), { after: '', line: false });
  return { length: wanted, groups };
}

export function withSeparators(code, groups) {
  let said = '', at = 0;
  groups.forEach(({ size }, i) => { if (at < code.length) said += (i ? groups[i - 1].after : '') + code.slice(at, at + size); at += size; });
  return said;
}
