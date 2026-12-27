/**
 * ForgoListbox -- internal dropdown engine for combo-style components.
 *
 * Owns the search input (inside the dropdown), option list and keyboard nav;
 * matching (case- and accent-insensitive) is shared/option-query, long lists
 * are virtualized by shared/virtual-list. The TRIGGER is built by each
 * component -- this only manages the panel.
 *
 * Not a custom element -- used as a class by forgo-select, forgo-multiselect, forgo-tags.
 */
import { comboDropdownStyles } from './combo-helpers.js';
import { FloatingController } from '../../shared/floating-controller.js';
import { DismissController } from '../../shared/dismiss-controller.js';
import { RovingFocus } from '../../shared/roving-focus.js';
import { uid } from '../../shared/ids.js';
import { Typeahead } from '../../shared/typeahead.js';
import { VirtualList } from '../../shared/virtual-list.js';
import { filterOptions, matchRange } from '../../shared/option-query.js';
import { matchContent, matchStyles } from '../../shared/match.js';
import { setContent } from '../../shared/content.js';
import { enterPick, canAdd, markRow, typedRow, enterStyles } from '../../shared/enter-pick.js';
import { popupStyles } from '../../shared/popup.js';

const ROW_H = 28;         // px per option (until measured)
const VIRTUAL_AT = 200;   // virtualize longer lists

export class ForgoListbox {
  /**
   * @param {HTMLElement} owner - The component element that owns this listbox
   * @param {Function} onPick - Callback(value, label) when an option is selected
   * @param {{ searchable?: boolean, onClose?: () => void, onEscape?: () => void,
   *           combobox?: HTMLElement }} [opts]
   *   combobox — the owner's focused control when there's no search field (e.g. a
   *              select trigger, the tags input): it gets aria-controls and
   *              aria-activedescendant, which resolve because the list lives in
   *              the same shadow root.
   *   box      — the bordered box the panel joins; gap — its gap, as CSS (see FloatingController)
   *   onClose  — outside click (focus stays where the user clicked)
   *   onEscape — Escape in the panel (owner should close and restore focus)
   *   isSelected — value → is it currently chosen? (for renderOption's ctx.selected)
   *   enterMode — () → 'only' | 'best' | 'none' (shared/enter-pick)
   *   closes    — option → would picking it close the list? (↵ or ↵+)
   *   adds      — text → may it be added as typed? then it gets a row of its own
   *   onBackspace — Backspace in the empty search box
   * onPick's third argument: { auto, text } — Enter took a match it had marked, for that text.
   * `renderOption` (set by the owner): (option, ctx) → Node | string | null —
   * ctx { index, active, selected, disabled, query, match, group }.
   */
  constructor(owner, onPick, opts) {
    this.owner = owner;
    this.onPick = onPick;
    this._onClose = opts && opts.onClose;
    this._onEscape = opts && opts.onEscape;
    this.uid = uid('lb');
    this.allOpts = [];
    this.flat = [];
    this.filtered = [];
    this.idx = -1;
    this.isOpen = false;
    this._async = false;
    this._debounce = 0;
    this._debounceTimer = null;
    this._combobox = opts && opts.combobox;
    this._isSelected = (opts && opts.isSelected) || (() => false);
    this._enterMode = opts?.enterMode || (() => 'none');
    this._closes = opts?.closes || (() => true);
    this._adds = opts?.adds || null;
    this._onBackspace = opts?.onBackspace || null;
    this.keep = null;         // text the user took back: Enter leaves it as typed
    this.renderOption = null;

    /* The panel lives in the owner's shadow root, next to its trigger, and is
       shown in the top layer (Popover API) — it escapes clipping / stacking
       contexts while ARIA id references between trigger and options resolve. */
    const ownerRoot = owner.shadowRoot;
    if (!ownerRoot.adoptedStyleSheets.includes(comboDropdownStyles))
      ownerRoot.adoptedStyleSheets = [...ownerRoot.adoptedStyleSheets, matchStyles, popupStyles, comboDropdownStyles, enterStyles];
    this.dropdown = document.createElement('div');
    this.dropdown.className = 'forgo-combo-dropdown';
    this.dropdown.id = this.uid;
    this._root = this.dropdown;

    this.searchInput = null;
    this.viewport = document.createElement('div');
    this.viewport.className = 'forgo-combo-viewport';
    this.viewport.tabIndex = -1;                        // a box that scrolls would be a Tab stop of its own
    this.viewport.id = this.uid + '-listbox';
    this.viewport.setAttribute('role', 'listbox');
    this._root.appendChild(this.viewport);

    ownerRoot.appendChild(this.dropdown);
    if (this._combobox) this._combobox.setAttribute('aria-controls', this.viewport.id);
    this.setSearchable(!(opts && opts.searchable === false));

    this.dropdown.classList.add('joins-field');
    this._floating = new FloatingController(owner, this.dropdown, {
      host: owner, box: opts?.box, topLayer: true, placement: 'bottom-start', width: opts?.width,
      gap: opts?.gap,
      onHide: () => { if (this._onClose) this._onClose(); else this.close(); },
    });
    /* Outside-click dismissal, centralised here so every combo shares it.
       Escape is handled per-component on the trigger/search keydown. */
    this._dismiss = new DismissController({
      isInside: t => this.owner.contains(t) || this.dropdown.contains(t),
      onDismiss: () => { if (this._onClose) this._onClose(); else this.close(); },
      escape: false,
    });
    this._roving = new RovingFocus({
      getItems: () => this.filtered,
      isDisabled: o => o.disabled,
      activateOnSpace: false,
      onHighlight: idx => { this.idx = idx; this._applyHighlight(); },
      onActivate: (o, i) => { if (!o.disabled) this.onPick(o.value, o.label, { auto: i === this._auto && !o._typed, text: this._query }); },
      onEscape: () => { if (this._onEscape) this._onEscape(); else this.close(); },
      /* Tab: close via the owner (so it updates aria-expanded). The floating
         controller returns focus to the owner, and the browser's Tab then
         moves on from there — to the owner's real neighbours. */
      onTab: () => { if (this._onClose) this._onClose(); else this.close(); },
    });
    this._vlist = new VirtualList(this.viewport, {
      render: i => this._mkOpt(this.filtered[i], i),
      itemHeight: ROW_H, threshold: VIRTUAL_AT,
      header: i => {
        const o = this.filtered[i], prev = this.filtered[i - 1];
        return o._group && !(prev && prev._group === o._group) ? this._mkGroup(o._group) : null;
      },
      headerFor: i => (this.filtered[i]?._group ? this._mkGroup(this.filtered[i]._group) : null),
    });
    this._ta = new Typeahead();
  }

