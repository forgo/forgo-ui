/**
 * serialize.js — turn demo DOM back into readable, hand-authored-looking
 * markup for the showcase snippets and playground code (docs only).
 *
 * innerHTML is the wrong tool: it escapes `>` in text as &gt; and re-quotes
 * attributes with &quot;, so `data-rows='{"a":1}'` comes out as entity soup.
 * This serializer keeps text raw, writes boolean attributes bare, and quotes
 * each attribute with " unless the value contains ", in which case it uses '.
 */
const VOID = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr']);

export function attr(name, value) {
  if (value === '') return ` ${name}`;
  if (!value.includes('"')) return ` ${name}="${value}"`;
  if (!value.includes("'")) return ` ${name}='${value}'`;
  return ` ${name}="${value.replace(/"/g, '&quot;')}"`;
}

export function serializeNodes(nodes) {
  let out = '';
  for (const n of nodes) {
    if (n.nodeType === Node.TEXT_NODE) out += n.textContent;
    else if (n.nodeType === Node.COMMENT_NODE) out += `<!--${n.textContent}-->`;
    else if (n.nodeType === Node.ELEMENT_NODE) out += serializeElement(n);
  }
  return out;
}

/* A component's own focus management (roving tabindex on tree items, the
   tree's Tab entry point) isn't markup the author writes. */
const managed = (el, name) => name === 'tabindex' && el.localName.includes('-');

export function serializeElement(el, inner) {
  const tag = el.localName;
  const attrs = [...el.attributes].filter(a => !managed(el, a.name)).map(a => attr(a.name, a.value)).join('');
  if (VOID.has(tag)) return `<${tag}${attrs}>`;
  const kids = inner ?? serializeNodes(tag === 'template' ? el.content.childNodes : el.childNodes);
  return `<${tag}${attrs}>${kids}</${tag}>`;
}
