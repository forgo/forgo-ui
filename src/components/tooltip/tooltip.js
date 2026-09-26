/**
 * <forgo-tooltip> -- info icon with hover/focus tooltip.
 *
 * Usage:
 *   <forgo-tooltip text="Helpful information" placement="top"></forgo-tooltip>
 *
 * Attributes: text, label (trigger name, default "More info"), placement
 *   (top|bottom|left|right), offset
 * Methods: show(), hide(); property isOpen
 *
 * Shadow DOM. The trigger lives in this element's shadow root; the panel is a
 * self-shadowed host appended to document.body to escape stacking contexts.
 * Opens on hover and focus, toggles on click / Enter / Space (toggletip), and
 * meets WCAG 1.4.13: Escape dismisses, and the tip stays open while hovered.
 * The text is exposed as the trigger's accessible description.
 */
import { ForgoBase, css, panelHost } from '../base.js';
import { renderIcon } from '../icon/registry.js';
import { FloatingController } from '../../shared/floating-controller.js';

const triggerStyles = css`
  :host { display: inline-flex; align-items: center; vertical-align: middle; }
  .trigger {
    display: inline-flex; align-items: center;
    color: var(--forgo-tooltip-trigger-fg, var(--forgo-text-muted, #71717a));
    cursor: help; line-height: 0; outline: none;
  }
  .trigger:hover, .trigger:focus-visible {
    color: var(--forgo-tooltip-trigger-fg-hover, var(--forgo-text-2, #a1a1aa));
  }
  .trigger svg { width: 14px; height: 14px; }
  .trigger:focus-visible {
    border-radius: 50%;
    box-shadow: var(--forgo-tooltip-focus-ring, var(--forgo-ring, 0 0 0 1px #09090b, 0 0 0 3px #6d9cff));
  }
`;

const panelStyles = css`
  :host {
    position: fixed; display: none;
    z-index: var(--forgo-z-dropdown, 10000);
    max-width: var(--forgo-tooltip-max-width, 280px);
    padding: var(--forgo-tooltip-pad-y, 8px) var(--forgo-tooltip-pad-x, 12px);
    background: var(--forgo-tooltip-bg, var(--forgo-surface-sunken, #111113));
    border: 1px solid var(--forgo-tooltip-border, var(--forgo-border, #27272a));
    border-radius: var(--forgo-tooltip-radius, var(--forgo-radius-control, 4px));
    box-shadow: var(--forgo-tooltip-shadow, var(--forgo-shadow-lg, 0 4px 12px rgba(0,0,0,0.5)));
    font-size: var(--forgo-tooltip-text, var(--forgo-text-xs, 0.7rem));
    color: var(--forgo-tooltip-fg, var(--forgo-text-2, #a1a1aa));
    line-height: 1.5;
  }
  :host(.open) { display: block; }
`;

export class ForgoTooltip extends ForgoBase {
  static observedAttributes = ['text', 'label'];

  constructor() {
    super();
    /* Built once (moving the element must not re-attach its shadow root). */
    const root = this.createShadow(triggerStyles);
    this._trigger = document.createElement('span');
    this._trigger.className = 'trigger';
    this._trigger.setAttribute('part', 'trigger');
    this._trigger.setAttribute('tabindex', '0');
    this._trigger.setAttribute('role', 'button');
    this._trigger.innerHTML = renderIcon('help-circle'); // tenet-ok: registry SVG
    root.appendChild(this._trigger);

    this._panel = panelHost(panelStyles);
    this._panel.setAttribute('role', 'tooltip');
    this._panel.setAttribute('aria-hidden', 'true');

    this._timer = 0;
    this._onDocKey = e => { if (e.key === 'Escape' && this.isOpen) { e.preventDefault(); this.hide(); } };
    const later = () => { clearTimeout(this._timer); this._timer = setTimeout(() => this.hide(), 100); };

    this.addEventListener('mouseenter', () => this.show());
    this.addEventListener('mouseleave', later);
    /* WCAG 1.4.13 hoverable: moving onto the tip keeps it open */
    this._panel.addEventListener('mouseenter', () => clearTimeout(this._timer));
    this._panel.addEventListener('mouseleave', later);
    this._trigger.addEventListener('focus', () => this.show());
    this._trigger.addEventListener('blur', () => this.hide());
    /* toggletip: click / Enter / Space toggle */
    this._trigger.addEventListener('click', () => { this.isOpen ? this.hide() : this.show(); });
    this._trigger.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); this.isOpen ? this.hide() : this.show(); }
    });
  }

  connectedCallback() {
    document.body.appendChild(this._panel);
    this._floating = new FloatingController(this._trigger, this._panel, {
      placement: this.getAttribute('placement') || 'top',
      offset: parseInt(this.getAttribute('offset')) || 6,
      onHide: () => this.hide(),
    });
    this._sync();
  }

  disconnectedCallback() {
    this.hide();
    if (this._floating) { this._floating.destroy(); this._floating = null; }
    this._panel.remove();
  }

  attributeChangedCallback() { this._sync(); }

  /* The tip text is also the trigger's accessible description (the panel
     lives in <body>, so aria-describedby can't reach it across roots). */
  _sync() {
    const text = this.getAttribute('text') || '';
    this._panel.shadowRoot.textContent = text;
    this._trigger.setAttribute('aria-label', this.getAttribute('label') || 'More info');
    if (text) this._trigger.setAttribute('aria-description', text);
    else this._trigger.removeAttribute('aria-description');
  }

  show() {
    clearTimeout(this._timer);
    if (!this._floating || this._floating.isOpen) return;
    this._floating.open();
    this._panel.setAttribute('aria-hidden', 'false');
    document.addEventListener('keydown', this._onDocKey);
  }

  hide() {
    clearTimeout(this._timer);
    if (!this._floating || !this._floating.isOpen) return;
    this._floating.close();
    this._panel.setAttribute('aria-hidden', 'true');
    document.removeEventListener('keydown', this._onDocKey);
  }

  get isOpen() { return !!this._floating?.isOpen; }
}

customElements.define('forgo-tooltip', ForgoTooltip);
