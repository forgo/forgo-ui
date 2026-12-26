/**
 * A code block with a language label, optional line numbers and a copy button.
 *
 *   <forgo-code language="js" code="const x = 1;"></forgo-code>
 *   <forgo-code language="html"><template><forgo-badge>New</forgo-badge></template></forgo-code>
 *   el.highlighter = (text, language) => nodes;   // Node / DocumentFragment / Node[]
 *
 * Source: the `code` attribute, else a child <template>'s content, else the
 * element's text — trimmed and dedented, so markup can be indented naturally.
 * Highlighting is opt-in and never parses HTML strings: a highlighter returns
 * nodes, which are appended as-is. `highlight` uses the library's own
 * tokenizers (html — with embedded css / js —, css, js), loaded on first use;
 * nothing external is ever fetched, and a `highlighter` function of your own
 * (any library) wins. Its `colors` ({ foreground, background }), if it has them,
 * are the block's: a theme's own. forgo-rust's `highlighter({ theme })` gives one
 * for VS Code's languages and themes.
 *
 * @tag forgo-code
 * @attr {string} code - The source text.
 * @attr {string} language - Shown in the header; picks the built-in highlighter.
 * @attr {boolean} line-numbers - Show a line-number gutter.
 * @attr {boolean} wrap - Soft-wrap long lines.
 * @attr {boolean} no-copy - Hide the copy button.
 * @attr {boolean} highlight - Syntax-highlight with the built-in tokenizer for `language`.
 * @attr {string} label - Accessible name of the code region.
 * @prop {string} code - The source text.
 * @prop {Function} highlighter - (text, language) → Node | Node[]; wins over the built-in one.
 * @event copy - Copied (detail { text }).
 * @event copy-error - Copying failed.
 * @csspart frame - The outer box.
 * @csspart header - The language / copy bar.
 * @csspart language - The language label.
 * @csspart copy - The copy button.
 * @csspart pre - The scrolling <pre>.
 * @csspart gutter - Line numbers.
 * @csspart code - The <code>.
 */
import { ForgoBase, css } from '../base.js';
import { renderIcon } from '../icon/registry.js';
import { copyWithFeedback } from '../../shared/clipboard.js';
import { dedent } from '../../shared/text.js';
import { loadHighlighter } from './highlighters.js';
import { ring, syntax, syntaxStyles, text } from '../../shared/look.js';
import { panelPad, space, trim } from '../../shared/shape.js';

const BUILTIN = new Map();   // language → highlighter (null: none for it)

const styles = css`
  :host { display: block; min-width: 0; }
  .frame {
    position: relative; border-radius: var(--forgo-code-radius, var(--forgo-radius-panel, 4px));
    background: var(--_bg, var(--forgo-code-bg, var(--forgo-bg, light-dark(#ffffff, #09090b))));
    border: var(--forgo-border-width, 1px) solid var(--_edge, var(--forgo-code-border, var(--forgo-border, light-dark(#e0e0e4, #27272a))));
  }
  .header { display: flex; align-items: center; justify-content: space-between; min-height: var(--forgo-control-h, 32px); padding: 0 ${panelPad(space(4))} 0 ${panelPad(space(12))}; border-bottom: var(--forgo-border-width, 1px) solid var(--_edge, var(--forgo-code-border, var(--forgo-border, light-dark(#e0e0e4, #27272a)))); }
  .lang { font-size: var(--forgo-font-size-2xs, 0.75rem); font-family: var(--forgo-font-mono, "SF Mono", "Cascadia Code", "Fira Code", ui-monospace, monospace); text-transform: uppercase; letter-spacing: .06em; color: var(--_dim, var(--forgo-fg-muted, light-dark(#66666f, #8a8a94))); }
  :host(:not([language])) .header:not(.copyable) { display: none; }
  .copy {
    display: inline-flex; align-items: center; gap: ${space(4)}; height: var(--forgo-control-h-sm, 28px); padding: 0 ${space(6)}; border: 0; background: transparent; cursor: pointer;
    border-radius: var(--forgo-radius-control, 4px); color: var(--_dim, var(--forgo-fg-2, light-dark(#52525b, #a1a1aa))); font-family: var(--forgo-font-sans, "Inter", system-ui, -apple-system, sans-serif); font-size: var(--forgo-font-size-xs, 0.8125rem);
  }
  .copy:hover { background: var(--_edge, var(--forgo-surface-raised, light-dark(#e7e7ea, #232329))); color: var(--_fg, var(--forgo-fg, light-dark(#18181b, #fafafa))); }
  .copy:focus-visible { outline: none; box-shadow: ${ring}; }
  .copy span:last-child { ${trim()} line-height: 1.4; }
  .copy.done { color: ${text('success')}; }
  .copy svg { width: 13px; height: 13px; }
  :host([no-copy]) .copy { display: none; }
  pre {
    display: grid; grid-template-columns: auto 1fr; margin: 0; padding: ${space(12)} ${space(14)}; overflow: auto;
    max-height: var(--forgo-code-max-h, none); tab-size: 2;
    font-size: var(--forgo-code-font-size, var(--forgo-font-size-xs, 0.8125rem)); line-height: 1.6;
    font-family: var(--forgo-font-mono, "SF Mono", "Cascadia Code", "Fira Code", ui-monospace, monospace);
    color: var(--_fg, var(--forgo-code-fg, var(--forgo-fg, light-dark(#18181b, #fafafa))));
  }
  pre:focus-visible { outline: none; box-shadow: inset ${ring}; }
  code { font: inherit; white-space: pre; }
  :host([wrap]) code { white-space: pre-wrap; overflow-wrap: anywhere; }
  .gutter { display: none; padding-right: ${space(14)}; text-align: right; user-select: none; color: var(--_dim, var(--forgo-code-gutter-fg, var(--forgo-fg-muted, light-dark(#66666f, #8a8a94)))); white-space: pre; }
  :host([line-numbers]) .gutter { display: block; }

  /* one palette for every code component: --forgo-syntax-<role> (shared/look.js) */
  ${syntaxStyles}
  .tok-value { color: ${syntax('string')}; }
`;

