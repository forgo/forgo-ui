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
 *     children, aria-selected, aria-orientation) and tab panels: a tab's
 *     `panel="id"` element becomes role=tabpanel, labelled by the tab,
 *     focusable, and `hidden` unless its tab is selected.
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
 *   intent, color, size.
 */
import { css, baseSheets, sizeInheritStyles } from '../base.js';
import { FloatingController } from '../../shared/floating-controller.js';
import { DismissController } from '../../shared/dismiss-controller.js';
import { MenuPanel, menuPanelStyles } from '../../shared/menu-panel.js';
import { nextIndex } from '../../shared/list-keys.js';
import { isRtl } from '../../shared/dir.js';
import { ring, intentStyles, syncLook } from '../../shared/look.js';
import { popupStyles } from '../../shared/popup.js';

/* Structural styles shared by every variant. Variant subclasses layer their
   skin on top via the `styleSheet` they pass to the constructor. */
const baseStyles = css`
  :host {
    display: block;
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
    min-height: var(--forgo-tab-h, var(--_size-h, 28px));
    padding: 0 var(--forgo-tab-pad-x, var(--_size-pad, 12px));
    border: none;
    background: transparent;
    color: var(--forgo-tab-fg, var(--forgo-fg-2, light-dark(#52525b, #a1a1aa)));
    font-family: inherit;
    font-size: 1.1em;
    line-height: 1;
    cursor: pointer;
    border-radius: var(--forgo-tab-radius, var(--forgo-radius-control, 4px));
  }
  .overflow[aria-expanded="true"],
  .overflow:hover {
    color: var(--forgo-tab-fg-selected, var(--forgo-fg, light-dark(#18181b, #fafafa)));
  }
  .overflow.visible { display: inline-flex; }
  .overflow:focus-visible {
    outline: none;
    box-shadow: ${ring};
  }
`;

/* an intent or a color tints the selected tab; without one it's plain text */
const intentSheet = css`${intentStyles()} :host(:is([intent], [color])) { --_tab-on: var(--_i-text); }`;

const tabValue = t => t.getAttribute('value') || '';

