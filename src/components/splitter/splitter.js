/**
 * Two panes and a draggable, keyboard-operable divider (WAI-ARIA window splitter).
 *
 *   <forgo-splitter value="30" min="15" max="60" label="Sidebar width" collapsible style="height:320px">
 *     <nav slot="start">Sidebar</nav>
 *     <main slot="end">Content</main>
 *   </forgo-splitter>
 *
 * On the divider: ←/→ (↑/↓ when vertical; mirrored in RTL) move it, Shift and
 * PageUp/PageDown ×10, Home/End jump to min/max, Enter toggles collapse. Escape
 * mid-drag restores the size. Nested splitters fill their panes.
 *
 * @tag forgo-splitter
 * @attr {number} [value=50] - The start pane's share, 0–100 (%).
 * @attr {number} [min=0] - Minimum share (%).
 * @attr {number} [max=100] - Maximum share (%).
 * @attr {number} [step=1] - Keyboard step (%).
 * @attr {boolean} vertical - Panes stacked (start on top).
 * @attr {boolean} collapsible - Enter / double-click collapses the start pane to min and restores it.
 * @attr {string} [label=Resize] - The divider's accessible name.
 * @attr {boolean} disabled - Disabled.
 * @prop {number} value - The start pane's share.
 * @prop {boolean} collapsed - Collapsed to min.
 * @method toggleCollapse() - Collapse or restore.
 * @event input - Moving (drag, each key).
 * @event change - Committed.
 * @slot start - The first pane.
 * @slot end - The second pane.
 * @csspart start - The first pane.
 * @csspart end - The second pane.
 * @csspart divider - The divider.
 * @cssstate dragging - Being dragged.
 * @cssstate collapsed - Collapsed.
 */
import { ForgoBase, css, isDisabled, syncLabel } from '../base.js';
import { clamp } from '../../shared/numeric.js';
import { rangeKey, axisKeys } from '../../shared/range-keys.js';
import { startDrag } from '../../shared/pointer-drag.js';
import { setState } from '../../shared/states.js';
import { isRtl } from '../../shared/dir.js';

const styles = css`
  :host {
    display: block; min-width: 0; min-height: 0;
    --_sep: var(--forgo-splitter-size, 1px);
  }
  .wrap {
    display: grid; width: 100%; height: 100%;
    grid-template-columns: calc((100% - var(--_sep)) * var(--_v, 0.5)) var(--_sep) minmax(0, 1fr);
    grid-template-rows: 100%;
  }
  :host([vertical]) .wrap {
    grid-template-columns: 100%;
    grid-template-rows: calc((100% - var(--_sep)) * var(--_v, 0.5)) var(--_sep) minmax(0, 1fr);
  }
  /* a pane's (first) child fills it — a nested splitter gets a definite size */
  .pane {
    display: grid; grid-template-rows: minmax(100%, auto); grid-template-columns: minmax(0, 1fr);
    min-width: var(--forgo-splitter-pane-min, 0); min-height: 0; overflow: auto;
  }
  :host([vertical]) .pane { min-width: 0; min-height: var(--forgo-splitter-pane-min, 0); }
  .divider {
    position: relative; z-index: 1; outline: none; touch-action: none;
    background: var(--forgo-splitter-color, var(--forgo-border, #27272a));
    cursor: col-resize;
    transition: background var(--forgo-transition, 150ms ease);
  }
  :host([vertical]) .divider { cursor: row-resize; }
  /* a grab area wider than the line */
  .divider::before {
    content: ''; position: absolute; inset: 0 calc((var(--forgo-splitter-hit, 9px) - var(--_sep)) / -2);
  }
  :host([vertical]) .divider::before { inset: calc((var(--forgo-splitter-hit, 9px) - var(--_sep)) / -2) 0; }
  .divider:hover, :host(:state(dragging)) .divider {
    background: var(--forgo-splitter-color-active, var(--forgo-accent, #6d9cff));
  }
  .divider:focus-visible {
    background: var(--forgo-splitter-color-active, var(--forgo-accent, #6d9cff));
    box-shadow: var(--forgo-splitter-focus-ring, var(--forgo-ring, 0 0 0 1px #09090b, 0 0 0 3px #6d9cff));
  }
  :host(:state(dragging)) { user-select: none; }
  :host([disabled]) .divider { cursor: var(--forgo-disabled-cursor, not-allowed); }
`;

const num = (v, d) => { const n = parseFloat(v); return Number.isFinite(n) ? n : d; };

export class ForgoSplitter extends ForgoBase {
  static observedAttributes = ['value', 'min', 'max', 'vertical', 'label', 'aria-label', 'disabled'];