export class ForgoCode extends ForgoBase {
  static observedAttributes = ['code', 'language', 'label', 'no-copy', 'highlight'];

  constructor() {
    super();
    const root = this.createShadow(styles);
    root.innerHTML =
      '<div class="frame" part="frame"><div class="header" part="header"><span class="lang" part="language"></span>' +
      '<button class="copy" part="copy" type="button" aria-label="Copy code"><span class="ico"></span><span>Copy</span></button></div>' +
      '<pre part="pre" tabindex="0"><span class="gutter" part="gutter" aria-hidden="true"></span><code part="code"></code></pre>' +
      '<span class="sr" role="status"></span></div>';
    this._lang = root.querySelector('.lang');
    this._header = root.querySelector('.header');
    this._copy = root.querySelector('.copy');
    this._pre = root.querySelector('pre');
    this._codeEl = root.querySelector('code');
    this._gutter = root.querySelector('.gutter');
    this._status = root.querySelector('[role=status]');
    this._copy.querySelector('.ico').innerHTML = renderIcon('copy'); // tenet-ok: registry SVG
    this._copy.addEventListener('click', () => this._doCopy());
    this._highlighter = null;
    this._mo = new MutationObserver(() => this._render());
  }

  connectedCallback() {
    this._mo.observe(this, { childList: true, characterData: true, subtree: true });
    this._render();
  }
  disconnectedCallback() { this._mo.disconnect(); }
  attributeChangedCallback() { if (this.isConnected) this._render(); }

  get code() {
    if (this._code != null) return this._code;
    if (this.hasAttribute('code')) return this.getAttribute('code');
    const tpl = this.querySelector(':scope > template');
    if (!tpl) return dedent(this.textContent);
    /* markup in it is source, tags and all; plain text is as written, with nothing escaped */
    return dedent(tpl.content.firstElementChild ? tpl.innerHTML.replaceAll('=""', '') : tpl.content.textContent);
  }
  set code(v) { this._code = v == null ? null : String(v); this._render(); }

  get highlighter() { return this._highlighter; }
  set highlighter(fn) { this._highlighter = typeof fn === 'function' ? fn : null; this._render(); }

  _render() {
    const text = this.code;
    const lang = this.getAttribute('language') || '';
    this._lang.textContent = lang;
    this._codeEl.dataset.language = lang;
    this._header.classList.toggle('copyable', !this.hasAttribute('no-copy'));
    /* highlighted nodes are appended as nodes — never parsed from strings */
    this._codeEl.textContent = '';
    let nodes = null;
    const hl = this._highlighter || this._builtin(lang);
    const frame = this._pre.parentNode.style;
    const { background, foreground } = hl?.colors ?? {};
    const themed = {
      '--_bg': background, '--_fg': foreground,
      /* what's around the code, from its colors: the page's may not show on them */
      '--_dim': foreground && `color-mix(in srgb, ${foreground} 75%, transparent)`,
      '--_edge': foreground && `color-mix(in srgb, ${foreground} 18%, transparent)`,
    };
    for (const [name, value] of Object.entries(themed)) {
      if (value) frame.setProperty(name, value); else frame.removeProperty(name);
    }
    if (hl) { try { nodes = hl(text, lang); } catch (e) { console.warn('<forgo-code> highlighter failed', e); } }
    if (nodes instanceof Node) this._codeEl.append(nodes);
    else if (Array.isArray(nodes)) this._codeEl.append(...nodes);
    else this._codeEl.textContent = text;
    this._gutter.textContent = text.split('\n').map((_, i) => i + 1).join('\n');
    this._pre.setAttribute('aria-label', this.getAttribute('label') || (lang ? `${lang} code` : 'Code'));
  }

  /* the library's own tokenizer for `language`, loaded on first use (never
     anything external); renders plain meanwhile and re-renders once it's here */
  _builtin(lang) {
    if (!this.hasAttribute('highlight')) return null;
    const key = lang.toLowerCase();
    if (BUILTIN.has(key)) return BUILTIN.get(key);
    if (!this._loading) {
      this._loading = loadHighlighter(key).then(fn => {
        BUILTIN.set(key, fn);
        this._loading = null;
        if (fn) this._render();
      });
    }
    return null;
  }

  _doCopy() {
    return copyWithFeedback(this, this.code, {
      live: this._status,
      setDone: on => {
        this._copy.classList.toggle('done', on);
        this._copy.lastChild.textContent = on ? 'Copied' : 'Copy';
      },
    });
  }
}

customElements.define('forgo-code', ForgoCode);
