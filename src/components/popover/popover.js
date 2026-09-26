/**
 * <forgo-popover> -- floating panel triggered by click or hover.
 *
 * Usage:
 *   <forgo-popover trigger="click" placement="bottom">
 *     <button>Open</button>
 *     <div>Popover content here</div>
 *   </forgo-popover>
 *
 * Attributes: trigger (click|hover), placement, offset, hover-close-delay,
 *   label (names the panel as a dialog)
 * Methods: show(), hide(), toggle(); property isOpen
 *
 * The trigger stays a light-DOM child. Panel content is projected through a
 * <slot> in a self-shadowed panel host appended to document.body, so author
 * content keeps its page styling while the panel box is shadow-encapsulated.
 *
 * Accessibility (disclosure pattern): the trigger's real control gets
 * aria-expanded + aria-controls. Because the panel lives at the end of <body>,
 * keyboard order is bridged: Tab from the open trigger enters the panel,
 * Tab past its end continues after the trigger, Shift+Tab from its start
 * returns to the trigger. Escape closes and returns focus; an outside click
 * closes without stealing focus.
 */
import { css, panelHost } from '../base.js';
import { FloatingController } from '../../shared/floating-controller.js';
import { DismissController } from '../../shared/dismiss-controller.js';
import { controlOf, focusIsWithin, whenUpgraded } from '../../shared/trigger.js';

const FOCUSABLE = 'a[href],button:not([disabled]),input:not([disabled]):not([type=hidden]),' +
  'select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';
let _uid = 0;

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
    if (this._built) { document.body.appendChild(this._panel); return; }
    this.style.display = 'inline-block';

    /* Trigger: first element child (stays in light DOM) */
    this._trigger = this.firstElementChild;
    if (!this._trigger) return;
    this._built = true;

    /* Panel: self-shadowed host with a slot; author content projected through */
    this._panel = panelHost(panelStyles);
    this._panel.id = 'forgo-popover-' + (++_uid);
    this._panel.setAttribute('aria-hidden', 'true');
    const label = this.getAttribute('label');
    if (label) { this._panel.setAttribute('role', 'dialog'); this._panel.setAttribute('aria-label', label); }
    this._panel.shadowRoot.innerHTML = '<slot></slot>';
    while (this._trigger.nextSibling)
      this._panel.appendChild(this._trigger.nextSibling);
    document.body.appendChild(this._panel);

    whenUpgraded(this._trigger).then(() => {
      const ctl = controlOf(this._trigger);
      ctl.setAttribute('aria-expanded', String(this.isOpen));
      /* aria-controls only resolves within one tree: skip when the control is in a shadow root */
      if (ctl.getRootNode() === document) ctl.setAttribute('aria-controls', this._panel.id);
    });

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
      const later = () => { clearTimeout(timer); timer = setTimeout(() => this.hide(), closeDelay); };
      this.addEventListener('mouseenter', () => { clearTimeout(timer); this.show(); });
      this.addEventListener('mouseleave', later);
      this._panel.addEventListener('mouseenter', () => clearTimeout(timer));
      this._panel.addEventListener('mouseleave', later);
    }

    /* Bridge Tab order between the trigger and the body-appended panel. */
    this._trigger.addEventListener('keydown', e => {
      if (e.key !== 'Tab' || e.shiftKey || !this.isOpen) return;
      const first = this._focusables()[0];
      if (first) { e.preventDefault(); first.focus(); }
    });
    this._panel.addEventListener('keydown', e => {
      if (e.key !== 'Tab') return;
      const items = this._focusables();
      const active = e.composedPath()[0];
      if (e.shiftKey && active === items[0]) {
        e.preventDefault();
        controlOf(this._trigger).focus();
      } else if (!e.shiftKey && active === items[items.length - 1]) {
        /* park on the trigger and let the browser's Tab continue from there */
        this.hide({ restoreFocus: true });
      }
    });
  }

  disconnectedCallback() {
    this.hide({ restoreFocus: false });
    if (this._panel) this._panel.remove();
  }

  _focusables() {
    return [...this._panel.querySelectorAll(FOCUSABLE)].filter(el => el.offsetParent !== null || el.getClientRects().length);
  }

  show() {
    if (!this._floating || this._floating.isOpen) return;
    this._floating.open();
    this._panel.setAttribute('aria-hidden', 'false');
    controlOf(this._trigger).setAttribute('aria-expanded', 'true');
    this._dismiss.enable();
  }

  /** @param {{ restoreFocus?: boolean }} [opts] default: restore only if focus was in the panel */
  hide(opts = {}) {
    if (!this._floating || !this._floating.isOpen) return;
    const restore = opts.restoreFocus ?? focusIsWithin(this._panel);
    this._floating.close();
    this._dismiss.disable();
    this._panel.setAttribute('aria-hidden', 'true');
    controlOf(this._trigger).setAttribute('aria-expanded', 'false');
    if (restore) controlOf(this._trigger).focus();
  }

  toggle() { this.isOpen ? this.hide() : this.show(); }
  get isOpen() { return !!this._floating?.isOpen; }
}

customElements.define('forgo-popover', ForgoPopover);
