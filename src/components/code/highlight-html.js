/**
 * HTML tokenizer for <forgo-code highlight language="html">: tags, attribute
 * names and values, comments, entities and text — with the CSS tokenizer for
 * style="" values and <style>, and the JS tokenizer for <script>.
 *
 *   tokenizeHTML(text) → [{ t, v }]
 */
import { merge, toNodes } from './tokens.js';
import { tokenizeCSS } from './highlight-css.js';
import { tokenizeJS } from './highlight-js.js';

export function tokenizeHTML(src) {
  const out = [];
  const push = (t, v) => out.push({ t, v });
  let i = 0;
  while (i < src.length) {
    const rest = src.slice(i);
    let m;
    if (rest.startsWith('<!--')) { const e = src.indexOf('-->', i + 4); const j = e < 0 ? src.length : e + 3; push('comment', src.slice(i, j)); i = j; continue; }
    if ((m = /^<\/?[a-zA-Z][\w:-]*/.exec(rest))) {
      const tagName = m[0].replace(/^<\/?/, '').toLowerCase();
      const closing = m[0].startsWith('</');
      push('punct', closing ? '</' : '<'); push('tag', m[0].slice(closing ? 2 : 1)); i += m[0].length;
      /* attributes until > or /> */
      while (i < src.length) {
        const r = src.slice(i);
        let a;
        if ((a = /^\s+/.exec(r))) { push('text', a[0]); i += a[0].length; continue; }
        if ((a = /^\/?>/.exec(r))) { push('punct', a[0]); i += a[0].length; break; }
        if ((a = /^[^\s=>/"']+/.exec(r))) {
          const name = a[0].toLowerCase();
          push('attr', a[0]); i += a[0].length;
          const eq = /^(\s*)=(\s*)/.exec(src.slice(i));
          if (!eq) continue;
          push('text', eq[1]); push('punct', '='); push('text', eq[2]); i += eq[0].length;
          const q = src[i];
          if (q === '"' || q === "'") {
            const e = src.indexOf(q, i + 1);
            const j = e < 0 ? src.length : e;
            const value = src.slice(i + 1, j);
            push('value', q);
            if (name === 'style') out.push(...tokenizeCSS(value, { inline: true })); else push('value', value);
            if (e >= 0) push('value', q);
            i = j + (e >= 0 ? 1 : 0);
          } else if ((a = /^[^\s>]+/.exec(src.slice(i)))) { push('value', a[0]); i += a[0].length; }
          continue;
        }
        push('text', src[i]); i++;
      }
      /* raw text elements: their content is CSS / JS, up to the closing tag */
      if (!closing && (tagName === 'style' || tagName === 'script')) {
        const end = src.toLowerCase().indexOf(`</${tagName}`, i);
        const j = end < 0 ? src.length : end;
        out.push(...(tagName === 'style' ? tokenizeCSS(src.slice(i, j)) : tokenizeJS(src.slice(i, j))));
        i = j;
      }
      continue;
    }
    if ((m = /^&(?:#\d+|#x[\da-f]+|\w+);/i.exec(rest))) { push('entity', m[0]); i += m[0].length; continue; }
    const next = rest.search(/[<&]/);
    const text = next <= 0 ? rest.slice(0, next === 0 ? 1 : rest.length) : rest.slice(0, next);
    push('text', text); i += text.length;
  }
  return merge(out);
}

export const highlightHTML = text => toNodes(tokenizeHTML(text));
export default highlightHTML;
