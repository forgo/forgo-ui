/**
 * <forgo-accordion> + <forgo-accordion-item> — stacked disclosure sections
 * (WAI-ARIA accordion pattern).
 *
 * Usage:
 *   <forgo-accordion single>
 *     <forgo-accordion-item heading="Shipping" open>Ships in 2–3 days.</forgo-accordion-item>
 *     <forgo-accordion-item heading="Returns">30-day returns.</forgo-accordion-item>
 *     <forgo-accordion-item><span slot="heading">Rich <b>heading</b></span>…</forgo-accordion-item>
 *   </forgo-accordion>
 *
 * <forgo-accordion> attributes: single (at most one item open), heading-level
 *   (1–6, default 3; items may override)
 * <forgo-accordion-item> attributes: heading (text) or slot="heading", open,
 *   disabled, heading-level
 * Properties: item.open, item.toggle(force?); Events: toggle (bubbles; detail { open })
 *
 * Each item is a heading (role=heading, aria-level) containing a button with
 * aria-expanded + aria-controls; the panel is role=region labelled by the
 * button. Enter/Space toggle (native button); in the accordion, ArrowDown /
 * ArrowUp move between headers (wrapping), Home/End jump. Collapsed content
 * is inert at once (out of the tab order and hidden from AT) while the height
 * animates (reduced-motion aware); focus inside a closing panel moves to its
 * header.
 *
 * An item works on its own too (a single disclosure).
 *
 * CSS custom properties: --forgo-accordion-border, --forgo-accordion-pad,
 *   --forgo-accordion-fg, --forgo-accordion-bg-hover, --forgo-accordion-focus-ring,
 *   --forgo-accordion-transition
 * Parts: heading, trigger, icon, panel, content
 */
import { ForgoBase, css, isDisabled } from '../base.js';
import { renderIcon } from '../icon/registry.js';
import { focusIsWithin } from '../../shared/trigger.js';
import { uid } from '../../shared/ids.js';
import { nextIndex } from '../../shared/list-keys.js';

const itemStyles = css`
  :host { display: block; width: 100%; box-sizing: border-box; border-bottom: 1px solid var(--forgo-accordion-border, var(--forgo-border, #27272a)); }
  .heading { margin: 0; }
  .trigger {
    display: flex; align-items: center; gap: var(--forgo-space-2, 8px); width: 100%;
    padding: var(--forgo-space-3, 12px) var(--forgo-space-2, 8px);
    border: 0; background: transparent; text-align: start; cursor: pointer;
    color: var(--forgo-accordion-fg, var(--forgo-text, #fafafa));
    font: inherit; font-size: var(--forgo-text-sm, 0.8125rem); font-weight: 600;
    border-radius: var(--forgo-radius-control, 4px);
  }
  .trigger:hover { background: var(--forgo-accordion-bg-hover, var(--forgo-surface-2, #232329)); }
  .trigger:focus-visible { outline: none; box-shadow: var(--forgo-accordion-focus-ring, var(--forgo-ring, 0 0 0 1px #09090b, 0 0 0 3px #6d9cff)); }
  .label { flex: 1; }
  .icon { display: inline-flex; color: var(--forgo-text-muted, #71717a); transition: transform var(--forgo-accordion-transition, var(--forgo-transition-slow, 250ms ease)); }
  .icon svg { width: 16px; height: 16px; }
  :host([open]) .icon { transform: rotate(180deg); }
  /* height animation: 0fr → 1fr; visibility keeps collapsed content out of tab order / AT */
  .panel {
    display: grid; grid-template-rows: 0fr; visibility: hidden;
    transition: grid-template-rows var(--forgo-accordion-transition, var(--forgo-transition-slow, 250ms ease)),
                visibility 0s linear var(--forgo-accordion-transition, var(--forgo-transition-slow, 250ms ease));
  }
  :host([open]) .panel {
    grid-template-rows: 1fr; visibility: visible;
    transition: grid-template-rows var(--forgo-accordion-transition, var(--forgo-transition-slow, 250ms ease)), visibility 0s;
  }
  .content { overflow: hidden; }
  .inner { padding: 0 var(--forgo-space-2, 8px) var(--forgo-accordion-pad, var(--forgo-space-3, 12px)); color: var(--forgo-text-2, #a1a1aa); font-size: var(--forgo-text-sm, 0.8125rem); }
  @media (prefers-reduced-motion: reduce) { .panel, :host([open]) .panel, .icon { transition: none; } }
`;


