/**
 * One step of <forgo-steps>. The steps around it say whether it's done, current or still to come.
 *
 * @tag forgo-step
 * @attr {string} heading - Its name (or use the heading slot).
 * @attr {boolean} error - Something here needs another look.
 * @attr {string} icon - An icon instead of its number.
 * @attr {boolean} no-tooltip - No tooltip when text is cut off.
 * @slot - A few words more.
 * @slot heading - A link or a button of yours as the heading, to go back to it.
 * @csspart mark - The circle with the number.
 * @csspart heading - The heading.
 * @csspart body - Around the words.
 * @cssstate done - Before the current one.
 * @cssstate current - The one you're at.
 * @cssstate upcoming - Still to come.
 * @cssstate slot-default - There are words.
 * @cssstate slot-heading - The heading is slotted.
 */
import { ForgoBase, css } from '../base.js';
import { renderIcon } from '../icon/registry.js';
import { cutTextTooltips } from '../../shared/cut-text.js';
import { setState } from '../../shared/states.js';
import { trackSlots } from '../../shared/slots.js';
import { focusRing, on, rest, text } from '../../shared/look.js';
import { TEXT_BOX, space, trim } from '../../shared/shape.js';

const BORDER = 'var(--forgo-border, light-dark(#e0e0e4, #27272a))', MUTED = 'var(--forgo-fg-muted, light-dark(#66666f, #8a8a94))', MARK = 'var(--forgo-step-mark-size, var(--_mark, 26px))';
const LINE = 'var(--forgo-step-line-width, max(1px, var(--forgo-border-width, 1px)))';
const styles = css`
  /* the room left over goes to the lines, not to the names */
  :host { display: flex; min-width: 0; flex: 1 1 auto; }
  :host([hidden]) { display: none; }
  /* the last needs only its own room: nothing leads on from it */
  :host(:last-child) { flex: 0 1 auto; }
  .step { display: grid; grid-template-columns: auto minmax(0, auto) minmax(${space(16)}, 1fr); column-gap: ${space(8)}; align-content: start; flex: 1; min-width: 0; }
  .mark {
    grid-area: 1 / 1; display: grid; place-items: center; box-sizing: border-box; width: ${MARK}; height: ${MARK}; border-radius: var(--forgo-step-mark-radius, 50%);
    border: var(--forgo-step-mark-border-width, 1.5px) solid var(--forgo-step-mark-border, ${BORDER}); background: var(--forgo-step-mark-bg, transparent); color: var(--forgo-step-mark-fg, ${MUTED});
    font-size: max(12px, ${MARK} * 0.46); font-weight: var(--forgo-weight-strong, 600); font-variant-numeric: tabular-nums; line-height: 1;
  }
  .mark > span { text-box: ${TEXT_BOX}; }
  .mark svg { display: block; width: calc(${MARK} * 0.54); height: calc(${MARK} * 0.54); stroke-width: 2.5; }
  .heading { grid-area: 1 / 2; align-self: center; font-size: var(--forgo-step-font-size, var(--_size-text, 0.875rem)); font-weight: var(--forgo-weight-medium, 500); line-height: 1.35; color: var(--forgo-step-fg, ${MUTED}); overflow-wrap: break-word; }
  .name { ${trim()} display: block; }
  .body { grid-area: 2 / 2 / auto / -1; min-width: 0; font-size: var(--forgo-font-size-xs, 0.8125rem); line-height: 1.5; color: ${MUTED}; padding-block-start: ${space(2)}; }
  :host(:not(:state(slot-default))) .body { display: none; }
  .line { grid-area: 1 / 3; align-self: center; height: ${LINE}; background: var(--forgo-step-line, ${BORDER}); }
  :host(:last-child) .step:not(.column) { grid-template-columns: auto minmax(0, auto); }
  :host(:last-child) .line { display: none; }

  :host(:state(done)) .mark { background: var(--forgo-step-mark-bg-done, ${rest('accent')}); border-color: var(--forgo-step-mark-bg-done, ${rest('accent')}); color: var(--forgo-step-mark-fg-done, ${on('accent')}); }
  :host(:state(done)) .line { background: var(--forgo-step-line-done, ${rest('accent')}); }
  :host(:is(:state(done), :state(current))) .heading { color: var(--forgo-step-fg-current, var(--forgo-fg, light-dark(#18181b, #fafafa))); }
  :host(:state(current)) .mark { border-color: var(--forgo-step-mark-border-current, ${rest('accent')}); color: var(--forgo-step-mark-fg-current, ${text('accent')}); }
  :host([error]) .mark { border-color: ${rest('danger')}; background: none; color: ${text('danger')}; }
  :host([error]) .heading { color: ${text('danger')}; }

  /* a column: the line runs down from the mark */
  .column.step { grid-template-columns: auto minmax(0, 1fr); padding-block-end: var(--forgo-step-gap, ${space(24)}); position: relative; }
  .column .line { grid-area: auto; align-self: stretch; position: absolute; inset-block: calc(${MARK} + ${space(4)}) ${space(4)}; inset-inline-start: calc((${MARK} - ${LINE}) / 2); width: ${LINE}; height: auto; }
  :host(:last-child) .column.step { padding-block-end: 0; }

  /* no room for all of them: the marks, and the name of the one you're at */
  :host(:state(narrow)) .body { display: none; }
  :host(:state(narrow):not(:state(current))) { flex: none; }
  /* its name may take two lines; a word that still doesn't fit ends in "…" rather than one letter on each line */
  :host(:state(narrow)) .heading { overflow-wrap: normal; }
  :host(:state(narrow)) .name { overflow: clip; text-overflow: ellipsis; }
  /* how wide the name is on one line, whatever room it has now */
  .measure .heading { position: absolute; width: max-content; white-space: nowrap; }
  :host(:state(narrow):not(:state(current))) .step { grid-template-columns: auto 0 ${space(8)}; column-gap: ${space(3)}; }
  :host(:state(narrow):not(:state(current)):last-child) .step { grid-template-columns: auto; }

  ::slotted([slot="heading"]) { font: inherit !important; color: inherit !important; background: none !important; border: 0 !important; padding: 0 !important; margin: 0 !important; text-align: start; cursor: pointer; }
  ::slotted([slot="heading"]:is(a, button):hover) { text-decoration: underline !important; text-underline-offset: 0.2em; }
  ::slotted(a[slot="heading"]:not(:hover)) { text-decoration: none !important; }
  ::slotted([slot="heading"]:focus-visible) { ${focusRing({ important: true })} border-radius: 2px; }
`;
const SAID = { done: 'Completed: ', current: 'Current: ', upcoming: '' };

