/**
 * A single select with an optional search box (replaces <select>).
 *
 *   <forgo-select name="role" placeholder="Choose role" value="admin">
 *     <option value="admin">Admin</option>
 *     <option value="user">User</option>
 *   </forgo-select>
 *
 * The list lives in this shadow root and renders in the top layer. Without a
 * search box (search="false") typing jumps to an option, like a native select.
 * <option> children stay live.
 *
 * @tag forgo-select
 * @wraps select
 * @attr {string} value - The selected value.
 * @attr {string} placeholder - Placeholder text.
 * @attr {boolean} [search=true] - Show a search box ("false" hides it).
 * @attr {'sm'|'md'|'lg'} [size=md] - Size on the shared control scale (not the native size).
 * @attr {string} width - Fixed width ("200" = px, or any CSS length); fields fill their container by default.
 * @attr {string} popup-width - The list's width: "match" the field (default), "content" (as wide as its options, at least the field), or a length ("320", "20rem").
 * @attr {'only'|'best'|'none'} [enter-picks=only] - What Enter picks while typing: the last match left (an exact one counts), the strongest match, or nothing until an arrow key.
 * @attr {'pick'|'never'} [close-on=pick] - When the list closes by itself: after a pick, or never (Escape, Tab or a click outside).
 * @attr {string} name - Native: Form field name.
 * @attr {boolean} required - Native: Needs a selection to submit.
 * @attr {boolean} disabled - Native: Disabled (also via <fieldset disabled>).
 * @prop {string} value - The selected value.
 * @method setOptions(options) - Replace the options (also setHeader, setFooter, enableAsync).
 * @prop {Function|null} renderOption - (option, ctx) → Node | string | null: custom option content; ctx { index, active, selected, disabled, query, match, group }. Rows may be any height; they render in the shadow root, so style them inline or give them part names (host::part(name)).
 * @prop {Function|null} renderValue - (option | null, ctx) → Node | string | null: what the trigger shows for the selection (null = nothing selected); ctx { placeholder, value }.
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
 * @event open - Opened (doesn't bubble).
 * @event close - Closed (doesn't bubble).
 * @event change - Selected by the user.
 * @event search - Async mode: filter for detail.query.
 * @event error-change - What `error` says changed (bubbles; detail { message }).
 * @csspart error - The message.
 */
import { css, isDisabled, syncLabel, syncWidth } from '../base.js';
import { FormControl } from '../form-control.js';
import { ForgoListbox } from './listbox.js';
import { _comboChevron, comboTriggerStyles, _comboSyncTrigger } from './combo-helpers.js';
import { readOptions, observeOptions } from '../../shared/options.js';
import { enterMode, closeMode } from '../../shared/enter-pick.js';
import { setContent } from '../../shared/content.js';
import { Typeahead } from '../../shared/typeahead.js';
import { popupWidth } from '../../shared/floating-controller.js';
import { popupApi, openAttribute, openOnConnect } from '../../shared/popup.js';
import { focusIsWithin } from '../../shared/trigger.js';
import { cutTextTooltips } from '../../shared/cut-text.js';

/* this component's theming surface → the shared combo trigger styles */
const vars = css`
  :host {
    --_combo-h: var(--forgo-select-h);
    --_combo-border: var(--forgo-select-border);
    --_combo-radius: var(--forgo-select-radius);
    --_combo-bg: var(--forgo-select-bg);
    --_combo-border-focus: var(--forgo-select-border-focus);
    --_combo-focus-ring: var(--forgo-select-focus-ring);
    --_combo-text: var(--forgo-select-font-size);
    --_combo-fg: var(--forgo-select-fg);
    --_combo-placeholder: var(--forgo-select-placeholder);
    --_combo-pill-bg: var(--forgo-select-pill-bg);
    --_combo-pill-fg: var(--forgo-select-pill-fg);
  }
`;

export class ForgoSelect extends FormControl {
  static observedAttributes = ['disabled', 'required', 'aria-label', 'value', 'width', 'placeholder', 'search', 'open'];

  constructor() {
    super();
    cutTextTooltips(this);
    this.createShadow(comboTriggerStyles);
    this.shadowRoot.adoptedStyleSheets = [...this.shadowRoot.adoptedStyleSheets, vars];
  }

