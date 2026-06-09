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

/* ── Base class ──────────────────────────────────────────────────── */

export class ForgoBase extends HTMLElement {
  /* Attach shadow DOM with shared tokens */
  createShadow(componentStyles) {
    this.attachShadow({ mode: 'open' });
    const sheets = [tokens];
    if (componentStyles) sheets.push(componentStyles);
    this.shadowRoot.adoptedStyleSheets = sheets;
    return this.shadowRoot;
  }
}