export class ForgoTabsBase extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
    this.shadowRoot.adoptedStyleSheets = [...baseSheets, sizeInheritStyles, intentSheet, baseStyles, popupStyles, menuPanelStyles, this.constructor.styleSheet].filter(Boolean);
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
    this._internals = this.attachInternals();
    this._value = null;
    this._panelOpen = false;

    this._floating = new FloatingController(this._overflowBtn, this._panel, {
      topLayer: true, placement: 'bottom-end',
      gap: 'var(--forgo-menu-popup-gap, var(--forgo-popup-gap, 4px))',
      onHide: () => this._closeOverflow(),
    });
    this._dismiss = new DismissController({
      isInside: t => this.contains(t) || this._panel.contains(t),
      onDismiss: () => this._closeOverflow(),
      escape: false,
    });
    /* hidden tabs as a menu (shared/menu-panel): the tabs are the items */
    this._menu = new MenuPanel(this._panel, {
      onActivate: tab => { this._closeOverflow(); this._select(tab, { focus: true, emit: true }); },
      onClose: () => this._closeOverflow(),
    });
  }

  static get observedAttributes() {
    return ['value', 'orientation', 'overflow', 'span', 'size', 'intent', 'color'];
  }

  connectedCallback() {
    if (!this._wired) {
      this._wired = true;
      this._slot.addEventListener('slotchange', () => this._sync());
      this.addEventListener('forgo-tab-update', e => { e.stopPropagation(); this._sync(); });
      this.addEventListener('click', this._onClick);
      this.addEventListener('focusin', e => { const t = e.target.closest?.('forgo-tab'); if (t) this._lastFocused = t; });
      this.addEventListener('keydown', this._onKeydown);
      this._overflowBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        this._toggleOverflow();
      });
    }

    if (typeof ResizeObserver !== 'undefined') {
      this._ro = new ResizeObserver(() => this._recomputeOverflow());
      this._ro.observe(this);
    }
    this._value = this.getAttribute('value');
    this._sync();
  }

  disconnectedCallback() {
    /* close (not destroy): the controllers are built once and reused if the
       element is moved and reconnected */
    this._closeOverflow();
    if (this._ro) this._ro.disconnect();
  }

  attributeChangedCallback(name) {
    if (!this.isConnected) return;
    if (name === 'value') this._value = this.getAttribute('value');
    this._sync();
  }

  /* ── public API ──────────────────────────────────────────────────── */

  /** The selected tab's value (the requested one if it's selectable). */
  get value() { return this._selectedValue ?? this._value; }
  set value(v) { this.setAttribute('value', v); }

  get tabs() {
    return Array.from(this.querySelectorAll(':scope > forgo-tab'));
  }

  /* ── internals ───────────────────────────────────────────────────── */

  _enabledTabs() {
    return this.tabs.filter(t => !t.hasAttribute('disabled'));
  }

  _sync() {
    syncLook(this, this._internals);
    const tabs = this.tabs;
    if (!tabs.length) return;

    /* aria-orientation on the tablist */
    this._tablist.setAttribute(
      'aria-orientation',
      this.getAttribute('orientation') === 'vertical' ? 'vertical' : 'horizontal'
    );

    /* Resolve selection — fall back to first enabled tab. */
    /* Read values via the attribute: _sync can run while child <forgo-tab>s are
       not yet upgraded (no .value getter). Fall back to the first enabled tab
       for display, but never clobber the requested value — it may resolve
       once the tabs upgrade or a disabled tab is re-enabled. */
    let selected = tabs.find(t => tabValue(t) === this._value && !t.hasAttribute('disabled'));
    if (!selected) selected = this._enabledTabs()[0] || null;
    this._selectedValue = selected ? tabValue(selected) : null;

    const root = this.getRootNode();
    tabs.forEach(t => {
      const isSel = t === selected;
      t.toggleAttribute('selected', isSel);
      t.setAttribute('aria-selected', String(isSel));
      /* roving tabindex: only the selected (or first enabled) tab is tabbable */
      t.tabIndex = isSel ? 0 : -1;
      /* its panel, if any */
      const id = t.getAttribute('panel');
      const panel = id && root.getElementById?.(id);
      if (panel) {
        panel.setAttribute('role', 'tabpanel');
        panel.setAttribute('aria-labelledby', t.id);
        if (!panel.hasAttribute('tabindex')) panel.tabIndex = 0;
        panel.hidden = !isSel;
      }
    });

    /* the focused tab was removed: focus the tab now selected, never <body> */
    const gone = this._lastFocused;
    if (gone && !gone.isConnected && selected && (!document.activeElement || document.activeElement === document.body)) {
      this._lastFocused = null;
      selected.focus();
    }

    this._recomputeOverflow();
  }

  _select(tab, { focus, emit } = {}) {
    if (!tab || tab.hasAttribute('disabled')) return;
    const changed = tabValue(tab) !== this._selectedValue;
    this._value = tabValue(tab);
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
    const enabled = this._enabledTabs();
    if (!enabled.length) return;

    /* focus as seen from the tree the tabs live in (works inside shadow roots) */
    let idx = enabled.indexOf(this.getRootNode().activeElement);
    if (idx < 0) idx = enabled.findIndex(t => t.hasAttribute('selected'));
    if (idx < 0) idx = 0;

    const next = nextIndex(e.key, enabled.length, idx, { orientation: horizontal ? 'horizontal' : 'vertical', rtl: horizontal && isRtl(this) });
    if (next < 0) return;
    e.preventDefault();
    this._select(enabled[next], { focus: true, emit: true });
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
    if (this._panelOpen) this._menu.build(this._hiddenTabs);
  }

  _toggleOverflow() {
    if (this._panelOpen) this._closeOverflow();
    else this._openOverflow();
  }

  _openOverflow() {
    if (!this._menu.build(this._hiddenTabs || []).length) return;
    this._floating.open();
    this._dismiss.enable();
    this._panelOpen = true;
    this._overflowBtn.setAttribute('aria-expanded', 'true');
    this._menu.start();
  }

  _closeOverflow() {
    if (!this._panelOpen) return;
    this._panelOpen = false;
    this._menu.stop();
    this._floating.close();          // focus inside the menu returns to the ⋯ button
    this._dismiss.disable();
    this._overflowBtn.setAttribute('aria-expanded', 'false');
  }
}
