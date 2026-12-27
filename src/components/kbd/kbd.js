/**
 * Keys on the keyboard, named as the reader's own keyboard names them.
 *
 *   <forgo-kbd keys="mod+k"></forgo-kbd>        ⌘ K on a Mac, Ctrl K elsewhere
 *   <forgo-kbd keys="shift+arrowup"></forgo-kbd>
 *   <forgo-kbd keys="g i"></forgo-kbd>          one, then the other
 *   <forgo-kbd>Esc</forgo-kbd>                  or just what you write
 *
 * Screen readers hear the names ("Command K"), not the signs.
 *
 * @tag forgo-kbd
 * @attr {string} keys - A shortcut: keys joined by +, with mod for ⌘ on a Mac and Ctrl elsewhere; a space between keys pressed one after the other.
 * @slot - What's on the key, when there's no `keys`.
 * @csspart key - Each key.
 */
import { ForgoBase, css } from '../base.js';
import { parseShortcut, shortcutKeys } from '../../shared/shortcut.js';
import { kbdStyles } from '../../shared/kinds.js';

const styles = css`
  :host { display: inline-flex; align-items: baseline; gap: 0.2em; vertical-align: baseline; font: inherit; letter-spacing: inherit; color: inherit; white-space: nowrap; }
  :host([hidden]) { display: none; }
  .keys { display: contents; }
  .then { font-size: max(12px, 0.8em); opacity: 0.75; margin-inline: 0.25em; }
  ${kbdStyles('kbd')}
  kbd[hidden] { display: none; }
`;

export class ForgoKbd extends ForgoBase {
  static observedAttributes = ['keys'];

  constructor() {
    super();
    this.createShadow(styles).innerHTML = '<span class="sr"></span><span class="keys" aria-hidden="true"></span><kbd class="own" part="key"><slot></slot></kbd>';
  }

  connectedCallback() { this._render(); }
  attributeChangedCallback() { if (this.isConnected) this._render(); }

  get keys() { return this.getAttribute('keys') || ''; }
  set keys(v) { if (v) this.setAttribute('keys', v); else this.removeAttribute('keys'); }

  _render() {
    const root = this.shadowRoot, strokes = this.keys.trim().split(/\s+/).filter(Boolean).map(k => shortcutKeys(parseShortcut(k))).filter(k => k.length);
    const caps = root.querySelector('.keys');
    caps.replaceChildren(...strokes.flatMap((stroke, i) => [
      ...(i ? [Object.assign(document.createElement('span'), { className: 'then', textContent: 'then' })] : []),
      ...stroke.map(({ cap }) => { const k = document.createElement('kbd'); k.setAttribute('part', 'key'); k.textContent = cap; return k; }),
    ]));
    root.querySelector('.sr').textContent = strokes.map(s => s.map(k => k.said).join(' ')).join(', then ');
    root.querySelector('.own').hidden = strokes.length > 0;
  }
}

customElements.define('forgo-kbd', ForgoKbd);
