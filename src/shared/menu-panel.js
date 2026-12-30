/**
 * MenuPanel — the action-menu engine (WAI-ARIA menu), shared by every
 * component that pops a list of commands: <forgo-menu>, <forgo-context-menu>,
 * the tabs overflow menu.
 *
 *   menuPanelStyles                  adopt into the owner's shadow root
 *   new MenuPanel(panel, {
 *     onActivate(item),               an entry was chosen (item = the source element)
 *     onClose({ restoreFocus }),      Escape / Tab asked to close
 *     drawIcon(element, name),        optional: puts an item's `icon` in the element
 *   })
 *     .build(items)                  entries from source elements: text = label,
 *                                    [disabled], intent="danger", icon="…";
 *                                    [selected]: the current one, checked
 *                                    <hr> → separator
 *     .start(focusLast)              keyboard on; focus the first/last enabled entry
 *     .stop()                        keyboard off
 *
 * Keys: ↑ ↓ Home End (skip disabled), Enter/Space activate, typing jumps to a
 * label (shared/typeahead), Escape closes (focus back), Tab closes and moves on.
 * As large as the host's size (base.js sizeStyles), and never less than sm: entries have to be hit.
 * Themed by --forgo-menu-* (one family of variables for every menu).
 */
import { RovingFocus } from './roving-focus.js';
import { Typeahead } from './typeahead.js';
import { INTENTS, popupShadow, rest } from './look.js';
import { panelPad, space, trim } from './shape.js';
import { edge, popup, row, rowStyles } from './kinds.js';

const NAV_KEYS = ['ArrowDown', 'ArrowUp', 'Home', 'End'];

const sheet = text => { const s = new CSSStyleSheet(); s.replaceSync(text); return s; };

export const menuPanelStyles = sheet(`
  /* the panel lives in the owner's shadow root (usually in the top layer) */
  .panel {
    color: inherit;
    display: none; flex-direction: column;
    min-width: var(--forgo-menu-min-width, 160px); max-width: var(--forgo-menu-max-width, calc(100vw - 16px)); box-sizing: border-box;
    max-height: var(--forgo-menu-max-h, 60vh); overflow-y: auto;
    padding: var(--forgo-menu-pad, ${panelPad(space(4), 'var(--forgo-menu-radius, var(--forgo-radius-panel, 4px))')}) 0;
    background: var(--forgo-menu-bg, ${popup.bg}); backdrop-filter: ${popup.backdrop};
    border: 0 solid var(--forgo-menu-border, ${popup.border}); ${edge(popup)}
    border-radius: var(--forgo-menu-radius, var(--forgo-radius-panel, 4px));
    box-shadow: var(--forgo-menu-shadow, ${popupShadow});
    z-index: var(--forgo-z-dropdown, 10000);
  }
  .panel.open { display: flex; }
  .forgo-menu-entry {
    display: flex; align-items: center; gap: var(--forgo-space-2, 8px); flex-shrink: 0;
    padding: 0 ${panelPad(space(12), 'var(--forgo-menu-radius, var(--forgo-radius-panel, 4px))')}; height: var(--forgo-menu-item-h, max(var(--forgo-control-h-sm, 28px), var(--_size-h, 32px)));
    font-size: var(--forgo-menu-font-size, max(var(--forgo-font-size-xs, max(0.8125rem, 13px)), var(--_size-text, 0.875rem)));
    color: var(--forgo-menu-fg, var(--forgo-fg-2, light-dark(#52525b, #a1a1aa)));
    cursor: pointer; white-space: nowrap; outline: none;
  }
  ${rowStyles('.forgo-menu-entry', { highlighted: '.forgo-menu-entry.active', selected: '.forgo-menu-entry[aria-checked="true"]' })}
  .forgo-menu-entry:hover, .forgo-menu-entry.active { background: var(--forgo-menu-bg-hover, ${row.bgHighlighted}); color: var(--forgo-menu-fg-hover, ${row.fgHighlighted}); }
  .forgo-menu-entry[aria-checked="true"]::after { content: '✓'; content: '✓' / ''; margin-inline-start: auto; padding-inline-start: ${space(12)}; }
  .forgo-menu-entry[aria-disabled="true"] {
    opacity: var(--forgo-disabled-opacity, 0.5);
    cursor: var(--forgo-disabled-cursor, not-allowed);
    background: none;
  }
  .forgo-menu-entry-label { ${trim()} line-height: 1.4; min-width: 0; overflow: clip; text-overflow: ellipsis; }
  .forgo-menu-entry-icon { line-height: 0; flex-shrink: 0; }
  .forgo-menu-entry-icon svg { width: 1em; height: 1em; }
  /* an entry with an intent or a color of its own */
  .forgo-menu-entry-colored, .forgo-menu-entry-colored:hover, .forgo-menu-entry-colored.active { color: light-dark(oklch(from var(--_entry) min(l, 0.47) c h), oklch(from var(--_entry) max(l, 0.72) c h)); }
  .forgo-menu-entry-colored:hover, .forgo-menu-entry-colored.active { background: color-mix(in srgb, var(--_entry) 14%, transparent); }
  .forgo-menu-sep { height: 1px; flex-shrink: 0; margin: ${space(4)} 0; background: var(--forgo-menu-border, var(--forgo-border, light-dark(#e0e0e4, #27272a))); }
`);

