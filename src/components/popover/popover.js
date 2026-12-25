/**
 * A floating panel opened by its trigger, on click or hover (disclosure pattern).
 *
 *   <forgo-popover trigger="click" placement="bottom" label="Filters">
 *     <button>Filters</button>
 *     <div>Popover content here</div>
 *   </forgo-popover>
 *
 * The first child is the trigger; its real control gets aria-expanded. The rest is
 * the panel content, projected (manual slot assignment, so author markup keeps its
 * page styling) into a panel in this shadow root that renders in the top layer.
 * Tab from the trigger enters the panel, Tab past it continues after the popover,
 * and the popover closes when focus leaves it. Escape closes and returns focus; an
 * outside click closes without stealing focus.
 *
 * @tag forgo-popover
 * @attr {'click'|'hover'|'click hover'} [trigger=click] - What opens it (read once).
 * @attr {'bottom-start'|'bottom'|'bottom-end'|'top-start'|'top'|'top-end'|'left'|'right'} [placement=bottom] - Where it opens (read once).
 * @attr {number} offset - Gap from the trigger in px, for this one (default: the theme's, 4).
 * @attr {number} [hover-close-delay=150] - Hover mode: ms before closing (read once).
 * @attr {string} label - Names the panel as a dialog.
 * @attr {boolean} open - Open (set it, or use show() / hide()).
 * @prop {boolean} open - Open.
 * @method show() - Open.
 * @method hide() - Close.
 * @method toggle(force?) - Open or close.
 * @event open - Opened (doesn't bubble).
 * @event close - Closed (doesn't bubble).
 * @slot - The trigger (first child) and the panel content (the rest).
 * @csspart panel - The floating panel.
 */
import { css, motionStyles } from '../base.js';
import { FloatingController } from '../../shared/floating-controller.js';
import { DismissController } from '../../shared/dismiss-controller.js';
import { controlOf, focusIsWithin, whenUpgraded, onFocusLeave } from '../../shared/trigger.js';
import { popupShadow } from '../../shared/look.js';
import { popupApi, openAttribute, openOnConnect, popupStyles } from '../../shared/popup.js';
import { hoverIntent } from '../../shared/hover-intent.js';

const styles = css`
  :host { display: inline-block; }
  .panel {
    display: none;
    z-index: var(--forgo-z-dropdown, 10000);
    color: var(--forgo-popover-fg, var(--forgo-fg, light-dark(#18181b, #fafafa)));
    background: var(--forgo-popover-bg, var(--forgo-surface-sunken, light-dark(#f9f9fb, #111113)));
    border: var(--forgo-border-width, 1px) solid var(--forgo-popover-border, var(--forgo-border, light-dark(#e0e0e4, #27272a)));
    border-radius: var(--forgo-popover-radius, var(--forgo-radius-panel, 4px));
    box-shadow: var(--forgo-popover-shadow, ${popupShadow});
    padding: var(--forgo-popover-pad, var(--forgo-space-2, 8px));
  }
  .panel.open { display: block; }
`;

export class ForgoPopover extends HTMLElement {
  static observedAttributes = ['open', 'offset'];

  constructor() {
    super();
    this._internals = this.attachInternals();
    /* manual slotting: first child → trigger slot, the rest → panel slot */
    const root = this.attachShadow({ mode: 'open', slotAssignment: 'manual' });
    root.adoptedStyleSheets = [motionStyles, popupStyles, styles];
    root.innerHTML = '<slot></slot><div class="panel" part="panel"><slot></slot></div>';
    [this._triggerSlot, this._contentSlot] = root.querySelectorAll('slot');
    this._panel = root.querySelector('.panel');
    this._mo = new MutationObserver(() => this._assign());
  }

  connectedCallback() {
    this._assign();
    this._mo.observe(this, { childList: true });
    if (this._built || !this._trigger) { openOnConnect(this); return; }
    this._built = true;

    const label = this.getAttribute('label');
    if (label) { this._panel.setAttribute('role', 'dialog'); this._panel.setAttribute('aria-label', label); }

    whenUpgraded(this._trigger).then(() => {
      controlOf(this._trigger).setAttribute('aria-expanded', String(this.open));
    });

    this._floating = new FloatingController(this._trigger, this._panel, {
      host: this, topLayer: true,
      placement: this.getAttribute('placement') || 'bottom',
      gap: 'var(--forgo-popover-popup-gap, var(--forgo-popup-gap, 4px))',
      onHide: () => this.hide(),
    });
    this._syncOffset();
    this._dismiss = new DismissController({
      isInside: t => this.contains(t),
      onDismiss: () => this.hide(),
    });

    const mode = this.getAttribute('trigger') || 'click';
    if (mode.includes('click')) {
      this._trigger.addEventListener('click', e => { e.stopPropagation(); this.toggle(); });
    }
    if (mode.includes('hover')) {
      this._hover = hoverIntent(this, {
        anchor: () => this._trigger, panel: () => this._panel,
        isOpen: () => this.open, show: () => this.show(), hide: () => this.hide(),
        closeDelay: parseInt(this.getAttribute('hover-close-delay'), 10) || 150,
      });
    }
    /* close when focus leaves the popover (trigger + panel) */
    onFocusLeave(this, () => { if (this.open) this.hide({ restoreFocus: false }); });
    openOnConnect(this);
  }

  attributeChangedCallback(name) {
    if (!this._built || openAttribute(this, name)) return;
    this._syncOffset();
  }

  _syncOffset() {
    const n = parseFloat(this.getAttribute('offset'));
    this._floating.opts.offset = Number.isFinite(n) ? n : null;
    if (this.open) this._floating.reposition();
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
    this._hover?.stop();
    const restore = opts.restoreFocus ?? focusIsWithin(this._panel);
    this._floating.close();
    this._dismiss.disable();
    controlOf(this._trigger).setAttribute('aria-expanded', 'false');
    if (restore) controlOf(this._trigger).focus();
  }

}

popupApi(ForgoPopover, el => el._floating?.isOpen);
customElements.define('forgo-popover', ForgoPopover);
