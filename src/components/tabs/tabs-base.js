/**
 * ForgoTabsBase — shared engine for the three tab containers
 * (<forgo-tabs-line>, <forgo-tabs-box>, <forgo-tabs-folder>).
 *
 * NOT a custom element itself. Each container subclasses it, supplies a
 * `styleSheet` (its variant skin, expressed as --forgo-tab-* values + strip
 * decoration), and registers its own tag. The three are mutually
 * independent — none imports another — so a consumer can ship just one.
 *
 * Responsibilities centralised here:
 *   - WAI-ARIA tablist semantics (role=tablist on the strip, role=tab on
 *     children, aria-selected, aria-orientation).
 *   - Roving tabindex + arrow/Home/End keyboard navigation (automatic
 *     activation), respecting `orientation` and skipping disabled tabs.
 *   - Selection state + a bubbling `change` event (detail.value).
 *   - An auto-detecting overflow menu: when `overflow` is set and the tabs
 *     exceed the strip's inline size, trailing tabs collapse into a "⋯"
 *     trigger that opens a self-contained dropdown (positioned with the
 *     shared positioning engine — no body append, no global CSS).
 *
 * Container attributes (see each subclass for which apply):
 *   value, orientation(vertical), tab-position(top|bottom|left|right),
 *   span(fill|fit-content), justify(left|right), separator, overflow,
 *   data-color, data-size.
 */
import { css, tokens } from '../base.js';
import { position, autoUpdate } from '../../shared/positioning.js';

/* Structural styles shared by every variant. Variant subclasses layer their
   skin on top via the `styleSheet` they pass to the constructor. */
const baseStyles = css`
  :host {
    display: block;
    /* default tab metrics — variants/theme override via --forgo-tab-* */
    --forgo-tab-h: var(--forgo-control-h, 32px);
  }
  :host([hidden]) { display: none; }
  .tablist {
    display: flex;
    align-items: stretch;
    gap: var(--forgo-tabs-gap, 2px);
    justify-content: center;
    position: relative;
    min-width: 0;
  }
  :host([justify="left"]) .tablist { justify-content: flex-start; }
  :host([justify="right"]) .tablist { justify-content: flex-end; }
  :host([orientation="vertical"]) .tablist {
    flex-direction: column;
    align-items: stretch;
    justify-content: flex-start;
  }
  /* span: fill stretches tabs to share the strip; fit keeps natural width */
  :host([span="fill"]) ::slotted(forgo-tab) { flex: 1 1 0; min-width: 0; }
  :host([span="fit-content"]) ::slotted(forgo-tab) { flex: 0 0 auto; }

  .overflow {
    display: none;
    align-items: center;
    justify-content: center;
    flex: 0 0 auto;
    min-height: var(--forgo-tab-h, 32px);
    padding: 0 var(--forgo-tab-pad-x, 10px);
    border: none;
    background: transparent;
    color: var(--forgo-tab-fg, var(--forgo-color-fg-2, #a1a1aa));
    font-family: inherit;
    font-size: 1.1em;
    line-height: 1;
    cursor: pointer;
    border-radius: var(--forgo-tab-radius, 4px);
  }
  .overflow[aria-expanded="true"],
  .overflow:hover {
    color: var(--forgo-tab-fg-selected, var(--forgo-color-fg, #fafafa));
  }
  .overflow.visible { display: inline-flex; }
  .overflow:focus-visible {
    outline: none;
    box-shadow: var(--forgo-focus-ring, 0 0 0 1px #09090b, 0 0 0 3px #6d9cff);
  }

  .panel {
    position: fixed;
    z-index: var(--forgo-z-dropdown, 10000);
    min-width: 160px;
    max-height: 60vh;
    overflow-y: auto;
    padding: 4px;
    margin: 0;
    background: var(--forgo-color-bg-1, #111113);
    border: 1px solid var(--forgo-color-border, #27272a);
    border-radius: var(--forgo-radius-sm, 6px);
    box-shadow: var(--forgo-shadow-lg, 0 4px 12px rgba(0, 0, 0, 0.5));
    display: none;
  }
  .panel.open { display: block; }
  .panel-item {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 6px 10px;
    border-radius: 4px;
    color: var(--forgo-color-fg-2, #a1a1aa);
    font-size: var(--forgo-text-sm, 0.8125rem);
    cursor: pointer;
    white-space: nowrap;
  }
  .panel-item:hover,
  .panel-item.active {
    background: var(--forgo-color-bg-3, #232329);
    color: var(--forgo-color-fg, #fafafa);
  }
  .panel-item[aria-disabled="true"] {
    opacity: 0.4;
    pointer-events: none;
  }
`;

