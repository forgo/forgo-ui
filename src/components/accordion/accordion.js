/**
 * Stacked disclosure sections (WAI-ARIA accordion pattern).
 *
 *   <forgo-accordion single>
 *     <forgo-accordion-item heading="Shipping" open>Ships in 2–3 days.</forgo-accordion-item>
 *     <forgo-accordion-item heading="Returns">30-day returns.</forgo-accordion-item>
 *     <forgo-accordion-item><span slot="heading">Rich <b>heading</b></span>…</forgo-accordion-item>
 *   </forgo-accordion>
 *
 * Each item is a heading (role=heading, aria-level) holding a button with
 * aria-expanded + aria-controls; the panel is a region labelled by the button.
 * Enter/Space toggle; in the accordion ↑/↓ move between headers (wrapping),
 * Home/End jump. Collapsed content is inert at once (out of the tab order and
 * hidden from AT) while its height animates; focus inside a closing panel moves
 * to its header. An item works on its own too (a single disclosure).
 *
 * @tag forgo-accordion
 * @attr {boolean} single - At most one item open at a time.
 * @attr {number} [heading-level=3] - Heading level (1–6) for every item; items may override.
 * @attr {'ghost'|'outline'|'soft'} [variant=ghost] - Rules between sections, a box around them, or a filled box.
 * @slot - The <forgo-accordion-item>s.
 * @csspart group - The wrapper around the sections.
 */
import { acceptCommands } from '../../shared/commands.js';
import { ForgoBase, css, isDisabled } from '../base.js';
import { renderIcon } from '../icon/registry.js';
import { focusIsWithin } from '../../shared/trigger.js';
import { uid } from '../../shared/ids.js';
import { nextIndex } from '../../shared/list-keys.js';
import { ring } from '../../shared/look.js';
import { headingFont, panelPad, radiusBox, space, trim } from '../../shared/shape.js';
import { edge, panel, row } from '../../shared/kinds.js';

const itemStyles = css`
  :host { display: block; width: 100%; box-sizing: border-box; border-bottom: var(--forgo-border-width, 1px) solid var(--forgo-accordion-border, var(--forgo-border, light-dark(#e0e0e4, #27272a))); }
  /* inside a box, the last section needs no rule of its own */
  :host(:last-of-type) { border-bottom-width: var(--_last-rule, var(--forgo-border-width, 1px)); }
  .heading { margin: 0; }
  .trigger {
    display: flex; align-items: center; gap: var(--forgo-space-2, 8px); width: 100%;
    padding: var(--forgo-accordion-heading-pad, ${space(9)} var(--forgo-space-2, 8px));
    border: 0; background: transparent; text-align: start; cursor: pointer;
    color: var(--forgo-accordion-fg, var(--forgo-fg, light-dark(#18181b, #fafafa)));
    font: inherit; font-size: var(--forgo-accordion-font-size, var(--forgo-font-size-sm, 0.875rem)); font-weight: var(--forgo-accordion-weight, var(--forgo-weight-medium, 500)); line-height: 1.4;
    border-radius: ${radiusBox};
  }
  .trigger:hover { background: var(--forgo-accordion-bg-hover, ${row.bgHighlighted}); }
  .trigger:focus-visible { outline: none; box-shadow: var(--forgo-accordion-focus-ring, ${ring}); }
  .label { ${trim()} flex: 1; font-family: ${headingFont}; }
  .icon { display: inline-flex; color: var(--forgo-fg-muted, light-dark(#66666f, #8a8a94)); transition: transform var(--forgo-accordion-transition, var(--forgo-transition-slow, 250ms ease)); }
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
  .inner {
    padding: var(--forgo-accordion-content-pad, 2px var(--forgo-space-2, 8px) var(--forgo-space-3, 12px));
    color: var(--forgo-accordion-content-fg, var(--forgo-fg-2, light-dark(#52525b, #a1a1aa))); font-size: var(--forgo-font-size-sm, 0.875rem); line-height: 1.55;
  }
  @media (prefers-reduced-motion: reduce) { .panel, :host([open]) .panel, .icon { transition: none; } }
`;


/**
 * One section of a <forgo-accordion> — or a standalone disclosure.
 *
 * @tag forgo-accordion-item
 * @attr {string} heading - Heading text (or use the heading slot for rich content).
 * @attr {boolean} open - Expanded.
 * @attr {boolean} disabled - Can't be toggled.
 * @attr {number} heading-level - Heading level (1–6); defaults to the accordion's.
 * @prop {boolean} open - Expanded.
 * @method toggle(force?) - Open, close, or flip; fires toggle.
 * @command --show - Open.
 * @command --hide - Close.
 * @command --toggle - Open or close.
 * @event toggle - Opened or closed (bubbles; detail { open }).
 * @slot - The panel content.
 * @slot heading - Rich heading content (instead of the heading attribute).
 * @csspart heading - The heading element.
 * @csspart trigger - The button that toggles.
 * @csspart icon - The chevron.
 * @csspart panel - The collapsible region.
 * @csspart content - The panel's inner content box.
 */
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
    acceptCommands(this, { '--show': () => this.toggle(true, true), '--hide': () => this.toggle(false, true), '--toggle': () => this.toggle(undefined, true) });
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
  :host { display: block; width: 100%; box-sizing: border-box; }
  .group { border-top: var(--forgo-border-width, 1px) solid var(--forgo-accordion-border, var(--forgo-border, light-dark(#e0e0e4, #27272a))); }
  /* one box around the sections */
  :host(:is([variant="outline"], [variant="soft"])) .group {
    --_last-rule: 0px;
    padding: 0 ${panelPad(space(4), 'var(--forgo-accordion-radius, var(--forgo-radius-panel, 4px))')};
    border: 0 solid var(--forgo-accordion-border, ${panel.border}); ${edge(panel)}
    background: ${panel.clear};
    border-radius: var(--forgo-accordion-radius, var(--forgo-radius-panel, 4px));
  }
  :host([variant="soft"]) .group { background: ${panel.finish}, var(--forgo-accordion-bg, ${panel.bg}); box-shadow: ${panel.shadow}; }
`;

export class ForgoAccordion extends ForgoBase {
  static observedAttributes = ['single', 'heading-level'];
  constructor() {
    super();
    this.createShadow(groupStyles).innerHTML = '<div class="group" part="group"><slot></slot></div>';
    /* single: opening one closes the others */
    this.addEventListener('toggle', e => {
      const item = e.target;
      if (!this.hasAttribute('single') || !(item instanceof ForgoAccordionItem) || !item.open) return;
      for (const other of this.items) if (other !== item) other.toggle(false);
    });
    this.addEventListener('keydown', e => this._onKey(e));
  }

  attributeChangedCallback(name) {
    if (!this.isConnected) return;
    if (name === 'heading-level') { for (const i of this.items) i._sync(); return; }
    /* turning single on keeps the first open section */
    if (this.hasAttribute('single')) for (const i of this.items.filter(x => x.open).slice(1)) i.toggle(false);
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
