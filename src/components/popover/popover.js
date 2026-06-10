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
 * The trigger stays a light-DOM child. Panel content is projected through a
 * <slot> in a self-shadowed panel host appended to document.body, so author
 * content keeps its page styling while the panel box is shadow-encapsulated.
 */
import { css, panelHost } from '../base.js';
import { FloatingController } from '../../shared/floating-controller.js';
import { DismissController } from '../../shared/dismiss-controller.js';

const panelStyles = css`
  :host {
    position: fixed; display: none;
    z-index: var(--forgo-z-dropdown, 10000);
    background: var(--forgo-popover-bg, var(--forgo-surface-sunken, #111113));
    border: 1px solid var(--forgo-popover-border, var(--forgo-border, #27272a));
    border-radius: var(--forgo-popover-radius, var(--forgo-radius-control, 4px));
    box-shadow: var(--forgo-popover-shadow, var(--forgo-shadow-lg, 0 4px 12px rgba(0,0,0,0.5)));
    padding: var(--forgo-popover-pad, 8px);
  }
  :host(.open) { display: block; }
`;

export class ForgoPopover extends HTMLElement {
  connectedCallback() {
    this.style.display = 'inline-block';

    /* Trigger: first element child (stays in light DOM) */
    this._trigger = this.firstElementChild;
    if (!this._trigger) return;

    /* Panel: self-shadowed host with a slot; author content projected through */
    this._panel = panelHost(panelStyles);
    this._panel.setAttribute('aria-hidden', 'true');
    this._panel.shadowRoot.innerHTML = '<slot></slot>';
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

    const mode = this.getAttribute('trigger') || 'click';
    if (mode.includes('click')) {
      this._trigger.addEventListener('click', e => { e.stopPropagation(); this.toggle(); });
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
    if (this._triggerEl && this._triggerEl.focus) { this._triggerEl.focus(); this._triggerEl = null; }
  }

  toggle() { this._floating.isOpen ? this.hide() : this.show(); }
  get isOpen() { return this._floating.isOpen; }
}

customElements.define('forgo-popover', ForgoPopover);
