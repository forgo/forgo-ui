/**
 * formatHTML — pretty-print markup the way a person would write it: for code
 * snippets built from live DOM (docs, playgrounds) or normalizing a string.
 *
 *   formatHTML(input, { width: 80, indent: 2, omit: (el, attr) => false }) → string
 *     input: markup string, a Node, a NodeList / array of nodes
 *
 * - elements holding other elements go one per line, indented
 * - text-only (and inline-phrasing) elements stay on one line when they fit:
 *     <forgo-badge>New</forgo-badge>   <p>Drop or <u>browse</u></p>
 * - a start tag that doesn't fit `width` puts each attribute on its own line
 *   and the `>` on the tag's indent (Prettier style), so an empty element
 *   ends with `></tag>` there — custom elements have no self-closing form
 *   (`<x-y />` is an open tag in HTML), so the end tag is always written
 * - boolean (empty) attributes are bare; values use " (or ' when they hold ")
 *   with & and the quote escaped (< > stay literal); text escapes & and <
 * - whitespace-only text between blocks is dropped, runs of whitespace collapse
 *   (<pre> / <textarea> keep theirs); <template> content is formatted, and a
 *   text-only <template> (a code sample's source) is kept verbatim like <pre>
 * - `omit(el, name)` drops attributes (component-managed tabindex, demo styling)
 * Formatting is idempotent: formatHTML(formatHTML(x)) === formatHTML(x).
 */
const VOID = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr']);
const PHRASING = new Set(['a', 'abbr', 'b', 'br', 'button', 'code', 'em', 'i', 'img', 'input', 'kbd', 'label', 'mark', 'q', 's', 'small', 'span', 'strong', 'sub', 'sup', 'time', 'u', 'wbr']);
const RAW = new Set(['pre', 'textarea', 'script', 'style']);
/* raw-text elements: their content is never entity-decoded, so never escape it */
const RAW_TEXT = new Set(['script', 'style']);

const escText = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
/* attribute values need only & and the quote escaped (< and > are literal
   there — "60 <= value < 85" stays readable) */
function attrText(name, value) {
  if (value === '') return name;
  if (value.includes('"') && !value.includes("'")) return `${name}='${value.replace(/&/g, '&amp;')}'`;
  return `${name}="${value.replace(/&/g, '&amp;').replace(/"/g, '&quot;')}"`;
}

function toNodes(input) {
  if (typeof input === 'string') {
    const t = document.createElement('template');
    t.innerHTML = input; // tenet-ok: formatting the caller's own markup into an inert template
    return [...t.content.childNodes];
  }
  if (input.nodeType === Node.DOCUMENT_FRAGMENT_NODE) return [...input.childNodes];
  if (input instanceof Node) return [input];
  return [...input];
}

/* verbatim text: <pre>, <textarea>, <script>, <style>, and text-only <template>s;
   one newline at each edge is the tag's own line break, not content */
const isRaw = el => RAW.has(el.localName) ||
  (el.localName === 'template' && ![...el.content.childNodes].some(n => n.nodeType === Node.ELEMENT_NODE));
const rawText = el => (el.localName === 'template' ? el.content.textContent : el.textContent).replace(/^\n/, '').replace(/\n$/, '');
const childrenOf = el => [...(el.localName === 'template' ? el.content.childNodes : el.childNodes)];
const isBlank = n => n.nodeType === Node.TEXT_NODE && !n.textContent.trim();
/* all children are text or inline phrasing elements (recursively) */
const isInline = el => !isRaw(el) && childrenOf(el).every(n => n.nodeType === Node.TEXT_NODE || n.nodeType === Node.COMMENT_NODE ||
  (n.nodeType === Node.ELEMENT_NODE && PHRASING.has(n.localName) && isInline(n)));

export function formatHTML(input, { width = 80, indent = 2, omit = () => false } = {}) {
  const pad = d => ' '.repeat(d * indent);
  const attrs = el => [...el.attributes].filter(a => !omit(el, a.name)).map(a => attrText(a.name, a.value));

  /* one-line rendering of an inline subtree */
  const inline = n => {
    if (n.nodeType === Node.TEXT_NODE) return escText(n.textContent.replace(/\s+/g, ' '));
    if (n.nodeType === Node.COMMENT_NODE) return `<!--${n.textContent}-->`;
    if (n.nodeType !== Node.ELEMENT_NODE) return '';
    const tag = n.localName, a = attrs(n);
    const open = `<${tag}${a.length ? ' ' + a.join(' ') : ''}>`;
    if (VOID.has(tag)) return open;
    const inner = isRaw(n) ? (RAW_TEXT.has(tag) ? rawText(n) : escText(rawText(n))) : childrenOf(n).map(inline).join('');
    return `${open}${inner}</${tag}>`;
  };

  /* the start tag: one line if it fits, else one attribute per line */
  const openTag = (el, d) => {
    const a = attrs(el), one = `<${el.localName}${a.length ? ' ' + a.join(' ') : ''}>`;
    if (pad(d).length + one.length <= width || a.length < 2) return [pad(d) + one];
    return [pad(d) + `<${el.localName}`, ...a.map(x => pad(d + 1) + x), pad(d) + '>'];
  };

  const block = (n, d) => {
    if (n.nodeType === Node.TEXT_NODE) {
      const t = n.textContent.replace(/\s+/g, ' ').trim();
      return t ? [pad(d) + escText(t)] : [];
    }
    if (n.nodeType === Node.COMMENT_NODE) return [`${pad(d)}<!--${n.textContent}-->`];
    if (n.nodeType !== Node.ELEMENT_NODE) return [];
    const tag = n.localName;
    const open = openTag(n, d);
    if (VOID.has(tag)) return open;
    const kids = childrenOf(n);
    if (isRaw(n)) {
      const text = RAW_TEXT.has(tag) ? rawText(n) : escText(rawText(n));
      const block = text.includes('\n') || (RAW_TEXT.has(tag) && n.textContent.includes('\n'));     // written on its own lines: kept there
      return block ? [...open, text, `</${tag}>`] : [...open.slice(0, -1), open.at(-1) + text + `</${tag}>`];
    }
    /* empty, or inline content that fits: keep it on the tag's line */
    const content = kids.filter(k => !isBlank(k));
    if (!content.length) return [...open.slice(0, -1), open.at(-1) + `</${tag}>`];
    if (open.length === 1 && isInline(n)) {
      const line = open[0] + kids.map(inline).join('').replace(/^\s+|\s+$/g, '') + `</${tag}>`;
      if (line.length <= width) return [line];
    }
    return [...open, ...content.flatMap(k => block(k, d + 1)), `${pad(d)}</${tag}>`];
  };

  return toNodes(input).filter(n => !isBlank(n)).flatMap(n => block(n, 0)).join('\n');
}
