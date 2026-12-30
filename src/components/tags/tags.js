/**
 * A free-form tag field with optional suggestions.
 *
 *   <forgo-tags name="tags" placeholder="Add tag">
 *     <option value="bug">bug</option>
 *     <option value="feature">feature</option>
 *   </forgo-tags>
 *
 * The text field is the control: Enter adds, Backspace on an empty field removes
 * the last tag, arrows move through suggestions. Each tag submits as its own
 * FormData entry. Suggestion <option>s stay live.
 * The arrow key goes from the field into the pills, and Delete takes away the one it's on.
 * A tag that's also a suggestion takes that option's `intent` or `color`.
 *
 * @tag forgo-tags
 * @attr {string} value - Initial tags, comma-separated.
 * @attr {string} placeholder - Placeholder text.
 * @attr {'sm'|'md'|'lg'} [size=md] - Size on the shared control scale.
 * @attr {string} width - Fixed width ("200" = px, or any CSS length); fields fill their container by default.
 * @attr {string} popup-width - The list's width: "match" the field (default), "content" (as wide as its options, at least the field), or a length ("320", "20rem").
 * @attr {'only'|'best'|'none'} [enter-picks=none] - What Enter picks while typing: the last match left (an exact one counts), the strongest match, or nothing until an arrow key. With only or best, the typed text gets a row of its own, and Backspace right after a pick gives it back.
 * @attr {'done'|'pick'|'never'} [close-on=done] - When the list closes by itself: once nothing is left to choose, after every pick, or never (Escape, Tab or a click outside).
 * @attr {boolean} one-line - Never grows taller: pills that don't fit wait behind a "+3", which shows them.
 * @attr {string} name - Form field name.
 * @attr {boolean} required - Needs a tag to submit.
 * @attr {boolean} disabled - Disabled (also via <fieldset disabled>).
 * @prop {string} value - Tags, comma-joined (set a string or an array).
 * @prop {string[]} selectedValues - The tags.
 * @method setOptions(options) - Replace the suggestions (also clear()).
 * @prop {Function|null} renderOption - (option, ctx) → Node | string | null: custom option content; ctx { index, active, selected, disabled, query, match, group }. Rows may be any height; they render in the shadow root, so style them inline or give them part names (host::part(name)).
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
 * @event change - Added or removed by the user.
 * @event search - Async mode: filter for detail.query.
 * @event error-change - What `error` says changed (bubbles; detail { message }).
 * @csspart error - The message.
 */
import { enterMode, closeMode } from '../../shared/enter-pick.js';
import { css, isDisabled, syncLabel, syncWidth } from '../base.js';
import { FormControl } from '../form-control.js';
import { ForgoListbox } from '../select/listbox.js';
import { readOptions, observeOptions } from '../../shared/options.js';
import { splitList } from '../../shared/options.js';
import { popupWidth } from '../../shared/floating-controller.js';
import { popupApi, openAttribute, openOnConnect } from '../../shared/popup.js';
import { liveRegion } from '../../shared/announce.js';
import { Pills, pillStyles } from '../select/pills.js';
import { _comboFormSync, _comboParseState,
  comboTriggerStyles } from '../select/combo-helpers.js';
import { cutTextTooltips } from '../../shared/cut-text.js';

/* this component's theming surface → the shared combo trigger styles */
const vars = css`
  :host {
    --_combo-h: var(--forgo-tags-h);
    --_combo-border: var(--forgo-tags-border);
    --_combo-radius: var(--forgo-tags-radius);
    --_combo-bg: var(--forgo-tags-bg);
    --_combo-border-focus: var(--forgo-tags-border-focus);
    --_combo-focus-ring: var(--forgo-tags-focus-ring);
    --_combo-text: var(--forgo-tags-font-size);
    --_combo-fg: var(--forgo-tags-fg);
    --_combo-placeholder: var(--forgo-tags-placeholder);
    --_combo-pill-bg: var(--forgo-tags-pill-bg);
    --_combo-pill-fg: var(--forgo-tags-pill-fg);
  }
`;

export class ForgoTags extends FormControl {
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
    this._values = [];
    const opts = readOptions(this);
    const ph = this.getAttribute('placeholder') || 'Add…';
    const root = this.shadowRoot;

    const wrap = document.createElement('div');
    wrap.className = 'forgo-combo';
    wrap.onclick = () => { this._input.focus(); };