/* a color (any CSS color), else the intent's; an app's own intent sets --forgo-intent on the item */
function entryColor(item) {
  const color = item.getAttribute?.('color'), intent = item.getAttribute?.('intent');
  if (color && CSS.supports('color', color)) return color;
  if (!intent || intent === 'neutral') return null;
  return INTENTS.includes(intent) ? rest(intent) : getComputedStyle(item).getPropertyValue('--forgo-intent').trim() || null;
}

const isDisabledEntry = el => el.getAttribute('aria-disabled') === 'true';

export class MenuPanel {
  constructor(panel, { onActivate, onClose, drawIcon } = {}) {
    this.panel = panel;
    panel.tabIndex = -1;                 // long, it scrolls, and a box that scrolls would be a Tab stop of its own
    this.entries = [];
    this._onActivate = onActivate;
    this._drawIcon = drawIcon;
    this._ta = new Typeahead();
    this._roving = new RovingFocus({
      getItems: () => this.entries,
      isDisabled: isDisabledEntry,
      onHighlight: idx => this._highlight(idx),
      onActivate: entry => entry.click(),
      onEscape: () => onClose?.({ restoreFocus: true }),
      onTab: () => onClose?.({ restoreFocus: true }),   // park on the trigger; the browser's Tab continues
    });
    this._keys = e => {
      if (Typeahead.isChar(e, this._ta)) {
        const labels = this.entries.map(el => (isDisabledEntry(el) ? '' : el.textContent));
        const i = this._ta.next(e.key, labels, this._roving.index);
        e.preventDefault();
        if (i >= 0) { this._roving.setIndex(i); this.entries[i].focus(); }
        return;
      }
      this._roving.handleKey(e);
      if (NAV_KEYS.includes(e.key)) this.entries[this._roving.index]?.focus();
    };
  }

  /** Build entries from source elements (<hr> items become separators). */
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
      entry.setAttribute('part', 'item');
      entry.tabIndex = -1;
      if (item.hasAttribute('selected')) { entry.setAttribute('role', 'menuitemradio'); entry.setAttribute('aria-checked', 'true'); }
      if (item.hasAttribute('disabled')) entry.setAttribute('aria-disabled', 'true');
      const color = entryColor(item);
      if (color) { entry.classList.add('forgo-menu-entry-colored'); entry.style.setProperty('--_entry', color); }
      const iconName = item.getAttribute('icon');
      if (iconName && this._drawIcon) {
        const icon = document.createElement('span');
        icon.className = 'forgo-menu-entry-icon';
        this._drawIcon(icon, iconName);
        entry.appendChild(icon);
      }
      const label = document.createElement('span');
      label.className = 'forgo-menu-entry-label';
      label.textContent = item.textContent.replace(/\s+/g, ' ').trim() || item.getAttribute('value') || '';
      entry.appendChild(label);
      const index = this.entries.length;
      entry.addEventListener('click', e => {
        e.stopPropagation();
        if (isDisabledEntry(entry)) return;
        this._onActivate?.(item);
      });
      /* mousemove, not mouseenter: a menu opening under a resting pointer
         must not steal the keyboard's highlight */
      entry.addEventListener('mousemove', () => { if (this._roving.index !== index) this._roving.setIndex(index); });
      this.panel.appendChild(entry);
      this.entries.push(entry);
    }
    return this.entries;
  }

  /** Keyboard on; focus the first (or last) enabled entry. */
  start(focusLast = false) {
    document.addEventListener('keydown', this._keys);
    this._ta.reset();
    const enabled = this.entries.map((el, i) => [el, i]).filter(([el]) => !isDisabledEntry(el));
    const pick = focusLast ? enabled[enabled.length - 1] : enabled[0];
    if (pick) { this._roving.setIndex(pick[1]); pick[0].focus(); }
  }

  stop() { document.removeEventListener('keydown', this._keys); }

  _highlight(idx) { this.entries.forEach((el, i) => el.classList.toggle('active', i === idx)); }
}