  setOptions(opts) {
    if (!Array.isArray(opts))
      opts = Object.entries(opts).map(([k, v]) => ({ value: k, label: v ? k + ' \u2014 ' + v : k }));
    this.allOpts = opts;
    this._flatten();
    this._waiting = false;
    if (this.isOpen) this._refresh(this._query || '');
  }

  /** With or without a search box at the top of the list. */
  setSearchable(on) {
    if (on === !!this.searchInput) return;
    if (!on) {
      this._searchWrap.remove();
      this.searchInput = null;
      if (this.isOpen) { this.filter('', this._excludeSet); this._combobox?.focus(); }
      return;
    }
    const searchWrap = this._searchWrap = document.createElement('div');
    searchWrap.className = 'forgo-combo-search';
    this.searchInput = document.createElement('input');
    this.searchInput.type = 'text';
    this.searchInput.placeholder = 'Search\u2026';
    this.searchInput.setAttribute('aria-label', 'Search options');
    /* The search field is the popup's combobox: options live in the same
       shadow root, so aria-controls / aria-activedescendant resolve. */
    this.searchInput.setAttribute('role', 'combobox');
    this.searchInput.setAttribute('aria-autocomplete', 'list');
    this.searchInput.setAttribute('aria-expanded', 'true');
    this.searchInput.setAttribute('aria-controls', this.uid + '-listbox');
    this.searchInput.oninput = () => { this.filter(this.searchInput.value, this._excludeSet); };
    /* Block body: an on* handler that returns false cancels the event, and
       handleKey() returns false for keys it doesn't handle (e.g. letters). */
    this.searchInput.onkeydown = e => { this._onSearchKey(e); };
    const box = document.createElement('div');
    box.className = 'forgo-combo-search-field';
    box.append(this.searchInput);
    searchWrap.appendChild(box);
    this._root.prepend(searchWrap);
  }

