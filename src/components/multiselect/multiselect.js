/**
 * A multiple-choice select: chosen options show as removable pills.
 *
 *   <forgo-multiselect name="roles" placeholder="Select roles">
 *     <option value="admin">Admin</option>
 *     <option value="user" selected>User</option>
 *   </forgo-multiselect>
 *
 * Each selected value submits as its own FormData entry under `name`.
 * Backspace on the trigger, or in the empty search box, removes the last pill. <option> children stay live.
 * The arrow key goes from the field into the pills, and Delete takes away the one it's on.
 * An option's `intent` or `color` is its pill's.
 *
 * @tag forgo-multiselect
 * @wraps select
 * @attr {string} value - Initial selection, comma-separated (<option selected> also preselects).
 * @attr {string} placeholder - Placeholder text.
 * @attr {'sm'|'md'|'lg'} [size=md] - Size on the shared control scale (not the native size).
 * @attr {string} width - Fixed width ("200" = px, or any CSS length); fields fill their container by default.
 * @attr {string} popup-width - The list's width: "match" the field (default), "content" (as wide as its options, at least the field), or a length ("320", "20rem").
 * @attr {'only'|'best'|'none'} [enter-picks=only] - What Enter picks while typing: the last match left (an exact one counts), the strongest match, or nothing until an arrow key.
 * @attr {'done'|'pick'|'never'} [close-on=done] - When the list closes by itself: once nothing is left to choose, after every pick, or never (Escape, Tab or a click outside).
 * @attr {boolean} one-line - Never grows taller: pills that don't fit wait behind a "+3", which shows them.
 * @attr {string} name - Native: Form field name.
 * @attr {boolean} required - Native: Needs a selection to submit.
 * @attr {boolean} disabled - Native: Disabled (also via <fieldset disabled>).
 * @prop {string} value - Selected values, comma-joined (set a string or an array).
 * @prop {string[]} selectedValues - Selected values.
 * @method setOptions(options) - Replace the options (also setHeader, setFooter, enableAsync, clear).
 * @prop {Function|null} renderOption - (option, ctx) → Node | string | null: custom option content; ctx { index, active, selected, disabled, query, match, group }. Rows may be any height; they render in the shadow root, so style them inline or give them part names (host::part(name)).
 * @prop {Function|null} renderValue - (options[], ctx) → Node | string | null: replaces the pills (e.g. "3 selected"); ctx { placeholder, remove(value) }. null = the default pills.
 * @prop {Function|null} renderPill - (option, ctx) → Node | string | null: what's in one pill, before its ×; ctx { remove() }. The field keeps its size, its × and the keyboard. It renders in the shadow root, so style it inline or give it part names. null = the label.
 * @prop {HTMLFormElement|null} form - The owning form.
 * @method checkValidity() - Validity, like native controls (also reportValidity()).
 * @attr {boolean} open - Open (set it, or use show() / hide()).
 * @attr {boolean} no-tooltip - No tooltip when text is cut off.
 * @attr {string} error - What's wrong with it, when only you can know ("That name is taken"): shown under it, and it's invalid until you take it away.
 * @prop {string} error - The message on show, from the attribute or setError().
 * @method setError(message) - The same from a script, until clearError().
 * @prop {boolean} open - Open.
 * @method show() - Open.
 * @method hide() - Close.
 * @method toggle(force?) - Open or close.
 * @csspart pill - One of what's chosen.
 * @csspart pill-remove - Its ×.
 * @csspart pill-more - The "+3" of one-line.
 * @event open - Opened (doesn't bubble).
 * @event close - Closed (doesn't bubble).
 * @event change - Picked or removed by the user.
 * @event search - Async mode: filter for detail.query.
 * @event error-change - What `error` says changed (bubbles; detail { message }).
 * @csspart error - The message.
 */
import { css, isDisabled, syncLabel, syncWidth } from '../base.js';
import { FormControl } from '../form-control.js';
import { enterMode, closeMode } from '../../shared/enter-pick.js';
import { Typeahead } from '../../shared/typeahead.js';
import { setContent } from '../../shared/content.js';
import { ForgoListbox } from '../select/listbox.js';
import { readOptions, observeOptions } from '../../shared/options.js';
import { splitList } from '../../shared/options.js';
import { popupWidth } from '../../shared/floating-controller.js';
import { popupApi, openAttribute, openOnConnect } from '../../shared/popup.js';
import { focusIsWithin } from '../../shared/trigger.js';
import { liveRegion } from '../../shared/announce.js';
import { Pills, pillStyles } from '../select/pills.js';
import { _comboChevron, _comboFormSync, _comboParseState,
  comboTriggerStyles, _comboSyncTrigger } from '../select/combo-helpers.js';
import { cutTextTooltips } from '../../shared/cut-text.js';

