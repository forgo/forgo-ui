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
import { position, autoUpdate } from '../../shared/positioning.js';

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

    this._isOpen = false;
    this._cleanup = null;
    var self = this;
    var timer;

    function show() {
      clearTimeout(timer);
      if (self._isOpen) return;
      self._isOpen = true;
      self._panel.style.visibility = 'hidden';
      self._panel.classList.add('open');
      var pos = position(self._trigger, self._panel, {
        placement: self.getAttribute('placement') || 'top',
        offset: parseInt(self.getAttribute('offset')) || 6,
      });
      self._panel.style.left = pos.x + 'px';
      self._panel.style.top = pos.y + 'px';
      self._panel.style.visibility = '';
      self._panel.setAttribute('aria-hidden', 'false');
      self._cleanup = autoUpdate(self._trigger, self._panel, function () {
        var p = position(self._trigger, self._panel, {
          placement: self.getAttribute('placement') || 'top',
          offset: parseInt(self.getAttribute('offset')) || 6,
        });
        self._panel.style.left = p.x + 'px';
        self._panel.style.top = p.y + 'px';
      }, { onHide: hide });
    }

    function hide() {
      clearTimeout(timer);
      if (!self._isOpen) return;
      self._isOpen = false;
      self._panel.classList.remove('open');
      self._panel.setAttribute('aria-hidden', 'true');
      if (self._cleanup) { self._cleanup(); self._cleanup = null; }
    }

    this.addEventListener('mouseenter', show);
    this.addEventListener('mouseleave', function () { timer = setTimeout(hide, 100); });
    this._trigger.addEventListener('focus', show);
    this._trigger.addEventListener('blur', hide);
    this._show = show;
    this._hide = hide;
  }

  disconnectedCallback() {
    if (this._cleanup) this._cleanup();
    if (this._panel) this._panel.remove();
  }
}

customElements.define('forgo-tooltip', ForgoTooltip);
