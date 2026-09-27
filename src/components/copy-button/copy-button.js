/**
 * <forgo-copy-button> — copies text to the clipboard with visible and
 * announced confirmation.
 *
 * Usage:
 *   <forgo-copy-button value="npm i forgo-ui"></forgo-copy-button>
 *   <forgo-copy-button for="api-key" label="Copy API key"></forgo-copy-button>
 *   <forgo-copy-button value="…">Copy link</forgo-copy-button>      (text button)
 *
 * Attributes: value (text to copy) or for (id of an element whose value /
 *   textContent is copied), label (accessible name; default "Copy"),
 *   copied-label ("Copied"), disabled
 * Events: copy (detail { text }), copy-error
 *
 * Uses shared/clipboard (Clipboard API with a legacy fallback). After copying,
 * the icon becomes a check for 1.5s and "Copied" is announced politely.
 *
 * CSS custom properties: --forgo-copy-button-size / -fg / -fg-hover / -bg-hover / -success
 * Parts: button
 */
import { ForgoBase, css, isDisabled, syncLabel } from '../base.js';
import { renderIcon } from '../icon/registry.js';
import { copyWithFeedback } from '../../shared/clipboard.js';

const styles = css`
  :host { display: inline-flex; vertical-align: middle; }
  button {
    display: inline-flex; align-items: center; justify-content: center; gap: 6px;
    min-width: var(--forgo-copy-button-size, var(--forgo-control-h, 28px)); height: var(--forgo-copy-button-size, var(--forgo-control-h, 28px)); padding: 0 6px;
    border: 0; border-radius: var(--forgo-radius-control, 4px); background: transparent; cursor: pointer;
    color: var(--forgo-copy-button-fg, var(--forgo-text-2, #a1a1aa)); font: inherit; font-size: var(--forgo-text-xs, 0.6875rem);
  }
  button:hover { color: var(--forgo-copy-button-fg-hover, var(--forgo-text, #fafafa)); background: var(--forgo-copy-button-bg-hover, var(--forgo-surface-2, #232329)); }
  button:focus-visible { outline: none; box-shadow: var(--forgo-ring, 0 0 0 1px #09090b, 0 0 0 3px #6d9cff); }
  button.done { color: var(--forgo-copy-button-success, var(--forgo-success, #22c55e)); }
  .icon { line-height: 0; }
  .icon svg { width: 15px; height: 15px; }
`;

export class ForgoCopyButton extends ForgoBase {
  static observedAttributes = ['label', 'aria-label', 'disabled'];

  constructor() {
    super();
    const root = this.createShadow(styles);
    root.innerHTML = '<button type="button" part="button"><span class="icon"></span><slot></slot></button><span class="sr" role="status"></span>';
    this._btn = root.querySelector('button');
    this._icon = root.querySelector('.icon');
    this._status = root.querySelector('[role=status]');
    this._icon.innerHTML = renderIcon('copy'); // tenet-ok: registry SVG
    this._btn.addEventListener('click', () => this.copy());
  }

  connectedCallback() { this._sync(); }
  attributeChangedCallback() { this._sync(); }

  _sync() {
    syncLabel(this, null, this._btn, { attr: 'label', fallback: 'Copy' });
    this._btn.disabled = isDisabled(this);
  }

  /** The text that will be copied. */
  get text() {
    if (this.hasAttribute('value')) return this.getAttribute('value');
    const id = this.getAttribute('for');
    const src = id && this.getRootNode().getElementById?.(id);
    if (!src) return '';
    return 'value' in src && typeof src.value === 'string' ? src.value : src.textContent.trim();
  }

  async copy() {
    if (isDisabled(this)) return false;
    return copyWithFeedback(this, this.text, {
      live: this._status,
      copied: this.getAttribute('copied-label') || 'Copied',
      setDone: on => {
        this._btn.classList.toggle('done', on);
        this._icon.innerHTML = renderIcon(on ? 'check' : 'copy'); // tenet-ok: registry SVG
      },
    });
  }

  focus(opts) { this._btn.focus(opts); }
}

customElements.define('forgo-copy-button', ForgoCopyButton);
