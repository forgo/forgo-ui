/**
 * A hierarchical list (WAI-ARIA tree view): <forgo-tree> with nested
 * <forgo-tree-item>s.
 *
 *   <forgo-tree aria-label="Files">
 *     <forgo-tree-item value="src" expanded>
 *       <forgo-icon slot="icon" name="folder"></forgo-icon>
 *       src
 *       <forgo-tree-item value="src/index.js">index.js</forgo-tree-item>
 *     </forgo-tree-item>
 *     <forgo-tree-item value="docs" lazy>docs</forgo-tree-item>
 *   </forgo-tree>
 *
 * Keys: ↓/↑ move, → expands / enters, ← collapses / goes to the parent
 * (mirrored in RTL), Home/End, * expands siblings, typing jumps to a label,
 * Enter/Space select. Multiple: Space toggles, Shift+↓/↑ extend, Shift+click a
 * range, Ctrl/⌘+click toggles, Ctrl/⌘+A all. One Tab stop; collapsing (or
 * removing) the focused branch moves focus to a sensible item. Roles and
 * aria-level / posinset / setsize / expanded / selected come from ElementInternals.
 */
import { ForgoBase, css } from '../base.js';
import { renderIcon } from '../icon/registry.js';
import { Typeahead } from '../../shared/typeahead.js';
import { setState } from '../../shared/states.js';
import { isRtl } from '../../shared/dir.js';
import {  } from '../../shared/look.js';
import { space, trim } from '../../shared/shape.js';
import { cutTextTooltips } from '../../shared/cut-text.js';
import { row } from '../../shared/kinds.js';

const ITEM = 'forgo-tree-item';

const itemStyles = css`
  :host { display: block; outline: none; }
  :host([hidden]) { display: none; }
  .row {
    display: flex; align-items: center; box-sizing: border-box;
    gap: var(--forgo-tree-gap, ${space(6)});
    min-height: var(--forgo-tree-row-h, var(--forgo-control-h-sm, 28px));
    padding: 0 var(--forgo-tree-pad-x, ${space(4)});
    border-radius: var(--forgo-tree-radius, ${row.boxRadius});
    color: var(--forgo-tree-fg, var(--forgo-fg-2, light-dark(#52525b, #a1a1aa)));
    font-size: var(--forgo-tree-font-size, var(--forgo-font-size-sm, max(0.875rem, 14px)));
    cursor: pointer; user-select: none;
  }
  .row:hover {
    background: var(--forgo-tree-bg-hover, ${row.bgHighlighted});
    color: var(--forgo-tree-fg-hover, ${row.fgHighlighted});
  }
  :host(:state(selected)) .row {
    background: var(--forgo-tree-bg-selected, ${row.bgChosen}); box-shadow: ${row.shadowSelected};
    color: var(--forgo-tree-fg-selected, ${row.fgSelected});
  }
  :host(:focus-visible) .row { ${row.focus} }
  :host([selected]:focus-visible) .row { ${row.focusSelected} }
  .toggle {
    display: inline-flex; align-items: center; justify-content: center; flex-shrink: 0;
    width: 16px; height: 16px; border-radius: 3px;
    color: var(--forgo-tree-toggle-fg, var(--forgo-fg-muted, light-dark(#66666f, #8a8a94)));
    transition: transform var(--forgo-tree-transition, 120ms ease);
  }
  .toggle svg { width: 14px; height: 14px; }
  .toggle:hover { color: var(--forgo-tree-fg-hover, var(--forgo-fg, light-dark(#18181b, #fafafa))); }
  :host(:state(leaf)) .toggle { visibility: hidden; }
  :host(:state(expanded)) .toggle { transform: rotate(90deg); }
  :host(:dir(rtl)) .toggle { transform: scaleX(-1); }
  :host(:dir(rtl):state(expanded)) .toggle { transform: rotate(90deg); }
  .label { ${trim()} flex: 1; min-width: 0; overflow: clip; text-overflow: ellipsis; white-space: nowrap; }
  ::slotted([slot="icon"]), ::slotted([slot="end"]) { display: inline-flex; flex-shrink: 0; }
  ::slotted([slot="icon"]) { color: var(--forgo-tree-icon-fg, var(--forgo-fg-muted, light-dark(#66666f, #8a8a94))); }
  /* a guide line under each open branch, below the middle of its arrow */
  .group { position: relative; padding-inline-start: var(--forgo-tree-indent, ${space(16)}); }
  .group::before {
    content: ''; position: absolute; top: 0; bottom: 0; pointer-events: none;
    inset-inline-start: calc(var(--forgo-tree-pad-x, 4px) + 8px);
    border-inline-start: var(--forgo-border-width, 1px) solid var(--forgo-tree-guide, var(--forgo-border, light-dark(#e0e0e4, #27272a)));
  }
  .group[hidden] { display: none; }
  .loading {
    display: none; min-height: var(--forgo-tree-row-h, var(--forgo-control-h-sm, 28px)); align-items: center;
    padding-inline-start: calc(var(--forgo-tree-pad-x, ${space(4)}) + ${space(22)});
    color: var(--forgo-tree-toggle-fg, var(--forgo-fg-muted, light-dark(#66666f, #8a8a94)));
    font-size: var(--forgo-font-size-xs, max(0.8125rem, 13px));
  }
  :host(:state(loading)) .loading { display: flex; }
  @media (prefers-reduced-motion: reduce) { .toggle { transition: none; } }
`;