    this._inner = document.createElement('div');
    this._inner.className = 'forgo-combo-trigger';
    this._inner.style.flexWrap = 'wrap';
    this._inner.style.cursor = 'text';

    this._pillArea = document.createElement('div');
    this._pillArea.className = 'forgo-combo-pills';
    this._inner.appendChild(this._pillArea);

    this._input = document.createElement('input');
    this._input.type = 'text';
    this._input.className = 'forgo-combo-tag-input';
    this._input.placeholder = ph;
    this._input.setAttribute('autocomplete', 'off');
    this._pillArea.appendChild(this._input);
    this._pills = new Pills({ host: this, area: this._pillArea, before: this._input, home: () => this._input.focus(), remove: v => this._remove(v, true), live: liveRegion(wrap) });
    this._pills.renderPill = this._renderPillFn || null;
    this._pills.start();

    wrap.appendChild(this._inner);
    root.appendChild(wrap);
    this._ph = ph;

    /* Suggestions only: the text field is the search, so no search box in the panel. */
    this._listbox = new ForgoListbox(this, (v, l, how) => {
      this._add(v, true);
      if (how?.auto) this._undo = { value: v, text: how.text };
    }, {
      searchable: false, box: wrap,
      gap: 'var(--forgo-tags-popup-gap, var(--forgo-popup-gap, 0px))',
      width: () => popupWidth(this, 'var(--forgo-tags-popup-width, var(--forgo-popup-width, var(--_anchor-w)))'),
      combobox: opts.length ? this._input : null,
      onClose: () => this.hide(),
      onEscape: () => this.hide(),
      isSelected: v => this._values.includes(v),
      enterMode: () => enterMode(this, 'none'),
      closes: o => this._closesWith([...this._values, o.value]),
      adds: text => !!text && !this._values.includes(text),
    });
    this._listbox.renderOption = this._renderOptionFn || null;
    if (opts.length) {
      this._listbox.setOptions(opts);
      this._input.setAttribute('role', 'combobox');
      this._input.setAttribute('aria-autocomplete', 'list');
      this._input.setAttribute('aria-expanded', 'false');
      this._input.setAttribute('aria-haspopup', 'listbox');
    }

    this._default = splitList(this.getAttribute('value'));
    this._setValues(this._default);
    this._replayEarly();

