/**
 * Accessibility model — dependency-free.
 *
 *   ax(el, driver)  → { role, name, description, disabled, focusable, checked,
 *                       expanded, pressed, selected, invalid, required, hidden }
 *     Trusted driver: read from Chrome's real accessibility tree (ground truth).
 *     Otherwise: computed here — a pragmatic subset of ARIA role mapping and
 *     accname-1.2, aware of shadow roots, slots and ElementInternals.
 *
 *   audit(root)     → [{ el, rule, message }] structural problems in a subtree:
 *     interactive elements without names, dangling idrefs, missing required
 *     states, focusable content hidden from AT.
 *
 * ElementInternals can't be read from outside an element, so installInternalsProbe()
 * wraps attachInternals in the test frame (only) to remember each element's
 * internals. Call it before any component module loads.
 */
import { composedParent, isFocusable, isVisible } from './dom.js';

const internalsOf = new WeakMap();

export function installInternalsProbe() {
  const orig = HTMLElement.prototype.attachInternals;
  if (orig.__forgoProbe) return;
  HTMLElement.prototype.attachInternals = function () {
    const i = orig.call(this);
    internalsOf.set(this, i);
    return i;
  };
  HTMLElement.prototype.attachInternals.__forgoProbe = true;
}

export function getInternals(el) { return internalsOf.get(el) || null; }

/* ── public API ──────────────────────────────────────────────────────── */

export async function ax(el, driver) {
  if (driver?.ax) return normalizeCdp(await driver.ax(el));
  return computeAx(el);
}

export function computeAx(el) {
  const role = roleOf(el);
  return {
    role,
    name: accessibleName(el),
    description: description(el),
    disabled: isDisabled(el),
    focusable: isFocusable(el),
    checked: stateOf(el, 'checked'),
    expanded: stateOf(el, 'expanded'),
    pressed: stateOf(el, 'pressed'),
    selected: stateOf(el, 'selected'),
    invalid: stateOf(el, 'invalid') === true,
    required: stateOf(el, 'required') === true || !!el.required,
    hidden: isHiddenFromAT(el),
  };
}

/* Chrome's internal AX role names that differ from their ARIA role. */
const CHROME_ROLES = { image: 'img', none: 'none', genericContainer: 'generic', paragraph: 'paragraph',
  labelText: 'generic', staticText: 'text', rootWebArea: 'document', popUpButton: 'combobox', textField: 'textbox' };

/* CDP Accessibility.AXNode → same shape as computeAx. */
function normalizeCdp(n) {
  if (!n) return { role: 'none', name: '', hidden: true };
  const role = n.role?.value || 'none';
  n = { ...n, role: { value: CHROME_ROLES[role] || role } };
  const prop = k => n.properties?.find(p => p.name === k)?.value?.value;
  const tri = v => v === 'true' ? true : v === 'false' ? false : v;
  return {
    role: n.role?.value || 'none',
    name: n.name?.value || '',
    description: n.description?.value || '',
    disabled: !!prop('disabled'),
    focusable: !!prop('focusable'),
    checked: tri(prop('checked')),
    expanded: prop('expanded'),
    pressed: tri(prop('pressed')),
    selected: prop('selected'),
    invalid: !!prop('invalid') && prop('invalid') !== 'false',
    required: !!prop('required'),
    hidden: !!n.ignored,
  };
}

/* ── role ────────────────────────────────────────────────────────────── */

const INPUT_ROLES = {
  button: 'button', submit: 'button', reset: 'button', image: 'button',
  checkbox: 'checkbox', radio: 'radio', range: 'slider', number: 'spinbutton',
  search: 'searchbox', email: 'textbox', tel: 'textbox', text: 'textbox', url: 'textbox', password: 'textbox',
};