/* this component's theming surface → the shared combo trigger styles */
const vars = css`
  :host {
    --_combo-h: var(--forgo-multiselect-h);
    --_combo-border: var(--forgo-multiselect-border);
    --_combo-radius: var(--forgo-multiselect-radius);
    --_combo-bg: var(--forgo-multiselect-bg);
    --_combo-border-focus: var(--forgo-multiselect-border-focus);
    --_combo-focus-ring: var(--forgo-multiselect-focus-ring);
    --_combo-text: var(--forgo-multiselect-font-size);
    --_combo-fg: var(--forgo-multiselect-fg);
    --_combo-placeholder: var(--forgo-multiselect-placeholder);
    --_combo-pill-bg: var(--forgo-multiselect-pill-bg);
    --_combo-pill-fg: var(--forgo-multiselect-pill-fg);
  }
`;

export class ForgoMultiselect extends FormControl {
  static observedAttributes = ['disabled', 'required', 'aria-label', 'width', 'placeholder', 'open', 'one-line'];

  constructor() {
    super();
    cutTextTooltips(this);
    this.createShadow([comboTriggerStyles, pillStyles]);
    this.shadowRoot.adoptedStyleSheets = [...this.shadowRoot.adoptedStyleSheets, vars];
  }

  connectedCallback() {
    /* <option> children stay live (options set from code are left alone) */
    this._stopOptions ||= observeOptions(this, () => { const o = readOptions(this); if (o.length) this.setOptions(o); });
    syncWidth(this);
    openOnConnect(this);
    if (this._built) { this._pills.start(); this._syncState(); return; }
    this._built = true;
    this._selected = [];
    const opts = readOptions(this);
    const ph = this.getAttribute('placeholder') || 'Select…';
    const root = this.shadowRoot;

    const wrap = document.createElement('div');
    wrap.className = 'forgo-combo';

    this._trigger = document.createElement('div');
    this._trigger.className = 'forgo-combo-trigger';
    this._trigger.tabIndex = 0;
    this._trigger.setAttribute('role', 'combobox');
    this._trigger.setAttribute('aria-expanded', 'false');
    this._trigger.setAttribute('aria-haspopup', 'listbox');

    this._pillArea = document.createElement('div');
    this._pillArea.className = 'forgo-combo-pills';
    this._phEl = document.createElement('span');
    this._phEl.className = 'forgo-combo-placeholder';
    this._phEl.textContent = ph;
    this._pillArea.appendChild(this._phEl);
    this._trigger.appendChild(this._pillArea);
    this._trigger.appendChild(_comboChevron());
    this._pills = new Pills({ host: this, area: this._pillArea, before: this._phEl, home: () => this._trigger.focus(), remove: v => this._remove(v, true), live: liveRegion(wrap) });
    this._pills.renderPill = this._renderPillFn || null;
    this._pills.start();
    wrap.appendChild(this._trigger);
    root.appendChild(wrap);
    this._ph = ph;

    this._listbox = new ForgoListbox(this, v => this._add(v, true), {
      combobox: this._trigger, box: wrap,
      gap: 'var(--forgo-multiselect-popup-gap, var(--forgo-popup-gap, 0px))',
      width: () => popupWidth(this, 'var(--forgo-multiselect-popup-width, var(--forgo-popup-width, var(--_anchor-w)))'),
      onClose: () => this._close(false),
      onEscape: () => this._close(true),
      isSelected: v => this._selected.includes(v),
      enterMode: () => enterMode(this, 'only'),
      closes: o => this._closesWith([...this._selected, o.value]),
      onBackspace: () => this._removeLast(),
    });
    this._listbox.renderOption = this._renderOptionFn || null;
    if (opts.length) this._listbox.setOptions(opts);

    /* initial selection: value="a,b" and/or <option selected> — also the reset target */
    const attr = splitList(this.getAttribute('value'));
    this._default = [...new Set([...attr, ...opts.filter(o => o.selected).map(o => o.value)])];
    this._setValues(this._default);
    this._replayEarly();

    this._trigger.onclick = e => {
      this.toggle();
    };
    this._trigger.onkeydown = e => {
      if (this._pills.enter(e)) return;
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        this.show();
      } else if (e.key === 'Escape') {
        if (this.open) e.preventDefault();      // ours: an outer popup stays open
        this._close();
      } else if (e.key === 'Backspace') {
        this._removeLast();
      } else if (Typeahead.isChar(e)) {
        e.preventDefault();
        this.show();
        if (this.open) this._listbox.typeInto(e.key);
      }
    };
  }

  /* the panel lives in our shadow root: just close it (moving the element keeps it working) */
  disconnectedCallback() { this._stopOptions?.(); this._stopOptions = null; this._pills?.stop(); if (this._listbox) this._listbox.close(); }

  attributeChangedCallback(name) {
    if (name === 'width') { syncWidth(this); return; }
    if (!this._built || openAttribute(this, name)) return;
    if (name === 'placeholder') { this._ph = this._phEl.textContent = this.getAttribute('placeholder') || 'Select…'; return; }
    if (name === 'one-line') { this._pills.fit(); return; }
    this._syncState();
  }

  /* ── form-associated lifecycle ── */
  formDisabledCallback() { this._syncState(); }
  formResetCallback() { this.clearError(); this._setValues(this._default || []); }
  formStateRestoreCallback(state) { this._setValues(_comboParseState(state)); }

  get value() { return this._selected ? this._selected.join(',') : ''; }
  set value(v) { if (this._early('value', v)) return; this._setValues(Array.isArray(v) ? v : splitList(v)); }
  get selectedValues() { return [...(this._selected || [])]; }

  focus(opts) { if (this._trigger) this._trigger.focus(opts); }
  setOptions(opts) { this._listbox.setOptions(opts); this._renderPills(); }
  setHeader(t) { this._listbox.setHeader(t); }
  setFooter(t) { this._listbox.setFooter(t); }
  enableAsync(ms) { this._listbox.enableAsync(ms); }
  clear() { this._setValues([]); }

  show() {
    if (!this._built || this.open || isDisabled(this)) return;
    this._trigger.setAttribute('aria-expanded', 'true');
    this._listbox.open(new Set(this._selected));
  }

  hide() { if (this.open) this._close(focusIsWithin(this._listbox.dropdown)); }

  _close(returnFocus) {
    const wasOpen = this._listbox.isOpen;
    this._listbox.close();
    this._trigger.setAttribute('aria-expanded', 'false');
    if (returnFocus !== false && wasOpen) this._trigger.focus();
  }

  /* Programmatic: replace the selection (no change event). */
  _setValues(values) {
    if (!this._built) return;
    this._selected = [...new Set(values)];
    this._renderPills();
    this._syncState();
  }

  _add(val, user) {
    if (this._selected.includes(val)) return;
    this._selected.push(val);
    this._renderPills();
    this._syncState();
    if (this._listbox.isOpen) {
      if (user && this._closesWith(this._selected)) this._close(true);
      else { this._listbox.reset(new Set(this._selected)); this._listbox.searchInput.focus(); }
    }
    if (user) this.dispatchEvent(new Event('change', { bubbles: true }));
  }

  /* would the list close with these chosen? */
  _closesWith(values) {
    const mode = closeMode(this, 'done');
    return mode === 'pick' || (mode === 'done' && this._listbox.nothingLeft(new Set(values)));
  }

  _removeLast() { const last = this._selected.at(-1); if (last !== undefined) this._remove(last, true); }

  _remove(val, user) {
    if (isDisabled(this)) return;
    /* the pill being removed may hold focus (its × button) — don't strand it */
    const hadFocus = this._pillArea.contains(this.shadowRoot.activeElement);
    this._selected = this._selected.filter(v => v !== val);
    this._renderPills();
    if (hadFocus) this._trigger.focus();
    this._syncState();
    if (this._listbox.isOpen)
      this._listbox.filter(this._listbox.searchInput ? this._listbox.searchInput.value : '', new Set(this._selected));
    if (user) this.dispatchEvent(new Event('change', { bubbles: true }));
  }

  get renderOption() { return this._renderOptionFn || null; }
  set renderOption(fn) { this._renderOptionFn = typeof fn === 'function' ? fn : null; if (this._listbox) this._listbox.renderOption = this._renderOptionFn; }
  get renderValue() { return this._renderValueFn || null; }
  set renderValue(fn) { this._renderValueFn = typeof fn === 'function' ? fn : null; if (this._pillArea) this._renderPills(); }

  get renderPill() { return this._renderPillFn || null; }
  set renderPill(fn) { this._renderPillFn = typeof fn === 'function' ? fn : null; if (this._pills) { this._pills.renderPill = this._renderPillFn; this._renderPills(); } }

  _renderPills() {
    this._pillArea.querySelectorAll('.forgo-combo-summary').forEach(p => p.remove());
    /* a custom summary replaces the pills */
    const chosen = this._selected.map(v => this._listbox.flat.find(o => o.value === v) || { value: v, label: v });
    const summary = document.createElement('span');
    summary.className = 'forgo-combo-summary';
    if (this._renderValueFn && setContent(summary, this._renderValueFn(chosen, { placeholder: this._ph, remove: v => this._remove(v, true) }))) {
      this._pills.render([]);
      this._pillArea.insertBefore(summary, this._phEl);
      this._phEl.style.display = 'none';
      return;
    }
    this._phEl.style.display = this._selected.length ? 'none' : '';
    this._pills.render(chosen);
  }

  /* Disabled, name, form value and validity — everything derived from state. */
  _syncState() {
    const disabled = isDisabled(this);
    _comboSyncTrigger(this, this._trigger, disabled, () => { if (this._listbox.isOpen) this._close(false); });
    this._syncRequired(this._trigger);
    syncLabel(this, this._internals, this._trigger);
    this._listbox.setLabel(this._trigger.getAttribute('aria-label') || this._ph);
    _comboFormSync(this, this._internals, this._selected, this._trigger);
  }
}

popupApi(ForgoMultiselect, el => el._listbox?.isOpen);
customElements.define('forgo-multiselect', ForgoMultiselect);
