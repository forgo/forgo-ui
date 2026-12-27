/**
 * A person or a thing in a letter or two, and a color of their own.
 *
 *   initials('Ada King Lovelace')  → 'AL'     first and last word; one word: its first letter
 *   hueOf('Ada')                   → 0–359    always the same for the same name
 */
const letters = new Intl.Segmenter(undefined, { granularity: 'grapheme' });
const first = word => [...letters.segment(word)][0]?.segment.toLocaleUpperCase() ?? '';

export function initials(name) {
  const words = String(name ?? '').trim().split(/[\s_.-]+/).map(w => w.replace(/^[^\p{L}\p{N}]+/u, '')).filter(Boolean);
  return words.length > 1 ? first(words[0]) + first(words.at(-1)) : first(words[0] ?? '');
}

export function hueOf(name) {
  let h = 7;
  for (const ch of String(name ?? '').trim().toLowerCase()) h = (Math.imul(h, 31) + ch.codePointAt(0)) >>> 0;
  /* neighbours in the list are far apart on the wheel */
  return Math.round((h * 137.508) % 360) % 360;
}