  constructor() {
    super();
    this._internals = this.attachInternals();
    const root = this.createShadow(styles);
    root.innerHTML = '<div class="wrap"><div class="pane" part="start"><slot name="start"></slot></div>'
      + '<div class="divider" part="divider" role="separator" tabindex="0"></div>'
      + '<div class="pane" part="end"><slot name="end"></slot></div></div>';
    this._wrap = root.querySelector('.wrap');
    this._divider = root.querySelector('.divider');
    this._start = root.querySelector('slot[name="start"]');
    this._restore = null;
    this._divider.addEventListener('keydown', e => this._onKey(e));
    this._divider.addEventListener('pointerdown', e => this._onDown(e));
    this._divider.addEventListener('dblclick', () => { if (this.hasAttribute('collapsible') && !isDisabled(this)) this.toggleCollapse(); });
    this._start.addEventListener('slotchange', () => this._syncControls());
  }

  connectedCallback() { this._sync(); this._syncControls(); }
  attributeChangedCallback() { this._sync(); }

  get min() { return num(this.getAttribute('min'), 0); }
  get max() { return Math.max(this.min, num(this.getAttribute('max'), 100)); }
  get step() { return num(this.getAttribute('step'), 1) || 1; }
  get value() { return clamp(num(this.getAttribute('value'), 50), this.min, this.max); }
  set value(v) { this.setAttribute('value', String(clamp(num(v, this.value), this.min, this.max))); }
  get collapsed() { return this._restore != null; }

  _sync() {
    const v = this.value, d = this._divider;
    this._wrap.style.setProperty('--_v', String(v / 100));
    d.setAttribute('aria-valuenow', String(v));
    d.setAttribute('aria-valuemin', String(this.min));
    d.setAttribute('aria-valuemax', String(this.max));
    /* the divider's line runs across the split: panes side by side → a vertical separator */
    d.setAttribute('aria-orientation', this.hasAttribute('vertical') ? 'horizontal' : 'vertical');
    syncLabel(this, null, d, { attr: 'label', fallback: 'Resize' });
    const off = isDisabled(this);
    d.tabIndex = off ? -1 : 0;
    if (off) d.setAttribute('aria-disabled', 'true'); else d.removeAttribute('aria-disabled');
    if (this._restore != null && v !== this.min) this._restore = null;   // moved away: no longer collapsed
    const st = this._internals.states;
    if (this.collapsed) st.add('collapsed'); else st.delete('collapsed');
  }

  _syncControls() {
    /* aria-controls → the start pane (element reflection reaches light DOM) */
    if ('ariaControlsElements' in this._divider) this._divider.ariaControlsElements = this._start.assignedElements().slice(0, 1);
  }

  /* drags are continuous (to 0.001%); keys land on the step grid */
  _set(v, { commit = true } = {}) {
    const next = Math.round(clamp(v, this.min, this.max) * 1000) / 1000;
    if (next === this.value) { if (commit) this._commit(); return; }
    this.setAttribute('value', String(next));
    this.dispatchEvent(new Event('input', { bubbles: true }));
    if (commit) this._commit();
  }

  _commit() {
    if (this._committed === this.value) return;
    this._committed = this.value;
    this.dispatchEvent(new Event('change', { bubbles: true }));
  }

  /** Collapse the start pane to `min`, or restore it. */
  toggleCollapse() {
    if (this._restore != null) {
      const back = this._restore;
      this._restore = null;
      this._set(back);
    } else {
      const was = this.value;
      this._set(this.min);
      this._restore = was;
    }
    this._sync();
  }

  _onKey(e) {
    if (isDisabled(this)) return;
    if (e.key === 'Enter' && this.hasAttribute('collapsible')) { e.preventDefault(); this.toggleCollapse(); return; }
    const vertical = this.hasAttribute('vertical');
    const rtl = !vertical && isRtl(this);
    const v = this.value;
    const next = rangeKey(e, v, { min: this.min, max: this.max, step: this.step, ...axisKeys(vertical, rtl) });
    if (next == null) return;
    e.preventDefault();
    this._committed = v;
    this._set(next);
  }

  _onDown(e) {
    if (isDisabled(this) || e.button !== 0) return;
    e.preventDefault();
    this._divider.focus();
    const vertical = this.hasAttribute('vertical');
    const sign = !vertical && isRtl(this) ? -1 : 1;
    /* delta from the press point: a click without movement changes nothing */
    const x0 = e.clientX, y0 = e.clientY;
    const before = this.value;
    this._committed = before;
    setState(this._internals, 'dragging', true);
    startDrag(null, {
      surface: this._wrap,
      onMove: ({ x, y }) => {
        const r = this._wrap.getBoundingClientRect();
        const span = (vertical ? r.height : r.width) - this._divider.getBoundingClientRect()[vertical ? 'height' : 'width'];
        if (span > 0) this._set(before + sign * ((vertical ? y - y0 : x - x0) / span) * 100, { commit: false });
      },
      onEnd: ({ cancelled }) => {
        setState(this._internals, 'dragging', false);
        if (cancelled) { this._set(before, { commit: false }); this._committed = before; }
        else this._commit();
      },
    });
  }
}

customElements.define('forgo-splitter', ForgoSplitter);
