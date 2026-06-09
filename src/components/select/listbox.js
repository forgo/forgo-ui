/**
 * ForgoListbox -- internal dropdown engine for combo-style components.
 *
 * Owns the search input (inside the dropdown), option list, keyboard nav,
 * and virtual scroll. The TRIGGER is built by each component -- this only
 * manages the panel.
 *
 * Not a custom element -- used as a class by forgo-select, forgo-multiselect, forgo-tags.
 */
import { position, autoUpdate, floatingParent } from '../../shared/positioning.js';

const _OPT_H = 26;
const _VIRT = 200;
const _BUF = 10;
let _forgoId = 0;

export class ForgoListbox {
  /**
   * @param {HTMLElement} owner - The component element that owns this listbox
   * @param {Function} onPick - Callback(value, label) when an option is selected
   * @param {{ searchable?: boolean }} [opts]
   */
  constructor(owner, onPick, opts) {
    this.owner = owner;
    this.onPick = onPick;
    this.uid = 'forgo-lb-' + (++_forgoId);
    this.allOpts = [];
    this.flat = [];
    this.filtered = [];
    this.idx = -1;
    this.isOpen = false;
    this._async = false;
    this._debounce = 0;
    this._debounceTimer = null;
    this._searchable = !(opts && opts.searchable === false);

    /* Build dropdown */
    this.dropdown = document.createElement('div');
    this.dropdown.className = 'forgo-combo-dropdown';
    this.dropdown.id = this.uid;
    this.dropdown.setAttribute('role', 'listbox');

    /* Search input at top of dropdown (optional) */
    if (this._searchable) {
      const searchWrap = document.createElement('div');
      searchWrap.className = 'forgo-combo-search';
      this.searchInput = document.createElement('input');
      this.searchInput.type = 'text';
      this.searchInput.placeholder = 'Search\u2026';
      this.searchInput.setAttribute('aria-label', 'Search options');
      this.searchInput.oninput = () => this.filter(this.searchInput.value, this._excludeSet);
      this.searchInput.onkeydown = e => this._onKey(e);
      searchWrap.appendChild(this.searchInput);
      this.dropdown.appendChild(searchWrap);
    }

    this.viewport = document.createElement('div');
    this.viewport.className = 'forgo-combo-viewport';
    this.dropdown.appendChild(this.viewport);

    floatingParent(owner).appendChild(this.dropdown);

    this._virt = false;
    this._posCleanup = null;
    this.viewport.addEventListener('scroll', () => { if (this._virt) this._renderVirtual(); });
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
    let el = this.dropdown.querySelector('.' + cls);
    if (!text) { if (el) el.remove(); return; }
    if (!el) {
      el = document.createElement('div');
      el.className = cls;
      if (which === 'header') this.dropdown.insertBefore(el, this.viewport);
      else this.dropdown.appendChild(el);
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
    this.idx = -1;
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
    /* Show hidden for measurement, position, then reveal */
    this.dropdown.style.visibility = 'hidden';
    this.dropdown.classList.add('open');
    this.owner.classList.add('forgo-combo-open');
    this.filter('', excludeSet);
    this._updatePosition();
    this.dropdown.style.visibility = '';
    this._posCleanup = autoUpdate(this.owner, this.dropdown, () => this._updatePosition());
    /* Focus search input after paint so dropdown is visible */
    if (this.searchInput) requestAnimationFrame(() => this.searchInput.focus());
  }

  close() {
    if (!this.isOpen) return;
    this.isOpen = false;
    this.dropdown.classList.remove('open');
    this.owner.classList.remove('forgo-combo-open');
    if (this._posCleanup) { this._posCleanup(); this._posCleanup = null; }
    this.idx = -1;
  }

  _updatePosition() {
    var pos = position(this.owner, this.dropdown, { placement: 'bottom-start', offset: 2 });
    this.dropdown.style.left = pos.x + 'px';
    this.dropdown.style.top = pos.y + 'px';
    this.dropdown.style.width = this.owner.offsetWidth + 'px';
  }

  destroy() {
    if (this._posCleanup) this._posCleanup();
    if (this.dropdown.parentNode) this.dropdown.remove();
  }

  _onKey(e) {
    const len = this.filtered.length;
    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        this.idx = this.idx < len - 1 ? this.idx + 1 : 0;
        this._skipDisabled(1);
        this._highlight();
        break;
      case 'ArrowUp':
        e.preventDefault();
        this.idx = this.idx > 0 ? this.idx - 1 : len - 1;
        this._skipDisabled(-1);
        this._highlight();
        break;
      case 'Home':
        e.preventDefault();
        this.idx = 0;
        this._skipDisabled(1);
        this._highlight();
        break;
      case 'End':
        e.preventDefault();
        this.idx = len - 1;
        this._skipDisabled(-1);
        this._highlight();
        break;
      case 'Enter':
        e.preventDefault();
        if (this.idx >= 0 && this.idx < len) {
          const o = this.filtered[this.idx];
          if (!o.disabled) this.onPick(o.value, o.label);
        }
        break;
      case 'Escape':
        e.preventDefault();
        this.close();
        break;
      case 'Tab':
        this.close();
        break;
    }
  }

  _skipDisabled(dir) {
    const len = this.filtered.length;
    for (let i = 0; i < len; i++) {
      if (!this.filtered[this.idx].disabled) return;
      this.idx = (this.idx + dir + len) % len;
    }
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
    el.textContent = o.label;
    el.dataset.value = o.value;
    el.onmouseenter = () => { this.idx = i; this._highlight(); };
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

  _highlight() {
    this.viewport.querySelectorAll('.active').forEach(el => el.classList.remove('active'));
    if (this.idx < 0) return;
    const el = this.viewport.querySelector('#' + CSS.escape(this.uid + '-' + this.idx));
    if (el) { el.classList.add('active'); el.scrollIntoView({ block: 'nearest' }); }
  }
}