const treeStyles = css`
  :host { display: block; outline: none; }
`;


/**
 * One node of a <forgo-tree>: its own text is its label; nested items are its
 * children.
 *
 * @tag forgo-tree-item
 * @attr {string} value - Identifier (default: the label).
 * @attr {boolean} expanded - Children shown.
 * @attr {boolean} selected - Selected.
 * @attr {boolean} disabled - Disabled, with its subtree.
 * @attr {boolean} lazy - Shows an expander before children exist; loading until they're appended (load them on toggle).
 * @attr {boolean} no-tooltip - No tooltip when text is cut off.
 * @prop {string} label - The label text.
 * @prop {boolean} isBranch - Has (or may lazily have) children.
 * @method toggle(force?) - Expand or collapse; fires toggle.
 * @event toggle - Expanded or collapsed (detail { expanded }).
 * @slot - The label.
 * @slot icon - Leading icon.
 * @slot end - Trailing badges or actions.
 * @slot loading - Shown while a lazy branch loads (default "Loading…").
 * @internal-slot children
 * @csspart row - The row.
 * @csspart toggle - The expand chevron.
 * @csspart label - The label.
 * @csspart group - The children container.
 * @csspart loading - The loading row.
 * @cssstate expanded - Expanded.
 * @cssstate selected - Selected.
 * @cssstate loading - A lazy branch is loading.
 * @cssstate leaf - No children.
 */
export class ForgoTreeItem extends ForgoBase {
  static observedAttributes = ['expanded', 'selected', 'disabled', 'lazy'];

  constructor() {
    super();
    cutTextTooltips(this);
    this._internals = this.attachInternals();
    this._internals.role = 'treeitem';
    /* manual slotting: child items go to the group, everything else is the row */
    const root = this.createShadow(itemStyles, { slotAssignment: 'manual' });
    root.innerHTML = `<div class="row" part="row" data-focus-ring><span class="toggle" part="toggle" aria-hidden="true"></span><slot name="icon"></slot><span class="label" part="label"><slot></slot></span><slot name="end"></slot></div><div class="group" part="group" role="group" hidden><slot name="children"></slot><div class="loading" part="loading" aria-hidden="true"><slot name="loading">Loading…</slot></div></div>`;
    root.querySelector('.toggle').innerHTML = renderIcon('chevron-right'); // tenet-ok: registry SVG
    this._row = root.querySelector('.row');
    this._toggle = root.querySelector('.toggle');
    this._group = root.querySelector('.group');
    this._slots = Object.fromEntries([...root.querySelectorAll('slot')].map(s => [s.name || 'label', s]));
    this._items = [];
    this._mo = new MutationObserver(() => this._distribute());
  }

  connectedCallback() {
    this._mo.observe(this, { childList: true, characterData: true, subtree: true });
    this._distribute();
    /* the tree may have connected before this item upgraded */
    this.closest('forgo-tree')?._schedule?.();
  }

  disconnectedCallback() { this._mo.disconnect(); }

  attributeChangedCallback() { this._sync(); }

  _distribute() {
    const kids = [...this.childNodes];
    const slotOf = n => (n.nodeType === 1 ? n.getAttribute('slot') : null);
    this._items = kids.filter(n => n.localName === ITEM);
    this._slots.children.assign(...this._items);
    for (const name of ['icon', 'end', 'loading']) this._slots[name].assign(...kids.filter(n => slotOf(n) === name));
    this._slots.label.assign(...kids.filter(n => n.localName !== ITEM && !['icon', 'end', 'loading'].includes(slotOf(n))));
    /* the name is the label alone — not the text of nested items */
    this._internals.ariaLabel = this.label || null;
    this._sync();
  }

