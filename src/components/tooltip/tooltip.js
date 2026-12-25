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
 * @attr {number} offset - Gap in px, for this one (default: the theme's, 6).
 * @attr {boolean} open - Open (set it, or use show() / hide()).
 * @prop {boolean} open - Open.
 * @method show() - Open.
 * @method hide() - Close.
 * @method toggle(force?) - Open or close.
 * @event open - Opened (doesn't bubble).
 * @event close - Closed (doesn't bubble).
 * @csspart trigger - The info button.
 * @csspart tip - The tooltip.
 */
import { ForgoBase, css } from '../base.js';
import { renderIcon } from '../icon/registry.js';
import { FloatingController } from '../../shared/floating-controller.js';
import { popupShadow, ring, tip } from '../../shared/look.js';
import { DismissController } from '../../shared/dismiss-controller.js';
import { popupApi, openAttribute, openOnConnect, popupStyles } from '../../shared/popup.js';
import { hoverIntent } from '../../shared/hover-intent.js';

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
    display: none;
    z-index: var(--forgo-z-dropdown, 10000);
    max-width: min(var(--forgo-tooltip-max-width, 280px), 100vw - 16px); width: max-content;
    padding: var(--forgo-tooltip-pad-y, 5px) var(--forgo-tooltip-pad-x, 9px);
    /* inverted, so it stands out from whatever it's shown over */
    background: var(--forgo-tooltip-bg, ${tip.bg});
    border: var(--forgo-border-width, 1px) solid var(--forgo-tooltip-border, transparent);
    border-radius: var(--forgo-tooltip-radius, var(--forgo-radius-control, 4px));
    box-shadow: var(--forgo-tooltip-shadow, ${popupShadow});
    font-size: var(--forgo-tooltip-font-size, var(--forgo-font-size-xs, 0.6875rem));
    color: var(--forgo-tooltip-fg, ${tip.fg});
    line-height: 1.5;
  }
  .tip.open { display: block; }
  .tip-text { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: var(--forgo-tooltip-max-lines, 8); overflow: hidden; overflow-wrap: anywhere; }
`;

export class ForgoTooltip extends ForgoBase {
  static observedAttributes = ['text', 'label', 'open', 'placement', 'offset'];

  constructor() {
    super();
    /* Built once (moving the element must not re-attach its shadow root). */
    const root = this.createShadow(triggerStyles);
    root.adoptedStyleSheets = [...root.adoptedStyleSheets, popupStyles, panelStyles];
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

    this._internals = this.attachInternals();
    this._floating = new FloatingController(this._trigger, this._panel, {
      host: this, topLayer: true, join: false, gap: 'var(--forgo-tooltip-popup-gap, var(--forgo-popup-gap, 6px))',
      onHide: () => this.hide(),
    });
    this._dismiss = new DismissController({ isInside: () => true, onDismiss: () => this.hide() });   // Escape only
    /* the tip can be hovered too (WCAG 1.4.13), and reaching it across the gap keeps it open */
    this._hover = hoverIntent(this, {
      anchor: this._trigger, panel: this._panel, isOpen: () => this.open,
      show: () => this.show(), hide: () => this.hide(), closeDelay: 100,
    });
    this._trigger.addEventListener('focus', () => this.show());
    this._trigger.addEventListener('blur', () => this.hide());
    /* toggletip: click / Enter / Space toggle */
    this._trigger.addEventListener('click', () => { this.open ? this.hide() : this.show(); });
    this._trigger.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); this.open ? this.hide() : this.show(); }
    });
  }

  connectedCallback() { this._sync(); openOnConnect(this); }

  disconnectedCallback() { this.hide(); }

  attributeChangedCallback(name) { if (!openAttribute(this, name)) this._sync(); }

  _sync() {
    const n = parseFloat(this.getAttribute('offset'));
    Object.assign(this._floating.opts, { placement: this.getAttribute('placement') || 'top', offset: Number.isFinite(n) ? n : null });
    this._text.textContent = this.getAttribute('text') || '';
    this._trigger.setAttribute('aria-label', this.getAttribute('label') || 'More info');
  }

  show() {
    if (this._floating.isOpen || !this.isConnected) return;
    this._floating.open();
    this._dismiss.enable();
  }

  hide() {
    this._hover.stop();
    if (!this._floating.isOpen) return;
    this._floating.close();
    this._dismiss.disable();
  }
}

popupApi(ForgoTooltip, el => el._floating.isOpen);
customElements.define('forgo-tooltip', ForgoTooltip);
