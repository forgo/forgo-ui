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
 * ForgoMenuItem attributes: icon, data-variant (danger), disabled
 *
 * The trigger stays in the light DOM (manually slotted); the menu panel lives
 * in this element's shadow root and renders in the top layer (Popover API),
 * so it escapes clipping / stacking contexts.
 *
 * WAI-ARIA menu button: the trigger's real control (e.g. the <button> inside
 * <forgo-icon-button>) gets aria-haspopup="menu" + aria-expanded. Enter /
 * Space / ArrowDown open on the first item, ArrowUp on the last; arrows,
 * Home/End move (skipping disabled items); Enter/Space activate; Escape
 * closes and returns focus; Tab closes and moves on. Clicking an item
 * re-dispatches `click` on its <forgo-menu-item>. An outside click closes
 * without stealing focus.
 */
import { css } from '../base.js';
import { renderIcon } from '../icon/registry.js';
import { FloatingController } from '../../shared/floating-controller.js';
import { DismissController } from '../../shared/dismiss-controller.js';
import { RovingFocus } from '../../shared/roving-focus.js';

import { controlOf, focusIsWithin, whenUpgraded } from '../../shared/trigger.js';

const _NAV_KEYS = ['ArrowDown', 'ArrowUp', 'Home', 'End'];

const panelStyles = css`
  :host { display: inline-block; }
  /* the panel lives in this element's shadow root, next to the trigger, in the top layer */
  .panel {
    position: fixed; inset: auto; margin: 0; box-sizing: border-box; color: inherit;
    display: none; flex-direction: column;
    min-width: var(--forgo-menu-min-width, 160px);
    padding: var(--forgo-menu-pad, 4px) 0;
    background: var(--forgo-menu-bg, var(--forgo-surface-sunken, #111113));
    border: 1px solid var(--forgo-menu-border, var(--forgo-border, #27272a));
    border-radius: var(--forgo-menu-radius, var(--forgo-radius-control, 4px));
    box-shadow: var(--forgo-menu-shadow, var(--forgo-shadow-lg, 0 4px 12px rgba(0,0,0,0.5)));
    z-index: var(--forgo-z-dropdown, 10000);
  }
  .panel.open { display: flex; }
  .forgo-menu-entry {
    display: flex; align-items: center; gap: var(--forgo-space-2, 8px);
    padding: 0 var(--forgo-space-3, 12px); height: 28px;
    font-size: var(--forgo-menu-text, var(--forgo-text-sm, 0.8125rem));
    color: var(--forgo-menu-fg, var(--forgo-text-2, #a1a1aa));
    cursor: pointer; white-space: nowrap; outline: none;
  }
  .forgo-menu-entry:hover, .forgo-menu-entry.active {
    background: var(--forgo-menu-bg-hover, var(--forgo-surface-2, #232329));
    color: var(--forgo-menu-fg-hover, var(--forgo-text, #fafafa));
  }
  .forgo-menu-entry[aria-disabled="true"] {
    opacity: var(--forgo-disabled-opacity, 0.5);
    cursor: var(--forgo-disabled-cursor, not-allowed);
    background: none;
  }
  .forgo-menu-entry-icon { line-height: 0; flex-shrink: 0; }
  .forgo-menu-entry-icon svg { width: 14px; height: 14px; }
  .forgo-menu-entry-danger { color: var(--forgo-menu-fg-danger, var(--forgo-danger, #ef4444)); }
  .forgo-menu-entry-danger:hover, .forgo-menu-entry-danger.active {
    background: var(--forgo-menu-bg-danger, var(--forgo-color-danger-bg, #ef444418));
    color: var(--forgo-menu-fg-danger, var(--forgo-danger, #ef4444));
  }
`;

/* ── <forgo-menu-item> -- hidden data holder ─────────────────────────── */
export class ForgoMenuItem extends HTMLElement {
  /* a data holder: never rendered (not slotted by <forgo-menu>) */
}
customElements.define('forgo-menu-item', ForgoMenuItem);

