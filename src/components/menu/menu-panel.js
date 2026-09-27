/**
 * menu-panel — the menu family's shared engine (used by <forgo-menu> and
 * <forgo-context-menu>; like the select family's listbox.js).
 *
 *   ensureMenuItem()                 define <forgo-menu-item> (idempotent)
 *   menuPanelStyles                  panel + entry styles (.panel / .forgo-menu-entry)
 *   new MenuPanel(panel, { onActivate(item), onClose({ restoreFocus }) })
 *     .build(items)                  entries from <forgo-menu-item> elements
 *     .start(focusLast)              keyboard on; focus first/last enabled entry
 *     .stop()                        keyboard off
 *
 * <forgo-menu-item> attributes: icon, data-variant (danger), disabled.
 * Activating an entry closes the menu and re-dispatches `click` on the
 * original <forgo-menu-item>, so ordinary event delegation works.
 * Keys (WAI-ARIA menu): ArrowUp/Down, Home/End (skip disabled), Enter/Space
 * activate, Escape closes (focus back), Tab closes and moves on.
 */
import { css } from '../base.js';
import { renderIcon } from '../icon/registry.js';
import { RovingFocus } from '../../shared/roving-focus.js';

const NAV_KEYS = ['ArrowDown', 'ArrowUp', 'Home', 'End'];

/* A data holder: an empty shadow root keeps its light content from rendering. */
export function ensureMenuItem() {
  if (customElements.get('forgo-menu-item')) return;
  customElements.define('forgo-menu-item', class ForgoMenuItem extends HTMLElement {
    constructor() { super(); this.attachShadow({ mode: 'open' }); }
  });
}

export const menuPanelStyles = css`
  /* the panel lives in the owner's shadow root and renders in the top layer */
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
  .forgo-menu-sep { height: 1px; margin: 4px 0; background: var(--forgo-menu-border, var(--forgo-border, #27272a)); }
`;

const isDisabledEntry = el => el.getAttribute('aria-disabled') === 'true';

export class MenuPanel {
  constructor(panel, { onActivate, onClose }) {
    this.panel = panel;
    this.entries = [];
    this._onActivate = onActivate;
    this._onClose = onClose;
    this._roving = new RovingFocus({
      getItems: () => this.entries,
      isDisabled: isDisabledEntry,
      onHighlight: idx => this._highlight(idx),
      onActivate: entry => entry.click(),
      onEscape: () => onClose({ restoreFocus: true }),
      onTab: () => onClose({ restoreFocus: true }),   // park on the trigger; the browser's Tab continues
    });
    this._keys = e => {
      this._roving.handleKey(e);
      if (NAV_KEYS.includes(e.key)) this.entries[this._roving.index]?.focus();
    };
  }

  /** Build entries from <forgo-menu-item> elements (<hr> items become separators). */
  build(items) {
    this.panel.textContent = '';
    this.entries = [];
    for (const item of items) {
      if (item.localName === 'hr') {
        this.panel.appendChild(Object.assign(document.createElement('div'), { className: 'forgo-menu-sep', role: 'separator' }));
        continue;
      }
      const entry = document.createElement('div');
      entry.className = 'forgo-menu-entry';
      entry.setAttribute('role', 'menuitem');
      entry.tabIndex = -1;
      if (item.hasAttribute('disabled')) entry.setAttribute('aria-disabled', 'true');
      if (item.dataset.variant === 'danger') entry.classList.add('forgo-menu-entry-danger');
      const iconName = item.getAttribute('icon');
      if (iconName) {
        const icon = document.createElement('span');
        icon.className = 'forgo-menu-entry-icon';
        icon.innerHTML = renderIcon(iconName); // tenet-ok: registry SVG
        entry.appendChild(icon);
      }
      const label = document.createElement('span');
      label.textContent = item.textContent.trim();
      entry.appendChild(label);
      const index = this.entries.length;
      entry.addEventListener('click', e => {
        e.stopPropagation();
        if (isDisabledEntry(entry)) return;
        this._onActivate(item);
      });
      entry.addEventListener('mouseenter', () => this._roving.setIndex(index));
      this.panel.appendChild(entry);
      this.entries.push(entry);
    }
    return this.entries;
  }

  /** Keyboard on; focus the first (or last) enabled entry. */
  start(focusLast = false) {
    document.addEventListener('keydown', this._keys);
    const enabled = this.entries.map((el, i) => [el, i]).filter(([el]) => !isDisabledEntry(el));
    const pick = focusLast ? enabled[enabled.length - 1] : enabled[0];
    if (pick) { this._roving.setIndex(pick[1]); pick[0].focus(); }
  }

  stop() { document.removeEventListener('keydown', this._keys); }

  _highlight(idx) { this.entries.forEach((el, i) => el.classList.toggle('active', i === idx)); }
}
