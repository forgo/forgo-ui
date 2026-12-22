/**
 * attribute-rules — a component owns its attribute names, so it must not
 * borrow HTML's. Pure (no Node APIs): build-manifest applies it to every
 * element's JSDoc, and test/specs/attribute-rules.spec.js tests it.
 *
 *   attributeProblems({ attributes, wraps }) → [message, …]
 *
 *   · no HTML global attribute name (title, hidden, popover…) unless it is
 *     forwarded with its native meaning: "- Native: …"
 *   · never data-* (the page author's namespace)
 *   · a component wrapping (or standing in for) a native control declares it
 *     (`@wraps input`); every documented attribute that also exists on that
 *     control states which it is — "Native: …" (forwarded, same meaning) or
 *     "(not the native <name>)" (ours, deliberately different)
 *   · "Native:" only on a global or an attribute of the wrapped control
 */
/* HTML global attributes (update when HTML adds one — a future clash then fails here) */
export const HTML_GLOBALS = new Set(['accesskey', 'autocapitalize', 'autocorrect', 'autofocus', 'class', 'contenteditable',
  'dir', 'draggable', 'enterkeyhint', 'exportparts', 'hidden', 'id', 'inert', 'inputmode', 'is', 'itemid', 'itemprop',
  'itemref', 'itemscope', 'itemtype', 'lang', 'nonce', 'part', 'popover', 'role', 'slot', 'spellcheck', 'style',
  'tabindex', 'title', 'translate', 'writingsuggestions']);
/* attributes of the native controls components wrap (@wraps) */
export const NATIVE_ATTRS = {
  input: ['accept', 'alt', 'autocomplete', 'checked', 'dirname', 'disabled', 'form', 'formaction', 'formenctype',
    'formmethod', 'formnovalidate', 'formtarget', 'height', 'list', 'max', 'maxlength', 'min', 'minlength', 'multiple',
    'name', 'pattern', 'placeholder', 'popovertarget', 'popovertargetaction', 'readonly', 'required', 'size', 'src',
    'step', 'type', 'value', 'width'],
  textarea: ['autocomplete', 'cols', 'dirname', 'disabled', 'form', 'maxlength', 'minlength', 'name', 'placeholder',
    'readonly', 'required', 'rows', 'wrap'],
  button: ['command', 'commandfor', 'disabled', 'form', 'formaction', 'formenctype', 'formmethod', 'formnovalidate',
    'formtarget', 'name', 'popovertarget', 'popovertargetaction', 'type', 'value'],
  select: ['autocomplete', 'disabled', 'form', 'multiple', 'name', 'required', 'size'],
};

/* attribute-name rules for one element (see the header) */
export function attributeProblems(d) {
  const out = [];
  const wrapped = d.wraps ? NATIVE_ATTRS[d.wraps] : null;
  if (d.wraps && !wrapped) out.push(`@wraps ${d.wraps}: unknown native control (add it to NATIVE_ATTRS)`);
  for (const a of d.attributes) {
    const native = /^Native:/.test(a.description || '');
    const differs = /\(not the native [a-z-]+\)/.test(a.description || '');
    if (a.name.startsWith('data-')) out.push(`@attr ${a.name}: data-* belongs to the page author — use a plain name`);
    if (HTML_GLOBALS.has(a.name) && !native) out.push(`@attr ${a.name}: an HTML global attribute — rename it, or forward it with its native meaning ("- Native: …")`);
    if (wrapped?.includes(a.name) && !native && !differs) out.push(`@attr ${a.name}: also an attribute of the wrapped <${d.wraps}> — say "Native: …" (forwarded) or "(not the native ${a.name})"`);
    if (native && !HTML_GLOBALS.has(a.name) && !wrapped?.includes(a.name)) out.push(`@attr ${a.name}: "Native:" but it is neither a global nor an attribute of the wrapped control`);
  }
  return out;
}
