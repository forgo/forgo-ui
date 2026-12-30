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
 *     `hidden` unless its tab is selected, and a Tab stop if nothing in it is.
 *   - Roving tabindex + arrow/Home/End keyboard navigation (automatic
 *     activation), respecting `orientation` and skipping disabled tabs.
 *   - Selection state + a bubbling `change` event (detail.value).
 *   - Overflow (horizontal strips), when the tabs don't fit:
 *       (nothing), overflow="scroll" the strip scrolls (wheel, touch, keys; edges fade)
 *       overflow / overflow="menu"   the ones that don't fit move into a "⋯" menu
 *       overflow="scroll-menu"       it scrolls, and "⋯" lists what's out of view right now
 *     What's in view comes from shared/overflow-items, as in forgo-scroll-area.
 *
 * Container attributes (see each subclass for which apply):
 *   value, orientation(vertical), tab-position(top|bottom|left|right),
 *   span(fill|fit-content), justify(left|center|right), separator, overflow,
 *   intent, color, size.
 */
import { css, baseSheets, sizeInheritStyles } from '../base.js';
import { FloatingController } from '../../shared/floating-controller.js';
import { DismissController } from '../../shared/dismiss-controller.js';
import { tabbables } from '../../shared/tabbables.js';
import { MenuPanel, menuPanelStyles } from '../../shared/menu-panel.js';
import { OverflowItems } from '../../shared/overflow-items.js';
import { wheelAcross } from '../../shared/scroll.js';
import { setState } from '../../shared/states.js';
import { nextIndex } from '../../shared/list-keys.js';
import { isRtl } from '../../shared/dir.js';
import { focusInside, intentStyles, syncLook, text } from '../../shared/look.js';
import { popupStyles } from '../../shared/popup.js';
import { cutTextTooltips } from '../../shared/cut-text.js';

/* Structural styles shared by every variant. Variant subclasses layer their
   skin on top via the `styleSheet` they pass to the constructor. */
const baseStyles = css`
  :host {
    display: block;
    min-width: 0;      /* in a grid or flex row: overflow rather than stretch it */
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
  /* where the words sit in a tab wider than they are: one that fills its share, or one in a column (which reads from its start) */
  :host([orientation="vertical"]) { --forgo-tab-justify: flex-start; }
  :host(:is([span="fill"], [orientation="vertical"])[justify="left"]) { --forgo-tab-justify: flex-start; }
  :host(:is([span="fill"], [orientation="vertical"])[justify="center"]) { --forgo-tab-justify: center; }
  :host(:is([span="fill"], [orientation="vertical"])[justify="right"]) { --forgo-tab-justify: flex-end; }
  /* a column as wide as its longest tab, or as wide as there's room (the column, not the host: a page may give that a width) */
  :host([orientation="vertical"][span="fit-content"]) .tablist { width: fit-content; max-width: 100%; }
  :host([orientation="vertical"]) ::slotted(forgo-tab) { flex: none !important; }
  /* span: fill stretches tabs to share the strip; fit keeps natural width */
  :host([span="fill"]) ::slotted(forgo-tab) { flex: 1 1 0; min-width: 0; }
  :host([span="fit-content"]) ::slotted(forgo-tab) { flex: 0 0 auto; }

  /* the tabs' own row: only a box of its own when it scrolls */
  .strip { display: contents; }
  :host(:state(scrolls)) .tablist { justify-content: flex-start; contain: layout; }      /* the strip's room for focus rings sticks out, and scrolls nothing */
  :host(:state(scrolls)) .strip {
    display: flex; align-items: inherit; gap: inherit; justify-content: safe center;
    flex: 1 1 auto; min-width: 0; overflow-x: auto; overflow-y: hidden; scrollbar-width: none; overscroll-behavior-x: contain;
    /* room for a focus ring, and the overlap with the rule under the tabs, moved here from them */
    --_ring: 3px;
    padding: var(--_ring); margin: calc(-1 * var(--_ring));
    margin-block-end: calc(-1 * var(--_ring) - var(--_pull-end, 0px)); margin-block-start: calc(-1 * var(--_ring) - var(--_pull-start, 0px));
    --_fs: 0px; --_fe: 0px;
    mask-image: linear-gradient(to right, transparent, #000 var(--_fs), #000 calc(100% - var(--_fe)), transparent);   /* lint-ok: mask alpha */
  }
  :host(:state(scrolls)[justify="left"]) .strip { justify-content: flex-start; }
  :host(:state(scrolls)[justify="right"]) .strip { justify-content: safe flex-end; }
  :host(:state(scrolls)) ::slotted(forgo-tab) { margin: 0 !important; flex: none; max-width: calc(100% - 2 * var(--_ring, 3px)); }      /* one that's wider than the row ends in "…" */
  :host(:state(scrolls):state(fade-left)) .strip { --_fs: 24px; }
  :host(:state(scrolls):state(fade-right)) .strip { --_fe: 24px; }

  .overflow {
    display: none;
    align-items: center;
    justify-content: center;
    flex: 0 0 auto;
    min-height: var(--forgo-tab-h, var(--_size-h, 32px));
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
  /* the current tab is in there */
  .overflow.current { color: var(--forgo-tab-indicator, ${text('accent')}); }
  /* what's left of the row is at its end */
  .tablist:has(> .overflow.visible) { justify-content: flex-start; }
  .overflow:focus-visible {
    ${focusInside()}
  }
`;

