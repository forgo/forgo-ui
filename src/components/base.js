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
import { cssLength } from '../shared/css-length.js';
import { fromHost, showInvalid } from '../shared/describe.js';

/* ── Design tokens as adoptable stylesheet ───────────────────────── */

export const tokens = css`
  :host {
    /* Colors inherit from document-level CSS variables.
       Fallbacks match the dark theme defaults. */
    color: var(--forgo-fg, light-dark(#18181b, #fafafa));
    font-family: var(--forgo-font-sans, "Inter", system-ui, -apple-system, sans-serif);
    font-size: var(--forgo-font-size-sm, max(0.875rem, 14px));
    letter-spacing: var(--forgo-tracking, normal);
    line-height: var(--_size-line, 1.6);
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
   .sr — visually hidden, still read by assistive tech.
   Native controls take the page's letter spacing. */
export const utilityStyles = css`
  .sr {
    position: absolute; width: 1px; height: 1px; margin: -1px; padding: 0; border: 0;
    overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap;
  }
  button, input, textarea { letter-spacing: inherit; }
`;

/* ── Size vocabulary ─────────────────────────────────────────────────
   size="sm" | (md) | "lg" on any control, "xs" on things that sit
   inside controls (icons, badges). One scale for the library, so a row of
   analogous controls at one size lines up; components read the private
   --_size-* variables *behind* their own tier-3 names, e.g.
     min-height: var(--forgo-input-h, var(--_size-h, 32px));
   so --forgo-input-h still wins. A size word means one text size, in a
   control and out of it (--forgo-text-sm …); --_size-note is the step
   below, for hints, errors and chips; --_size-line a line height that is
   whole pixels at that size (a ratio, so larger words in it get more). Containers (toolbar, button) pass their
   size to unsized children by letting them inherit --_size-*. */
export const sizeStyles = css`
  :host {
    --_size-h: var(--forgo-control-h, 32px);
    --_size-pad: var(--forgo-space-3, 12px);
    --_size-text: var(--forgo-text-md, var(--forgo-font-size-sm, max(0.875rem, 14px)));
    --_size-note: var(--forgo-font-size-xs, max(0.8125rem, 13px));
    --_size-line: calc(22 / 14);
    --_size-glyph: var(--forgo-glyph-md, 16px);
  }
  :host([size="xs"]) {
    --_size-h: var(--forgo-control-h-xs, 22px);
    --_size-pad: var(--forgo-space-1, 4px);
    --_size-text: var(--forgo-text-xs, var(--forgo-font-size-2xs, max(0.75rem, 12px)));
    --_size-line: calc(19 / 12);
    --_size-note: var(--forgo-font-size-2xs, max(0.75rem, 12px));
    --_size-glyph: var(--forgo-glyph-xs, 12px);
  }
  :host([size="sm"]) {
    --_size-h: var(--forgo-control-h-sm, 28px);
    --_size-pad: var(--forgo-space-2, 8px);
    --_size-text: var(--forgo-text-sm, var(--forgo-font-size-xs, max(0.8125rem, 13px)));
    --_size-line: calc(21 / 13);
    --_size-note: var(--forgo-font-size-2xs, max(0.75rem, 12px));
    --_size-glyph: var(--forgo-glyph-sm, 14px);
  }
  :host([size="lg"]) {
    --_size-h: var(--forgo-control-h-lg, 40px);
    --_size-pad: var(--forgo-space-4, 16px);
    --_size-text: var(--forgo-text-lg, var(--forgo-font-size-base, max(1rem, 16px)));
    --_size-note: var(--forgo-font-size-sm, max(0.875rem, 14px));
    --_size-line: calc(26 / 16);
    --_size-glyph: var(--forgo-glyph-lg, 20px);
  }
`;

/** Inside a sized container: unsized slotted children take its size. */
export const sizeInheritStyles = css`
  ::slotted(:not([size])) {
    --_size-h: inherit; --_size-pad: inherit; --_size-text: inherit; --_size-note: inherit; --_size-line: inherit; --_size-glyph: inherit;
  }
