/**
 * JavaScript tokenizer for <forgo-code highlight language="js">: comments,
 * strings and template literals (with ${…} expressions), numbers, keywords,
 * literals, function names, properties and punctuation. Regex literals are
 * recognised after operators / keywords where a value is expected.
 *
 *   tokenizeJS(text) → [{ t, v }]
 */
import { merge, toNodes } from './tokens.js';

const KEYWORDS = new Set(['async', 'await', 'break', 'case', 'catch', 'class', 'const', 'continue', 'default', 'delete', 'do',
  'else', 'export', 'extends', 'finally', 'for', 'from', 'function', 'if', 'import', 'in', 'instanceof', 'let', 'new', 'of',
  'return', 'static', 'super', 'switch', 'this', 'throw', 'try', 'typeof', 'var', 'void', 'while', 'yield', 'get', 'set']);
const LITERALS = new Set(['true', 'false', 'null', 'undefined', 'NaN', 'Infinity']);

export function tokenizeJS(src) {
  const out = [];
  const push = (t, v) => out.push({ t, v });
  let i = 0;
  /* can a regex literal start here? (after an operator, keyword or start) */
  const valueExpected = () => {
    for (let k = out.length - 1; k >= 0; k--) {
      const { t, v } = out[k];
      if (t === 'text' || t === 'comment') continue;
      if (t === 'keyword') return true;
      if (t === 'punct') return !/[)\]}]$/.test(v);
      return false;
    }
    return true;
  };
  const template = () => {                  // i at the opening backtick
    let j = i + 1, start = i;
    while (j < src.length && src[j] !== '`') {
      if (src[j] === '\\') { j += 2; continue; }
      if (src[j] === '$' && src[j + 1] === '{') {
        push('string', src.slice(start, j)); push('punct', '${');
        let depth = 1, k = j + 2;
        while (k < src.length && depth) { if (src[k] === '{') depth++; else if (src[k] === '}') depth--; if (depth) k++; }
        out.push(...tokenizeJS(src.slice(j + 2, k)));
        push('punct', '}'); j = k + 1; start = j; continue;
      }
      j++;
    }
    push('string', src.slice(start, j + 1)); i = j + 1;
  };
  while (i < src.length) {
    const c = src[i], rest = src.slice(i);
    let m;
    if ((m = /^\s+/.exec(rest))) { push('text', m[0]); i += m[0].length; continue; }
    if (rest.startsWith('//')) { const e = src.indexOf('\n', i); const j = e < 0 ? src.length : e; push('comment', src.slice(i, j)); i = j; continue; }
    if (rest.startsWith('/*')) { const e = src.indexOf('*/', i + 2); const j = e < 0 ? src.length : e + 2; push('comment', src.slice(i, j)); i = j; continue; }
    if (c === '"' || c === "'") {
      let j = i + 1;
      while (j < src.length && src[j] !== c && src[j] !== '\n') j += src[j] === '\\' ? 2 : 1;
      push('string', src.slice(i, j + 1)); i = j + 1; continue;
    }
    if (c === '`') { template(); continue; }
    if (c === '/' && valueExpected() && (m = /^\/(?![*/])(?:\\.|\[(?:\\.|[^\]])*\]|[^/\\\n[])+\/[a-z]*/.exec(rest))) { push('string', m[0]); i += m[0].length; continue; }
    if ((m = /^(?:0x[\da-f_]+|\d[\d_]*\.?[\d_]*(?:e[+-]?\d+)?n?|\.\d+)/i.exec(rest))) { push('number', m[0]); i += m[0].length; continue; }
    if ((m = /^[A-Za-z_$][\w$]*/.exec(rest))) {
      const w = m[0];
      const prev = out.filter(x => x.t !== 'text').at(-1);
      const t = KEYWORDS.has(w) && prev?.v !== '.' ? 'keyword'
        : LITERALS.has(w) ? 'number'
        : /^\s*\(/.test(src.slice(i + w.length)) ? 'fn'
        : prev?.v === '.' ? 'property'
        : 'text';
      push(t, w); i += w.length; continue;
    }
    if ((m = /^(?:=>|===|!==|\?\?=?|\?\.|\.\.\.|&&=?|\|\|=?|[-+*/%&|^<>!=]=?|[{}()[\];,.:?~])/.exec(rest))) { push('punct', m[0]); i += m[0].length; continue; }
    push('text', c); i++;
  }
  return merge(out);
}

export const highlightJS = text => toNodes(tokenizeJS(text));
export default highlightJS;
