/**
 * <forgo-menu-item> + <forgo-menu> -- dropdown action menu.
 *
 * Usage:
 *   <forgo-menu>
 *     <forgo-icon-button icon="dots-vertical" label="Actions"></forgo-icon-button>
 *     <forgo-menu-item icon="pencil">Edit</forgo-menu-item>
 *     <forgo-menu-item icon="trash" data-variant="danger">Delete</forgo-menu-item>
 *   </forgo-menu>
 *
 * ForgoMenu attributes: placement (default bottom-end)
 * ForgoMenuItem attributes: icon, data-variant (danger)
 *
 * Light DOM -- the menu panel is appended to document.body
 * to escape stacking contexts.
 */
import { renderIcon } from '../icon/registry.js';
import { FloatingController } from '../../shared/floating-controller.js';
import { DismissController } from '../../shared/dismiss-controller.js';
import { RovingFocus } from '../../shared/roving-focus.js';

const _NAV_KEYS = ['ArrowDown', 'ArrowUp', 'Home', 'End'];

/* ── <forgo-menu-item> -- hidden data holder ─────────────────────────── */
export class ForgoMenuItem extends HTMLElement {
  connectedCallback() { this.style.display = 'none'; }
}
customElements.define('forgo-menu-item', ForgoMenuItem);

/* ── <forgo-menu> -- dropdown action menu ────────────────────────────── */
export class ForgoMenu extends HTMLElement {
  connectedCallback() {
    this.style.display = 'inline-block';

    /* Find trigger (first child that isn't a menu item) */
    this._trigger = null;
    for (const ch of this.children) {
      if (!(ch instanceof ForgoMenuItem)) { this._trigger = ch; break; }
    }
    if (!this._trigger) return;

    /* Build panel */
    this._panel = document.createElement('div');
    this._panel.className = 'forgo-menu-panel';
    this._panel.setAttribute('role', 'menu');
    document.body.appendChild(this._panel);

    this._isOpen = false;
    this._entries = [];

    this._floating = new FloatingController(this._trigger, this._panel, {
      placement: this.getAttribute('placement') || 'bottom-end',
      offset: 4,
      onHide: () => this._close(),
    });
    /* Outside-click dismissal + "only one menu open" via group; Escape is
       handled by RovingFocus so it isn't bound here. */
    this._dismiss = new DismissController({
      isInside: t => this.contains(t) || this._panel.contains(t),
      onDismiss: () => this._close(),
      escape: false,
      group: 'menu',
    });
    this._roving = new RovingFocus({
      getItems: () => this._entries,
      onHighlight: idx => this._highlight(idx),
      onActivate: entry => entry.click(),
      onEscape: () => this._close(),
      onTab: () => this._close(),
    });

    /* Trigger click */
    this._trigger.addEventListener('click', e => {
      e.stopPropagation();
      if (this._isOpen) this._close();
      else this._open();
    });

    /* Keyboard (active only while open) */
    this._keyHandler = e => {
      this._roving.handleKey(e);
      if (_NAV_KEYS.includes(e.key)) {
        const el = this._entries[this._roving.index];
        if (el) el.focus();
      }
    };
  }

  disconnectedCallback() {
    if (this._dismiss) this._dismiss.destroy();
    if (this._floating) this._floating.destroy();
    if (this._keyHandler) document.removeEventListener('keydown', this._keyHandler);
    if (this._panel) this._panel.remove();
  }

  _open() {
    this._panel.innerHTML = '';
    this._entries = [];

    /* Build entries from <forgo-menu-item> children */
    const items = this.querySelectorAll('forgo-menu-item');
    items.forEach((item, i) => {
      const entry = document.createElement('div');
      entry.className = 'forgo-menu-entry';
      entry.setAttribute('role', 'menuitem');
      entry.tabIndex = -1;
      if (item.dataset.variant === 'danger') entry.classList.add('forgo-menu-entry-danger');

      const iconName = item.getAttribute('icon');
      if (iconName) {
        const iconEl = document.createElement('span');
        iconEl.className = 'forgo-menu-entry-icon';
        iconEl.innerHTML = renderIcon(iconName);
        entry.appendChild(iconEl);
      }
      const lbl = document.createElement('span');
      lbl.textContent = item.textContent;
      entry.appendChild(lbl);

      entry.addEventListener('click', e => {
        e.stopPropagation();
        this._close();
        /* Dispatch click on the original item so data-action delegation works */
        item.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
      });
      entry.addEventListener('mouseenter', () => this._roving.setIndex(i));
      this._panel.appendChild(entry);
      this._entries.push(entry);
    });

    /* Measure, position, reveal, start auto-update */
    this._floating.open();
    this._isOpen = true;
    this._dismiss.enable();

    /* Set aria on trigger button */
    const btn = this._trigger.querySelector('button') || this._trigger;
    btn.setAttribute('aria-haspopup', 'menu');
    btn.setAttribute('aria-expanded', 'true');

    /* Keyboard */
    document.addEventListener('keydown', this._keyHandler);

    /* Focus first entry */
    if (this._entries.length) {
      this._roving.setIndex(0);
      this._entries[0].focus();
    }
  }

  _close() {
    if (!this._isOpen) return;
    this._floating.close();
    this._dismiss.disable();
    this._isOpen = false;
    const btn = this._trigger.querySelector('button') || this._trigger;
    btn.setAttribute('aria-expanded', 'false');
    document.removeEventListener('keydown', this._keyHandler);
    btn.focus();
  }

  _highlight(idx) {
    this._entries.forEach((el, i) => el.classList.toggle('active', i === idx));
  }
}

customElements.define('forgo-menu', ForgoMenu);
