/**
 * Ordinary HTML, set in the theme's type: headings, paragraphs, lists, quotes, code, keys,
 * pictures and simple tables. For articles, help, and whatever a CMS or Markdown gives you.
 *
 *   <forgo-prose>
 *     <h1>Bread</h1>
 *     <p>Flour, water, salt, and <a href="/time">time</a>.</p>
 *   </forgo-prose>
 *
 * Your HTML stays where it is, in the page: search engines and screen readers read it as
 * always, and it's there before any script. The component adds one stylesheet to the page
 * (or to the shadow root it's in) that reaches only its own content, and stops at any other
 * forgo element inside it and at anything with class="not-prose".
 *
 * @tag forgo-prose
 * @attr {'sm'|'md'} [size=md] - sm: small print, and text beside controls.
 * @attr {string} measure - The longest a line may get: "60" (characters), any CSS length, or "none" (default: 68 characters; pictures, code and tables may be wider).
 * @attr {boolean} lede - The first paragraph is an introduction, a little larger.
 * @slot - Your HTML.
 */
import { ForgoBase, css } from '../base.js';
import { cssLength } from '../../shared/css-length.js';
import { type } from '../../shared/type.js';
import { kbdStyles, panel } from '../../shared/kinds.js';
import { focusRing, rest, text } from '../../shared/look.js';
import { radiusBox } from '../../shared/shape.js';

const FG = 'var(--forgo-fg, light-dark(#18181b, #fafafa))', FG2 = 'var(--forgo-fg-2, light-dark(#52525b, #a1a1aa))', MUTED = 'var(--forgo-fg-muted, light-dark(#66666f, #8a8a94))';
const BORDER = 'var(--forgo-border, light-dark(#e0e0e4, #27272a))', SURFACE = 'var(--forgo-surface, light-dark(#f1f1f4, #1a1a1f))';
const MONO = 'var(--forgo-font-mono, "SF Mono", "Cascadia Code", "Fira Code", ui-monospace, monospace)';

/* where it stops: our own elements that hold your HTML (CSS can't say "any custom element"), and .not-prose */
export const STOPS = ['accordion', 'accordion-item', 'alert', 'avatar-group', 'badge', 'breadcrumbs', 'button', 'card', 'checkbox', 'command', 'context-menu', 'copy-button', 'drawer', 'empty', 'file-drop', 'form-field', 'kbd', 'layout', 'menu', 'menu-item', 'modal', 'popover',
  'nav', 'nav-group', 'scroll-area', 'skeleton', 'slider', 'splitter', 'step', 'steps', 'switch', 'tab', 'tabs-box', 'tabs-folder', 'tabs-line', 'toolbar', 'tooltip', 'tree', 'tree-item'].map(t => `forgo-${t}`);

const GAP = 'var(--_gap, 1.15em)';
/* Selectors no stronger than an element's name, so any class of yours wins. The space between blocks is set from
   outside the scope: components stand off from the text too, also on a page that resets every margin */
