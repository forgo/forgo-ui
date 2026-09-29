/**
 * setContent(el, content) — apply what a caller's render hook returned
 * (renderOption, renderValue…) to an element the component owns:
 *   Node / DocumentFragment      appended (the element's old content replaced)
 *   array of Nodes / strings     each appended (strings as text)
 *   string / number              text — never parsed as HTML
 *   null / undefined / false     nothing applied → returns false (use the default)
 * → true when content was applied.
 */
export function setContent(el, content) {
  if (content == null || content === false) return false;
  const parts = Array.isArray(content) ? content : [content];
  el.replaceChildren(...parts.map(p => (p instanceof Node ? p : document.createTextNode(String(p)))));
  return true;
}
