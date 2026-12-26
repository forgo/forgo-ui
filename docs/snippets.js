/**
 * snippets.js — how the docs show code: formatted with the library's own
 * formatHTML, highlighted by <forgo-code highlight> (dogfooding both).
 *
 *   formatSnippet(nodes | string, { omit, width }) → pretty HTML, minus attributes a
 *                                   component manages itself (roving tabindex,
 *                                   separator orientation), docs plumbing
 *                                   (data-pg-*) and whatever `omit` drops
 *   codeBlock(source, { language, className, label }) → <forgo-code>
 */
import { formatHTML } from '../src/shared/format-html.js';

export const docsOmit = (el, name) =>
  (name === 'tabindex' && el.localName.includes('-')) ||
  (name === 'aria-orientation' && el.localName === 'hr') ||
  (el.localName === 'forgo-tab' && (/^(role|selected|aria-(selected|controls))$/.test(name) || (name === 'id' && /^forgo-tab-\d+$/.test(el.id)))) ||
  name.startsWith('data-pg-');

export const formatSnippet = (input, { omit = () => false, width = 80 } = {}) =>
  formatHTML(input, { width, omit: (el, name) => docsOmit(el, name) || omit(el, name) });

export function codeBlock(source, { language = 'html', className = 'example-code', label } = {}) {
  const code = document.createElement('forgo-code');
  if (className) code.className = className;
  code.setAttribute('language', language);
  code.setAttribute('highlight', '');
  if (label) code.setAttribute('label', label);
  /* the attribute, not the property: a property set before upgrade would shadow the accessor */
  code.setAttribute('code', source);
  return code;
}