export class ForgoAccordionItem extends ForgoBase {
  static observedAttributes = ['open', 'heading', 'disabled', 'heading-level'];

  constructor() {
    super();
    const root = this.createShadow(itemStyles);
    const id = uid('acc');
    root.innerHTML = // tenet-ok: static template; only the internal numeric id is interpolated
      `<div class="heading" part="heading" role="heading" aria-level="3">` +
        `<button class="trigger" part="trigger" type="button" id="${id}-t" aria-expanded="false" aria-controls="${id}-p">` +
          `<span class="label"><slot name="heading"></slot></span><span class="icon" part="icon"></span>` +
        `</button>` +
      `</div>` +
      `<div class="panel" part="panel" id="${id}-p" role="region" aria-labelledby="${id}-t">` +
        `<div class="content" part="content"><div class="inner"><slot></slot></div></div>` +
      `</div>`;
    this._heading = root.querySelector('.heading');
    this._btn = root.querySelector('.trigger');
    this._headingSlot = root.querySelector('slot[name=heading]');
    this._panel = root.querySelector('.panel');
    root.querySelector('.icon').innerHTML = renderIcon('chevron-down'); // tenet-ok: registry SVG
    this._btn.addEventListener('click', () => this.toggle(undefined, true));
  }

  connectedCallback() { this._sync(); }
  attributeChangedCallback() { this._sync(); }

  _sync() {
    /* heading text: attribute unless slotted content is provided */
    const text = this.getAttribute('heading');
    if (text != null && !this._headingSlot.assignedNodes().length) this._headingSlot.textContent = text;
    const level = this.getAttribute('heading-level') || this.parentElement?.getAttribute?.('heading-level') || '3';
    this._heading.setAttribute('aria-level', /^[1-6]$/.test(level) ? level : '3');
    this._btn.setAttribute('aria-expanded', String(this.open));
    this._btn.disabled = isDisabled(this);
    /* inert immediately: collapsing content must leave the tab order / AT now,
       not when the height animation ends (a quick Tab would land in it) */
    this._panel.inert = !this.open;
  }

  get open() { return this.hasAttribute('open'); }
  set open(v) { this.toggleAttribute('open', !!v); }
  get disabled() { return this.hasAttribute('disabled'); }
  set disabled(v) { this.toggleAttribute('disabled', !!v); }

  /** Toggle (or set with `force`). `user` → fires the bubbling `toggle` event. */
  toggle(force, user = false) {
    if (isDisabled(this)) return;
    const next = force === undefined ? !this.open : !!force;
    if (next === this.open) return;
    /* closing around the focus: move it to the header first so it isn't stranded */
    if (!next && focusIsWithin(this._panel)) this._btn.focus();
    this.open = next;
    if (user) this.dispatchEvent(new CustomEvent('toggle', { bubbles: true, detail: { open: next } }));
  }

  focus(opts) { this._btn.focus(opts); }
}

customElements.define('forgo-accordion-item', ForgoAccordionItem);

const groupStyles = css`
  :host { display: block; width: 100%; box-sizing: border-box; border-top: 1px solid var(--forgo-accordion-border, var(--forgo-border, #27272a)); }
`;

export class ForgoAccordion extends ForgoBase {
  constructor() {
    super();
    this.createShadow(groupStyles).innerHTML = '<slot></slot>';
    /* single: opening one closes the others */
    this.addEventListener('toggle', e => {
      const item = e.target;
      if (!this.hasAttribute('single') || !(item instanceof ForgoAccordionItem) || !item.open) return;
      for (const other of this.items) if (other !== item) other.toggle(false);
    });
    this.addEventListener('keydown', e => this._onKey(e));
  }

  get items() { return [...this.children].filter(el => el instanceof ForgoAccordionItem); }

  _onKey(e) {
    const items = this.items.filter(i => !isDisabled(i));
    const current = items.findIndex(i => i.shadowRoot.activeElement === i._btn);
    if (current < 0) return;   // only when a header has focus (not inside panel content)
    const next = nextIndex(e.key, items.length, current, { orientation: 'vertical' });
    if (next < 0) return;
    e.preventDefault();
    items[next].focus();
  }
}

customElements.define('forgo-accordion', ForgoAccordion);