  setHeader(text) { this._setSlot('header', text); }
  setFooter(text) { this._setSlot('footer', text); }
  enableAsync(ms) { this._async = true; this._debounce = ms || 200; }

  _setSlot(which, text) {
    const cls = 'forgo-combo-' + which;
    let el = this._root.querySelector('.' + cls);
    if (!text) { if (el) el.remove(); return; }
    if (!el) {
      el = document.createElement('div');
      el.className = cls;
      if (which === 'header') this.viewport.before(el);
      else this._root.appendChild(el);
    }
    el.textContent = text;
  }

  _flatten() {
    this.flat = [];
    for (const item of this.allOpts) {
      if (item.options) {
        for (const o of item.options) this.flat.push({ ...o, _group: item.group });
      } else {
        this.flat.push(item.group ? { ...item, _group: item.group } : item);
      }
    }
  }

  filter(query, excludeSet) {
    this._excludeSet = excludeSet;
    this._waiting = this._async;              // what's shown answers an older question
    this._refresh(query || '');
    if (this._async) {
      clearTimeout(this._debounceTimer);
      this._debounceTimer = setTimeout(() => {
        this.owner.dispatchEvent(new CustomEvent('search', { detail: { query: query || '' }, bubbles: true }));
      }, this._debounce);
    }
  }

  /* show the options for a query, and mark what Enter would pick */
  _refresh(query) {
    const excludeSet = this._excludeSet, q = query.trim();
    if (q !== this.keep) this.keep = null;
    this._query = query;
    const pool = excludeSet ? this.flat.filter(o => !excludeSet.has(o.value)) : this.flat;
    this._allChosen = !pool.length && this.flat.length > 0 && !this._async;
    /* async: the app already filtered; otherwise match label / value, keeping the given order (groups) */
    this.filtered = this._async ? pool : filterOptions(pool, query, { sort: 'none' }).items;
    const mode = this._enterMode();
    let mark = this._waiting || this.keep ? -1 : enterPick(this.filtered, { query, mode, ranked: this._async });
    if (this._adds?.(q) && mode !== 'none' && canAdd(this.flat, q)) {
      /* the typed text: first when that's what Enter takes, else under the match */
      const typed = { value: q, label: q, _typed: true };
      if (mark < 0) { this.filtered = [typed, ...this.filtered]; mark = 0; } else this.filtered = [...this.filtered, typed];
    }
    this._auto = mark;
    if (!q) mark = this.filtered.findIndex(o => !o.disabled && this._isSelected(o.value));   // start from the current choice
    this._roving.setIndex(-1);
    this._render();
    if (mark >= 0) this._roving.setIndex(mark);
  }

  /** Back to the whole list, ready for the next word. */
  reset(excludeSet) {
    if (this.searchInput) this.searchInput.value = '';
    this.filter('', excludeSet);
  }

  /** Is everything that can be chosen in this set? (never known while the app does the filtering) */
  nothingLeft(chosen) { return !this._async && this.flat.length > 0 && this.flat.every(o => o.disabled || chosen.has(o.value)); }

  /** A character typed on the closed trigger: it belongs in the search box. */
  typeInto(ch) {
    this.searchInput.focus();
    this.searchInput.value += ch;
    this.filter(this.searchInput.value, this._excludeSet);
  }

  _onSearchKey(e) {
    if (e.isComposing) return;
    if (e.key === 'Escape' && this.searchInput.value) { e.preventDefault(); this.reset(this._excludeSet); return; }
    if (e.key === 'Backspace' && !this.searchInput.value && !e.repeat) { this._onBackspace?.(); return; }
    this.handleKey(e);
  }

  open(excludeSet) {
    if (this.isOpen) return;
    this.isOpen = true;
    this._excludeSet = excludeSet;
    if (this.searchInput) this.searchInput.value = '';
    /* Populate before measuring so the panel has its real height. */
    this.filter('', excludeSet);
    this._floating.open();
    if (this.idx >= 0) this._applyHighlight();       // now that it can scroll
    this._dismiss.enable();
    /* Focus search input after paint so dropdown is visible */
    if (this.searchInput) requestAnimationFrame(() => this.searchInput?.focus());
  }