/* A panel with only text in it is a stop for Tab, or the keyboard would pass it by; one with something to
   press or fill in isn't: Tab goes there. A tabindex of the page's own stays. */
const stops = new WeakSet();
function reachable(panel) {
  if (panel.hasAttribute('tabindex') && !stops.has(panel)) return;
  panel.removeAttribute('tabindex');
  stops.delete(panel);
  if (tabbables(panel).length) return;
  panel.tabIndex = 0;
  stops.add(panel);
}

/* an intent or a color tints the selected tab; without one it's plain text */
const intentSheet = css`${intentStyles()} :host(:is([intent], [color])) { --_tab-on: var(--_i-text); }`;

const tabValue = t => t.getAttribute('value') || '';

export class ForgoTabsBase extends HTMLElement {
  constructor() {
    super();
    cutTextTooltips(this);
    this.attachShadow({ mode: 'open' });
    this.shadowRoot.adoptedStyleSheets = [...baseSheets, sizeInheritStyles, intentSheet, baseStyles, popupStyles, menuPanelStyles, this.constructor.styleSheet].filter(Boolean);
    this.shadowRoot.innerHTML =
      '<div class="tablist" part="tablist" role="tablist">' +
      '<div class="strip" part="strip" tabindex="-1"><slot></slot></div>' +
      '<button class="overflow" part="overflow" type="button" ' +
      'aria-haspopup="menu" aria-expanded="false" aria-label="More tabs">⋯</button>' +
      '</div>' +
      '<div class="panel" part="overflow-panel" role="menu"></div>';

    this._tablist = this.shadowRoot.querySelector('.tablist');
    this._slot = this.shadowRoot.querySelector('slot');
    this._strip = this.shadowRoot.querySelector('.strip');
    this._over = new OverflowItems(this._strip, { items: () => this.tabs, visible: 0.6, onChange: s => this._onScrolled(s) });
    this._onWheel = e => wheelAcross(this._strip, e);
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
    this._setScrolling(false);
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
        panel.hidden = !isSel;
        if (isSel) reachable(panel);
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
    if (e.key === 'Tab') {                                    // what's in the panel may have changed since
      const id = this.tabs.find(t => t.hasAttribute('selected'))?.getAttribute('panel'), panel = id && this.getRootNode().getElementById?.(id);
      if (panel) reachable(panel);
      return;
    }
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

  /* '' | 'menu' | 'scroll' | 'scroll-menu'. Unless it's said they scroll, but only once they don't fit; tabs that share the row always do */
  get _overflowMode() {
    if (this.getAttribute('orientation') === 'vertical') return '';
    if (!this.hasAttribute('overflow')) return this.getAttribute('span') !== 'fill' && !this._fit(this.tabs) ? 'scroll' : '';
    const mode = this.getAttribute('overflow');
    return mode === 'scroll' || mode === 'scroll-menu' ? mode : 'menu';
  }

  _recomputeOverflow() {
    const tabs = this.tabs, mode = tabs.length ? this._overflowMode : '';
    this._setScrolling(mode.startsWith('scroll'));
    if (this._scrolls) { this._onScrolled(this._over.update()); this._keepInView(); return; }

    for (const t of tabs) t.hidden = false;
    const hidden = mode === 'menu' ? this._doesNotFit(tabs) : [];
    for (const t of hidden) t.hidden = true;
    this._offerMenu(hidden);
  }

  _fit(tabs) {
    const gap = parseFloat(getComputedStyle(this._tablist).columnGap) || 0;
    return tabs.reduce((sum, t) => sum + t.getBoundingClientRect().width + gap, -gap) <= this._tablist.clientWidth + 0.5;
  }

  /* the tabs to move into the menu: the selected one always stays, then as many as fit, in order */
  _doesNotFit(tabs) {
    const room = this._tablist.clientWidth, gap = parseFloat(getComputedStyle(this._tablist).columnGap) || 0;
    const width = new Map(tabs.map(t => [t, t.getBoundingClientRect().width]));
    if (this._fit(tabs)) return [];
    this._overflowBtn.classList.add('visible');
    let left = room - this._overflowBtn.getBoundingClientRect().width;
    const selected = tabs.find(t => t.hasAttribute('selected'));
    if (selected) left -= width.get(selected) + gap;
    let full = false;
    return tabs.filter(t => {
      if (t === selected) return false;
      if (!full && width.get(t) + gap <= left + 0.5) { left -= width.get(t) + gap; return false; }
      return (full = true);
    });
  }

  _offerMenu(hidden) {
    this._hiddenTabs = hidden;
    this._overflowBtn.classList.toggle('visible', hidden.length > 0);
    this._overflowBtn.classList.toggle('current', hidden.some(t => t.hasAttribute('selected')));
    if (!hidden.length) this._closeOverflow();
    else if (this._panelOpen) this._menu.build(hidden);
  }

  /* ── scrolling strip ── */
  _setScrolling(on) {
    if (on === !!this._scrolls) return;
    this._scrolls = on;
    setState(this._internals, 'scrolls', on);
    this._strip[on ? 'addEventListener' : 'removeEventListener']('wheel', this._onWheel, { passive: false });
    if (on) { for (const t of this.tabs) t.hidden = false; this._over.start(); } else this._over.stop();
  }

  _onScrolled({ before, after, start, end }) {
    if (!this._scrolls) return;
    const rtl = isRtl(this);
    setState(this._internals, 'fade-left', rtl ? end : start);
    setState(this._internals, 'fade-right', rtl ? start : end);
    /* the button stays while anything overflows, so the strip doesn't change size as you scroll */
    if (this._overflowMode === 'scroll-menu') {
      this._offerMenu([...before, ...after]);
      this._overflowBtn.classList.toggle('visible', start || end);
    } else this._offerMenu([]);
  }

  /* follow the selection, but never fight someone who scrolled away from it */
  _keepInView() {
    const tab = this.tabs.find(t => t.hasAttribute('selected'));
    if (!tab || tab === this._shown) return;
    const first = !this._shown;
    this._shown = tab;
    this._over.reveal(tab, { pad: 28, behavior: first ? 'auto' : 'smooth' });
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