  _sync() {
    const branch = this.isBranch;
    const open = branch && this.expanded;
    const loading = open && !this._items.length;
    setState(this._internals, 'leaf', !branch);
    setState(this._internals, 'expanded', open);
    setState(this._internals, 'loading', loading);
    this._group.hidden = !open;
    this._internals.ariaExpanded = branch ? String(open) : null;
    this._internals.ariaBusy = loading ? 'true' : null;
    this._internals.ariaDisabled = this.hasAttribute('disabled') ? 'true' : null;
    const selection = this.closest('forgo-tree')?.getAttribute('selection') || 'single';
    /* the attribute stays, so switching back finds what was selected; a tree that selects nothing shows nothing selected */
    setState(this._internals, 'selected', this.selected && selection !== 'none');
    this._internals.ariaSelected = selection === 'none' ? null : String(this.selected);
  }

  get isBranch() { return this._items.length > 0 || this.hasAttribute('lazy'); }
  get label() {
    return this._slots.label.assignedNodes().map(n => n.textContent).join('').replace(/\s+/g, ' ').trim();
  }
  get value() { return this.getAttribute('value') ?? this.label; }
  set value(v) { this.setAttribute('value', v); }
  get expanded() { return this.hasAttribute('expanded'); }
  set expanded(v) { this.toggleAttribute('expanded', !!v); }
  get selected() { return this.hasAttribute('selected'); }
  set selected(v) { this.toggleAttribute('selected', !!v); }
  get disabled() { return this.hasAttribute('disabled'); }
  set disabled(v) { this.toggleAttribute('disabled', !!v); }
  /** Direct child items. */
  get items() { return this._items.slice(); }

  /** Expand/collapse (a branch only); fires `toggle`. Returns whether it changed. */
  toggle(force) {
    const next = force ?? !this.expanded;
    if (!this.isBranch || next === this.expanded) return false;
    this.expanded = next;
    this.dispatchEvent(new CustomEvent('toggle', { bubbles: true, detail: { expanded: next } }));
    return true;
  }
}

/**
 * The tree: selection, keys and ARIA for its <forgo-tree-item>s.
 *
 * @tag forgo-tree
 * @attr {'single'|'multiple'|'none'} [selection=single] - Selection mode (none: a navigation tree).
 * @attr {boolean} no-tooltip - No tooltip when text is cut off.
 * @prop {string|string[]} value - Selected value(s).
 * @prop {HTMLElement[]} selectedItems - Selected items (also items, visibleItems).
 * @method expandAll() - Expand every branch (also collapseAll()).
 * @event change - The selection changed.
 * @event select - An item was activated (click, Enter, Space; detail { item, value }).
 * @slot - The top-level <forgo-tree-item>s.
 */
export class ForgoTree extends ForgoBase {
  static observedAttributes = ['selection'];

  constructor() {
    super();
    cutTextTooltips(this);
    this._internals = this.attachInternals();
    this._internals.role = 'tree';
    this.createShadow(treeStyles).innerHTML = '<slot></slot>';
    this._ta = new Typeahead();
    this._active = null;
    this._anchor = null;
    this._mo = new MutationObserver(() => this._refresh());
    /* The host is the Tab entry point and hands focus to the active item:
       a nested item can't be a sequential stop itself, because Chrome skips
       everything slotted into a shadow host whose tabindex is -1. */
    this.addEventListener('focus', e => { if (e.target === this && !this._leaving) this._focus(this._active); });
    this.addEventListener('keydown', e => this._onKey(e));
    this.addEventListener('click', e => this._onClick(e));
    this.addEventListener('dblclick', e => this._onDblClick(e));
    this.addEventListener('focusin', e => { if (this._own(e.target)) { this._setActive(e.target); this._lastFocused = e.target; } });
  }

  connectedCallback() {
    if (!this.hasAttribute('tabindex')) this.tabIndex = 0;
    this._mo.observe(this, { subtree: true, childList: true, attributes: true, attributeFilter: ['expanded', 'disabled', 'hidden'] });
    this._refresh();
  }

  /** Refresh once after a burst of item upgrades. */
  _schedule() {
    if (this._queued) return;
    this._queued = true;
    queueMicrotask(() => { this._queued = false; this._refresh(); });
  }

  disconnectedCallback() { this._mo.disconnect(); }

