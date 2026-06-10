/**
 * <forgo-tooltip> -- info icon with hover/focus tooltip.
 *
 * Usage:
 *   <forgo-tooltip text="Helpful information" placement="top"></forgo-tooltip>
 *
 * Attributes: text, placement (top|bottom|left|right), offset
 *
 * Shadow DOM. The trigger lives in this element's shadow root; the panel is a
 * self-shadowed host appended to document.body to escape stacking contexts.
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
    line-height: 1.5; pointer-events: none;
  }
  :host(.open) { display: block; }
`;

export class ForgoTooltip extends ForgoBase {
  connectedCallback() {
    const root = this.createShadow(triggerStyles);
    this._trigger = document.createElement('span');
    this._trigger.className = 'trigger';
    this._trigger.setAttribute('tabindex', '0');
    this._trigger.setAttribute('role', 'button');
    this._trigger.setAttribute('aria-label', 'More info');
    this._trigger.innerHTML = renderIcon('help-circle');
    root.appendChild(this._trigger);

    this._panel = panelHost(panelStyles);
    this._panel.setAttribute('role', 'tooltip');
    this._panel.setAttribute('aria-hidden', 'true');
    this._panel.shadowRoot.textContent = this.getAttribute('text') || '';
    document.body.appendChild(this._panel);

    this._floating = new FloatingController(this._trigger, this._panel, {
      placement: this.getAttribute('placement') || 'top',
      offset: parseInt(this.getAttribute('offset')) || 6,
      onHide: () => this._hide(),
    });

    var self = this;
    var timer;
    function show() {
      clearTimeout(timer);
      if (self._floating.isOpen) return;
      self._floating.open();
      self._panel.setAttribute('aria-hidden', 'false');
    }
    function hide() {
      clearTimeout(timer);
      if (!self._floating.isOpen) return;
      self._floating.close();
      self._panel.setAttribute('aria-hidden', 'true');
    }

    this.addEventListener('mouseenter', show);
    this.addEventListener('mouseleave', function () { timer = setTimeout(hide, 100); });
    this._trigger.addEventListener('focus', show);
    this._trigger.addEventListener('blur', hide);
    this._show = show;
    this._hide = hide;
  }

  disconnectedCallback() {
    if (this._floating) this._floating.destroy();
    if (this._panel) this._panel.remove();
  }
}

customElements.define('forgo-tooltip', ForgoTooltip);
