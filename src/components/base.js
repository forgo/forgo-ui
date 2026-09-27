/**
 * forgo web components — base module
 *
 * Shared utilities, base class, and design tokens for all components.
 * Every component imports from here. No external dependencies.
 */

/* ── Tagged template: CSS → CSSStyleSheet ────────────────────────── */

export function css(strings, ...values) {
  const text = String.raw(strings, ...values);
  const sheet = new CSSStyleSheet();
  sheet.replaceSync(text);
  return sheet;
}

/* ── Tagged template: HTML → string ──────────────────────────────── */

export function html(strings, ...values) {
  return strings.reduce((result, str, i) => {
    const val = values[i];
    return result + str + (val !== undefined && val !== null ? String(val) : '');
  }, '');
}

/* ── HTML escape ─────────────────────────────────────────────────── */
/* Single source of truth lives in shared/escape.js; re-exported here so
   components can keep importing `esc` from the base module. */

export { esc } from '../shared/escape.js';

/* ── Design tokens as adoptable stylesheet ───────────────────────── */

export const tokens = css`
  :host {
    /* Colors inherit from document-level CSS variables.
       Fallbacks match the dark theme defaults. */
    color: var(--forgo-color-fg, #fafafa);
    font-family: var(--forgo-font-sans, "Inter", system-ui, -apple-system, sans-serif);
    font-size: var(--forgo-text-sm, 0.8125rem);
    line-height: 1.6;
    -webkit-font-smoothing: antialiased;
  }
`;

/* ── Disabled contract ───────────────────────────────────────────────
   One implementation for every component (see CLAUDE.md):
   - the host shows the not-allowed cursor and dims; inner parts drop
     pointer events so the pointer always lands on the host (a host with
     pointer-events:none could never show a cursor)
   - clicks are swallowed in the capture phase (guardDisabled)
   - :host(:disabled) also matches form-associated hosts disabled by an
     ancestor <fieldset disabled>
   Components still remove their inner focusables from the tab order and
   expose the state to AT (native `disabled` or aria-disabled). */

export const disabledStyles = css`
  :host([disabled]), :host(:disabled) {
    cursor: var(--forgo-disabled-cursor, not-allowed);
    opacity: var(--forgo-disabled-opacity, 0.5);
  }
  :host([disabled]) *, :host(:disabled) *,
  :host([disabled]) ::slotted(*), :host(:disabled) ::slotted(*) {
    pointer-events: none;
  }
`;

/* ── Utilities available in every component shadow ──────────────────
   .sr — visually hidden, still read by assistive tech. */
export const utilityStyles = css`
  .sr {
    position: absolute; width: 1px; height: 1px; margin: -1px; padding: 0; border: 0;
    overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap;
  }
`;

/** Disabled by attribute, or (form-associated) by a disabled fieldset. */
export function isDisabled(el) {
  return el.hasAttribute('disabled') || el.matches(':disabled');
}

/** Swallow pointer activation on a disabled host before any listener sees it. */
export function guardDisabled(host) {
  const block = e => {
    if (!isDisabled(host)) return;
    e.preventDefault();
    e.stopImmediatePropagation();
  };
  for (const type of ['click', 'dblclick', 'auxclick', 'mousedown', 'pointerdown'])
    host.addEventListener(type, block, { capture: true });
}

/* ── Label forwarding ────────────────────────────────────────────────
   <label for> and aria-label name the *host*; the focusable control lives
   in the shadow root, where those associations can't reach. Mirror the
   host's name onto the inner control. `internals` is optional
   (form-associated hosts get their <label>s from internals.labels). */
export function syncLabel(host, internals, target) {
  /* internals.labels throws unless the host is form-associated */
  const labels = internals && host.constructor.formAssociated ? [...internals.labels] : [];
  const text = (host.getAttribute('aria-label') ||
    labels.map(l => l.textContent.replace(/\s+/g, ' ').trim()).filter(Boolean).join(' ')).trim();
  if (text) target.setAttribute('aria-label', text);
  else target.removeAttribute('aria-label');
}

/* ── width attribute ─────────────────────────────────────────────────
   Fields fill their container by default; `width="200px"` (any CSS length)
   sizes the host instead. Components list 'width' in observedAttributes and
   call this from connected/attributeChanged. */
export function syncWidth(host) {
  const w = host.getAttribute('width');
  if (w) host.style.width = /^\d+(\.\d+)?$/.test(w) ? w + 'px' : w;
  else host.style.removeProperty('width');
}

/* ── Implicit submission ─────────────────────────────────────────────
   Enter in a text field submits its form — but only for fields that are
   *form members*. A field inside a shadow root isn't (its form-associated
   host is), so text-entry components call this on a plain Enter. Goes
   through requestSubmit(), so validation and the submit event run. */
export function implicitSubmit(internals) {
  internals?.form?.requestSubmit();
}

/* ── Base class ──────────────────────────────────────────────────── */

export class ForgoBase extends HTMLElement {
  constructor() {
    super();
    guardDisabled(this);
  }

  /* Attach shadow DOM with shared tokens + the disabled contract */
  createShadow(componentStyles) {
    this.attachShadow({ mode: 'open' });
    const sheets = [tokens, disabledStyles, utilityStyles];
    if (componentStyles) sheets.push(componentStyles);
    this.shadowRoot.adoptedStyleSheets = sheets;
    return this.shadowRoot;
  }
}

/* ── Self-shadowed floating panel host ───────────────────────────────
   Floating panels (menus, popovers, tooltips, combo dropdowns) are
   appended to document.body to escape stacking contexts. Giving each its
   own shadow root keeps it self-styled (no global CSS) while still
   inheriting the page's --forgo-* tokens across the shadow boundary.

   Returns the host element; render panel content into host.shadowRoot.
   Style the host with `:host` / `:host(.open)` in the supplied sheet. */
export function panelHost(...componentStyles) {
  const host = document.createElement('div');
  const root = host.attachShadow({ mode: 'open' });
  root.adoptedStyleSheets = [tokens, ...componentStyles];
  return host;
}