/* ── <forgo-menu> -- dropdown action menu ────────────────────────────── */
export class ForgoMenu extends HTMLElement {
  constructor() {
    super();
    /* manual slotting: only the trigger renders; <forgo-menu-item>s are data */
    const root = this.attachShadow({ mode: 'open', slotAssignment: 'manual' });
    root.adoptedStyleSheets = [panelStyles];
    root.innerHTML = '<slot></slot><div class="panel" part="panel" role="menu"></div>';
    this._slot = root.querySelector('slot');
    this._panel = root.querySelector('.panel');
  }

  connectedCallback() {
    if (this._built) return;

    /* Find trigger (first child that isn't a menu item) */
    this._trigger = null;
    for (const ch of this.children) {
      if (!(ch instanceof ForgoMenuItem)) { this._trigger = ch; break; }
    }
    if (!this._trigger) return;
    this._built = true;
    this._slot.assign(this._trigger);

    this._isOpen = false;
    this._entries = [];

    this._floating = new FloatingController(this._trigger, this._panel, {
      placement: this.getAttribute('placement') || 'bottom-end',
      offset: 4,
      topLayer: true,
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
      isDisabled: entry => entry.getAttribute('aria-disabled') === 'true',
      onHighlight: idx => this._highlight(idx),
      onActivate: entry => entry.click(),
      onEscape: () => this._close({ restoreFocus: true }),
      onTab: () => this._close({ restoreFocus: true }),   // park on trigger; browser Tab continues
    });

    /* Menu-button semantics live on the trigger's real control, from the start
       (after the trigger upgrades, if it's a custom element defined later). */
    whenUpgraded(this._trigger).then(() => {
      const ctl = controlOf(this._trigger);
      ctl.setAttribute('aria-haspopup', 'menu');
      ctl.setAttribute('aria-expanded', String(!!this._isOpen));
    });

    /* Trigger click (Enter/Space on a native button arrive as click) */
    this._trigger.addEventListener('click', e => {
      e.stopPropagation();
      if (this._isOpen) this._close({ restoreFocus: true });
      else this._open();
    });
    /* ArrowDown / ArrowUp on the trigger open on the first / last item */
    this._trigger.addEventListener('keydown', e => {
      if (this._isOpen || (e.key !== 'ArrowDown' && e.key !== 'ArrowUp')) return;
      e.preventDefault();
      /* _open() adds a document keydown handler; stop this same event reaching it */
      e.stopPropagation();
      this._open(e.key === 'ArrowUp');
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

  disconnectedCallback() { this._close({ restoreFocus: false }); }

  _open(focusLast) {
    this._panel.textContent = '';
    this._entries = [];

    /* Build entries from <forgo-menu-item> children */
    const items = this.querySelectorAll('forgo-menu-item');
    items.forEach((item, i) => {
      const entry = document.createElement('div');
      entry.className = 'forgo-menu-entry';
      entry.setAttribute('role', 'menuitem');
      entry.tabIndex = -1;
      if (item.hasAttribute('disabled')) entry.setAttribute('aria-disabled', 'true');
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
        if (entry.getAttribute('aria-disabled') === 'true') return;
        this._close({ restoreFocus: true });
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

    controlOf(this._trigger).setAttribute('aria-expanded', 'true');

    /* Keyboard */
    document.addEventListener('keydown', this._keyHandler);

    /* Focus the first (or last) enabled entry */
    const enabled = this._entries.map((el, i) => [el, i]).filter(([el]) => el.getAttribute('aria-disabled') !== 'true');
    const pick = focusLast ? enabled[enabled.length - 1] : enabled[0];
    if (pick) {
      this._roving.setIndex(pick[1]);
      pick[0].focus();
    }
  }

  /** @param {{ restoreFocus?: boolean }} [opts] default: restore only if focus was in the menu */
  _close(opts = {}) {
    if (!this._isOpen) return;
    const restore = opts.restoreFocus ?? focusIsWithin(this._panel);
    this._floating.close();
    this._dismiss.disable();
    this._isOpen = false;
    const ctl = controlOf(this._trigger);
    ctl.setAttribute('aria-expanded', 'false');
    document.removeEventListener('keydown', this._keyHandler);
    if (restore) ctl.focus();
  }

  _highlight(idx) {
    this._entries.forEach((el, i) => el.classList.toggle('active', i === idx));
  }
}

customElements.define('forgo-menu', ForgoMenu);
