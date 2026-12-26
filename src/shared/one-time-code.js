/**
 * One-time code — the code in whatever was pasted, typed or filled in: "123 456",
 * "G-123456", or the whole message it came in.
 *
 *   allowed(text, { characters, uppercase })   only the characters that count: other scripts'
 *                                              digits become 0–9, spaces and dashes go
 *   extractCode(text, { length, characters, uppercase }) → string
 *                                              a code of that length if there is one in it, else
 *                                              what could be the start of one ('' when nothing fits)
 *   characters: 'digits' (default) | 'letters' | 'any' (both)
 */
const SETS = { digits: '0-9', letters: 'A-Za-z', any: 'A-Za-z0-9' };
const GAP = '[\\s\\-\\u2010-\\u2015._]';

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

export function extractCode(text, { length = 6, characters = 'digits', uppercase = false } = {}) {
  const set = SETS[characters] ?? SETS.digits, options = { characters, uppercase }, plain = plainDigits(String(text ?? '')).trim();
  /* nothing but the code, however it's grouped */
  const only = allowed(plain, options), spaced = /\s/.test(plain);
  if (new RegExp(`^(?:[${set}]|${GAP})*$`).test(plain) && (characters === 'digits' || !spaced || only.length <= length)) return only.slice(0, length);
  /* in a message: a run of exactly that many, on its own (so not part of a phone number or an order id) */
  const runs = [...plain.matchAll(new RegExp(`(?<![${set}])[${set}](?:${characters === 'digits' ? `${GAP}?` : '-?'}[${set}]){${length - 1}}(?![${set}])`, 'g'))]
    .map(m => ({ said: m[0], code: allowed(m[0], options), before: plain.slice(Math.max(0, m.index - 40), m.index) }))
    /* with letters allowed any word fits: a code has a digit in it, or is written in capitals */
    .filter(r => characters === 'digits' || /\d/.test(r.said) || r.said === r.said.toUpperCase());
  const near = runs.find(r => /(code|pin|otp|password|token|kode|código|codice)\W{0,3}(is|:|=)?\W*$/i.test(r.before));
  if (near || runs.length) return (near ?? runs[0]).code;
  /* no run of that length: digits in a sentence may still be the start of one; words are not */
  const loose = characters === 'digits' ? allowed(plain, options) : '';
  return loose.length <= length ? loose : '';
}