export function roleOf(el) {
  const explicit = el.getAttribute('role')?.trim().split(/\s+/)[0];
  if (explicit) return explicit;
  const ir = getInternals(el)?.role;
  if (ir) return ir;
  switch (el.localName) {
    case 'button': case 'summary': return 'button';
    case 'a': return el.hasAttribute('href') ? 'link' : 'generic';
    case 'input': return el.type === 'hidden' ? 'none' : (INPUT_ROLES[el.type] || 'textbox');
    case 'textarea': return 'textbox';
    case 'select': return el.multiple || el.size > 1 ? 'listbox' : 'combobox';
    case 'option': return 'option';
    case 'img': return el.getAttribute('alt') === '' ? 'presentation' : 'img';
    case 'h1': case 'h2': case 'h3': case 'h4': case 'h5': case 'h6': return 'heading';
    case 'ul': case 'ol': return 'list';
    case 'li': return 'listitem';
    case 'dialog': return 'dialog';
    case 'nav': return 'navigation';
    case 'main': return 'main';
    case 'form': return 'form';
    case 'fieldset': return 'group';
    case 'table': return 'table';
    case 'progress': return 'progressbar';
    case 'meter': return 'meter';
    case 'output': return 'status';
    case 'hr': return 'separator';
    case 'label': case 'span': case 'div': case 'slot': return 'generic';
    default: return 'generic';
  }
}

const NAME_FROM_CONTENT = new Set(['button', 'checkbox', 'radio', 'link', 'tab', 'menuitem', 'menuitemcheckbox',
  'menuitemradio', 'option', 'switch', 'heading', 'cell', 'gridcell', 'columnheader', 'rowheader', 'tooltip', 'treeitem', 'row']);

const INTERACTIVE = new Set(['button', 'checkbox', 'radio', 'link', 'tab', 'menuitem', 'menuitemcheckbox', 'menuitemradio',
  'option', 'switch', 'textbox', 'searchbox', 'combobox', 'listbox', 'slider', 'spinbutton', 'treeitem', 'gridcell']);

const REQUIRED_STATES = {
  checkbox: ['aria-checked'], switch: ['aria-checked'], menuitemcheckbox: ['aria-checked'], menuitemradio: ['aria-checked'],
  radio: ['aria-checked'], combobox: ['aria-expanded'], tab: ['aria-selected'],
  slider: ['aria-valuenow'], scrollbar: ['aria-valuenow', 'aria-controls'],
};

/* ── name & description (accname subset) ─────────────────────────────── */

export function accessibleName(el, visited = new Set()) {
  if (!el || visited.has(el)) return '';
  visited.add(el);
  const ids = el.getAttribute('aria-labelledby');
  if (ids) {
    const txt = idrefs(el, ids).map(n => textAlternative(n, visited, true)).join(' ').trim();
    if (txt) return squash(txt);
  }
  const label = el.getAttribute('aria-label') || getInternals(el)?.ariaLabel;
  if (label?.trim()) return squash(label);

  const native = nativeName(el, visited);
  if (native) return squash(native);

  if (NAME_FROM_CONTENT.has(roleOf(el))) {
    const txt = contentText(el, visited);
    if (txt.trim()) return squash(txt);
  }
  const title = el.getAttribute('title');
  if (title?.trim()) return squash(title);
  if (el.localName === 'input' || el.localName === 'textarea') return squash(el.getAttribute('placeholder') || '');
  return '';
}

function nativeName(el, visited) {
  /* internals.labels throws unless the element is form-associated */
  const labels = el.labels ?? (el.constructor.formAssociated ? getInternals(el)?.labels : null);
  if (labels?.length) return [...labels].map(l => contentText(l, visited, el)).join(' ');
  if (el.localName === 'input' && /^(button|submit|reset)$/.test(el.type))
    return el.value || (el.type === 'submit' ? 'Submit' : el.type === 'reset' ? 'Reset' : '');
  if (el.localName === 'img') return el.getAttribute('alt') || '';
  if (el.localName === 'fieldset') return el.querySelector(':scope > legend')?.textContent || '';
  return '';
}

function textAlternative(node, visited, fromRef) {
  if (node.nodeType === Node.TEXT_NODE) return node.textContent;
  if (!(node instanceof Element)) return '';
  if (!fromRef && isHiddenFromAT(node)) return '';
  const aria = node.getAttribute('aria-label');
  if (aria?.trim()) return aria;
  if (node.localName === 'input' && /^(text|search|email|url|tel|number)?$/.test(node.type)) return node.value;
  const native = nativeName(node, visited);
  if (native && node.localName !== 'label') return native;
  return contentText(node, visited);
}