  attributeChangedCallback() {
    this._internals.ariaMultiSelectable = this.multiple ? 'true' : null;
    for (const it of this.items) it._sync?.();
  }

  get selection() { return this.getAttribute('selection') || 'single'; }
  get multiple() { return this.selection === 'multiple'; }
  get items() { return [...this.querySelectorAll(ITEM)]; }
  get visibleItems() { return this.items.filter(it => this._shown(it)); }
  get selectedItems() { return this.selection === 'none' ? [] : this.items.filter(it => it.selected); }

  get value() {
    const sel = this.selectedItems.map(it => it.value);
    return this.multiple ? sel : (sel[0] ?? '');
  }
  set value(v) {
    const want = new Set(Array.isArray(v) ? v.map(String) : v == null || v === '' ? [] : [String(v)]);
    let first = true;
    for (const it of this.items) {
      const on = want.has(it.value) && (this.multiple || first);
      if (on) first = false;
      it.selected = on;
    }
  }

  expandAll() { for (const it of this.items) it.toggle(true); }
  collapseAll() { for (const it of this.items) it.toggle(false); }

  /* ── structure ─────────────────────────────────────────────────────── */

  _own(el) { return el?.localName === ITEM && el.closest('forgo-tree') === this; }

  _parentItem(it) { const p = it.parentElement; return p?.localName === ITEM ? p : null; }

  _shown(it) {
    for (let p = it; p && p !== this; p = p.parentElement) {
      if (p.hidden) return false;
      if (p !== it && p.localName === ITEM && !p.hasAttribute('expanded')) return false;
    }
    return true;
  }

  _off(it) { for (let p = it; p && p !== this; p = p.parentElement) if (p.localName === ITEM && p.hasAttribute('disabled')) return true; return false; }

  /** Items reachable by keyboard: shown and not disabled. */
  get _nav() { return this.items.filter(it => this._shown(it) && !this._off(it)); }

  _refresh() {
    const all = this.items;
    for (const it of all) {
      if (!it._internals) continue;                     // not upgraded yet
      let level = 1;
      for (let p = this._parentItem(it); p; p = this._parentItem(p)) level++;
      const sibs = [...it.parentElement.children].filter(n => n.localName === ITEM && !n.hidden);
      it._internals.ariaLevel = String(level);
      it._internals.ariaSetSize = String(sibs.length);
      it._internals.ariaPosInSet = String(sibs.indexOf(it) + 1);
    }
    const nav = this._nav;
    /* the focused item was removed: focus a neighbour, never <body> */
    const gone = this._lastFocused;
    if (gone && !gone.isConnected && (!document.activeElement || document.activeElement === document.body)) {
      const prev = this._lastNav || [];
      const i = prev.indexOf(gone);
      const next = [...prev.slice(i + 1), ...prev.slice(0, i).reverse()].find(it => nav.includes(it));
      this._lastFocused = null;
      if (next) { this._setActive(next); next.focus(); }
    }
    this._lastNav = nav;
    /* focus inside a branch that just collapsed moves to that branch */
    const focused = all.find(it => it.matches(':focus'));
    if (focused && !nav.includes(focused)) {
      let p = this._parentItem(focused);
      while (p && !nav.includes(p)) p = this._parentItem(p);
      if (p) { this._setActive(p); p.focus(); return; }
    }
    if (!nav.includes(this._active)) this._active = nav.find(it => it.selected) || nav[0] || null;
    this._syncTabStops(all);
  }

  _syncTabStops(all = this.items) {
    for (const it of all) {
      const t = it === this._active ? 0 : -1;
      if (it.tabIndex !== t) it.tabIndex = t;
    }
  }

  _setActive(it) {
    if (this._active === it) return;
    this._active = it;
    this._syncTabStops();
  }

  _focus(it) {
    if (!it) return;
    this._setActive(it);
    it.focus();
  }

  /* ── selection ─────────────────────────────────────────────────────── */

  _change(fn) {
    const before = this.selectedItems;
    fn();
    const after = this.selectedItems;
    if (before.length !== after.length || before.some((it, i) => it !== after[i])) {
      this.dispatchEvent(new Event('change', { bubbles: true }));
    }
  }

  _range(to) {
    const nav = this._nav;
    const a = nav.indexOf(this._anchor && nav.includes(this._anchor) ? this._anchor : to);
    const b = nav.indexOf(to);
    const [lo, hi] = a < b ? [a, b] : [b, a];
    const pick = new Set(nav.slice(lo, hi + 1));
    for (const it of this.items) it.selected = pick.has(it);
  }

