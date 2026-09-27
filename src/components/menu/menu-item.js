/**
 * <forgo-menu-item> — a data holder for <forgo-menu> / <forgo-context-menu>
 * entries (attributes: icon, data-variant="danger", disabled). An empty
 * shadow root keeps its light content from rendering; the menu reads it.
 * Defined on demand by the menu family (idempotent).
 */
export function ensureMenuItem() {
  if (customElements.get('forgo-menu-item')) return;
  customElements.define('forgo-menu-item', class ForgoMenuItem extends HTMLElement {
    constructor() { super(); this.attachShadow({ mode: 'open' }); }
  });
}