/* Text of the flattened subtree: shadow roots, slots → assigned nodes. */
function contentText(el, visited, skip) {
  let out = '';
  const kids = el instanceof HTMLSlotElement
    ? (el.assignedNodes({ flatten: true }).length ? el.assignedNodes({ flatten: true }) : [...el.childNodes])
    : [...(el.shadowRoot ? el.shadowRoot.childNodes : el.childNodes)];
  for (const k of kids) {
    if (k === skip) continue;
    if (k instanceof Element && (k.localName === 'style' || k.localName === 'script' || k.localName === 'template')) continue;
    const t = textAlternative(k, visited, false);
    if (t) out += (k instanceof Element && getComputedStyle(k).display !== 'inline' ? ` ${t} ` : t);
  }
  return out;
}

function description(el) {
  const ids = el.getAttribute('aria-describedby');
  if (ids) return squash(idrefs(el, ids).map(n => n.textContent).join(' '));
  return squash(el.getAttribute('aria-description') || getInternals(el)?.ariaDescription || '');
}

function idrefs(el, list) {
  const root = el.getRootNode();
  return list.trim().split(/\s+/).map(id => root.getElementById?.(id) || root.querySelector?.(`#${CSS.escape(id)}`)).filter(Boolean);
}

const squash = s => s.replace(/\s+/g, ' ').trim();

/* ── states ──────────────────────────────────────────────────────────── */

const INTERNALS_PROP = { checked: 'ariaChecked', expanded: 'ariaExpanded', pressed: 'ariaPressed',
  selected: 'ariaSelected', invalid: 'ariaInvalid', required: 'ariaRequired', disabled: 'ariaDisabled' };

function stateOf(el, name) {
  let v = el.getAttribute(`aria-${name}`);
  if (v == null) v = getInternals(el)?.[INTERNALS_PROP[name]] ?? null;
  if (v == null && name === 'checked' && el.localName === 'input' && /^(checkbox|radio)$/.test(el.type))
    return el.indeterminate ? 'mixed' : el.checked;
  if (v == null && name === 'selected' && el.localName === 'option') return el.selected;
  if (v == null) return undefined;
  return v === 'true' ? true : v === 'false' ? false : v;
}

export function isDisabled(el) {
  if (el.matches(':disabled')) return true;
  for (let n = el; n; n = composedParent(n)) {
    if (!(n instanceof Element)) continue;
    if (n.getAttribute('aria-disabled') === 'true' || getInternals(n)?.ariaDisabled === 'true') return true;
  }
  return false;
}

export function isHiddenFromAT(el) {
  for (let n = el; n; n = composedParent(n)) {
    if (!(n instanceof Element)) continue;
    if (n.getAttribute('aria-hidden') === 'true' || n.inert || n.hidden) return true;
  }
  return !isVisible(el);
}

/* ── audit ───────────────────────────────────────────────────────────── */

/** Walk the composed subtree (incl. shadow roots) and report structural a11y problems. */
export function audit(root) {
  const problems = [];
  const report = (el, rule, message) => problems.push({ el, rule, message });
  const visit = node => {
    for (const el of node.querySelectorAll('*')) {
      check(el);
      if (el.shadowRoot) visit(el.shadowRoot);
    }
  };
  const check = el => {
    const role = roleOf(el);
    const hidden = isHiddenFromAT(el);
    if (hidden && isFocusable(el) && el.tabIndex >= 0 && el.closest('[aria-hidden="true"]'))
      report(el, 'focusable-hidden', 'tabbable element inside aria-hidden');
    if (hidden) return;
    if (INTERACTIVE.has(role) && !accessibleName(el))
      report(el, 'name', `${role} has no accessible name`);
    for (const attr of ['aria-labelledby', 'aria-describedby', 'aria-controls', 'aria-activedescendant', 'aria-owns']) {
      const v = el.getAttribute(attr);
      if (!v) continue;
      const found = idrefs(el, v);
      if (found.length < v.trim().split(/\s+/).length)
        report(el, 'idref', `${attr}="${v}" does not resolve within its tree scope`);
    }
    if (el.hasAttribute('role'))
      for (const req of REQUIRED_STATES[role] || [])
        if (!el.hasAttribute(req)) report(el, 'required-state', `role=${role} requires ${req}`);
  };
  if (root.shadowRoot) visit(root.shadowRoot);
  check(root);
  visit(root);
  return problems;
}
