/**
 * Match — highlighting the text a query found, the same everywhere: suggestion
 * lists, a select's search, a table's column filter.
 *
 *   matchContent(text, range) → Node      range: [start, end] | [[start, end], …] | null
 *     one inline element holding the text, the matched parts in <mark part="match">;
 *     nothing is parsed as markup, and the text (spaces included) is unchanged
 *   matchStyles                           adopt it: .match-text and mark
 *
 * Themed once, for every place it appears:
 *   --forgo-match-bg  -fg  -radius  -shadow  -decoration  -weight
 * The weight stays the text's own unless a theme sets it, so nothing shifts while typing.
 */
import { tint } from './look.js';
import { trim } from './shape.js';

const sheet = text => { const s = new CSSStyleSheet(); s.replaceSync(text); return s; };

/** The colors of found text, for a ::highlight() too. */
export const matchColors = `background-color: var(--forgo-match-bg, ${tint('accent', '30%')}); color: var(--forgo-match-fg, inherit);`;
export const matchStyles = sheet(`
  /* one inline box: loose text in a flex row would become separate items, and lose its spaces */
  .match-text { ${trim()} flex: 1; min-width: 0; overflow: clip; text-overflow: ellipsis; white-space: pre; }
  mark {
    ${matchColors}
    border-radius: var(--forgo-match-radius, 2px);
    box-shadow: var(--forgo-match-shadow, none);
    text-decoration: var(--forgo-match-decoration, none);
    font-weight: var(--forgo-match-weight, inherit);
  }
`);

export function matchContent(text, range) {
  const label = String(text ?? '');
  const el = document.createElement('span');
  el.className = 'match-text';
  const ranges = !range ? [] : Array.isArray(range[0]) ? range : [range];
  let at = 0;
  for (const [start, end] of ranges) {
    if (start < at || end <= start) continue;           // overlapping or empty
    if (start > at) el.append(label.slice(at, start));
    const mark = document.createElement('mark');
    mark.setAttribute('part', 'match');
    mark.textContent = label.slice(start, end);
    el.append(mark);
    at = end;
  }
  if (at < label.length) el.append(label.slice(at));
  return el;
}