export class ForgoStep extends ForgoBase {
  static observedAttributes = ['heading', 'error', 'icon'];

  constructor() {
    super();
    this._internals = this.attachInternals();
    this._internals.role = 'listitem';
    this.createShadow(styles).innerHTML = '<div class="step"><div class="mark" part="mark" aria-hidden="true"></div><div class="heading" part="heading"><span class="name"><span class="sr"></span><slot name="heading"></slot></span></div>' +
      '<div class="line"></div><div class="body" part="body"><slot></slot></div></div>';
    const $ = s => this.shadowRoot.querySelector(s);
    this._els = { step: $('.step'), mark: $('.mark'), said: $('.sr'), slot: $('slot[name=heading]'), heading: $('.heading') };
    trackSlots(this, this._internals);
    cutTextTooltips(this);
    this._at = { number: 1, state: 'upcoming', row: true };
  }

  connectedCallback() { this._sync(); }
  attributeChangedCallback() { this._sync(); }

  /** <forgo-steps> says where it stands. */
  place(at) { this._at = at; this._sync(); }
  narrow(on) { this._tight = on; setState(this._internals, 'narrow', on); this._name(); }
  _name() { this._els.heading.classList.toggle('sr', !!this._tight && this._at.state !== 'current'); }
  /** <forgo-steps> measures them all at once: measure(true) on each, needs() of each, measure(false). */
  measure(on) { this._els.step.classList.toggle('measure', on); }
  /** The room it takes with its name on one line beside the number, and a short line on to the next. */
  needs() {
    const { step, mark, heading } = this._els, gap = parseFloat(getComputedStyle(step).columnGap) || 0;
    return mark.offsetWidth + gap + heading.getBoundingClientRect().width + (this.matches(':last-child') ? 0 : gap + 16);
  }

  _sync() {
    const { number, state, row } = this._at, { step, mark, said, slot } = this._els, error = this.hasAttribute('error'), icon = this.getAttribute('icon');
    for (const s of ['done', 'current', 'upcoming']) setState(this._internals, s, s === state);
    this._internals.ariaCurrent = state === 'current' ? 'step' : null;
    step.classList.toggle('column', !row);
    this._name();
    const shows = error ? '!' : state === 'done' ? 'check' : icon || String(number);
    if (shows === 'check' || (icon && !error && state !== 'done')) mark.innerHTML = renderIcon(shows); else mark.replaceChildren(Object.assign(document.createElement('span'), { textContent: shows })); // tenet-ok: registry SVG
    said.textContent = error ? 'Needs another look: ' : SAID[state];
    const name = this.getAttribute('heading') || '';
    if (!slot.assignedNodes().length && slot.textContent !== name) slot.textContent = name;
  }
}

customElements.define('forgo-step', ForgoStep);
