/**
 * Copies text to the clipboard, with visible and announced confirmation.
 *
 *   <forgo-copy-button value="npm i forgo-ui"></forgo-copy-button>
 *   <forgo-copy-button for="api-key" label="Copy API key"></forgo-copy-button>
 *   <forgo-copy-button value="https://…">Copy link</forgo-copy-button>
 *
 * After copying, the icon becomes a check for 1.5s and "Copied" is announced.
 *
 * @tag forgo-copy-button
 * @wraps button
 * @attr {string} value - The text to copy (not the native value).
 * @attr {string} for - Or: id of an element whose value / text is copied.
 * @attr {string} [label=Copy] - Accessible name.
 * @attr {string} [copied-label=Copied] - Announced after copying.
 * @attr {'sm'|'md'|'lg'} [size=md] - Size on the shared control scale.
 * @attr {boolean} disabled - Native: Disabled.
 * @method copy() - Copy now.
 * @event copy - Copied (detail { text }).
 * @event copy-error - Copying failed.
 * @slot - Optional text: makes it a text button.
 * @csspart button - The button.
 */
import { ForgoBase, css, isDisabled, syncLabel } from '../base.js';
import { renderIcon } from '../icon/registry.js';
import { copyWithFeedback } from '../../shared/clipboard.js';
import { trackSlots } from '../../shared/slots.js';
import { ring, text } from '../../shared/look.js';
import { space, trim } from '../../shared/shape.js';
import { iconButton } from '../../shared/kinds.js';

const styles = css`
  :host { display: inline-flex; vertical-align: middle; }
  button {
    display: inline-flex; align-items: center; justify-content: center; gap: ${space(6)};
    min-width: var(--forgo-copy-button-size, var(--_size-h, 32px)); height: var(--forgo-copy-button-size, var(--_size-h, 32px)); padding: 0 ${space(6)};
    border: 0; border-radius: ${iconButton.radius}; background: transparent; cursor: pointer;
    color: var(--forgo-copy-button-fg, var(--forgo-fg-2, light-dark(#52525b, #a1a1aa))); font: inherit; font-size: var(--forgo-font-size-xs, 0.8125rem);
  }
  button:hover { color: var(--forgo-copy-button-fg-hover, var(--forgo-fg, light-dark(#18181b, #fafafa))); background: var(--forgo-copy-button-bg-hover, ${iconButton.bgHover}); }
  button:focus-visible { outline: none; box-shadow: ${ring}; }
  button.done { color: var(--forgo-copy-button-success, ${text('success')}); }
  .icon { line-height: 0; }
  .text { ${trim()} line-height: 1.4; }
  :host(:not(:state(slot-default))) .text { display: none; }
  .icon svg { width: var(--_size-glyph, 16px); height: var(--_size-glyph, 16px); }
`;

export class ForgoCopyButton extends ForgoBase {
  static observedAttributes = ['label', 'aria-label', 'disabled'];

  constructor() {
    super();
    const root = this.createShadow(styles);
    root.innerHTML = '<button type="button" part="button"><span class="icon"></span><span class="text"><slot></slot></span></button><span class="sr" role="status"></span>';
    this._btn = root.querySelector('button');
    this._icon = root.querySelector('.icon');
    this._status = root.querySelector('[role=status]');
    this._icon.innerHTML = renderIcon('copy'); // tenet-ok: registry SVG
    this._btn.addEventListener('click', () => this.copy());
    this._internals = this.attachInternals();
    trackSlots(this, this._internals);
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
