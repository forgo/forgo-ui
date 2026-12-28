/**
 * An entry of <forgo-menu> / <forgo-context-menu>: a data holder the menu reads
 * (its content doesn't render in place). Defined on demand by the menu family.
 *
 * @tag forgo-menu-item
 * @attr {string} icon - Registered icon name.
 * @attr {'neutral'|'accent'|'success'|'warn'|'danger'|string} [intent=neutral] - What choosing it means; colors the entry.
 * @attr {string} color - Any CSS color instead of an intent's.
 * @attr {boolean} disabled - Shown but not selectable.
 * @attr {boolean} hidden - Native: not in the menu, from the next time it opens.
 * @attr {string} commandfor - The id of what choosing it acts on (as a button's).
 * @attr {string} command - What to ask of it: --show, --hide, --toggle.
 * @event click - The entry was chosen (re-dispatched by the menu).
 */
import { commandProperties, sendCommand } from '../../shared/commands.js';

/** What a menu shows: its entries and lines, without hidden ones, and without a line that then separates nothing. */
export function entriesOf(menu) {
  const shown = [...menu.querySelectorAll(':scope > forgo-menu-item, :scope > hr')].filter(e => !e.hasAttribute('hidden'));
  return shown.filter((e, i) => e.localName !== 'hr' || (shown.slice(0, i).some(x => x.localName !== 'hr') && shown[i + 1] && shown[i + 1].localName !== 'hr'));
}

/** Chosen: tell the page, then do what it's for. */
export function chooseItem(item) {
  if (item.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }))) sendCommand(item);
}

export function ensureMenuItem() {
  if (customElements.get('forgo-menu-item')) return;
  class ForgoMenuItem extends HTMLElement {
    constructor() { super(); this.attachShadow({ mode: 'open' }); }
  }
  commandProperties(ForgoMenuItem);
  customElements.define('forgo-menu-item', ForgoMenuItem);
}
