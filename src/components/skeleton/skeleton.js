/**
 * The shape of what's coming, so the page doesn't jump when it arrives.
 *
 *   <forgo-skeleton lines="3"></forgo-skeleton>
 *   <forgo-skeleton shape="circle" width="40"></forgo-skeleton>
 *   <forgo-skeleton><h3>Any words as long as the real ones</h3></forgo-skeleton>
 *
 * Alone, it's lines, a circle or a box. Around something, it's exactly as big as that, and covers
 * it until you add `loaded`: nothing moves. What's covered can't be seen, read out or reached.
 *
 * Say once that the whole part is loading, with aria-busy="true" on what's around it: skeletons
 * themselves are silent. They stand still for people who want less motion.
 *
 * @tag forgo-skeleton
 * @attr {'text'|'box'|'circle'} [shape=text] - What it stands for.
 * @attr {'pulse'|'sweep'|'none'} [animation=pulse] - How it moves: fades in and out, a light that passes over, or not at all.
 * @attr {number} [lines=1] - Lines of text; the last of several is shorter.
 * @attr {string} width - Any CSS length, or a number of pixels.
 * @attr {string} height - The same (a line is as high as the text around it).
 * @attr {boolean} loaded - It's here: shows what's inside.
 * @prop {boolean} loaded - The same.
 * @slot - The real thing, or something as big.
 * @csspart shape - Each line, the circle or the box.
 * @cssstate slot-default - There's something inside.
 */
import { ForgoBase, css } from '../base.js';
import { cssLength } from '../../shared/css-length.js';
import { trackSlots } from '../../shared/slots.js';
import { radiusBox } from '../../shared/shape.js';

const styles = css`
  :host { display: block; min-width: 0; max-width: 100%; font: inherit; line-height: inherit; letter-spacing: inherit; }
  :host([shape="circle"]) { display: inline-block; flex: none; vertical-align: middle; }
  :host([hidden]) { display: none; }
  .shapes { display: flex; flex-direction: column; }      /* so the room above and below each line adds up */
  .shape {
    display: block; flex: none; box-sizing: border-box; width: 100%; height: var(--_h, 0.72em); margin-block: calc((1lh - var(--_h, 0.72em)) / 2);
    border-radius: min(${radiusBox}, 0.36em); background: var(--forgo-skeleton-bg, color-mix(in srgb, var(--forgo-fg, light-dark(#18181b, #fafafa)) 12%, transparent));
    animation: pulse var(--forgo-skeleton-duration, 1.6s) ease-in-out infinite;
  }
  .shape:nth-child(n+2):last-child { width: 62%; }
  :host([shape="box"]) .shape { height: var(--_h, 6rem); margin: 0; border-radius: ${radiusBox}; }
  :host([shape="circle"]) .shape { width: var(--_w, 2.5rem); height: auto; aspect-ratio: 1; margin: 0; border-radius: 50%; }
  @keyframes pulse { 50% { opacity: 0.55; } }
  :host([animation="none"]) .shape { animation: none; }
  :host([animation="sweep"]) .shape { animation: none; position: relative; overflow: clip; }
  :host([animation="sweep"]) .shape::after {
    content: ""; position: absolute; inset: 0; translate: -100% 0; animation: sweep var(--forgo-skeleton-duration, 1.6s) ease-in-out infinite;
    background: linear-gradient(90deg, transparent, var(--forgo-skeleton-sweep-bg, color-mix(in srgb, var(--forgo-bg, light-dark(#ffffff, #09090b)) 60%, transparent)), transparent);
  }
  @keyframes sweep { 60%, 100% { translate: 100% 0; } }
  :host([animation="sweep"]:dir(rtl)) .shape::after { animation-direction: reverse; }
  /* over something: its size, not ours */
  :host(:state(slot-default)) { position: relative; }
  :host(:state(slot-default)) .shapes { position: absolute; inset: 0; }
  :host(:state(slot-default)) .shape { flex: 1; height: 100%; width: 100%; margin: 0; border-radius: ${radiusBox}; }
  :host(:state(slot-default)[shape="circle"]) .shape { border-radius: 50%; }
  .real { visibility: hidden; display: flow-root; }
  :host(:not(:state(slot-default))) .real, :host([loaded]) .shapes { display: none; }
  :host([loaded]) .real { visibility: visible; animation: arrive var(--forgo-transition, 150ms ease); }
  @keyframes arrive { from { opacity: 0; } }
`;

export class ForgoSkeleton extends ForgoBase {
  static observedAttributes = ['lines', 'width', 'height', 'loaded', 'shape'];

  constructor() {
    super();
    this._internals = this.attachInternals();
    this.createShadow(styles).innerHTML = '<div class="shapes" aria-hidden="true"></div><div class="real"><slot></slot></div>';
    [this._shapes, this._real] = this.shadowRoot.children;
    trackSlots(this, this._internals);
  }

  connectedCallback() { this._sync(); }
  attributeChangedCallback() { if (this.isConnected) this._sync(); }

  get loaded() { return this.hasAttribute('loaded'); }
  set loaded(v) { this.toggleAttribute('loaded', !!v); }

  _sync() {
    const shape = this.getAttribute('shape'), n = shape === 'box' || shape === 'circle' ? 1 : Math.min(50, Math.max(1, Math.round(Number(this.getAttribute('lines'))) || 1));
    while (this._shapes.children.length > n) this._shapes.lastChild.remove();
    while (this._shapes.children.length < n) { const s = document.createElement('span'); s.className = 'shape'; s.setAttribute('part', 'shape'); this._shapes.append(s); }
    const w = cssLength(this.getAttribute('width') ?? ''), h = cssLength(this.getAttribute('height') ?? '');
    this._shapes.style.setProperty('--_w', w || '');
    this._shapes.style.setProperty('--_h', h || '');
    this._shapes.style.width = shape === 'circle' ? '' : w || '';
    this._real.inert = !this.loaded;
  }
}

customElements.define('forgo-skeleton', ForgoSkeleton);