  /** @param {'replace'|'toggle'|'range'|'add'} how */
  _select(it, how = 'replace') {
    if (this.selection === 'none') return;
    this._change(() => {
      if (!this.multiple || how === 'replace') {
        for (const other of this.items) if (other !== it) other.selected = false;
        it.selected = true;
        this._anchor = it;
      } else if (how === 'toggle') {
        it.selected = !it.selected;
        this._anchor = it;
      } else if (how === 'add') {
        it.selected = true;
      } else {
        this._range(it);
      }
    });
  }

  _activate(it, how) {
    if (this.selection === 'none') it.toggle();
    else this._select(it, how);
    this.dispatchEvent(new CustomEvent('select', { bubbles: true, detail: { item: it, value: it.value } }));
  }

  /* ── input ─────────────────────────────────────────────────────────── */

  _onKey(e) {
    const it = e.target;
    if (e.defaultPrevented || !this._own(it)) return;   // keys from controls inside an item stay theirs
    if (e.key === 'Tab') {
      /* backwards: park on the host so the browser's Shift+Tab leaves the tree */
      if (e.shiftKey) { this._leaving = true; this.focus(); this._leaving = false; }
      return;
    }
    const nav = this._nav;
    const i = nav.indexOf(it);
    const cmd = e.ctrlKey || e.metaKey;
    const rtl = isRtl(this);
    const key = rtl && e.key === 'ArrowLeft' ? 'ArrowRight' : rtl && e.key === 'ArrowRight' ? 'ArrowLeft' : e.key;
    const go = to => {
      e.preventDefault();
      if (!to) return;
      this._focus(to);
      if (e.shiftKey && this.multiple) this._select(to, 'add');
    };
    switch (key) {
      case 'ArrowDown': return go(nav[i + 1]);
      case 'ArrowUp': return go(nav[i - 1]);
      case 'Home': return go(nav[0]);
      case 'End': return go(nav[nav.length - 1]);
      case 'ArrowRight':
        e.preventDefault();
        if (it.isBranch && !it.expanded) it.toggle(true);
        else if (it.expanded && this._parentItem(nav[i + 1]) === it) this._focus(nav[i + 1]);
        return;
      case 'ArrowLeft': {
        e.preventDefault();
        if (it.expanded) { it.toggle(false); return; }
        const parent = this._parentItem(it);
        if (parent && nav.includes(parent)) this._focus(parent);
        return;
      }
      case 'Enter':
        e.preventDefault();
        this._activate(it, this.multiple ? 'toggle' : 'replace');
        return;
      case '*': {
        e.preventDefault();
        const sibs = [...it.parentElement.children].filter(n => n.localName === ITEM && !this._off(n));
        for (const s of sibs) s.toggle(true);
        return;
      }
    }
    if (key === ' ' && !this._ta.active) {
      e.preventDefault();
      this._activate(it, !this.multiple ? 'replace' : e.shiftKey ? 'range' : 'toggle');
      return;
    }
    if (this.multiple && cmd && e.key.toLowerCase() === 'a') {
      e.preventDefault();
      this._change(() => { for (const n of nav) n.selected = true; });
      return;
    }
    if (Typeahead.isChar(e, this._ta)) {
      const j = this._ta.next(e.key, nav.map(n => n.label), i);
      e.preventDefault();
      if (j >= 0) this._focus(nav[j]);
    }
  }

  _hit(e) {
    const path = e.composedPath();
    const it = path.find(n => n.localName === ITEM);
    if (!this._own(it) || this._off(it) || !path.includes(it._row)) return null;
    /* interactive content in the `end` slot handles its own clicks */
    if (path.some(n => n.parentElement === it && n.getAttribute?.('slot') === 'end' && n !== it)) return null;
    return { it, onToggle: path.includes(it._toggle) };
  }

  _onClick(e) {
    const hit = this._hit(e);
    if (!hit) return;
    const { it, onToggle } = hit;
    this._focus(it);
    if (onToggle) { it.toggle(); return; }
    const how = !this.multiple ? 'replace' : e.shiftKey ? 'range' : (e.ctrlKey || e.metaKey) ? 'toggle' : 'replace';
    this._activate(it, how);
  }

  _onDblClick(e) {
    const hit = this._hit(e);
    if (hit && !hit.onToggle && this.selection !== 'none') hit.it.toggle();
  }
}

if (!customElements.get(ITEM)) customElements.define(ITEM, ForgoTreeItem);
customElements.define('forgo-tree', ForgoTree);