`;

/* ── Reduced motion ──────────────────────────────────────────────────
   One switch for every component: with prefers-reduced-motion, transitions
   and animations settle at once (1ms, so transitionend/animationend still
   fire for code that waits on them). */
export const motionStyles = css`
  @media (prefers-reduced-motion: reduce) {
    :host, *, *::before, *::after {
      transition-duration: 1ms !important;
      animation-duration: 1ms !important;
      animation-iteration-count: 1 !important;
      scroll-behavior: auto !important;
    }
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
   (form-associated hosts get their <label>s from internals.labels).

   Order: host aria-label → the component's own `label` attribute (opt.
   `attr`) → <label for> → `fallback`. labelText() returns the text;
   syncLabel() writes it (or removes aria-label when there is none). */
export function labelText(host, internals, { attr, fallback = '' } = {}) {
  /* internals.labels throws unless the host is form-associated */
  const labels = internals && host.constructor.formAssociated ? [...internals.labels] : [];
  return (host.getAttribute('aria-label') || (attr && host.getAttribute(attr)) ||
    labels.map(l => l.textContent.replace(/\s+/g, ' ').trim()).filter(Boolean).join(' ') || fallback).trim();
}

export function syncLabel(host, internals, target, opts) {
  const text = labelText(host, internals, opts);
  if (text) target.setAttribute('aria-label', text);
  else target.removeAttribute('aria-label');
  fromHost(host, internals, target);              // aria-description and aria-invalid too
}

/* ── width attribute ─────────────────────────────────────────────────
   Fields fill their container by default; `width="200px"` (any CSS length)
   sizes the host instead. Components list 'width' in observedAttributes and
   call this from connected/attributeChanged. */
export function syncWidth(host) {
  const w = cssLength(host.getAttribute('width'));
  if (w) host.style.width = w;
  else host.style.removeProperty('width');
}

/* ── Submitting ──────────────────────────────────────────────────────
   Submit `form` as if `host`, a button of ours, were a browser's: its name and
   value go along, `submit` has a submitter, and formaction and the like count.
   Only a real button can be a submitter, so one stands in for it meanwhile. */
const SUBMITTER = ['name', 'value', 'formaction', 'formenctype', 'formmethod', 'formnovalidate', 'formtarget'];
export function submitAs(form, host) {
  const button = document.createElement('button');
  button.hidden = true;
  for (const name of SUBMITTER) if (host.hasAttribute(name)) button.setAttribute(name, host.getAttribute(name));
  form.append(button);
  try { form.requestSubmit(button); } finally { button.remove(); }
}

/* Enter in a text field presses its form's first submit button, ours or the
   browser's, so one that's disabled or busy stops it. The browser does that only
   for fields that are *form members*. A field inside a shadow root isn't (its
   form-associated host is), so text-entry components call this on a plain Enter.
   Without any such button the form is submitted all the same. */
export function implicitSubmit(internals) {
  const form = internals?.form;
  if (!form) return;
  const button = [...form.elements].find(el => el.type === 'submit');
  if (button) button.click();
  else form.requestSubmit();
}

/* ── Base class ──────────────────────────────────────────────────── */

/** The sheets every component shadow adopts (createShadow does it; classes
    that can't extend ForgoBase spread these themselves). */
export const baseSheets = [tokens, sizeStyles, disabledStyles, utilityStyles, motionStyles];

export class ForgoBase extends HTMLElement {
  constructor() {
    super();
    guardDisabled(this);
    liftUpgradeProps(this);
  }

  /* Attach shadow DOM with the shared sheets (tokens, disabled contract,
     utilities, reduced motion) + the component's own. `opts` go to
     attachShadow (e.g. { slotAssignment: 'manual' }). */
  createShadow(componentStyles, opts = {}) {
    this.attachShadow({ mode: 'open', ...opts });
    this.shadowRoot.adoptedStyleSheets = [...baseSheets, ...[componentStyles].flat().filter(Boolean)];
    return this.shadowRoot;
  }

  /* The library-wide presentation switches, as reflecting properties so
     frameworks and scripts can set them like any other property:
     size (the control scale — or, on forgo-drawer, its length), variant (how
     strong), intent (what it means) and color (a CSS color); see
     shared/look.js. null / '' removes the attribute. */
  get size() { return this.getAttribute('size'); }
  set size(v) { reflect(this, 'size', v); }
  get variant() { return this.getAttribute('variant'); }
  set variant(v) { reflect(this, 'variant', v); }
  get intent() { return this.getAttribute('intent'); }
  set intent(v) { reflect(this, 'intent', v); }
  get color() { return this.getAttribute('color'); }
  set color(v) { reflect(this, 'color', v); }
}

