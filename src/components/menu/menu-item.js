/**
 * An entry of <forgo-menu> / <forgo-context-menu>: a data holder the menu reads
 * (its content doesn't render in place). Defined on demand by the menu family.
 *
 * @tag forgo-menu-item
 * @attr {string} icon - Registered icon name.
 * @attr {'neutral'|'accent'|'success'|'warn'|'danger'|string} [intent=neutral] - What choosing it means; colors the entry.
 * @attr {string} color - Any CSS color instead of an intent's.
 * @attr {boolean} disabled - Shown but not selectable.
 * @event click - The entry was chosen (re-dispatched by the menu).
 */
export function ensureMenuItem() {
  if (customElements.get('forgo-menu-item')) return;
  customElements.define('forgo-menu-item', class ForgoMenuItem extends HTMLElement {
    constructor() { super(); this.attachShadow({ mode: 'open' }); }
  });
}
