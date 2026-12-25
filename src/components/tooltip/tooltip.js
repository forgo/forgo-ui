/**
 * An info icon with a hover / focus tooltip (a toggletip).
 *
 *   <forgo-tooltip text="Keys rotate every 90 days" placement="top"></forgo-tooltip>
 *
 * Opens on hover and focus, toggles on click / Enter / Space, and meets WCAG
 * 1.4.13: Escape dismisses and the tip stays open while hovered. The tip lives
 * in this shadow root (top layer), described by aria-describedby.
 *
 * @tag forgo-tooltip
 * @attr {string} text - The tip text.
 * @attr {string} [label=More info] - The trigger's accessible name.
 * @attr {'top'|'bottom'|'left'|'right'} [placement=top] - Where the tip opens (read on open).
 * @attr {number} [offset=6] - Gap in px (read on open).
 * @prop {boolean} isOpen - Open.
 * @method show() - Open (also hide()).
 * @csspart trigger - The info button.
 * @csspart tip - The tooltip.
 */
import { ForgoBase, css } from '../base.js';
import { renderIcon } from '../icon/registry.js';
import { FloatingController } from '../../shared/floating-controller.js';
import { ring, shadow, tip } from '../../shared/look.js';

const triggerStyles = css`
  :host { display: inline-flex; align-items: center; vertical-align: middle; }
  .trigger {
    display: inline-flex; align-items: center;
    color: var(--forgo-tooltip-trigger-fg, var(--forgo-fg-muted, light-dark(#6b6b74, #85858f)));
    cursor: help; line-height: 0; outline: none;
  }
  .trigger:hover, .trigger:focus-visible {
    color: var(--forgo-tooltip-trigger-fg-hover, var(--forgo-fg-2, light-dark(#52525b, #a1a1aa)));
  }
  .trigger svg { width: 14px; height: 14px; }
  .trigger:focus-visible {
    border-radius: 50%;
    box-shadow: var(--forgo-tooltip-focus-ring, ${ring});
  }
`;

const panelStyles = css`
  /* the tip lives in this shadow root, next to the trigger, in the top layer */
  .tip {
    position: fixed; inset: auto; margin: 0; box-sizing: border-box; display: none;
    z-index: var(--forgo-z-dropdown, 10000);
    max-width: min(var(--forgo-tooltip-max-width, 280px), 100vw - 16px); width: max-content;
    padding: var(--forgo-tooltip-pad-y, 5px) var(--forgo-tooltip-pad-x, 9px);
    /* inverted, so it stands out from whatever it's shown over */
    background: var(--forgo-tooltip-bg, ${tip.bg});
    border: var(--forgo-border-width, 1px) solid var(--forgo-tooltip-border, transparent);
    border-radius: var(--forgo-tooltip-radius, var(--forgo-radius-control, 4px));
    box-shadow: var(--forgo-tooltip-shadow, ${shadow.lg});
    font-size: var(--forgo-tooltip-font-size, var(--forgo-font-size-xs, 0.6875rem));
    color: var(--forgo-tooltip-fg, ${tip.fg});
    line-height: 1.5;
  }
  .tip.open { display: block; }
  .tip-text { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: var(--forgo-tooltip-max-lines, 8); overflow: hidden; overflow-wrap: anywhere; }
`;

export class ForgoTooltip extends ForgoBase {
  static observedAttributes = ['text', 'label'];

  constructor() {
    super();
    /* Built once (moving the element must not re-attach its shadow root). */
    const root = this.createShadow(triggerStyles);
    root.adoptedStyleSheets = [...root.adoptedStyleSheets, panelStyles];
    this._trigger = document.createElement('span');
    this._trigger.className = 'trigger';
    this._trigger.setAttribute('part', 'trigger');
    this._trigger.setAttribute('tabindex', '0');
    this._trigger.setAttribute('role', 'button');
    this._trigger.setAttribute('aria-describedby', 'tip');   // same tree → a real description
    this._trigger.innerHTML = renderIcon('help-circle'); // tenet-ok: registry SVG

    this._panel = document.createElement('div');
    this._panel.className = 'tip';
    this._panel.id = 'tip';
    this._panel.setAttribute('part', 'tip');
    this._panel.setAttribute('role', 'tooltip');
    this._text = this._panel.appendChild(document.createElement('span'));
    this._text.className = 'tip-text';
    root.append(this._trigger, this._panel);

    this._floating = new FloatingController(this._trigger, this._panel, {
      placement: this.getAttribute('placement') || 'top', offset: 6, topLayer: true,
      onHide: () => this.hide(),
    });

    this._timer = 0;
    this._onDocKey = e => { if (e.key === 'Escape' && this.isOpen) { e.preventDefault(); this.hide(); } };
    /* The tip is inside this element, so hovering onto it (WCAG 1.4.13) never
       counts as leaving; the short delay only smooths the gap between them. */
    this.addEventListener('mouseenter', () => this.show());
    this.addEventListener('mouseleave', () => { clearTimeout(this._timer); this._timer = setTimeout(() => this.hide(), 100); });
    this._trigger.addEventListener('focus', () => this.show());
    this._trigger.addEventListener('blur', () => this.hide());
    /* toggletip: click / Enter / Space toggle */
    this._trigger.addEventListener('click', () => { this.isOpen ? this.hide() : this.show(); });
    this._trigger.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); this.isOpen ? this.hide() : this.show(); }
    });
  }

  connectedCallback() {
    this._floating.opts.placement = this.getAttribute('placement') || 'top';
    this._floating.opts.offset = parseInt(this.getAttribute('offset')) || 6;
    this._sync();
  }

  disconnectedCallback() { this.hide(); }

  attributeChangedCallback() { this._sync(); }

  _sync() {
    this._text.textContent = this.getAttribute('text') || '';
    this._trigger.setAttribute('aria-label', this.getAttribute('label') || 'More info');
  }

  show() {
    clearTimeout(this._timer);
    if (this._floating.isOpen || !this.isConnected) return;
    this._floating.open();
    document.addEventListener('keydown', this._onDocKey);
  }

  hide() {
    clearTimeout(this._timer);
    if (!this._floating.isOpen) return;
    this._floating.close();
    document.removeEventListener('keydown', this._onDocKey);
  }

  get isOpen() { return this._floating.isOpen; }
}

customElements.define('forgo-tooltip', ForgoTooltip);
