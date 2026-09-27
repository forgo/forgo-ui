/**
 * ForgoListbox -- internal dropdown engine for combo-style components.
 *
 * Owns the search input (inside the dropdown), option list, keyboard nav,
 * and virtual scroll. The TRIGGER is built by each component -- this only
 * manages the panel.
 *
 * Not a custom element -- used as a class by forgo-select, forgo-multiselect, forgo-tags.
 */
import { comboDropdownStyles } from './combo-helpers.js';
import { FloatingController } from '../../shared/floating-controller.js';
import { DismissController } from '../../shared/dismiss-controller.js';
import { RovingFocus } from '../../shared/roving-focus.js';
import { uid } from '../../shared/ids.js';
import { Typeahead } from '../../shared/typeahead.js';
import { revealIn } from '../../shared/scroll.js';

const _OPT_H = 26;
const _VIRT = 200;
const _BUF = 10;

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
   *   onClose  — outside click (focus stays where the user clicked)
   *   onEscape — Escape in the panel (owner should close and restore focus)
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
    this._searchable = !(opts && opts.searchable === false);
    this._combobox = opts && opts.combobox;

    /* The panel lives in the owner's shadow root, next to its trigger, and is
       shown in the top layer (Popover API) — it escapes clipping / stacking
       contexts while ARIA id references between trigger and options resolve. */
    const ownerRoot = owner.shadowRoot;
    if (!ownerRoot.adoptedStyleSheets.includes(comboDropdownStyles))
      ownerRoot.adoptedStyleSheets = [...ownerRoot.adoptedStyleSheets, comboDropdownStyles];
    this.dropdown = document.createElement('div');
    this.dropdown.className = 'forgo-combo-dropdown';
    this.dropdown.id = this.uid;
    this._root = this.dropdown;

    /* Search input at top of dropdown (optional) */
    if (this._searchable) {
      const searchWrap = document.createElement('div');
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
      this.searchInput.onkeydown = e => { this.handleKey(e); };
      searchWrap.appendChild(this.searchInput);
      this._root.appendChild(searchWrap);
    }

    this.viewport = document.createElement('div');
    this.viewport.className = 'forgo-combo-viewport';
    this.viewport.id = this.uid + '-listbox';
    this.viewport.setAttribute('role', 'listbox');
    this._root.appendChild(this.viewport);

    ownerRoot.appendChild(this.dropdown);
    if (this._combobox) this._combobox.setAttribute('aria-controls', this.viewport.id);

    this._virt = false;
    this._floating = new FloatingController(owner, this.dropdown, {
      placement: 'bottom-start', offset: 2, matchWidth: true, topLayer: true,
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
      onActivate: o => { if (!o.disabled) this.onPick(o.value, o.label); },
      onEscape: () => { if (this._onEscape) this._onEscape(); else this.close(); },
      /* Tab: close via the owner (so it updates aria-expanded). The floating
         controller returns focus to the owner, and the browser's Tab then
         moves on from there — to the owner's real neighbours. */
      onTab: () => { if (this._onClose) this._onClose(); else this.close(); },
    });
    this.viewport.addEventListener('scroll', () => { if (this._virt) this._renderVirtual(); });
    this._ta = new Typeahead();
  }

  setOptions(opts) {
    if (!Array.isArray(opts))
      opts = Object.entries(opts).map(([k, v]) => ({ value: k, label: v ? k + ' \u2014 ' + v : k }));
    this.allOpts = opts;
    this._flatten();
    if (this.isOpen) this.filter(this.searchInput ? this.searchInput.value : '', this._excludeSet);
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
      if (which === 'header') this._root.insertBefore(el, this.viewport);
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
        this.flat.push(item);
      }
    }
  }

  filter(query, excludeSet) {
    this._excludeSet = excludeSet;
    const q = (query || '').toLowerCase();
    this.filtered = this.flat.filter(o => {
      if (excludeSet && excludeSet.has(o.value)) return false;
      if (this._async) return true;
      return !q || o.value.toLowerCase().includes(q) || o.label.toLowerCase().includes(q);
    });
    this._roving.setIndex(-1);
    this._virt = this.filtered.length > _VIRT;
    this._render();
    if (this._async) {
      clearTimeout(this._debounceTimer);
      this._debounceTimer = setTimeout(() => {
        this.owner.dispatchEvent(new CustomEvent('search', { detail: { query: query || '' }, bubbles: true }));
      }, this._debounce);
    }
  }

  open(excludeSet) {
    if (this.isOpen) return;
    this.isOpen = true;
    this._excludeSet = excludeSet;
    if (this.searchInput) this.searchInput.value = '';
    this.owner.classList.add('forgo-combo-open');
    /* Populate before measuring so the panel has its real height. */
    this.filter('', excludeSet);
    this._floating.open();
    this._dismiss.enable();
    /* Focus search input after paint so dropdown is visible */
    if (this.searchInput) requestAnimationFrame(() => this.searchInput.focus());
  }

  close() {
    if (!this.isOpen) return;
    this.isOpen = false;
    this.owner.classList.remove('forgo-combo-open');
    this._floating.close();
    this._dismiss.disable();
    this.idx = -1;
    this._applyHighlight();   // clears aria-activedescendant on the controls
  }

  destroy() {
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

  _render() {
    this.viewport.innerHTML = '';
    if (!this.filtered.length) {
      const el = document.createElement('div');
      el.className = 'forgo-combo-empty';
      el.textContent = this.flat.length ? 'No matches' : 'No options';
      this.viewport.appendChild(el);
      return;
    }
    if (this._virt) this._initVirtual();
    else this._renderAll();
  }

  _renderAll() {
    let grp = null;
    this.filtered.forEach((o, i) => {
      if (o._group && o._group !== grp) {
        grp = o._group;
        const g = document.createElement('div');
        g.className = 'forgo-combo-group';
        g.textContent = grp;
        this.viewport.appendChild(g);
      }
      this.viewport.appendChild(this._mkOpt(o, i));
    });
  }

  _mkOpt(o, i) {
    const el = document.createElement('div');
    el.className = 'forgo-combo-option';
    if (o.disabled) el.setAttribute('aria-disabled', 'true');
    el.setAttribute('role', 'option');
    el.id = this.uid + '-' + i;
    el.setAttribute('aria-selected', String(el.id === this._activeId));
    el.textContent = o.label;
    el.dataset.value = o.value;
    /* mousemove, not mouseenter: a list opening under a resting pointer must
       not steal the keyboard's highlight */
    el.onmousemove = () => { if (this.idx !== i) this._roving.setIndex(i); };
    el.onmousedown = e => e.preventDefault();
    el.onclick = () => { if (!o.disabled) this.onPick(o.value, o.label); };
    return el;
  }

  _initVirtual() {
    const totalH = this.filtered.length * _OPT_H;
    const sentinel = document.createElement('div');
    sentinel.style.height = totalH + 'px';
    sentinel.style.position = 'relative';
    this.viewport.appendChild(sentinel);
    this._vC = document.createElement('div');
    this._vC.style.cssText = 'position:absolute;left:0;right:0;top:0';
    sentinel.appendChild(this._vC);
    this.viewport.scrollTop = 0;
    this._renderVirtual();
  }

  _renderVirtual() {
    const st = this.viewport.scrollTop, vh = this.viewport.clientHeight;
    const s = Math.max(0, Math.floor(st / _OPT_H) - _BUF);
    const e = Math.min(this.filtered.length, Math.ceil((st + vh) / _OPT_H) + _BUF);
    this._vC.innerHTML = '';
    this._vC.style.transform = 'translateY(' + (s * _OPT_H) + 'px)';
    for (let i = s; i < e; i++) {
      const el = this._mkOpt(this.filtered[i], i);
      el.style.height = _OPT_H + 'px';
      this._vC.appendChild(el);
    }
  }

  /** Label the option list (shown to AT as the listbox name). */
  setLabel(text) { this.viewport.setAttribute('aria-label', text); }

  _applyHighlight() {
    this.viewport.querySelectorAll('.active').forEach(el => {
      el.classList.remove('active');
      el.setAttribute('aria-selected', 'false');
    });
    this._activeId = this.idx < 0 ? null : this.uid + '-' + this.idx;
    const el = this._activeId && this.viewport.querySelector('#' + CSS.escape(this._activeId));
    if (el) { el.classList.add('active'); el.setAttribute('aria-selected', 'true'); revealIn(this.viewport, el); }
    for (const ctl of [this.searchInput, this._combobox]) {
      if (!ctl) continue;
      if (el) ctl.setAttribute('aria-activedescendant', el.id);
      else ctl.removeAttribute('aria-activedescendant');
    }
  }
}