  close() {
    if (!this.isOpen) return;
    this.isOpen = false;
    this._floating.close();
    this._dismiss.disable();
    this.idx = -1;
    this._applyHighlight();   // clears aria-activedescendant on the controls
  }

  destroy() {
    this._vlist.destroy();
    if (this._dismiss) this._dismiss.destroy();
    if (this._floating) this._floating.destroy();
    if (this.dropdown.parentNode) this.dropdown.remove();
  }

  /** Delegates keyboard navigation to the shared RovingFocus controller. */
  /**
   * Keyboard for the open list (RovingFocus): arrows, Home/End, Enter,
   * Escape, Tab. Without a search box, typing jumps to an option by label
   * (shared/typeahead, APG select-only combobox). → whether it was handled.
   */
  handleKey(e) {
    if (!this.searchInput && Typeahead.isChar(e, this._ta)) {
      const i = this._ta.next(e.key, this.filtered.map(o => (o.disabled ? '' : o.label)), this.idx);
      e.preventDefault();
      if (i >= 0) this._roving.setIndex(i);
      return true;
    }
    return this._roving.handleKey(e);
  }

  /** Pick the highlighted option. */
  pickActive() { const o = this.filtered[this.idx]; if (o && !o.disabled) this.onPick(o.value, o.label); }

  _render() {
    this._vlist.setCount(this.filtered.length);
    if (!this.filtered.length) {
      const el = document.createElement('div');
      el.className = 'forgo-combo-empty';
      el.textContent = this._allChosen ? 'Everything is selected' : this.flat.length ? 'No matches' : 'No options';
      this.viewport.appendChild(el);
    }
  }

  _mkGroup(label) {
    const g = document.createElement('div');
    g.className = 'forgo-combo-group';
    g.textContent = label;
    return g;
  }

  _mkOpt(o, i) {
    const el = document.createElement('div');
    el.className = 'forgo-combo-option enter-row';
    if (this._isSelected(o.value)) el.setAttribute('aria-current', 'true');
    if (o.disabled) el.setAttribute('aria-disabled', 'true');
    el.setAttribute('role', 'option');
    el.id = this.uid + '-' + i;
    el.setAttribute('aria-selected', String(el.id === this._activeId));
    this._hint(el, i, el.id === this._activeId);
    if (el.id === this._activeId) el.classList.add('active');       // a row re-rendered by the virtual list
    const query = this._query || '';
    const custom = o._typed ? typedRow(o.label, 'Add') : this.renderOption?.(o, {
      index: i, active: el.id === this._activeId, selected: this._isSelected(o.value), disabled: !!o.disabled,
      query, match: matchRange(o.label, query), group: o._group || null,
    });
    if (!setContent(el, custom)) el.append(matchContent(o.label, matchRange(o.label, query)));
    el.dataset.value = o.value;
    /* mousemove, not mouseenter: a list opening under a resting pointer must
       not steal the keyboard's highlight */
    el.onmousemove = () => { if (this.idx !== i) this._roving.setIndex(i); };
    el.onmousedown = e => e.preventDefault();
    el.onclick = () => { if (!o.disabled) this.onPick(o.value, o.label); };
    return el;
  }

  /** Label the option list (shown to AT as the listbox name). */
  setLabel(text) { this.viewport.setAttribute('aria-label', text); }

  _hint(el, i, on) { markRow(el, on, { keeps: on && !this._closes(this.filtered[i]), auto: i === this._auto }); }

  _applyHighlight() {
    this.viewport.querySelectorAll('.active').forEach(el => {
      el.classList.remove('active');
      el.setAttribute('aria-selected', 'false');
      this._hint(el, -1, false);
    });
    this._activeId = this.idx < 0 ? null : this.uid + '-' + this.idx;
    const el = this.idx >= 0 ? this._vlist.scrollToIndex(this.idx) : null;   // renders it if virtualized away
    if (el) { el.classList.add('active'); el.setAttribute('aria-selected', 'true'); this._hint(el, this.idx, true); }
    for (const ctl of [this.searchInput, this._combobox]) {
      if (!ctl) continue;
      if (el) ctl.setAttribute('aria-activedescendant', el.id);
      else ctl.removeAttribute('aria-activedescendant');
    }
  }
}
