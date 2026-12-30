/**
 * A menu opened on a target's context menu (right-click / long-press), or from the
 * keyboard with Shift+F10 or the ContextMenu key.
 *
 *   <div id="canvas" tabindex="0">Right-click me</div>
 *   <forgo-context-menu for="canvas">
 *     <forgo-menu-item icon="copy">Copy</forgo-menu-item>
 *     <hr>
 *     <forgo-menu-item icon="trash" intent="danger">Delete</forgo-menu-item>
 *   </forgo-context-menu>
 *
 * The pointer opens it at the pointer, the keyboard at the target. Focus moves
 * into the menu and returns to the target on close (make the target focusable
 * for keyboard users). Same keys and item events as <forgo-menu>.
 *
 * @tag forgo-context-menu
 * @attr {string} for - Id of the target (default: the parent element).
 * @attr {boolean} no-tooltip - No tooltip when text is cut off.
 * @prop {boolean} open - Open.
 * @attr {'sm'|'md'|'lg'} [size=md] - Size of the entries.
 * @method show(x, y) - Open at a viewport point (default: the target's corner).
 * @method hide() - Close.
 * @event open - Opened (detail { x, y, target }; doesn't bubble).
 * @event close - Closed (doesn't bubble).
 * @csspart panel - The menu.
 * @csspart item - Each entry.
 */
import { css, motionStyles, sizeStyles } from '../base.js';
import { FloatingController } from '../../shared/floating-controller.js';
import { DismissController } from '../../shared/dismiss-controller.js';
import { virtualAnchor } from '../../shared/positioning.js';
import { focusIsWithin } from '../../shared/trigger.js';
import { menuPanelStyles, MenuPanel } from '../../shared/menu-panel.js';
import { ensureMenuItem, chooseItem, entriesOf } from './menu-item.js';
import { renderIcon } from '../icon/registry.js';
import { popupApi, popupStyles } from '../../shared/popup.js';
import { cutTextTooltips } from '../../shared/cut-text.js';

ensureMenuItem();

const hostStyles = css`:host { display: contents; }`;

export class ForgoContextMenu extends HTMLElement {
  static observedAttributes = ['for'];

  get size() { return this.getAttribute('size'); }
  set size(v) { if (v == null || v === '') this.removeAttribute('size'); else this.setAttribute('size', v); }

  constructor() {
    super();
    cutTextTooltips(this);
    const root = this.attachShadow({ mode: 'open' });
    root.adoptedStyleSheets = [motionStyles, sizeStyles, hostStyles, popupStyles, menuPanelStyles];
    root.innerHTML = '<div class="panel" part="panel" role="menu"></div>';
    this._panel = root.querySelector('.panel');
    this._internals = this.attachInternals();
    this._menu = new MenuPanel(this._panel, {
      renderIcon,
      onActivate: item => {
        this.hide({ restoreFocus: true });
        chooseItem(item);
      },
      onClose: opts => this.hide(opts),
    });
    this._dismiss = new DismissController({
      isInside: t => this._panel.contains(t) || t === this,
      onDismiss: () => this.hide(),
      escape: false,
      group: 'menu',
    });
    this._onContext = e => {
      e.preventDefault();
      this.show(e.clientX, e.clientY);
    };
    this._onKey = e => {
      if ((e.key === 'F10' && e.shiftKey) || e.key === 'ContextMenu') {
        e.preventDefault();
        this.show();
      }
    };
  }

  connectedCallback() { this._bind(); }
  disconnectedCallback() { this.hide({ restoreFocus: false }); this._unbind(); }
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

  /** Open with the menu's corner at a viewport point — or, without one, at the target's. */
  show(x, y) {
    if (this.open) this.hide({ restoreFocus: false });
    if (x == null) {
      const r = this._target.getBoundingClientRect();
      [x, y] = [r.left + Math.min(16, r.width / 2), r.top + Math.min(16, r.height / 2)];
    }
    this._menu.build(entriesOf(this));
    this._floating = new FloatingController(virtualAnchor(x, y, this._target), this._panel, {
      host: this, placement: 'bottom-start', offset: 0, topLayer: true,
      detail: () => ({ x, y, target: this._target }),
      onHide: () => this.hide(),
    });
    this._floating.open();
    this._dismiss.enable();
    this._menu.start();
  }

  /** @param {{ restoreFocus?: boolean }} [opts] default: restore only if focus was in the menu */
  hide(opts = {}) {
    if (!this.open) return;
    const restore = opts.restoreFocus ?? focusIsWithin(this._panel);
    this._floating.close();
    this._dismiss.disable();
    this._menu.stop();
    if (restore && this._target?.focus) this._target.focus();
  }

}

popupApi(ForgoContextMenu, el => el._floating?.isOpen);
customElements.define('forgo-context-menu', ForgoContextMenu);
