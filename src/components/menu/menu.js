/**
 * A dropdown action menu (WAI-ARIA menu button).
 *
 *   <forgo-menu>
 *     <forgo-icon-button icon="dots-vertical" label="Actions"></forgo-icon-button>
 *     <forgo-menu-item icon="pencil">Edit</forgo-menu-item>
 *     <hr>
 *     <forgo-menu-item icon="trash" intent="danger">Delete</forgo-menu-item>
 *   </forgo-menu>
 *
 * The first child is the trigger (it stays in the light DOM); its real control
 * gets aria-haspopup="menu" + aria-expanded. Enter / Space / ↓ open on the first
 * item, ↑ on the last; arrows and Home/End move (skipping disabled), typing jumps
 * to an item, Enter/Space activate, Escape closes and returns focus, Tab closes
 * and moves on. Choosing an item re-dispatches `click` on its <forgo-menu-item>.
 * The panel renders in the top layer.
 *
 * @tag forgo-menu
 * @attr {'bottom-start'|'bottom'|'bottom-end'|'top-start'|'top'|'top-end'|'left'|'right'} [placement=bottom-end] - Where the menu opens.
 * @attr {'sm'|'md'|'lg'} size - Size of the entries, and of a trigger that says no size itself (default: the trigger's).
 * @attr {boolean} open - Open (set it, or use show() / hide()).
 * @attr {boolean} no-tooltip - No tooltip when text is cut off.
 * @prop {boolean} open - Open.
 * @method show() - Open.
 * @method hide() - Close.
 * @method toggle(force?) - Open or close.
 * @event open - Opened (doesn't bubble).
 * @event close - Closed (doesn't bubble).
 * @slot - The trigger (the first child); <forgo-menu-item>s and <hr> separators are read, not rendered.
 * @csspart panel - The menu.
 * @csspart item - Each entry.
 */
import { css, motionStyles, sizeInheritStyles, sizeStyles } from '../base.js';
import { FloatingController } from '../../shared/floating-controller.js';
import { DismissController } from '../../shared/dismiss-controller.js';
import { controlOf, focusIsWithin, whenUpgraded } from '../../shared/trigger.js';
import { menuPanelStyles, MenuPanel } from '../../shared/menu-panel.js';
import { ensureMenuItem, chooseItem, entriesOf } from './menu-item.js';
import { renderIcon } from '../icon/registry.js';
import { popupApi, openAttribute, openOnConnect, popupStyles } from '../../shared/popup.js';
import { cutTextTooltips } from '../../shared/cut-text.js';

ensureMenuItem();

const hostStyles = css`:host { display: inline-block; }`;

/* ── <forgo-menu> -- dropdown action menu ────────────────────────────── */
export class ForgoMenu extends HTMLElement {
  static observedAttributes = ['open'];

  constructor() {
    super();
    cutTextTooltips(this);
    this._internals = this.attachInternals();
    /* manual slotting: only the trigger renders; <forgo-menu-item>s are data */
    const root = this.attachShadow({ mode: 'open', slotAssignment: 'manual' });
    root.adoptedStyleSheets = [motionStyles, sizeStyles, sizeInheritStyles, hostStyles, popupStyles, menuPanelStyles];
    root.innerHTML = '<slot></slot><div class="panel" part="panel" role="menu"></div>';
    this._slot = root.querySelector('slot');
    this._panel = root.querySelector('.panel');
  }

  connectedCallback() {
    if (this._built) { openOnConnect(this); return; }
    /* the trigger: first child that isn't a menu item */
    this._trigger = [...this.children].find(ch => ch.localName !== 'forgo-menu-item') || null;
    if (!this._trigger) return;
    this._built = true;
    this._slot.assign(this._trigger);
    this._floating = new FloatingController(this._trigger, this._panel, {
      host: this, topLayer: true, placement: 'bottom-end',
      gap: 'var(--forgo-menu-popup-gap, var(--forgo-popup-gap, 4px))',
      onHide: () => this.hide(),
    });
    /* outside-click dismissal + "only one menu open" via group; Escape is the panel's */
    this._dismiss = new DismissController({
      isInside: t => this.contains(t) || this._panel.contains(t),
      onDismiss: () => this.hide(),
      escape: false,
      group: 'menu',
    });
    this._menu = new MenuPanel(this._panel, {
      renderIcon,
      onActivate: item => {
        this.hide({ restoreFocus: true });
        /* re-dispatch on the original item so data-action delegation works */
        chooseItem(item);
      },
      onClose: opts => this.hide(opts),
    });

    /* menu-button semantics on the trigger's real control, from the start */
    whenUpgraded(this._trigger).then(() => {
      const ctl = controlOf(this._trigger);
      ctl.setAttribute('aria-haspopup', 'menu');
      ctl.setAttribute('aria-expanded', String(this.open));
    });

    /* Enter/Space on a native button arrive as click */
    this._trigger.addEventListener('click', e => {
      e.stopPropagation();
      if (this.open) this.hide({ restoreFocus: true });
      else this.show();
    });
    /* ArrowDown / ArrowUp on the trigger open on the first / last item */
    this._trigger.addEventListener('keydown', e => {
      if (this.open || (e.key !== 'ArrowDown' && e.key !== 'ArrowUp')) return;
      e.preventDefault();
      e.stopPropagation();   // the panel's document key handler is added during this event
      this.show(e.key === 'ArrowUp');
    });
    openOnConnect(this);
  }

  attributeChangedCallback(name) { if (this._built) openAttribute(this, name); }

  disconnectedCallback() { this.hide({ restoreFocus: false }); }

  get size() { return this.getAttribute('size'); }
  set size(v) { if (v == null || v === '') this.removeAttribute('size'); else this.setAttribute('size', v); }

  /* no size of its own: as large as what opens it, wherever that got its size from (its attribute, a toolbar) */
  _fit() {
    const from = this.hasAttribute('size') ? null : getComputedStyle(this._trigger);
    for (const name of ['--_size-h', '--_size-text']) this._panel.style.setProperty(name, from?.getPropertyValue(name) ?? '');
  }

  /** @param {boolean} [focusLast] start on the last item instead of the first */
  show(focusLast) {
    if (!this._built || this.open) return;
    this._fit();
    this._menu.build(entriesOf(this));
    this._floating.open();
    this._dismiss.enable();
    controlOf(this._trigger).setAttribute('aria-expanded', 'true');
    this._menu.start(focusLast);
  }

  /** @param {{ restoreFocus?: boolean }} [opts] default: restore only if focus was in the menu */
  hide(opts = {}) {
    if (!this.open) return;
    const restore = opts.restoreFocus ?? focusIsWithin(this._panel);
    this._floating.close();
    this._dismiss.disable();
    this._menu.stop();
    const ctl = controlOf(this._trigger);
    ctl.setAttribute('aria-expanded', 'false');
    if (restore) ctl.focus();
  }
}

popupApi(ForgoMenu, el => el._floating?.isOpen);
customElements.define('forgo-menu', ForgoMenu);
