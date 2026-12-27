/**
 * Something is happening, and nobody knows how long it takes. (When you do know: forgo-progress.)
 *
 *   <forgo-spinner label="Loading orders"></forgo-spinner>
 *   <forgo-spinner delay="300"></forgo-spinner>
 *
 * It takes the color of the text around it. Screen readers hear its label. With `delay`, a wait
 * that's over at once shows nothing. For people who want less motion it stands still.
 *
 * @tag forgo-spinner
 * @attr {string} [label=Loading] - What's going on, for screen readers.
 * @attr {'xs'|'sm'|'md'|'lg'} [size=md] - As big as an icon of that size.
 * @attr {'neutral'|'accent'|'success'|'warn'|'danger'|string} intent - A theme color instead of the text's own.
 * @attr {string} color - Any CSS color instead.
 * @attr {number} delay - Milliseconds to wait before it shows.
 * @csspart ring - The ring.
 */
import { ForgoBase, css } from '../base.js';
import { intentStyles, syncLook } from '../../shared/look.js';
import { spinnerStyles } from '../../shared/spinner.js';

const styles = css`
  ${intentStyles()}
  :host { display: inline-flex; vertical-align: -0.15em; line-height: 0; font-size: var(--forgo-spinner-size, var(--_size-glyph, 16px)); color: inherit; }
  :host([size="lg"]) { font-size: var(--forgo-spinner-size, calc(var(--_size-glyph, 20px) * 1.6)); }
  :host([hidden]) { display: none; }
  :host(:is([intent], [color])) { color: var(--_i-text); }
  :host([delay]) .ring { visibility: hidden; }
  :host([delay]) .ring.shown { visibility: visible; }
  ${spinnerStyles('.ring')}
`;

export class ForgoSpinner extends ForgoBase {
  static observedAttributes = ['label', 'delay', 'intent', 'color'];

  constructor() {
    super();
    this._internals = this.attachInternals();
    this.createShadow(styles).innerHTML = '<span class="ring" part="ring" aria-hidden="true"></span><span class="sr" role="status"></span>';
    [this._ring, this._words] = this.shadowRoot.children;
  }

  connectedCallback() { syncLook(this, this._internals); this._wait(); }
  disconnectedCallback() { clearTimeout(this._timer); }
  attributeChangedCallback(name) {
    if (!this.isConnected) return;
    if (name === 'delay') this._wait(); else if (name === 'label') this._say(); else syncLook(this, this._internals);
  }

  _say() { this._words.textContent = this._ring.classList.contains('shown') ? this.getAttribute('label') || 'Loading' : ''; }
  _wait() {
    clearTimeout(this._timer);
    const ms = Number(this.getAttribute('delay')) || 0, show = on => { this._ring.classList.toggle('shown', on); this._say(); };
    show(!ms);
    if (ms) this._timer = setTimeout(show, ms, true);
  }
}

customElements.define('forgo-spinner', ForgoSpinner);
