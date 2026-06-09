/**
 * <forgo-popover> -- floating panel triggered by click or hover.
 *
 * Usage:
 *   <forgo-popover trigger="click" placement="bottom">
 *     <button>Open</button>
 *     <div>Popover content here</div>
 *   </forgo-popover>
 *
 * Attributes: trigger (click|hover), placement, offset, hover-close-delay
 *
 * Light DOM component -- the panel is appended to document.body
 * to escape stacking contexts.
 */
import { position, autoUpdate } from '../../shared/positioning.js';

export class ForgoPopover extends HTMLElement {
  connectedCallback() {
    /* Trigger: first element child */
    this._trigger = this.firstElementChild;
    if (!this._trigger) return;

    /* Panel: wrap remaining children */
    this._panel = document.createElement('div');
    this._panel.className = 'forgo-popover-panel';
    this._panel.setAttribute('aria-hidden', 'true');
    while (this._trigger.nextSibling)
      this._panel.appendChild(this._trigger.nextSibling);
    document.body.appendChild(this._panel);

    this._isOpen = false;
    this._cleanup = null;

    /* Trigger behaviour */
    const mode = this.getAttribute('trigger') || 'click';
    if (mode.includes('click')) {
      this._trigger.addEventListener('click', e => {
        e.stopPropagation();
        this.toggle();
      });
    }
    if (mode.includes('hover')) {
      let timer;
      const closeDelay = parseInt(this.getAttribute('hover-close-delay')) || 150;
      this.addEventListener('mouseenter', () => { clearTimeout(timer); this.show(); });
      this.addEventListener('mouseleave', () => {
        clearTimeout(timer);
        timer = setTimeout(() => this.hide(), closeDelay);
      });
    }

    /* Outside click + escape */
    this._outsideClick = e => { if (this._isOpen && !this.contains(e.target) && !this._panel.contains(e.target)) this.hide(); };
    this._keydown = e => { if (this._isOpen && e.key === 'Escape') { e.preventDefault(); this.hide(); } };
    document.addEventListener('click', this._outsideClick);
    document.addEventListener('keydown', this._keydown);
  }

  disconnectedCallback() {
    document.removeEventListener('click', this._outsideClick);
    document.removeEventListener('keydown', this._keydown);
    if (this._cleanup) this._cleanup();
    if (this._panel) this._panel.remove();
  }

  show() {
    if (this._isOpen) return;
    this._isOpen = true;
    /* Remember the element that had focus so we can restore it on close */
    this._triggerEl = document.activeElement;
    /* Show hidden for measurement, position, then reveal */
    this._panel.style.visibility = 'hidden';
    this._panel.classList.add('open');
    this._updatePosition();
    this._panel.style.visibility = '';
    this._panel.setAttribute('aria-hidden', 'false');
    const btn = this._trigger.querySelector('button') || this._trigger;
    btn.setAttribute('aria-expanded', 'true');
    this._cleanup = autoUpdate(this._trigger, this._panel,
      () => this._updatePosition(), { onHide: () => this.hide() });
  }

  hide() {
    if (!this._isOpen) return;
    this._isOpen = false;
    this._panel.classList.remove('open');
    this._panel.setAttribute('aria-hidden', 'true');
    const btn = this._trigger.querySelector('button') || this._trigger;
    btn.setAttribute('aria-expanded', 'false');
    if (this._cleanup) { this._cleanup(); this._cleanup = null; }
    /* Return focus to the element that triggered the popover */
    if (this._triggerEl && this._triggerEl.focus) {
      this._triggerEl.focus();
      this._triggerEl = null;
    }
  }

  toggle() { this._isOpen ? this.hide() : this.show(); }
  get isOpen() { return this._isOpen; }

  _updatePosition() {
    const pos = position(this._trigger, this._panel, {
      placement: this.getAttribute('placement') || 'bottom',
      offset: parseInt(this.getAttribute('offset')) || 4,
    });
    this._panel.style.left = pos.x + 'px';
    this._panel.style.top = pos.y + 'px';
    this._panel.dataset.placement = pos.placement;
  }
}

customElements.define('forgo-popover', ForgoPopover);
