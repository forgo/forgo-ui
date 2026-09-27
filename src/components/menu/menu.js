/**
 * A dropdown action menu (WAI-ARIA menu button).
 *
 *   <forgo-menu>
 *     <forgo-icon-button icon="dots-vertical" label="Actions"></forgo-icon-button>
 *     <forgo-menu-item icon="pencil">Edit</forgo-menu-item>
 *     <hr>
 *     <forgo-menu-item icon="trash" data-variant="danger">Delete</forgo-menu-item>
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
 * @attr {'bottom-start'|'bottom'|'bottom-end'|'top-start'|'top'|'top-end'|'left'|'right'} [placement=bottom-end] - Where the menu opens (read once).
 * @slot - The trigger (the first child); <forgo-menu-item>s and <hr> separators are read, not rendered.
 * @csspart panel - The menu.
 * @csspart item - Each entry.
 */
import { css, motionStyles } from '../base.js';
import { FloatingController } from '../../shared/floating-controller.js';
import { DismissController } from '../../shared/dismiss-controller.js';
import { controlOf, focusIsWithin, whenUpgraded } from '../../shared/trigger.js';
import { menuPanelStyles, MenuPanel } from '../../shared/menu-panel.js';
import { ensureMenuItem } from './menu-item.js';
import { renderIcon } from '../icon/registry.js';

ensureMenuItem();

const hostStyles = css`:host { display: inline-block; }`;

/* ── <forgo-menu> -- dropdown action menu ────────────────────────────── */
export class ForgoMenu extends HTMLElement {
  constructor() {
    super();
    /* manual slotting: only the trigger renders; <forgo-menu-item>s are data */
    const root = this.attachShadow({ mode: 'open', slotAssignment: 'manual' });
    root.adoptedStyleSheets = [motionStyles, hostStyles, menuPanelStyles];
    root.innerHTML = '<slot></slot><div class="panel" part="panel" role="menu"></div>';
    this._slot = root.querySelector('slot');
    this._panel = root.querySelector('.panel');
  }

  connectedCallback() {
    if (this._built) return;
    /* the trigger: first child that isn't a menu item */
    this._trigger = [...this.children].find(ch => ch.localName !== 'forgo-menu-item') || null;
    if (!this._trigger) return;
    this._built = true;
    this._slot.assign(this._trigger);
    this._isOpen = false;

    this._floating = new FloatingController(this._trigger, this._panel, {
      placement: this.getAttribute('placement') || 'bottom-end', offset: 4, topLayer: true,
      onHide: () => this._close(),
    });
    /* outside-click dismissal + "only one menu open" via group; Escape is the panel's */
    this._dismiss = new DismissController({
      isInside: t => this.contains(t) || this._panel.contains(t),
      onDismiss: () => this._close(),
      escape: false,
      group: 'menu',
    });
    this._menu = new MenuPanel(this._panel, {
      renderIcon,
      onActivate: item => {
        this._close({ restoreFocus: true });
        /* re-dispatch on the original item so data-action delegation works */
        item.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
      },
      onClose: opts => this._close(opts),
    });

    /* menu-button semantics on the trigger's real control, from the start */
    whenUpgraded(this._trigger).then(() => {
      const ctl = controlOf(this._trigger);
      ctl.setAttribute('aria-haspopup', 'menu');
      ctl.setAttribute('aria-expanded', String(!!this._isOpen));
    });

    /* Enter/Space on a native button arrive as click */
    this._trigger.addEventListener('click', e => {
      e.stopPropagation();
      if (this._isOpen) this._close({ restoreFocus: true });
      else this._open();
    });
    /* ArrowDown / ArrowUp on the trigger open on the first / last item */
    this._trigger.addEventListener('keydown', e => {
      if (this._isOpen || (e.key !== 'ArrowDown' && e.key !== 'ArrowUp')) return;
      e.preventDefault();
      e.stopPropagation();   // the panel's document key handler is added during this event
      this._open(e.key === 'ArrowUp');
    });
  }

  disconnectedCallback() { this._close({ restoreFocus: false }); }

  _open(focusLast) {
    this._menu.build([...this.querySelectorAll(':scope > forgo-menu-item, :scope > hr')]);
    this._floating.open();
    this._isOpen = true;
    this._dismiss.enable();
    controlOf(this._trigger).setAttribute('aria-expanded', 'true');
    this._menu.start(focusLast);
  }

  /** @param {{ restoreFocus?: boolean }} [opts] default: restore only if focus was in the menu */
  _close(opts = {}) {
    if (!this._isOpen) return;
    const restore = opts.restoreFocus ?? focusIsWithin(this._panel);
    this._floating.close();
    this._dismiss.disable();
    this._menu.stop();
    this._isOpen = false;
    const ctl = controlOf(this._trigger);
    ctl.setAttribute('aria-expanded', 'false');
    if (restore) ctl.focus();
  }
}

customElements.define('forgo-menu', ForgoMenu);