const SHEET = `forgo-prose > :where(:not(:first-child)) { margin-block-start: ${GAP}; }
@scope (forgo-prose) to (${STOPS.join(', ')}, .not-prose) {
  :is(h1, h2, h3, h4, h5, h6, p, ul, ol, dl, dd, blockquote, pre, figure, table, hr) { margin: 0; }
  :is(h1, h2, h3, h4, p, ul, ol, dl, blockquote) { max-width: var(--_measure, 68ch); }
  :where(:scope) > * + :not(z), blockquote > * + *, li > p + p, dd > * + * { margin-block-start: ${GAP}; }
  h1 { ${type('title')} color: ${FG}; text-wrap: balance; }
  h2 { ${type('heading')} color: ${FG}; text-wrap: balance; }
  h3 { ${type('subheading')} color: ${FG}; }
  :is(h4, h5, h6) { ${type('small')} font-weight: 600; color: ${FG}; }
  /* more room above a heading than below: it belongs to what follows */
  :where(:scope) > * + h2 { margin-block-start: calc(${GAP} * 2.2); }
  :where(:scope) > * + h3 { margin-block-start: calc(${GAP} * 1.6); }
  :where(:scope) > :is(h1, h2, h3, h4) + * { margin-block-start: calc(${GAP} * 0.5); }
  :where(:scope) > :is(h1, h2) + :is(h2, h3) { margin-block-start: ${GAP}; }
  :is(p, li, dd, dt) { text-wrap: pretty; }
  :where(:scope[lede]) > p:first-of-type { ${type('lede')} }
  a { color: var(--forgo-prose-link-fg, ${text('accent')}); text-decoration: underline; text-decoration-thickness: from-font; text-underline-offset: 0.18em; text-decoration-color: color-mix(in srgb, currentColor 40%, transparent); }
  a:hover { text-decoration-color: currentColor; }
  a:focus-visible { ${focusRing()} border-radius: 2px; }
  :is(strong, b, dt) { font-weight: 650; color: ${FG}; }
  :is(ul, ol) { padding-inline-start: 1.4em; }
  li + li { margin-block-start: 0.35em; }
  li > :is(ul, ol) { margin-block-start: 0.35em; }
  li::marker { color: ${MUTED}; }
  dd { margin-inline-start: 1.4em; }
  dd + dt { margin-block-start: 0.8em; }
  blockquote { padding-inline-start: 1.1em; border-inline-start: 3px solid var(--forgo-prose-quote-border, ${BORDER}); color: ${FG}; }
  hr { height: 0; border: 0; border-block-start: var(--forgo-border-width, 1px) solid ${BORDER}; margin-block: calc(${GAP} * 1.8) !important; }
  code { padding: 0.12em 0.35em; border-radius: min(${radiusBox}, 0.35em); background: var(--forgo-prose-code-bg, ${SURFACE}); color: var(--forgo-prose-code-fg, ${FG}); font-family: ${MONO}; font-size: max(12px, 0.88em); overflow-wrap: anywhere; }
  pre { padding: 0.9em 1.1em; overflow: auto; border-radius: ${radiusBox}; background: ${panel.page}; border: 0 solid ${panel.border}; border-width: ${panel.borderWidth}; line-height: 1.6; }
  pre code { padding: 0; background: none; overflow-wrap: normal; }
  ${kbdStyles('kbd')}
  :is(img, video, svg) { max-width: 100%; height: auto; border-radius: ${radiusBox}; }
  figcaption { ${type('small')} color: ${MUTED}; margin-block-start: 0.6em; }
  table { border-collapse: collapse; font-size: 0.94em; }
  :is(th, td) { padding: 0.5em 1em 0.5em 0; text-align: start; vertical-align: top; border-block-end: var(--forgo-border-width, 1px) solid ${BORDER}; }
  th { font-weight: 600; color: ${MUTED}; font-size: 0.9em; }
  small { font-size: max(12px, 0.86em); color: ${MUTED}; }
}`;

const styles = css`
  :host { display: block; min-width: 0; color: ${FG2}; ${type('body')} overflow-wrap: break-word; --_gap: var(--forgo-prose-gap, 1.15em); }
  :host([size="sm"]) { ${type('small')} --_gap: var(--forgo-prose-gap, 0.8em); }
  :host([hidden]) { display: none; }
`;

/* one sheet for each page or shadow root, for as long as there's prose in it */
const roots = new WeakMap(), sheets = new WeakMap();
function dress(root, by) {
  const n = (roots.get(root) ?? 0) + by;
  roots.set(root, n);
  const doc = root.ownerDocument ?? root;
  if (!sheets.has(doc)) { const s = new doc.defaultView.CSSStyleSheet(); s.replaceSync(SHEET); sheets.set(doc, s); }
  const sheet = sheets.get(doc), on = root.adoptedStyleSheets.includes(sheet);
  if (n > 0 && !on) root.adoptedStyleSheets = [sheet, ...root.adoptedStyleSheets];
  else if (n <= 0 && on) root.adoptedStyleSheets = root.adoptedStyleSheets.filter(s => s !== sheet);
}

export class ForgoProse extends ForgoBase {
  static observedAttributes = ['measure'];

  constructor() {
    super();
    this.createShadow(styles).innerHTML = '<slot></slot>';
    this._line = new CSSStyleSheet();
    this.shadowRoot.adoptedStyleSheets = [...this.shadowRoot.adoptedStyleSheets, this._line];
  }

  connectedCallback() { this._root = this.getRootNode(); if (this._root.adoptedStyleSheets) dress(this._root, 1); this._measure(); }
  disconnectedCallback() { if (this._root?.adoptedStyleSheets) dress(this._root, -1); this._root = null; }
  attributeChangedCallback() { this._measure(); }

  _measure() {
    const said = this.getAttribute('measure')?.trim(), length = said === 'none' ? 'none' : /^\d+$/.test(said ?? '') ? `${said}ch` : cssLength(said ?? '');
    this._line.replaceSync(length ? `:host { --_measure: ${length}; }` : '');
  }
}

customElements.define('forgo-prose', ForgoProse);
