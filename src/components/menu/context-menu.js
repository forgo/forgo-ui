/**
 * <forgo-context-menu> — a menu opened on a target element's context menu
 * (right-click / long-press), or from the keyboard with Shift+F10 or the
 * ContextMenu key.
 *
 * Usage:
 *   <div id="canvas" tabindex="0">Right-click me</div>
 *   <forgo-context-menu for="canvas">
 *     <forgo-menu-item icon="copy">Copy</forgo-menu-item>
 *     <forgo-menu-item icon="pencil">Rename</forgo-menu-item>
 *     <hr>
 *     <forgo-menu-item icon="trash" data-variant="danger">Delete</forgo-menu-item>
 *   </forgo-context-menu>
 *
 * Attributes: for (id of the target; default: the parent element)
 * Methods: openAt(x, y), close(); Events: open (detail { x, y, target }), close
 *
 * Pointer opens at the pointer (a virtual anchor, shared/positioning); the
 * keyboard opens at the target. Focus moves into the menu and returns to the
 * target on close; the target should be focusable for keyboard users.
 * Items re-dispatch `click` on their <forgo-menu-item> (as <forgo-menu>).
 * Shares the menu engine (shared/menu-panel.js) with <forgo-menu>.
 */
import { css, motionStyles } from '../base.js';
import { FloatingController } from '../../shared/floating-controller.js';
import { DismissController } from '../../shared/dismiss-controller.js';
import { virtualAnchor } from '../../shared/positioning.js';
import { focusIsWithin } from '../../shared/trigger.js';
import { menuPanelStyles, MenuPanel } from '../../shared/menu-panel.js';
import { ensureMenuItem } from './menu-item.js';
import { renderIcon } from '../icon/registry.js';

ensureMenuItem();

const hostStyles = css`:host { display: contents; }`;

export class ForgoContextMenu extends HTMLElement {
  static observedAttributes = ['for'];

  constructor() {
    super();
    const root = this.attachShadow({ mode: 'open' });
    root.adoptedStyleSheets = [motionStyles, hostStyles, menuPanelStyles];
    root.innerHTML = '<div class="panel" part="panel" role="menu"></div>';
    this._panel = root.querySelector('.panel');
    this._isOpen = false;
    this._menu = new MenuPanel(this._panel, {
      renderIcon,
      onActivate: item => {
        this.close({ restoreFocus: true });
        item.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
      },
      onClose: opts => this.close(opts),
    });
    this._dismiss = new DismissController({
      isInside: t => this._panel.contains(t) || t === this,
      onDismiss: () => this.close(),
      escape: false,
      group: 'menu',
    });
    this._onContext = e => {
      e.preventDefault();
      this.openAt(e.clientX, e.clientY);
    };
    this._onKey = e => {
      if ((e.key === 'F10' && e.shiftKey) || e.key === 'ContextMenu') {
        e.preventDefault();
        const r = this._target.getBoundingClientRect();
        this.openAt(r.left + Math.min(16, r.width / 2), r.top + Math.min(16, r.height / 2));
      }
    };
  }

  connectedCallback() { this._bind(); }
  disconnectedCallback() { this.close({ restoreFocus: false }); this._unbind(); }
  attributeChangedCallback() { if (this.isConnected) { this._unbind(); this._bind(); } }

  _bind() {
    const id = this.getAttribute('for');
    this._target = (id && this.getRootNode().getElementById?.(id)) || this.parentElement;
    this._target?.addEventListener('contextmenu', this._onContext);
    this._target?.addEventListener('keydown', this._onKey);
  }

  _unbind() {
    this._target?.removeEventListener('contextmenu', this._onContext);
    this._target?.removeEventListener('keydown', this._onKey);
  }

  /** Open with the menu's top-left at a viewport point. */
  openAt(x, y) {
    if (this._isOpen) this.close({ restoreFocus: false });
    this._menu.build([...this.querySelectorAll(':scope > forgo-menu-item, :scope > hr')]);
    this._floating = new FloatingController(virtualAnchor(x, y, this._target), this._panel, {
      placement: 'bottom-start', offset: 0, topLayer: true,
      onHide: () => this.close(),
    });
    this._floating.open();
    this._isOpen = true;
    this._dismiss.enable();
    this._menu.start();
    this.dispatchEvent(new CustomEvent('open', { bubbles: true, detail: { x, y, target: this._target } }));
  }

  /** @param {{ restoreFocus?: boolean }} [opts] default: restore only if focus was in the menu */
  close(opts = {}) {
    if (!this._isOpen) return;
    const restore = opts.restoreFocus ?? focusIsWithin(this._panel);
    this._isOpen = false;
    this._floating?.close();
    this._dismiss.disable();
    this._menu.stop();
    if (restore && this._target?.focus) this._target.focus();
    this.dispatchEvent(new Event('close', { bubbles: true }));
  }

  get isOpen() { return this._isOpen; }
}

customElements.define('forgo-context-menu', ForgoContextMenu);
