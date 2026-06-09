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
import { position, autoUpdate } from '../../shared/positioning.js';

/* ── <forgo-menu-item> -- hidden data holder ─────────────────────────── */
export class ForgoMenuItem extends HTMLElement {
  connectedCallback() { this.style.display = 'none'; }
}
customElements.define('forgo-menu-item', ForgoMenuItem);

/* ── <forgo-menu> -- dropdown action menu ────────────────────────────── */
export class ForgoMenu extends HTMLElement {
  connectedCallback() {
    this.style.display = 'inline-block';

    /* Find trigger (first child that isn't forgo-menu-item) */
    this._trigger = null;
    for (const ch of this.children) {
      if (ch.tagName !== 'FG-MENU-ITEM') { this._trigger = ch; break; }
    }
    if (!this._trigger) return;

    /* Build panel */
    this._panel = document.createElement('div');
    this._panel.className = 'forgo-menu-panel';
    this._panel.setAttribute('role', 'menu');
    document.body.appendChild(this._panel);

    this._isOpen = false;
    this._entries = [];
    this._idx = -1;
    this._posCleanup = null;

    /* Trigger click */
    this._trigger.addEventListener('click', e => {
      e.stopPropagation();
      if (this._isOpen) this._close();
      else this._open();
    });

    /* Outside click */
    this._outsideClick = e => { if (this._isOpen && !this.contains(e.target) && !this._panel.contains(e.target)) this._close(); };
    document.addEventListener('click', this._outsideClick);
  }

  disconnectedCallback() {
    document.removeEventListener('click', this._outsideClick);
    if (this._keyHandler) {
      document.removeEventListener('keydown', this._keyHandler);
      this._keyHandler = null;
    }
    if (this._posCleanup) { this._posCleanup(); this._posCleanup = null; }
    if (this._panel) this._panel.remove();
  }

  _open() {
    /* Close any other open menus */
    document.querySelectorAll('forgo-menu').forEach(m => {
      if (m !== this && m._isOpen) m._close();
    });

    this._panel.innerHTML = '';
    this._entries = [];
    this._idx = -1;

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
      entry.addEventListener('mouseenter', () => {
        this._idx = i;
        this._highlight();
      });
      this._panel.appendChild(entry);
      this._entries.push(entry);
    });

    /* Show hidden for measurement, position, then reveal */
    this._panel.style.visibility = 'hidden';
    this._panel.classList.add('open');
    this._updatePosition();
    this._panel.style.visibility = '';
    this._isOpen = true;

    /* Start auto-updating position on scroll/resize */
    this._posCleanup = autoUpdate(this._trigger, this._panel,
      () => this._updatePosition(), { onHide: () => this._close() });

    /* Set aria on trigger button */
    const btn = this._trigger.querySelector('button') || this._trigger;
    btn.setAttribute('aria-haspopup', 'menu');
    btn.setAttribute('aria-expanded', 'true');

    /* Keyboard */
    this._keyHandler = e => this._onKey(e);
    document.addEventListener('keydown', this._keyHandler);

    /* Focus first entry */
    if (this._entries.length) {
      this._idx = 0;
      this._highlight();
      this._entries[0].focus();
    }
  }

  _close() {
    this._panel.classList.remove('open');
    this._isOpen = false;
    if (this._posCleanup) { this._posCleanup(); this._posCleanup = null; }
    const btn = this._trigger.querySelector('button') || this._trigger;
    btn.setAttribute('aria-expanded', 'false');
    if (this._keyHandler) {
      document.removeEventListener('keydown', this._keyHandler);
      this._keyHandler = null;
    }
    btn.focus();
  }

  _updatePosition() {
    const pos = position(this._trigger, this._panel, {
      placement: this.getAttribute('placement') || 'bottom-end',
      offset: 4,
    });
    this._panel.style.left = pos.x + 'px';
    this._panel.style.top = pos.y + 'px';
  }

  _onKey(e) {
    const len = this._entries.length;
    if (!len) return;
    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        this._idx = (this._idx + 1) % len;
        this._highlight();
        this._entries[this._idx].focus();
        break;
      case 'ArrowUp':
        e.preventDefault();
        this._idx = (this._idx - 1 + len) % len;
        this._highlight();
        this._entries[this._idx].focus();
        break;
      case 'Home':
        e.preventDefault();
        this._idx = 0;
        this._highlight();
        this._entries[this._idx].focus();
        break;
      case 'End':
        e.preventDefault();
        this._idx = len - 1;
        this._highlight();
        this._entries[this._idx].focus();
        break;
      case 'Enter': case ' ':
        e.preventDefault();
        if (this._idx >= 0 && this._idx < len) this._entries[this._idx].click();
        break;
      case 'Escape':
        e.preventDefault();
        this._close();
        break;
      case 'Tab':
        this._close();
        break;
    }
  }

  _highlight() {
    this._entries.forEach((el, i) => el.classList.toggle('active', i === this._idx));
  }
}

customElements.define('forgo-menu', ForgoMenu);
