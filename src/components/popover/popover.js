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
 * aria-expanded. The panel lives in this element's shadow root (manual slot
 * assignment keeps the author markup unchanged) and renders in the top layer,
 * so keyboard order is natural: Tab from the trigger enters the panel's
 * content, Tab past it continues after the popover, and the popover closes
 * when focus leaves it. Escape closes and returns focus; an outside click
 * closes without stealing focus.
 */
import { css } from '../base.js';
import { FloatingController } from '../../shared/floating-controller.js';
import { DismissController } from '../../shared/dismiss-controller.js';
import { controlOf, focusIsWithin, whenUpgraded } from '../../shared/trigger.js';

const styles = css`
  :host { display: inline-block; }
  .panel {
    position: fixed; inset: auto; margin: 0; box-sizing: border-box; display: none;
    z-index: var(--forgo-z-dropdown, 10000);
    color: var(--forgo-popover-fg, var(--forgo-text, #fafafa));
    background: var(--forgo-popover-bg, var(--forgo-surface-sunken, #111113));
    border: 1px solid var(--forgo-popover-border, var(--forgo-border, #27272a));
    border-radius: var(--forgo-popover-radius, var(--forgo-radius-control, 4px));
    box-shadow: var(--forgo-popover-shadow, var(--forgo-shadow-lg, 0 4px 12px rgba(0,0,0,0.5)));
    padding: var(--forgo-popover-pad, 8px);
  }
  .panel.open { display: block; }
`;

export class ForgoPopover extends HTMLElement {
  constructor() {
    super();
    /* manual slotting: first child → trigger slot, the rest → panel slot */
    const root = this.attachShadow({ mode: 'open', slotAssignment: 'manual' });
    root.adoptedStyleSheets = [styles];
    root.innerHTML = '<slot></slot><div class="panel" part="panel"><slot></slot></div>';
    [this._triggerSlot, this._contentSlot] = root.querySelectorAll('slot');
    this._panel = root.querySelector('.panel');
    this._mo = new MutationObserver(() => this._assign());
  }

  connectedCallback() {
    this._assign();
    this._mo.observe(this, { childList: true });
    if (this._built || !this._trigger) return;
    this._built = true;

    const label = this.getAttribute('label');
    if (label) { this._panel.setAttribute('role', 'dialog'); this._panel.setAttribute('aria-label', label); }

    whenUpgraded(this._trigger).then(() => {
      controlOf(this._trigger).setAttribute('aria-expanded', String(this.isOpen));
    });

    this._floating = new FloatingController(this._trigger, this._panel, {
      placement: this.getAttribute('placement') || 'bottom',
      offset: parseInt(this.getAttribute('offset')) || 4,
      topLayer: true,
      onHide: () => this.hide(),
    });
    this._dismiss = new DismissController({
      isInside: t => this.contains(t),
      onDismiss: () => this.hide(),
    });

    const mode = this.getAttribute('trigger') || 'click';
    if (mode.includes('click')) {
      this._trigger.addEventListener('click', e => { e.stopPropagation(); this.toggle(); });
    }
    if (mode.includes('hover')) {
      /* the panel is inside this element, so hovering onto it never counts as leaving */
      let timer;
      const closeDelay = parseInt(this.getAttribute('hover-close-delay')) || 150;
      this.addEventListener('mouseenter', () => { clearTimeout(timer); this.show(); });
      this.addEventListener('mouseleave', () => { clearTimeout(timer); timer = setTimeout(() => this.hide(), closeDelay); });
    }
    /* close when focus leaves the popover (trigger + panel) */
    this.addEventListener('focusout', e => {
      if (this.isOpen && !(e.relatedTarget && this.contains(e.relatedTarget)))
        this.hide({ restoreFocus: false });
    });
  }

  disconnectedCallback() {
    this._mo.disconnect();
    this.hide({ restoreFocus: false });
  }

  _assign() {
    const els = [...this.childNodes];
    const first = this.firstElementChild;
    this._trigger = this._trigger || first;
    if (!this._trigger) return;
    this._triggerSlot.assign(this._trigger);
    this._contentSlot.assign(...els.filter(n => n !== this._trigger));
  }

  show() {
    if (!this._floating || this._floating.isOpen) return;
    this._floating.open();
    controlOf(this._trigger).setAttribute('aria-expanded', 'true');
    this._dismiss.enable();
  }

  /** @param {{ restoreFocus?: boolean }} [opts] default: restore only if focus was in the panel */
  hide(opts = {}) {
    if (!this._floating || !this._floating.isOpen) return;
    const restore = opts.restoreFocus ?? focusIsWithin(this._panel);
    this._floating.close();
    this._dismiss.disable();
    controlOf(this._trigger).setAttribute('aria-expanded', 'false');
    if (restore) controlOf(this._trigger).focus();
  }

  toggle() { this.isOpen ? this.hide() : this.show(); }
  get isOpen() { return !!this._floating?.isOpen; }
}

customElements.define('forgo-popover', ForgoPopover);