  connectedCallback() {
    /* <option> children stay live (options set from code are left alone) */
    this._stopOptions ||= observeOptions(this, () => { const o = readOptions(this); if (o.length) this.setOptions(o); });
    syncWidth(this);
    openOnConnect(this);
    if (this._built) { this._syncState(); return; }
    this._built = true;
    this._value = this._value ?? (this.getAttribute('value') || '');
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

    this._valueEl = document.createElement('span');
    this._trigger.appendChild(this._valueEl);
    this._trigger.appendChild(_comboChevron());
    wrap.appendChild(this._trigger);
    root.appendChild(wrap);
    this._ph = ph;

    this._listbox = new ForgoListbox(this, (v, l) => this._pick(v, l), {
      combobox: this._trigger, box: wrap,
      gap: 'var(--forgo-select-popup-gap, var(--forgo-popup-gap, 0px))',
      width: () => popupWidth(this, 'var(--forgo-select-popup-width, var(--forgo-popup-width, var(--_anchor-w)))'),
      searchable: this.getAttribute('search') !== 'false',
      onClose: () => this._close(false),
      onEscape: () => this._close(true),
      isSelected: v => !!v && v === this._value,
      enterMode: () => enterMode(this, 'only'),
      closes: () => closeMode(this, 'pick') === 'pick',
    });
    this._listbox.renderOption = this._renderOptionFn || null;
    if (opts.length) this._listbox.setOptions(opts);

    this._renderValue();
    this._syncState();

    this._trigger.onclick = () => { this.toggle(); };
    this._trigger.onkeydown = e => {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        if (!this._listbox.isOpen) {
          this.show();
        } else if (!this._listbox.searchInput) {
          /* Space picks, as in a native select (unless it's part of the word being typed) */
          if (!this._listbox.handleKey(e) && e.key === ' ') this._listbox.pickActive();
        }
      } else if (this._listbox.searchInput && Typeahead.isChar(e)) {
        e.preventDefault();
        this.show();
        if (this.open) this._listbox.typeInto(e.key);
      } else if (!this._listbox.searchInput && (e.key === 'Home' || e.key === 'End' || Typeahead.isChar(e))) {
        /* select-only: Home/End and typing move through the options (opening the list) */
        if (!this._listbox.isOpen) this.show();
        this._listbox.handleKey(e);
      } else if (e.key === 'Escape') {
        if (this.open) e.preventDefault();      // ours: an outer popup stays open
        this._close();
      } else if (e.key === 'Tab' && this._listbox.isOpen) {
        this._close();
      }
    };
  }

  /* the panel lives in our shadow root: just close it (moving the element keeps it working) */
  disconnectedCallback() { this._stopOptions?.(); this._stopOptions = null; if (this._listbox) this._listbox.close(); }

  attributeChangedCallback(name, _old, val) {
    if (name === 'width') { syncWidth(this); return; }
    if (!this._built || openAttribute(this, name)) return;
    if (name === 'value') { this.value = val || ''; return; }
    if (name === 'placeholder') { this._ph = val || 'Select…'; this._renderValue(); return; }
    if (name === 'search') { this._listbox.setSearchable(val !== 'false'); return; }
    this._syncState();
  }

  /* ── form-associated lifecycle ── */
  formDisabledCallback() { this._syncState(); }
  formResetCallback() { this.clearError(); this.value = this.getAttribute('value') || ''; }
  formStateRestoreCallback(state) { if (typeof state === 'string') this.value = state; }

  /* Disabled, name, form value and validity — everything derived from state. */
  _syncState() {
    const disabled = isDisabled(this);
    _comboSyncTrigger(this, this._trigger, disabled, () => { if (this._listbox.isOpen) this._close(false); });
    this._syncRequired(this._trigger);
    syncLabel(this, this._internals, this._trigger);
    this._listbox.setLabel(this._trigger.getAttribute('aria-label') || this._ph);
    this._internals.setFormValue(this._value);
    if (this.required && !this._value)
      this._internals.setValidity({ valueMissing: true }, 'Please select an option.', this._trigger);
    else
      this._internals.setValidity({});
  }

  get value() { return this._value; }
  set value(v) {
    this._value = v;
    if (!this._built) return;
    this._renderValue();
    this._syncState();
  }


  get renderOption() { return this._renderOptionFn || null; }
  set renderOption(fn) { this._renderOptionFn = typeof fn === 'function' ? fn : null; if (this._listbox) this._listbox.renderOption = this._renderOptionFn; }
  get renderValue() { return this._renderValueFn || null; }
  set renderValue(fn) { this._renderValueFn = typeof fn === 'function' ? fn : null; if (this._built) this._renderValue(); }

  focus(opts) { if (this._trigger) this._trigger.focus(opts); }
  setOptions(opts) { this._listbox.setOptions(opts); this._renderValue(); }
  setHeader(t) { this._listbox.setHeader(t); }
  setFooter(t) { this._listbox.setFooter(t); }
  enableAsync(ms) { this._listbox.enableAsync(ms); }

  _pick(val) {
    const changed = val !== this._value;
    this.value = val;
    if (closeMode(this, 'pick') === 'pick') this._close(true);
    else this._listbox.reset();
    if (changed) this.dispatchEvent(new Event('change', { bubbles: true }));
  }

  show() {
    if (!this._built || this.open || isDisabled(this)) return;
    this._trigger.setAttribute('aria-expanded', 'true');
    this._listbox.open();
  }

  hide() { if (this.open) this._close(focusIsWithin(this._listbox.dropdown)); }

  _close(returnFocus) {
    const wasOpen = this._listbox.isOpen;
    this._listbox.close();
    this._trigger.setAttribute('aria-expanded', 'false');
    if (returnFocus !== false && wasOpen) this._trigger.focus();
  }

  _renderValue() {
    const opt = this._listbox.flat.find(o => o.value === this._value);
    const label = opt ? opt.label : this._value;
    const custom = this._renderValueFn?.(opt || (this._value ? { value: this._value, label: this._value } : null), { placeholder: this._ph, value: this._value });
    if (setContent(this._valueEl, custom)) {
      this._valueEl.className = label ? 'forgo-combo-value' : 'forgo-combo-value forgo-combo-placeholder';
    } else if (label) {
      this._valueEl.className = 'forgo-combo-value';
      this._valueEl.textContent = label;
    } else {
      this._valueEl.className = 'forgo-combo-value forgo-combo-placeholder';
      this._valueEl.textContent = this._ph;
    }
  }
}

popupApi(ForgoSelect, el => el._listbox?.isOpen);
customElements.define('forgo-select', ForgoSelect);
