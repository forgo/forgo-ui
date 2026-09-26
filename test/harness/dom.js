/**
 * Shadow-aware DOM helpers shared by drivers, assertions and the a11y model.
 */

/** document.activeElement, descending through open shadow roots. */
export function deepActiveElement(doc = document) {
  let a = doc.activeElement;
  while (a?.shadowRoot?.activeElement) a = a.shadowRoot.activeElement;
  return a;
}

/** elementFromPoint, descending through open shadow roots. */
export function deepElementFromPoint(x, y, doc = document) {
  let el = doc.elementFromPoint(x, y);
  while (el?.shadowRoot) {
    /* A light-DOM text node slotted into the shadow tree retargets to the host;
       the topmost element *inside* the shadow root is its real flat-tree parent. */
    const root = el.shadowRoot;
    const inner = root.elementsFromPoint(x, y).find(n => n.getRootNode() === root);
    if (!inner) break;
    el = inner;
  }
  return el;
}

/**
 * Resolve a target to an element:
 *   element | 'css selector' (document) | [host, 'selector in host.shadowRoot', …]
 */
export function resolve(target, root = document) {
  if (typeof target === 'function') target = target();
  if (Array.isArray(target)) {
    let el = typeof target[0] === 'string' ? root.querySelector(target[0]) : target[0];
    for (const sel of target.slice(1)) el = el?.shadowRoot?.querySelector(sel) ?? el?.querySelector(sel);
    return el || null;
  }
  if (typeof target === 'string') return root.querySelector(target);
  return target || null;
}

/** querySelector that pierces every open shadow root (depth-first). */
export function deepQuery(selector, root = document) {
  return deepQueryAll(selector, root)[0] || null;
}
export function deepQueryAll(selector, root = document) {
  const out = [];
  const visit = node => {
    for (const el of node.querySelectorAll('*')) {
      if (el.matches(selector)) out.push(el);
      if (el.shadowRoot) visit(el.shadowRoot);
    }
  };
  visit(root);
  return out;
}

/** Composed parent: parentNode, crossing slot assignment and shadow boundaries. */
export function composedParent(node) {
  if (node.assignedSlot) return node.assignedSlot;
  const p = node.parentNode;
  return p instanceof ShadowRoot ? p.host : p;
}

/** Center of the element's first client rect, in this document's viewport. */
export function centerOf(el) {
  const r = el.getBoundingClientRect();
  return { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2), rect: r };
}

export function isVisible(el) {
  if (!el?.isConnected) return false;
  /* display:contents boxes (slots, wrappers) have no box of their own */
  if (getComputedStyle(el).display === 'contents') {
    const p = composedParent(el);
    return !(p instanceof Element) || isVisible(p);
  }
  if (typeof el.checkVisibility === 'function')
    return el.checkVisibility({ opacityProperty: false, visibilityProperty: true });
  const r = el.getBoundingClientRect();
  return r.width > 0 || r.height > 0;
}

/* ── focus order ─────────────────────────────────────────────────────── */

const FOCUSABLE_SEL = 'a[href],area[href],button,input:not([type=hidden]),select,textarea,iframe,summary,[tabindex],[contenteditable=""],[contenteditable=true]';

export function isFocusable(el) {
  if (!(el instanceof Element) || !isVisible(el) || isInertOrDisabled(el)) return false;
  if (el.matches(FOCUSABLE_SEL)) return true;
  return false;
}

export function isTabbable(el) {
  return isFocusable(el) && el.tabIndex >= 0;
}

function isInertOrDisabled(el) {
  if (el.closest('[inert]')) return true;
  for (let n = el; n; n = composedParent(n)) if (n instanceof Element && n.inert) return true;
  if ('disabled' in el && el.disabled && /^(BUTTON|INPUT|SELECT|TEXTAREA|OPTGROUP|OPTION|FIELDSET)$/.test(el.tagName)) return true;
  if (el.matches?.(':disabled')) return true;
  return false;
}

/**
 * Sequential focus navigation order over the *flattened* tree: shadow roots
 * are entered at the host's position, slots expand to their assigned nodes.
 * Positive tabindex is ordered first, per HTML.
 */
export function tabOrder(root = document.body) {
  const seq = [];
  const walk = node => {
    const kids = node instanceof HTMLSlotElement
      ? (node.assignedElements({ flatten: true }).length ? node.assignedElements({ flatten: true }) : [...node.children])
      : [...(node.shadowRoot ? node.shadowRoot.children : node.children)];
    for (const k of kids) {
      if (k.localName === 'template' || k.localName === 'script' || k.localName === 'style') continue;
      if (isTabbable(k) && !(k.shadowRoot?.delegatesFocus)) seq.push(k);
      walk(k);
    }
  };
  walk(root);
  const pos = seq.filter(e => e.tabIndex > 0).sort((a, b) => a.tabIndex - b.tabIndex);
  return [...pos, ...seq.filter(e => e.tabIndex === 0)];
}

/* ── description for logs ────────────────────────────────────────────── */

/** Short, human description: <forgo-checkbox name=a> › button.control "Accept" */
export function describe(el) {
  if (!el) return '(none)';
  if (!(el instanceof Element)) return String(el);
  const parts = [];
  let n = el;
  while (n) {
    parts.unshift(tagOf(n));
    const root = n.getRootNode();
    n = root instanceof ShadowRoot ? root.host : null;
  }
  const text = (el.shadowRoot ? '' : el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 24);
  return parts.join(' › ') + (text ? ` "${text}"` : '');
}

function tagOf(el) {
  let s = el.localName;
  if (el.id) s += '#' + el.id;
  else if (el.classList.length) s += '.' + [...el.classList].slice(0, 2).join('.');
  const name = el.getAttribute('name');
  if (name) s += `[name=${name}]`;
  return el.localName.includes('-') ? `<${s}>` : s;
}