export class ForgoTabsBase extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
    this.shadowRoot.adoptedStyleSheets = [tokens, baseStyles, this.constructor.styleSheet].filter(Boolean);
    this.shadowRoot.innerHTML =
      '<div class="tablist" part="tablist" role="tablist">' +
      '<slot></slot>' +
      '<button class="overflow" part="overflow" type="button" ' +
      'aria-haspopup="menu" aria-expanded="false" aria-label="More tabs">⋯</button>' +
      '</div>' +
      '<div class="panel" part="overflow-panel" role="menu"></div>';

    this._tablist = this.shadowRoot.querySelector('.tablist');
    this._slot = this.shadowRoot.querySelector('slot');
    this._overflowBtn = this.shadowRoot.querySelector('.overflow');
    this._panel = this.shadowRoot.querySelector('.panel');
    this._value = null;
    this._panelOpen = false;
    this._panelIdx = -1;
    this._posCleanup = null;
  }

  static get observedAttributes() {
    return ['value', 'orientation', 'overflow', 'span', 'data-size'];
  }

  connectedCallback() {
    this._slot.addEventListener('slotchange', () => this._sync());
    this.addEventListener('click', this._onClick);
    this.addEventListener('keydown', this._onKeydown);
    this._overflowBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      this._toggleOverflow();
    });
    this._outsideClick = (e) => {
      if (this._panelOpen && !this.contains(e.target) && !this._panel.contains(e.target)) {
        this._closeOverflow();
      }
    };
    document.addEventListener('click', this._outsideClick);

    if (typeof ResizeObserver !== 'undefined') {
      this._ro = new ResizeObserver(() => this._recomputeOverflow());
      this._ro.observe(this);
    }
    this._value = this.getAttribute('value');
    this._sync();
  }

  disconnectedCallback() {
    document.removeEventListener('click', this._outsideClick);
    if (this._ro) this._ro.disconnect();
    if (this._posCleanup) { this._posCleanup(); this._posCleanup = null; }
  }

  attributeChangedCallback(name) {
    if (!this.isConnected) return;
    if (name === 'value') this._value = this.getAttribute('value');
    this._sync();
  }

  /* ── public API ──────────────────────────────────────────────────── */

  get value() { return this._value; }
  set value(v) { this.setAttribute('value', v); }

  get tabs() {
    return Array.from(this.querySelectorAll(':scope > forgo-tab'));
  }

  /* ── internals ───────────────────────────────────────────────────── */

  _enabledTabs() {
    return this.tabs.filter(t => !t.hasAttribute('disabled'));
  }

  _sync() {
    const tabs = this.tabs;
    if (!tabs.length) return;

    /* aria-orientation on the tablist */
    this._tablist.setAttribute(
      'aria-orientation',
      this.getAttribute('orientation') === 'vertical' ? 'vertical' : 'horizontal'
    );

    /* Resolve selection — fall back to first enabled tab. */
    let selected = tabs.find(t => t.value === this._value && !t.hasAttribute('disabled'));
    if (!selected) {
      selected = this._enabledTabs()[0] || null;
      this._value = selected ? selected.value : null;
    }

    tabs.forEach(t => {
      const isSel = t === selected;
      t.toggleAttribute('selected', isSel);
      t.setAttribute('aria-selected', String(isSel));
      /* roving tabindex: only the selected (or first enabled) tab is tabbable */
      t.tabIndex = isSel ? 0 : -1;
    });

    this._recomputeOverflow();
  }

  _select(tab, { focus, emit } = {}) {
    if (!tab || tab.hasAttribute('disabled')) return;
    const changed = tab.value !== this._value;
    this._value = tab.value;
    /* reflect without retriggering a full attributeChanged loop */
    if (this.getAttribute('value') !== this._value) {
      this.setAttribute('value', this._value);
    } else {
      this._sync();
    }
    if (focus) tab.focus();
    if (emit && changed) {
      this.dispatchEvent(new CustomEvent('change', {
        bubbles: true,
        detail: { value: this._value },
      }));
    }
  }

  _onClick = (e) => {
    const tab = e.target.closest('forgo-tab');
    if (tab && this.contains(tab) && !tab.hasAttribute('disabled')) {
      this._select(tab, { focus: true, emit: true });
    }
  };

  _onKeydown = (e) => {
    const horizontal = this.getAttribute('orientation') !== 'vertical';
    const nextKey = horizontal ? 'ArrowRight' : 'ArrowDown';
    const prevKey = horizontal ? 'ArrowLeft' : 'ArrowUp';
    const enabled = this._enabledTabs();
    if (!enabled.length) return;

    let idx = enabled.indexOf(document.activeElement);
    if (idx < 0) idx = enabled.findIndex(t => t.hasAttribute('selected'));
    if (idx < 0) idx = 0;

    let target = null;
    switch (e.key) {
      case nextKey: target = enabled[(idx + 1) % enabled.length]; break;
      case prevKey: target = enabled[(idx - 1 + enabled.length) % enabled.length]; break;
      case 'Home': target = enabled[0]; break;
      case 'End': target = enabled[enabled.length - 1]; break;
      default: return;
    }
    e.preventDefault();
    if (target) this._select(target, { focus: true, emit: true });
  };

  /* ── overflow handling ───────────────────────────────────────────── */

  _recomputeOverflow() {
    const horizontal = this.getAttribute('orientation') !== 'vertical';
    const tabs = this.tabs;
    /* reset */
    tabs.forEach(t => { t.hidden = false; });

    if (!this.hasAttribute('overflow') || !horizontal || !tabs.length) {
      this._overflowBtn.classList.remove('visible');
      this._closeOverflow();
      return;
    }

    const stripW = this._tablist.clientWidth;
    const gap = parseFloat(getComputedStyle(this._tablist).gap) || 0;
    const widths = tabs.map(t => t.getBoundingClientRect().width);
    let total = widths.reduce((a, b) => a + b, 0) + gap * Math.max(0, tabs.length - 1);

    if (total <= stripW + 0.5) {
      this._overflowBtn.classList.remove('visible');
      this._closeOverflow();
      return;
    }

    /* Reserve room for the trigger, then hide trailing tabs that don't fit. */
    const reserve = 44;
    const avail = stripW - reserve;
    const hidden = [];
    let used = 0;
    tabs.forEach((t, i) => {
      used += widths[i] + (i > 0 ? gap : 0);
      if (used > avail) { t.hidden = true; hidden.push(t); }
    });

    /* Keep the selected tab visible: if it got hidden, swap it back in for
       the last still-visible non-selected tab. */
    const selected = tabs.find(t => t.hasAttribute('selected'));
    if (selected && selected.hidden) {
      selected.hidden = false;
      hidden.splice(hidden.indexOf(selected), 1);
      for (let i = tabs.length - 1; i >= 0; i--) {
        if (!tabs[i].hidden && tabs[i] !== selected) {
          tabs[i].hidden = true;
          hidden.unshift(tabs[i]);
          break;
        }
      }
    }

    this._overflowBtn.classList.toggle('visible', hidden.length > 0);
    if (!hidden.length) this._closeOverflow();
    this._hiddenTabs = hidden;
    if (this._panelOpen) this._buildPanel();
  }

  _buildPanel() {
    const hidden = this._hiddenTabs || [];
    this._panel.innerHTML = '';
    this._panelItems = [];
    hidden.forEach((tab, i) => {
      const item = document.createElement('div');
      item.className = 'panel-item';
      item.setAttribute('role', 'menuitem');
      item.tabIndex = -1;
      if (tab.hasAttribute('disabled')) item.setAttribute('aria-disabled', 'true');
      /* Label = the tab's text content (slots collapse to textContent). */
      item.textContent = tab.textContent.trim() || tab.value;
      item.addEventListener('click', (e) => {
        e.stopPropagation();
        this._closeOverflow();
        this._select(tab, { focus: true, emit: true });
      });
      item.addEventListener('mouseenter', () => { this._panelIdx = i; this._highlightPanel(); });
      this._panel.appendChild(item);
      this._panelItems.push(item);
    });
  }

  _toggleOverflow() {
    if (this._panelOpen) this._closeOverflow();
    else this._openOverflow();
  }

  _openOverflow() {
    this._buildPanel();
    if (!this._panelItems.length) return;
    this._panel.classList.add('open');
    this._panel.style.visibility = 'hidden';
    this._updatePanelPosition();
    this._panel.style.visibility = '';
    this._panelOpen = true;
    this._panelIdx = 0;
    this._highlightPanel();
    this._overflowBtn.setAttribute('aria-expanded', 'true');
    this._posCleanup = autoUpdate(this._overflowBtn, this._panel,
      () => this._updatePanelPosition(), { onHide: () => this._closeOverflow() });
    this._panelKey = (e) => this._onPanelKey(e);
    document.addEventListener('keydown', this._panelKey);
  }

  _closeOverflow() {
    if (!this._panelOpen) return;
    this._panel.classList.remove('open');
    this._panelOpen = false;
    this._overflowBtn.setAttribute('aria-expanded', 'false');
    if (this._posCleanup) { this._posCleanup(); this._posCleanup = null; }
    if (this._panelKey) { document.removeEventListener('keydown', this._panelKey); this._panelKey = null; }
  }

  _updatePanelPosition() {
    const pos = position(this._overflowBtn, this._panel, { placement: 'bottom-end', offset: 4 });
    this._panel.style.left = pos.x + 'px';
    this._panel.style.top = pos.y + 'px';
  }

  _highlightPanel() {
    (this._panelItems || []).forEach((el, i) => el.classList.toggle('active', i === this._panelIdx));
  }

  _onPanelKey(e) {
    const items = this._panelItems || [];
    if (!items.length) return;
    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        this._panelIdx = (this._panelIdx + 1) % items.length;
        this._highlightPanel();
        break;
      case 'ArrowUp':
        e.preventDefault();
        this._panelIdx = (this._panelIdx - 1 + items.length) % items.length;
        this._highlightPanel();
        break;
      case 'Enter': case ' ':
        e.preventDefault();
        if (items[this._panelIdx]) items[this._panelIdx].click();
        break;
      case 'Escape':
        e.preventDefault();
        this._closeOverflow();
        this._overflowBtn.focus();
        break;
      case 'Tab':
        this._closeOverflow();
        break;
    }
  }
}
