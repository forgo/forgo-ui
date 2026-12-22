/**
 * CSS tokenizer for <forgo-code highlight language="css"> (and CSS embedded in
 * HTML). A small scanner, not a parser: comments, strings, at-rules, selectors,
 * properties (incl. --custom-properties), numbers / colors, functions, punctuation.
 *
 *   tokenizeCSS(text, { inline }) → [{ t, v }]   inline: a style="" value (declarations only)
 */
import { merge, toNodes } from './tokens.js';

export function tokenizeCSS(src, { inline = false } = {}) {
  const out = [];
  const push = (t, v) => out.push({ t, v });
  let i = 0, depth = inline ? 1 : 0, expectValue = false;
  while (i < src.length) {
    const c = src[i], rest = src.slice(i);
    let m;
    if (rest.startsWith('/*')) { const e = src.indexOf('*/', i + 2); const j = e < 0 ? src.length : e + 2; push('comment', src.slice(i, j)); i = j; continue; }
    if (c === '"' || c === "'") {
      let j = i + 1;
      while (j < src.length && src[j] !== c) j += src[j] === '\\' ? 2 : 1;
      push('string', src.slice(i, j + 1)); i = j + 1; continue;
    }
    if ((m = /^\s+/.exec(rest))) { push('text', m[0]); i += m[0].length; continue; }
    if (c === '{') { depth++; expectValue = false; push('punct', c); i++; continue; }
    if (c === '}') { depth = Math.max(0, depth - 1); expectValue = false; push('punct', c); i++; continue; }
    if (c === ';') { expectValue = false; push('punct', c); i++; continue; }
    if (c === ':' && depth > 0 && !expectValue) { expectValue = true; push('punct', c); i++; continue; }
    if ((m = /^@[\w-]+/.exec(rest))) { push('keyword', m[0]); i += m[0].length; continue; }
    if (depth > 0 && !expectValue && (m = /^--?[\w-]+|^[a-z][\w-]*/i.exec(rest))) { push('property', m[0]); i += m[0].length; continue; }
    if (depth === 0) {
      /* selectors up to the next block, comment or string */
      const stop = rest.search(/[{/"']/);
      const sel = stop < 0 ? rest : rest.slice(0, stop || 1);
      push('tag', sel); i += sel.length; continue;
    }
    if ((m = /^#[0-9a-f]{3,8}\b|^-?(?:\d+\.?\d*|\.\d+)(?:[a-z%]+)?/i.exec(rest))) { push('number', m[0]); i += m[0].length; continue; }
    if ((m = /^[\w-]+(?=\()/.exec(rest))) { push('fn', m[0]); i += m[0].length; continue; }
    if ((m = /^!important\b/.exec(rest))) { push('keyword', m[0]); i += m[0].length; continue; }
    if ((m = /^[\w-]+/.exec(rest))) { push('value', m[0]); i += m[0].length; continue; }
    push('punct', c); i++;
  }
  return merge(out);
}

export const highlightCSS = (text, opts) => toNodes(tokenizeCSS(text, opts));
export default highlightCSS;
