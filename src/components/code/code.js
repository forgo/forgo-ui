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
 * nodes, which are appended as-is.
 *
 * @tag forgo-code
 * @attr {string} code - The source text.
 * @attr {string} language - Shown in the header; picks the built-in highlighter.
 * @attr {boolean} line-numbers - Show a line-number gutter.
 * @attr {boolean} wrap - Soft-wrap long lines.
 * @attr {boolean} no-copy - Hide the copy button.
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

const styles = css`
  :host { display: block; min-width: 0; }
  .frame {
    position: relative; border-radius: var(--forgo-code-radius, var(--forgo-radius, 4px));
    background: var(--forgo-code-bg, var(--forgo-bg, #09090b));
    border: 1px solid var(--forgo-code-border, var(--forgo-border, #27272a));
  }
  .header { display: flex; align-items: center; justify-content: space-between; min-height: 30px; padding: 0 4px 0 12px; border-bottom: 1px solid var(--forgo-code-border, var(--forgo-border, #27272a)); }
  .lang { font: 10px var(--forgo-font-mono, "SF Mono", "Cascadia Code", "Fira Code", ui-monospace, monospace); text-transform: uppercase; letter-spacing: .06em; color: var(--forgo-text-muted, #71717a); }
  :host(:not([language])) .header:not(.copyable) { display: none; }
  .copy {
    display: inline-flex; align-items: center; gap: 4px; height: 24px; padding: 0 6px; border: 0; background: transparent; cursor: pointer;
    border-radius: var(--forgo-radius-control, 4px); color: var(--forgo-text-2, #a1a1aa); font: 11px var(--forgo-font-sans, "Inter", system-ui, -apple-system, sans-serif);
  }
  .copy:hover { background: var(--forgo-surface-2, #232329); color: var(--forgo-text, #fafafa); }
  .copy:focus-visible { outline: none; box-shadow: var(--forgo-ring, 0 0 0 1px #09090b, 0 0 0 3px #6d9cff); }
  .copy.done { color: var(--forgo-success, #22c55e); }
  .copy svg { width: 13px; height: 13px; }
  :host([no-copy]) .copy { display: none; }
  pre {
    display: grid; grid-template-columns: auto 1fr; margin: 0; padding: 12px 14px; overflow: auto;
    max-height: var(--forgo-code-max-h, none); tab-size: 2;
    font: var(--forgo-code-text, 12px)/1.6 var(--forgo-font-mono, "SF Mono", "Cascadia Code", "Fira Code", ui-monospace, monospace);
    color: var(--forgo-code-fg, var(--forgo-text, #fafafa));
  }
  pre:focus-visible { outline: none; box-shadow: inset var(--forgo-ring, 0 0 0 1px #09090b, 0 0 0 3px #6d9cff); }
  code { font: inherit; white-space: pre; }
  :host([wrap]) code { white-space: pre-wrap; overflow-wrap: anywhere; }
  .gutter { display: none; padding-right: 14px; text-align: right; user-select: none; color: var(--forgo-code-gutter-fg, var(--forgo-text-muted, #71717a)); white-space: pre; }
  :host([line-numbers]) .gutter { display: block; }
`;

export class ForgoCode extends ForgoBase {
  static observedAttributes = ['code', 'language', 'label', 'no-copy'];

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
    return dedent(tpl ? tpl.content.textContent : this.textContent);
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
    if (this._highlighter) { try { nodes = this._highlighter(text, lang); } catch (e) { console.warn('<forgo-code> highlighter failed', e); } }
    if (nodes instanceof Node) this._codeEl.append(nodes);
    else if (Array.isArray(nodes)) this._codeEl.append(...nodes);
    else this._codeEl.textContent = text;
    this._gutter.textContent = text.split('\n').map((_, i) => i + 1).join('\n');
    this._pre.setAttribute('aria-label', this.getAttribute('label') || (lang ? `${lang} code` : 'Code'));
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
