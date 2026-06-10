/**
 * <forgo-tooltip> -- info icon with hover/focus tooltip.
 *
 * Usage:
 *   <forgo-tooltip text="Helpful information" placement="top"></forgo-tooltip>
 *
 * Attributes: text, placement (top|bottom|left|right), offset
 *
 * Light DOM component -- uses positioning engine and renderIcon for
 * the help-circle trigger icon. Panel is appended to document.body.
 */
import { renderIcon } from '../icon/registry.js';
import { FloatingController } from '../../shared/floating-controller.js';

export class ForgoTooltip extends HTMLElement {
  connectedCallback() {
    this._trigger = document.createElement('span');
    this._trigger.className = 'forgo-tooltip-trigger';
    this._trigger.setAttribute('tabindex', '0');
    this._trigger.setAttribute('role', 'button');
    this._trigger.setAttribute('aria-label', 'More info');
    this._trigger.innerHTML = renderIcon('help-circle');
    this.appendChild(this._trigger);

    this._panel = document.createElement('div');
    this._panel.className = 'forgo-tooltip-panel';
    this._panel.setAttribute('role', 'tooltip');
    this._panel.setAttribute('aria-hidden', 'true');
    this._panel.textContent = this.getAttribute('text') || '';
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