function reflect(el, name, v) {
  if (v == null || v === '') el.removeAttribute(name);
  else el.setAttribute(name, String(v));
}

/* ── Properties set before upgrade ───────────────────────────────────
   `document.createElement('forgo-x')` before the definition loads gives a
   plain element; `el.value = 'a'` then lands as an *own* property that
   would shadow the class accessor forever after upgrade. Lift such own
   properties off during construction and re-apply them through the real
   setters once the subclass constructor has built its DOM (a microtask
   later) — the property wins over any attribute, as for native elements. */
function liftUpgradeProps(el) {
  const pending = [];
  for (const key of Object.keys(el)) {
    let proto = Object.getPrototypeOf(el), d = null;
    while (proto && proto !== HTMLElement.prototype && !d) {
      d = Object.getOwnPropertyDescriptor(proto, key);
      proto = Object.getPrototypeOf(proto);
    }
    if (!d || !(d.get || d.set)) continue;      // not one of ours: leave it
    const v = el[key];
    delete el[key];                             // never shadow the accessor
    if (d.set) pending.push([key, v]);          // read-only: dropped, like native
  }
  if (pending.length) queueMicrotask(() => { for (const [k, v] of pending) el[k] = v; });
}

/* ── Form controls ───────────────────────────────────────────────────
   Every form-associated component extends this: ElementInternals, and the
   API a native control has (form, name, validity, checkValidity…). The
   component keeps its own formResetCallback / formStateRestoreCallback /
   formDisabledCallback and calls setFormValue + setValidity itself. */
export class FormControl extends ForgoBase {
  static formAssociated = true;

  constructor() {
    super();
    this._internals = this.attachInternals();
  }

  get form() { return this._internals.form; }
  get labels() { return this._internals.labels; }
  get name() { return this.getAttribute('name') || ''; }
  set name(v) { this.setAttribute('name', v); }
  get disabled() { return this.hasAttribute('disabled'); }
  set disabled(v) { this.toggleAttribute('disabled', !!v); }
  get required() { return this.hasAttribute('required'); }
  set required(v) { this.toggleAttribute('required', !!v); }
  get validity() { return this._internals.validity; }
  get validationMessage() { return this._internals.validationMessage; }
  get willValidate() { return this._internals.willValidate; }
  checkValidity() { return this._internals.checkValidity(); }
  reportValidity() { return this._internals.reportValidity(); }

  /**
   * One validity ladder result → validity (anchored to the inner control),
   * aria-invalid and :state(invalid). `valueMissing` alone (an untouched
   * required field) isn't shown as an error — like native :user-invalid.
   */
  _applyValidity(flags, message, anchor) {
    this._internals.setValidity(message ? flags : {}, message || '', anchor);
    const invalid = !!message && !flags.valueMissing;
    showInvalid(this, this._internals, anchor, invalid);
    return invalid;
  }

  /** setError() / clearError(): what's wrong, said by you. A <forgo-form-field> around it listens, and shows it instead. */
  _said(message) {
    this.dispatchEvent(new CustomEvent('error-change', { bubbles: true, detail: { message } }));
  }

  /** Fire `change` when the committed value moved (blur, Enter, pick…). */
  _commitChange(value) {
    if (this._committed === value) return false;
    this._committed = value;
    this.dispatchEvent(new Event('change', { bubbles: true }));
    return true;
  }

  /**
   * Properties set before the first build (createElement → el.value = x →
   * append): components build in connectedCallback and apply the attribute
   * default there, which would overwrite the property. Setters park the value
   * (`if (this._early('value', v)) return;`) and the first build replays it
   * after applying defaults (`this._replayEarly()`) — the property wins, as for
   * native elements. Components flag their first build with `_built`.
   */
  _early(name, v) {
    if (this._built) return false;
    (this._earlyProps ||= new Map()).set(name, v);
    return true;
  }

  _replayEarly() {
    const props = this._earlyProps;
    this._earlyProps = null;
    if (props) for (const [k, v] of props) this[k] = v;
  }

  /** Mirror `required` onto the inner control for AT. */
  _syncRequired(target) {
    if (this.required) target.setAttribute('aria-required', 'true');
    else target.removeAttribute('aria-required');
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
  root.adoptedStyleSheets = [tokens, motionStyles, ...componentStyles];
  return host;
}
