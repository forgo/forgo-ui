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
import { FloatingController } from '../../shared/floating-controller.js';
import { DismissController } from '../../shared/dismiss-controller.js';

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

    this._floating = new FloatingController(this._trigger, this._panel, {
      placement: this.getAttribute('placement') || 'bottom',
      offset: parseInt(this.getAttribute('offset')) || 4,
      onHide: () => this.hide(),
    });
    this._dismiss = new DismissController({
      isInside: t => this.contains(t) || this._panel.contains(t),
      onDismiss: () => this.hide(),
    });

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
  }

  disconnectedCallback() {
    if (this._dismiss) this._dismiss.destroy();
    if (this._floating) this._floating.destroy();
    if (this._panel) this._panel.remove();
  }

  show() {
    if (this._floating.isOpen) return;
    /* Remember the element that had focus so we can restore it on close */
    this._triggerEl = document.activeElement;
    this._floating.open();
    this._panel.setAttribute('aria-hidden', 'false');
    const btn = this._trigger.querySelector('button') || this._trigger;
    btn.setAttribute('aria-expanded', 'true');
    this._dismiss.enable();
  }

  hide() {
    if (!this._floating.isOpen) return;
    this._floating.close();
    this._dismiss.disable();
    this._panel.setAttribute('aria-hidden', 'true');
    const btn = this._trigger.querySelector('button') || this._trigger;
    btn.setAttribute('aria-expanded', 'false');
    /* Return focus to the element that triggered the popover */
    if (this._triggerEl && this._triggerEl.focus) {
      this._triggerEl.focus();
      this._triggerEl = null;
    }
  }

  toggle() { this._floating.isOpen ? this.hide() : this.show(); }
  get isOpen() { return this._floating.isOpen; }
}

customElements.define('forgo-popover', ForgoPopover);
