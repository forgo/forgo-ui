/**
 * Where you are in something that takes several steps: what's done, what's now, what's to come.
 *
 *   <forgo-steps current="2" aria-label="Checkout">
 *     <forgo-step heading="Basket"></forgo-step>
 *     <forgo-step heading="Address">Where should it go?</forgo-step>
 *     <forgo-step heading="Payment"></forgo-step>
 *   </forgo-steps>
 *
 * Screen readers hear a list, which step is current, and which are completed. To let people go
 * back, make a step's heading a link or a button of yours:
 *   <forgo-step><a slot="heading" href="/basket">Basket</a></forgo-step>
 *
 * In a row where there's no room for all the headings, only the current one keeps its own.
 *
 * @tag forgo-steps
 * @attr {number} [current=1] - The step you're at, counted from 1. One more than there are: all done.
 * @attr {'horizontal'|'vertical'} [orientation=horizontal] - A row, or a column with room for words.
 * @attr {'sm'|'md'|'lg'} [size=md] - The size of the numbers and the headings.
 * @prop {number} current - The same.
 * @slot - The <forgo-step>s.
 * @cssstate narrow - A row without room for every heading.
 */
import { ForgoBase, css } from '../base.js';
import { setState } from '../../shared/states.js';
import { space } from '../../shared/shape.js';

const styles = css`
  :host { display: flex; min-width: 0; --_mark: calc(var(--_size-h, 32px) * 0.82); }
  :host([orientation="vertical"]) { flex-direction: column; }
  :host([hidden]) { display: none; }
  :host { gap: var(--forgo-steps-gap, ${space(12)}); }
  :host([orientation="vertical"]) { gap: 0; }
`;

export class ForgoSteps extends ForgoBase {
  static observedAttributes = ['current', 'orientation', 'size', 'aria-label'];

  constructor() {
    super();
    this._internals = this.attachInternals();
    this._internals.role = 'list';
    this.createShadow(styles).innerHTML = '<slot></slot>';
    this._watch = new MutationObserver(() => this._sync());
    this._size = new ResizeObserver(() => this._fit());
  }

  connectedCallback() { 
    this._watch.observe(this, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['heading'] });
    this._size.observe(this);
    this._sync();
    document.fonts?.ready.then(() => { this._need = 0; if (this.isConnected) this._fit(); });      // another font, other widths
  }
  disconnectedCallback() { this._watch.disconnect(); this._size.disconnect(); }
  attributeChangedCallback() { if (this.isConnected) this._sync(); }

  get current() { const n = Math.round(Number(this.getAttribute('current') ?? 1)); return Number.isFinite(n) ? n : 1; }
  set current(v) { this.setAttribute('current', String(v)); }
  get steps() { return [...this.children].filter(c => c.localName === 'forgo-step'); }

  _sync() {
    const all = this.steps, row = this.getAttribute('orientation') !== 'vertical';
    all.forEach((s, i) => customElements.whenDefined('forgo-step').then(() => s.place?.({ number: i + 1, of: all.length, state: i + 1 < this.current ? 'done' : i + 1 === this.current ? 'current' : 'upcoming', row })));
    this._need = 0;
    customElements.whenDefined('forgo-step').then(() => { if (this.isConnected) this._fit(); });
  }

  /* narrow when the names don't all fit on one line, which is measured apart from the room they have now */
  _fit() {
    const row = this.getAttribute('orientation') !== 'vertical', width = this.clientWidth;
    if (!width) return;
    const was = !!this._narrow, set = on => { this._narrow = on; setState(this._internals, 'narrow', on); for (const s of this.steps) s.narrow?.(on); };
    if (!row) { if (was) set(false); return; }
    if (!this._need) {
      const all = this.steps.filter(s => s.needs);
      set(false);
      for (const s of all) s.measure(true);
      this._need = all.reduce((sum, s) => sum + s.needs(), 0) + (all.length - 1) * (parseFloat(getComputedStyle(this).columnGap) || 0);
      for (const s of all) s.measure(false);
    }
    set(width < this._need - 1);
  }
}

customElements.define('forgo-steps', ForgoSteps);