    this._input.oninput = () => {
      this._undo = null;
      const exclude = new Set(this._values);
      if (this._input.value && this._listbox.flat.length) {
        if (!this._listbox.isOpen) this.show();
        else this._listbox.filter(this._input.value, exclude);
      } else if (this._listbox.isOpen) {
        this._listbox.filter(this._input.value, exclude);
      }
    };
    this._input.onkeydown = e => {
      if (e.isComposing) return;
      if (!this._input.selectionStart && !this._input.selectionEnd && this._pills.enter(e)) { this.hide(); return; }
      /* Enter took a match for what was typed: Backspace takes it back */
      const undo = this._undo;
      if (undo && !['Shift', 'Control', 'Alt', 'Meta'].includes(e.key)) {
        this._undo = null;
        if (e.key === 'Backspace' && !this._input.value) {
          e.preventDefault();
          this._remove(undo.value, true);
          this._input.value = undo.text;
          this._listbox.keep = undo.text.trim();
          if (this.open) this._listbox.filter(undo.text, new Set(this._values)); else this.show();
          return;
        }
      }
      if (this._listbox.isOpen && this._listbox.idx >= 0 && e.key === 'Enter') {
        this._listbox.handleKey(e);
        return;
      }
      if (e.key === 'Enter') {
        e.preventDefault();
        const v = this._input.value.trim();
        if (v) this._add(v, true);
      } else if (e.key === 'Tab') {
        /* focus is leaving: close suggestions, let the browser move focus */
        if (this._listbox.isOpen) this.hide();
      } else if (e.key === 'Escape' && this._listbox.isOpen) {
        e.preventDefault();
        this.hide();
      } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        if (!this._listbox.isOpen && this._listbox.flat.length) this.show();
        if (this._listbox.isOpen) this._listbox.handleKey(e);
      } else if (e.key === 'Backspace' && !this._input.value) {
        const last = this._values[this._values.length - 1];
        if (last !== undefined) this._remove(last, true);
      }
    };
  }

  /* the panel lives in our shadow root: just close it (moving the element keeps it working) */
  disconnectedCallback() { this._stopOptions?.(); this._stopOptions = null; this._pills?.stop(); if (this._listbox) this._listbox.close(); }

  attributeChangedCallback(name) {
    if (name === 'width') { syncWidth(this); return; }
    if (!this._built || openAttribute(this, name)) return;
    if (name === 'placeholder') { this._ph = this.getAttribute('placeholder') || 'Add…'; this._input.placeholder = this._values.length ? '' : this._ph; return; }
    if (name === 'one-line') { this._pills.fit(); return; }
    this._syncState();
  }

  /* ── form-associated lifecycle ── */
  formDisabledCallback() { this._syncState(); }
  formResetCallback() { this.clearError(); this._setValues(this._default || []); this._input.value = ''; }
  formStateRestoreCallback(state) { this._setValues(_comboParseState(state)); }

  get value() { return this._values ? this._values.join(',') : ''; }
  set value(v) { if (this._early('value', v)) return; this._setValues(Array.isArray(v) ? v : splitList(v)); }
  get selectedValues() { return [...(this._values || [])]; }
  focus(opts) { if (this._input) this._input.focus(opts); }
  setOptions(opts) { this._listbox.setOptions(opts); this._renderPills(); }
  clear() { this._setValues([]); this._input.value = ''; }

  show() {
    if (!this._built || this.open || isDisabled(this) || !this._listbox.flat.length) return;
    const keep = this._listbox.keep;
    this._listbox.open(new Set(this._values));
    this._listbox.keep = keep;
    this._listbox.filter(this._input.value, new Set(this._values));
    if (this._input.hasAttribute('role')) this._input.setAttribute('aria-expanded', 'true');
  }

  hide() {
    if (!this.open) return;
    this._listbox.close();
    if (this._input.hasAttribute('role')) this._input.setAttribute('aria-expanded', 'false');
  }

  _setValues(values) {
    if (!this._built) return;
    this._values = [...new Set(values)];
    this._renderPills();
    this._syncState();
  }

  _add(val, user) {
    if (this._values.includes(val)) { this._input.value = ''; if (this.open) this._listbox.reset(new Set(this._values)); return; }
    this._values.push(val);
    this._renderPills();
    this._syncState();
    this._input.value = '';
    if (this.open) { if (this._closesWith(this._values)) this.hide(); else this._listbox.reset(new Set(this._values)); }
    if (user) this.dispatchEvent(new Event('change', { bubbles: true }));
  }

  /* would the list close with these added? */
  _closesWith(values) {
    const mode = closeMode(this, 'done');
    return mode === 'pick' || (mode === 'done' && this._listbox.nothingLeft(new Set(values)));
  }

  _remove(val, user) {
    if (isDisabled(this)) return;
    this._values = this._values.filter(v => v !== val);
    this._renderPills();
    this._syncState();
    if (this.open) this._listbox.filter(this._input.value, new Set(this._values));
    this._input.focus();
    if (user) this.dispatchEvent(new Event('change', { bubbles: true }));
  }

  get renderOption() { return this._renderOptionFn || null; }
  set renderOption(fn) { this._renderOptionFn = typeof fn === 'function' ? fn : null; if (this._listbox) this._listbox.renderOption = this._renderOptionFn; }

  get renderPill() { return this._renderPillFn || null; }
  set renderPill(fn) { this._renderPillFn = typeof fn === 'function' ? fn : null; if (this._pills) { this._pills.renderPill = this._renderPillFn; this._renderPills(); } }

  _renderPills() {
    this._pills.render(this._values.map(v => ({ ...this._listbox.flat.find(o => o.value === v), value: v, label: v })));
    this._input.placeholder = this._values.length ? '' : this._ph;
  }

  _syncState() {
    const disabled = isDisabled(this);
    this._input.disabled = disabled;
    if (disabled && this._listbox.isOpen) this.hide();
    this._syncRequired(this._input);
    syncLabel(this, this._internals, this._input);
    this._listbox.setLabel(this._input.getAttribute('aria-label') || this._ph);
    _comboFormSync(this, this._internals, this._values, this._input);
  }
}

popupApi(ForgoTags, el => el._listbox?.isOpen);
customElements.define('forgo-tags', ForgoTags);
