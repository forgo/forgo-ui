/**
 * What Enter does in a list that filters as you type, shown before it happens:
 * the row Enter would pick is highlighted and carries ↵, or ↵+ when the list
 * stays open for more.
 *
 *   enterMode(host, fallback)   enter-picks="only | best | none"
 *   closeMode(host, fallback)   close-on="pick | done | never"
 *   enterPick(items, { query, mode, ranked, more }) → index | -1
 *     only   the one option left; an exact match counts ("java" with Java and JavaScript)
 *     best   the strongest match: exact, starts with it, a word starts with it, contains it;
 *            ties go to the higher one. `ranked` — the app ordered them: its first
 *     Nothing typed, nothing picked. `more` — there are matches beyond these items.
 *   canAdd(options, query) → is the typed text something no option already says?
 *   markRow(row, on, { keeps, auto })   the hint on a row; auto also tells screen readers
 *   typedRow(text, verb)                a row's content: Add “rea”
 *   enterStyles                         adopt it; rows are flex boxes with class "enter-row"
 */
import { fold, matchRank } from './option-query.js';
import { space } from './shape.js';

const word = (host, name, allowed, fallback) => { const v = host.getAttribute(name); return allowed.includes(v) ? v : fallback; };
export const enterMode = (host, fallback) => word(host, 'enter-picks', ['only', 'best', 'none'], fallback);
export const closeMode = (host, fallback) => word(host, 'close-on', ['pick', 'done', 'never'], fallback);

const says = (o, q) => fold(o.label).trim() === q || fold(o.value).trim() === q;

export function enterPick(items, { query = '', mode = 'only', ranked = false, more = false } = {}) {
  const q = fold(query).trim();
  if (!q || mode === 'none') return -1;
  const open = items.map((o, i) => ({ o, i })).filter(x => !x.o.disabled);
  if (!open.length) return -1;
  const exact = open.filter(x => says(x.o, q));
  if (exact.length === 1) return exact[0].i;
  if (mode === 'only') return open.length === 1 && !more ? open[0].i : -1;
  if (ranked) return open[0].i;
  const strength = x => { const r = matchRank(x.o, q); return says(x.o, q) ? -1 : r < 0 || r > 2 || r === 1.5 ? 3 : r; };
  return open.reduce((a, b) => (strength(b) < strength(a) ? b : a)).i;
}

export const canAdd = (options, query) => { const q = fold(query).trim(); return !!q && !options.some(o => says(o, q)); };

export function markRow(row, on, { keeps = false, auto = false } = {}) {
  if (on) row.dataset.enter = keeps ? 'keep' : 'pick'; else delete row.dataset.enter;
  if (on && auto) row.setAttribute('aria-description', keeps ? 'Press Enter to select' : 'Press Enter to select and close');
  else row.removeAttribute('aria-description');
}

export function typedRow(text, verb) {
  const s = document.createElement('span');
  s.textContent = `${verb} “${text}”`;
  return s;
}

/* the empty alternative keeps the glyphs out of the option's name */
const sheet = text => { const s = new CSSStyleSheet(); s.replaceSync(text); return s; };
export const enterStyles = sheet(`
  .enter-row::after {
    content: ''; flex: none; box-sizing: border-box; min-width: 28px; margin-inline-start: auto; padding-inline-start: ${space(8)};
    text-align: end; white-space: nowrap; color: color-mix(in srgb, currentColor 75%, transparent);
  }
  .enter-row[aria-current]::after { content: '✓'; content: '✓' / ''; }
  .enter-row[data-enter="pick"]::after { content: '↵'; content: '↵' / ''; }
  .enter-row[data-enter="keep"]::after { content: '↵+'; content: '↵+' / ''; }
  .enter-row[aria-current][data-enter="pick"]::after { content: '✓ ↵'; content: '✓ ↵' / ''; }
  .enter-row[aria-current][data-enter="keep"]::after { content: '✓ ↵+'; content: '✓ ↵+' / ''; }
`);
