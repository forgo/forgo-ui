/**
 * find.js — looks icons up by name, by what they show and by category; for a picker of your own.
 *
 *   findIcons('money')                          → [{ name, categories, words, former, builtIn }, …], the closest first
 *   findIcons('arrow', { category: 'files' })   only from one category
 *   findIcons()                                 all of them, by name
 *   CATEGORIES                                  { files: 'Files', … }
 *   formerly('home')                            → 'house', which is what it's called now
 *
 * It knows the names, not the drawings: those are in all.js, auto.js or each icon's own file.
 */
import { BUILT_IN, CATEGORIES, ROWS } from './names.js';

export { CATEGORIES };

const built = new Set(BUILT_IN), split = (s, by) => (s ? s.split(by) : []);
const ALL = ROWS.split('\n').map(row => {
  const [name, categories, words, former] = row.split('\t');
  return Object.freeze({ name, categories: split(categories, ' '), words: split(words, ','), former: split(former, ' '), builtIn: built.has(name) });
});

export const formerly = name => ALL.find(icon => icon.former.includes(name))?.name;

/* 0: not this one. A name counts more than a word, the whole of either more than its beginning, that more than its middle */
function match(text, word, whole, start, inside) {
  if (text === word) return whole;
  if (text.startsWith(word)) return start;
  return word.length > 2 && text.includes(word) ? inside : 0;
}
function score(icon, word) {
  let best = match(icon.name, word, 100, 60, 20);
  for (const part of icon.name.split('-')) best = Math.max(best, match(part, word, 50, 35, 0));
  for (const old of icon.former) best = Math.max(best, match(old, word, 90, 30, 15));
  icon.words.forEach((text, i) => {
    const early = 1 - Math.min(i, 10) / 20;                          // the first words say best what it shows
    best = Math.max(best, early * match(text.toLowerCase(), word, 40, 18, 5));
    for (const part of text.toLowerCase().split(/[\s-]+/)) best = Math.max(best, early * match(part, word, 25, 12, 0));
  });
  for (const category of icon.categories) best = Math.max(best, match(category, word, 10, 4, 0));
  return best;
}

export function findIcons(query = '', { category } = {}) {
  const from = category ? ALL.filter(icon => icon.categories.includes(category)) : ALL;
  const typed = query.trim().toLowerCase(), words = typed.split(/[\s-]+/).filter(Boolean);
  if (!words.length) return [...from];
  const found = [];
  for (const icon of from) {
    let sum = icon.name === words.join('-') ? 1000 : 0;
    for (const word of words) { const s = score(icon, word); if (!s) { sum = 0; break; } sum += s; }
    if (sum) found.push([sum - icon.name.length / 100, icon]);       // of two alike, the plainer one
  }
  return found.sort((a, b) => b[0] - a[0]).map(([, icon]) => icon);
}
