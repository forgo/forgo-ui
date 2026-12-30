/**
 * An editable text field with a suggestion list (WAI-ARIA editable combobox
 * with list autocomplete).
 *
 *   <forgo-combobox name="city" aria-label="City" placeholder="Pick or type a city">
 *     <option value="nyc">New York</option>
 *     <option value="sf">San Francisco</option>
 *   </forgo-combobox>
 *   cities.source = (query, { signal, limit }) =>
 *     fetch(`/api/cities?q=${encodeURIComponent(query)}&limit=${limit}`, { signal }).then(r => r.json());
 *
 * Focusing or clicking the field shows suggestions straight away (capped by
 * `limit`, ranked by `sort`); typing narrows them. Suggestions come from
 * <option> children or setOptions() — filtered here, case- and
 * accent-insensitively — or from a `source` function the app provides (sync or
 * async; debounced, and a newer query aborts the older request via `signal`).
 * Loading, empty, error and "showing 50 of 1234" states are shown and
 * announced. Long lists are virtualized (shared/virtual-list).
 *
 * Keyboard: typing filters and opens; ↓/↑ move the highlight (focus stays in the
 * field — aria-activedescendant); Enter picks; Escape closes, or clears when
 * closed; Alt+↓ opens without moving. The list lives in this shadow root and
 * renders in the top layer. Form value: the picked option's value, else the text
 * (unless strict, which reports customError until an option is chosen).
 *
 * @tag forgo-combobox
 * @wraps input
 * @attr {string} value - Native: An option value, or free text.
 * @attr {string} placeholder - Native: Placeholder text.
 * @attr {boolean} strict - The value must be one of the options.
 * @attr {'focus'|'input'} [open-on=focus] - Show suggestions on focus / click, or only once the user types.
 * @attr {number} [limit=50] - Most suggestions shown at once (the rest: "type to narrow"); 0 = no limit.
 * @attr {'relevance'|'label'|'none'} [sort=relevance] - Local ranking: starts-with first / alphabetical / as given.
 * @attr {boolean} async - Filtering is the app's job via the search event + setOptions() (or use the source property).
 * @attr {number} [debounce=200] - Delay (ms) before asking a source / firing search.
 * @attr {'sm'|'md'|'lg'} [size=md] - Size on the shared control scale (not the native size).
 * @attr {string} width - Fixed width ("200" = px, or any CSS length); fields fill their container by default (not the native width).
 * @attr {string} popup-width - The list's width: "match" the field (default), "content" (as wide as its options, at least the field), or a length ("320", "20rem").
 * @attr {'only'|'best'|'none'} [enter-picks=none; strict: only] - What Enter picks while typing: the last match left (an exact one counts), the strongest match, or nothing until an arrow key. With only or best, the typed text gets a row of its own, and Backspace right after a pick gives it back.
 * @attr {'pick'|'never'} [close-on=pick] - When the list closes by itself: after a pick, or never (Escape, Tab or leaving the field).
 * @attr {string} name - Native: Form field name.
 * @attr {boolean} required - Native: Must have a value to submit.
 * @attr {boolean} disabled - Native: Disabled (also via <fieldset disabled>).
 * @prop {string} value - The committed value.
 * @prop {string} text - What's in the field.
 * @prop {Function|null} source - (query, { signal, limit }) → options | Promise<options>; replaces local filtering.
 * @prop {Function|null} renderOption - (option, ctx) → Node | string | null: custom suggestion content; ctx { index, active, selected, disabled, query, match }. Rows may be any height; they render in the shadow root, so style them inline or give them part names (host::part(name)).
 * @prop {Function|null} displayValue - option → string: the field's text once it's picked (default: its label).
 * @method setOptions(options) - Replace the options (strings or { value, label, disabled }).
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
 * @event input - Typing.
 * @event change - Committed: an option picked, or the text changed on blur.
 * @event search - async mode: filter for detail.query.
 * @event error-change - What `error` says changed (bubbles; detail { message }).
 * @csspart error - The message.
 * @csspart control - The bordered box around the text input.
 * @csspart field - The text input.
 * @csspart list - The suggestion panel.
 * @csspart listbox - The option list inside it.
 * @csspart option - Each suggestion.
 * @csspart message - Loading / empty / "showing n of m" line.
 */
import { pressing } from '../../shared/commands.js';
import { enterMode, closeMode, enterPick, canAdd, markRow, typedRow, enterStyles } from '../../shared/enter-pick.js';
import { css, isDisabled, syncLabel, implicitSubmit, syncWidth } from '../base.js';
import { FormControl } from '../form-control.js';
import { FloatingController, popupWidth } from '../../shared/floating-controller.js';
import { DismissController } from '../../shared/dismiss-controller.js';
import { uid } from '../../shared/ids.js';
import { readOptions, observeOptions } from '../../shared/options.js';
import { nextIndex } from '../../shared/list-keys.js';
import { VirtualList } from '../../shared/virtual-list.js';
import { OptionQuery, normalizeOptions, matchRange } from '../../shared/option-query.js';
import { matchContent, matchStyles } from '../../shared/match.js';
import { setContent } from '../../shared/content.js';
import { popupShadow, rest } from '../../shared/look.js';
import { fieldLine, fieldPad, lineCorner, onLine, panelPad, space } from '../../shared/shape.js';
import { popupApi, openAttribute, openOnConnect, popupStyles } from '../../shared/popup.js';
import { cutTextTooltips } from '../../shared/cut-text.js';
import { edge, field, popup, row, rowStyles } from '../../shared/kinds.js';

const ROW_H = 28;         // px per suggestion (until measured)
const VIRTUAL_AT = 100;   // virtualize longer lists

const RADIUS = `var(--forgo-combobox-radius, ${field.radius})`;
const styles = css`
  :host { display: block; width: 100%; box-sizing: border-box; }
  .control {
    display: flex; box-sizing: border-box; height: var(--forgo-combobox-h, var(--_size-h, 32px)); cursor: text;
    border: 0 solid var(--forgo-combobox-border, ${field.border}); ${edge(field)}
    border-radius: ${lineCorner(RADIUS, 'var(--forgo-combobox-h, var(--_size-h, 32px))')};
    background: var(--forgo-combobox-bg, ${field.bg});
    box-shadow: ${field.shadow};
    color: var(--forgo-combobox-fg, var(--forgo-fg, light-dark(#18181b, #fafafa)));
    font-family: var(--forgo-font-sans, "Inter", system-ui, -apple-system, sans-serif);
    font-size: var(--forgo-combobox-font-size, var(--_size-text, 0.875rem));
    transition: border-color var(--forgo-transition, 150ms ease), box-shadow var(--forgo-transition, 150ms ease);
  }
  .control::before { ${fieldLine('0')} }
  .field {
    ${onLine} flex: 1; min-width: 0; height: 100%; box-sizing: border-box; text-overflow: ellipsis;
    padding: 0 ${fieldPad('var(--forgo-combobox-h, var(--_size-h, 32px))', RADIUS)}; border: 0; outline: none; background: none; color: inherit; font: inherit; font-weight: normal;
  }
  .field::placeholder { color: var(--forgo-combobox-placeholder, var(--forgo-fg-muted, light-dark(#66666f, #8a8a94))); }
  .control:has(.field:focus-visible) {
    border-color: var(--forgo-combobox-border-focus, ${field.borderFocus});
    box-shadow: var(--forgo-combobox-focus-ring, ${field.ring});
  }
  :host(:state(invalid)) .control { border-color: ${rest('danger')}; }
  :host(:state(invalid)) .control:not(:has(:focus-visible)) { box-shadow: ${field.shadowInvalid}; }
  .list {
    padding: ${panelPad(space(4), 'var(--forgo-combobox-list-radius, var(--forgo-radius-panel, 4px))')} 0;
    background: var(--forgo-combobox-list-bg, ${popup.bg}); backdrop-filter: ${popup.backdrop};
    border: 0 solid var(--forgo-combobox-list-border, ${popup.border}); ${edge(popup)}
    border-radius: var(--forgo-combobox-list-radius, var(--forgo-radius-panel, 4px));
    box-shadow: var(--forgo-combobox-list-shadow, ${popupShadow});
    color: var(--forgo-fg-2, light-dark(#52525b, #a1a1aa));
    display: none;
    z-index: var(--forgo-z-dropdown, 10000);
  }
  .list.open { display: flex; flex-direction: column; }
  .listbox { min-height: 0; max-height: var(--forgo-combobox-list-max-h, calc(var(--forgo-control-h-sm, 28px) * 8.5)); overflow-y: auto; overscroll-behavior: contain; }
  .message { padding: ${space(4)} var(--forgo-space-2, 8px); font-size: var(--_size-note, 0.8125rem); color: var(--forgo-fg-muted, light-dark(#66666f, #8a8a94)); }
  .message:empty { display: none; }
  .listbox:empty + .message { padding-block: ${space(6)}; }
  .option {
    display: flex; align-items: center; min-height: var(--forgo-control-h-sm, 28px); box-sizing: border-box;
    white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
    padding: 0 ${panelPad(space(8), 'var(--forgo-combobox-list-radius, var(--forgo-radius-panel, 4px))')};
    font-size: var(--_size-text, 0.875rem);
    cursor: pointer;
  }
  ${rowStyles('.option', { highlighted: '.option[aria-selected="true"]', selected: '.option[aria-current]', hover: false })}
  .option[aria-selected="true"] { background: var(--forgo-combobox-option-bg-highlighted, ${row.bgHighlighted}); }
  .option[aria-disabled="true"] { opacity: var(--forgo-disabled-opacity, 0.5); cursor: var(--forgo-disabled-cursor, not-allowed); }
`;


export class ForgoCombobox extends FormControl {
  static observedAttributes = ['disabled', 'required', 'aria-label', 'placeholder', 'value', 'strict', 'open-on', 'limit', 'sort', 'open', 'width'];

  constructor() {
    super();
    cutTextTooltips(this);
    const root = this.createShadow([matchStyles, popupStyles, enterStyles, styles]);
    const id = uid('cb');

    this._field = document.createElement('input');
    this._field.type = 'text';
    this._field.className = 'field';
    this._field.setAttribute('part', 'field');
    this._field.setAttribute('role', 'combobox');
    this._field.setAttribute('aria-autocomplete', 'list');
    this._field.setAttribute('aria-expanded', 'false');
    this._field.setAttribute('aria-controls', id + '-list');
    this._field.setAttribute('autocomplete', 'off');

    /* the popover panel: the listbox, then a message line (loading / empty /
       "showing n of m") — a listbox may only contain options */
    this._panel = document.createElement('div');
    this._panel.className = 'list joins-field';
    this._panel.setAttribute('part', 'list');
    this._list = document.createElement('div');
    this._list.className = 'listbox';
    this._list.tabIndex = -1;                           // a box that scrolls would be a Tab stop of its own
    this._list.id = id + '-list';
    this._list.setAttribute('role', 'listbox');
    this._list.setAttribute('part', 'listbox');
    this._msg = document.createElement('div');
    this._msg.className = 'message';
    this._msg.setAttribute('part', 'message');
    this._panel.append(this._list, this._msg);
    this._uidPrefix = id + '-opt-';

    this._status = document.createElement('span');
    this._status.className = 'sr';
    this._status.setAttribute('role', 'status');

    this._control = document.createElement('div');
    this._control.className = 'control';
    this._control.setAttribute('part', 'control');
    this._control.append(this._field);
    root.append(this._control, this._panel, this._status);

    this._options = [];     // { value, label, disabled }
    this._shown = [];       // the current suggestions, in display order
    this._active = -1;      // index into _shown
    this._picked = null;    // option matching the committed text, if any
    this._source = null;
    this._text = '';        // the text the current suggestions answer
    this._vlist = new VirtualList(this._list, { render: i => this._row(i), itemHeight: ROW_H, threshold: VIRTUAL_AT });
    this._query = new OptionQuery({ options: () => this._options, onResult: r => this._onResult(r) });

    this._floating = new FloatingController(this._control, this._panel, {
      host: this, box: this._control, topLayer: true, placement: 'bottom-start',
      width: () => popupWidth(this, 'var(--forgo-combobox-popup-width, var(--forgo-popup-width, var(--_anchor-w)))'),
      gap: 'var(--forgo-combobox-popup-gap, var(--forgo-popup-gap, 0px))',
      onHide: () => this.hide(),
    });
    this._dismiss = new DismissController({
      isInside: t => t === this || this.shadowRoot.contains(t),
      onDismiss: () => this.hide(),
      escape: false,
    });

    this._field.addEventListener('input', () => { this._undo = null; this._onInput(); });
    this._field.addEventListener('mousedown', () => { this._undo = null; });
    this._field.addEventListener('keydown', e => this._onKey(e));
    this._field.addEventListener('blur', () => { this._undo = null; if (!pressing(this)) this.hide(); this._commitText(); });
    /* open-on="focus": focusing or clicking the field shows suggestions */
    this._field.addEventListener('focus', () => this._suggest());
    this._field.addEventListener('click', () => this._suggest());
    this._panel.addEventListener('mousedown', e => e.preventDefault());   // keep focus in the field
    /* the option under the pointer is the one Enter takes, as in a select. Only a pointer that went somewhere
       counts: browsers also report a move when the list changes under one at rest */
    this._list.addEventListener('mousemove', e => {
      const was = this._pointer, el = e.target.closest('[role=option]');
      this._pointer = { x: e.clientX, y: e.clientY };
      if (!el || !was || (was.x === e.clientX && was.y === e.clientY)) return;
      const i = +el.dataset.index;
      if (i !== this._active && !this._shown[i]?.disabled) this._setActive(i);
    });
    this._list.addEventListener('click', e => {
      const el = e.target.closest('[role=option]');
      if (el) this._pick(this._shown[+el.dataset.index]);
    });
  }

  connectedCallback() {
    /* <option> children stay live; an open list re-filters against them */
    this._stopOptions ||= observeOptions(this, () => {
      this._options = normalizeOptions(readOptions(this));
      if (this._floating.isOpen) this._run(this._queryText(), { immediate: true });
    });
    if (!this._built) {
      this._built = true;
      this._options = normalizeOptions(readOptions(this));
      this._default = this.getAttribute('value') || '';
      this._field.placeholder = this.getAttribute('placeholder') || '';
      this._setValue(this._default);
      this._replayEarly();
    }
    this._syncState();
    openOnConnect(this);
  }

  disconnectedCallback() { this._stopOptions?.(); this._stopOptions = null; this.hide(); this._query.cancel(); }

  attributeChangedCallback(name, _old, val) {
    if (name === 'width') { syncWidth(this); return; }
    if (!this._built || openAttribute(this, name)) return;
    if (name === 'value') { this._setValue(val || ''); return; }
    if (name === 'placeholder') {
      if (val == null) this._field.removeAttribute('placeholder'); else this._field.placeholder = val;
    }
    this._syncState();
    if (this.open && (name === 'limit' || name === 'sort')) this._run(this._queryText(), { immediate: true, open: true });
  }

  /* ── form-associated lifecycle ── */
  formDisabledCallback() { this._syncState(); }
  formResetCallback() { this.clearError(); this._setValue(this._default || ''); }
  formStateRestoreCallback(state) { if (typeof state === 'string') this._setValue(state); }

  /* ── public API ── */
  setOptions(opts) {
    this._waiting = false;
    this._options = normalizeOptions(opts);
    this._picked = this._match(this._field.value);
    this._syncState();
    if (this.shadowRoot.activeElement === this._field) this._run(this._queryText(), { immediate: true, open: true });
  }
  get value() { return this._picked ? this._picked.value : this._field.value; }
  set value(v) { if (this._early('value', v)) return; this._setValue(v ?? ''); }
  get text() { return this._field.value; }
  get source() { return this._source; }
  set source(fn) {
    if (this._early('source', fn)) return;
    this._source = typeof fn === 'function' ? fn : null;
    if (this._floating.isOpen) this._run(this._queryText(), { immediate: true });
  }
  get renderOption() { return this._renderOption || null; }
  set renderOption(fn) {
    if (this._early('renderOption', fn)) return;
    this._renderOption = typeof fn === 'function' ? fn : null;
    if (this._floating.isOpen) this._vlist.refresh();
  }
  get displayValue() { return this._displayValue || null; }
  set displayValue(fn) {
    if (this._early('displayValue', fn)) return;
    this._displayValue = typeof fn === 'function' ? fn : null;
    if (this._picked && this._built) { this._field.value = this._display(this._picked); this._committed = this._field.value; }
  }
  focus(opts) { this._field.focus(opts); }
  show() {
    if (isDisabled(this) || this.open) return;
    if (!this._hasContent()) this._run(this._queryText(), { open: true, immediate: true });
    if (this.open || !this._hasContent()) return;
    this._floating.open();
    this._dismiss.enable();
    this._field.setAttribute('aria-expanded', 'true');
  }

  hide() {
    this._wantOpen = false;
    this._query.cancel();
    if (!this._floating.isOpen) return;
    this._floating.close();
    this._dismiss.disable();
    this._field.setAttribute('aria-expanded', 'false');
    this._setActive(-1);
  }

  /* ── internals ── */
  /* the field's text for a picked option */
  _display(o) { return this._displayValue ? String(this._displayValue(o) ?? o.label) : o.label; }

  _match(text) {
    const t = text.trim().toLowerCase();
    return this._options.find(o => !o.disabled &&
      (o.label.toLowerCase() === t || o.value.toLowerCase() === t || this._display(o).toLowerCase() === t)) || null;
  }

  /* Programmatic: set by option value (preferred) or free text. No events. */
  _setValue(v) {
    const opt = this._options.find(o => o.value === v);
    this._field.value = opt ? this._display(opt) : v;
    this._picked = opt || this._match(v);
    this._committed = this._field.value;
    this._syncState();
  }

  _onInput() {
    this._picked = this._match(this._field.value);   // typing a label exactly resolves to its option
    this._syncState();
    if (this.hasAttribute('async')) {
      this._waiting = !this._source;           // what's shown answers an older question
      clearTimeout(this._debounce);
      const q = this._field.value;
      this._debounce = setTimeout(() => this.dispatchEvent(new CustomEvent('search', { detail: { query: q }, bubbles: true })), this._debounceMs());
    }
    this._run(this._field.value, { open: true });
  }

  _debounceMs() { const n = parseInt(this.getAttribute('debounce'), 10); return Number.isFinite(n) && n >= 0 ? n : 200; }
  _limit() { const n = parseInt(this.getAttribute('limit'), 10); return !Number.isFinite(n) ? 50 : n > 0 ? n : Infinity; }

  /* the query to show on open: everything when the field holds the committed pick */
  _queryText() {
    const t = this._field.value;
    return this._picked && t === this._display(this._picked) ? '' : t;
  }

  /* open-on="focus": focus / click opens with suggestions for what's there */
  _suggest() {
    if (this.getAttribute('open-on') === 'input' || isDisabled(this) || this._floating.isOpen) return;
    if (this.hasAttribute('async') && !this._source)
      this.dispatchEvent(new CustomEvent('search', { detail: { query: this._queryText() }, bubbles: true }));
    this._run(this._queryText(), { open: true, immediate: true });
  }

  /* one pipeline for every source of suggestions (shared/option-query) */
  _run(text, { open = false, immediate = false } = {}) {
    const q = this._query;
    q.source = this._source;
    q.limit = this._limit();
    q.sort = this.getAttribute('sort') || 'relevance';
    q.debounce = this._debounceMs();
    if (open) this._wantOpen = true;
    this._text = text;
    if (this._source) this._setActive(-1);    // stale until the answer comes
    /* async (event) mode: the app already filtered what it set */
    q.run(this.hasAttribute('async') && !this._source ? '' : text, { immediate });
  }

  _onResult({ query, items, total, loading, error }) {
    const matches = items, text = this._text.trim(), mode = this._mode();
    if (text !== this._keep) this._keep = null;
    let mark = loading || error || this._waiting || this._keep ? -1
      : enterPick(items, { query: text, mode, ranked: !!this._source || this.hasAttribute('async'), more: total > items.length });
    /* free text gets a row of its own: first when that's what Enter takes, else under the match */
    if (!this.hasAttribute('strict') && mode !== 'none' && !loading && !error && canAdd([...this._options, ...items], text)) {
      const typed = { value: text, label: text, typed: true };
      if (mark < 0) { items = [typed, ...items]; mark = 0; } else items = [...items, typed];
    }
    this._auto = mark;
    this._shown = items;
    this._active = -1;
    this._field.removeAttribute('aria-activedescendant');
    this._vlist.setCount(items.length);
    const typed = this._text.trim() !== '';
    const more = total > matches.length ? `Showing ${matches.length} of ${total} — type to narrow` : '';
    const msg = error ? "Couldn't load suggestions" : loading ? 'Loading…'
      : !matches.length ? (typed ? 'No matches' : (this._source || this._options.length ? '' : 'No options')) : more;
    this._msg.textContent = msg;
    const count = `${total} suggestion${total === 1 ? '' : 's'}`;
    this._status.textContent = error ? msg : loading ? msg : !matches.length ? (typed ? 'No matches' : '') : typed ? count : '';
    if (mark >= 0) this._setActive(mark);
    if (this._wantOpen && this._hasContent()) this.show();
    else if (!this._hasContent()) this.hide();
    else if (this._floating.isOpen) this._floating.reposition();
  }

  _hasContent() { return this._shown.length > 0 || this._msg.textContent !== ''; }

  _row(i) {
    const o = this._shown[i];
    const el = document.createElement('div');
    el.className = 'option enter-row';
    el.id = this._uidPrefix + i;
    el.dataset.index = i;
    el.setAttribute('role', 'option');
    el.setAttribute('part', 'option');
    el.setAttribute('aria-selected', String(i === this._active));
    if (o.disabled) el.setAttribute('aria-disabled', 'true');
    if (!o.typed && this._picked?.value === o.value) el.setAttribute('aria-current', 'true');
    if (i === this._active) this._hint(el, i, true);
    if (o.typed) { el.append(typedRow(o.label, 'Use')); return el; }
    /* highlight the matched text (text nodes only — never markup) */
    const hit = matchRange(o.label, this._text);
    const custom = this._renderOption?.(o, {
      index: i, active: i === this._active, selected: !!this._picked && this._picked.value === o.value,
      disabled: !!o.disabled, query: this._text, match: hit,
    });
    if (setContent(el, custom)) return el;
    el.append(matchContent(o.label, hit));
    return el;
  }

  _mode() { return enterMode(this, this.hasAttribute('strict') ? 'only' : 'none'); }
  _hint(el, i, on) { markRow(el, on, { keeps: closeMode(this, 'pick') !== 'pick', auto: i === this._auto }); }

  _setActive(i) {
    const was = this._vlist.itemAt(this._active);
    if (was) { was.setAttribute('aria-selected', 'false'); this._hint(was, -1, false); }
    this._active = i;
    const el = i >= 0 ? this._vlist.scrollToIndex(i) : null;   // renders it if virtualized away
    if (el) {
      el.setAttribute('aria-selected', 'true');
      this._hint(el, i, true);
      this._field.setAttribute('aria-activedescendant', el.id);
    } else {
      this._field.removeAttribute('aria-activedescendant');
    }
  }

  _step(key) {
    const i = nextIndex(key, this._shown.length, this._active, { orientation: 'vertical', isDisabled: j => this._shown[j].disabled });
    if (i >= 0) this._setActive(i);
  }

  _onKey(e) {
    if (isDisabled(this) || e.isComposing) return;
    /* Enter took a match for what was typed: Backspace takes it back */
    const undo = this._undo;
    if (undo && !['Shift', 'Control', 'Alt', 'Meta'].includes(e.key)) {
      this._undo = null;
      if (e.key === 'Backspace') {
        e.preventDefault();
        this._field.value = undo;
        this._keep = undo.trim();
        this._field.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
        return;
      }
    }
    switch (e.key) {
      case 'ArrowDown':
      case 'ArrowUp': {
        e.preventDefault();
        if (!this._floating.isOpen) {
          this._run(this._queryText(), { open: true, immediate: true });
          this.show();
          if (e.altKey || !this._floating.isOpen) return;
        }
        this._step(e.key);
        return;
      }
      case 'Enter':
        if (this._floating.isOpen && this._active >= 0) {
          e.preventDefault();
          const o = this._shown[this._active], text = this._field.value;
          const auto = this._active === this._auto && !o.typed && !this.hasAttribute('strict');
          this._pick(o);
          if (auto) this._undo = text;
        } else if (this._floating.isOpen) {
          e.preventDefault();
          if (this.hasAttribute('strict') && !this._picked) return;      // nothing marked: nothing to take
          this.hide();
          this._commitText();
        } else {
          this._commitText();
          implicitSubmit(this._internals);
        }
        return;
      case 'Escape':
        e.preventDefault();
        if (this._floating.isOpen) this.hide();
        else if (this._field.value) { this._field.value = ''; this._onInput(); this.hide(); }
        return;
      case 'Tab':
        this.hide();
        return;
    }
  }

  _pick(opt) {
    if (!opt || opt.disabled) return;
    this._field.value = this._display(opt);
    this._picked = opt.typed ? null : opt;
    if (closeMode(this, 'pick') === 'pick') this.hide();
    else this._run(this._queryText(), { open: true, immediate: true });
    this._syncState();
    this._field.setSelectionRange(this._field.value.length, this._field.value.length);
    this._commitChange(this._field.value);
  }

  /* Blur with edited text → commit (change) like a native input. */
  _commitText() {
    if (this._committed === this._field.value) return;
    this._picked = this._match(this._field.value);
    this._syncState();
    this._commitChange(this._field.value);
  }

  _syncState() {
    const disabled = isDisabled(this);
    this._field.disabled = disabled;
    if (disabled) this.hide();
    this._syncRequired(this._field);
    syncLabel(this, this._internals, this._field);
    this._list.setAttribute('aria-label', this._field.getAttribute('aria-label') || 'Suggestions');
    this._field.setAttribute('aria-controls', this._list.id);

    const text = this._field.value;
    const value = this._picked ? this._picked.value : text;
    const strictMiss = this.hasAttribute('strict') && text && !this._picked;
    this._internals.setFormValue(strictMiss ? '' : value, value);
    if (this.required && !text) this._applyValidity({ valueMissing: true }, 'Please fill out this field.', this._field);
    else if (strictMiss) this._applyValidity({ customError: true }, 'Please choose an option from the list.', this._field);
    else this._applyValidity({}, '', this._field);
  }
}

popupApi(ForgoCombobox, el => el._floating.isOpen);
customElements.define('forgo-combobox', ForgoCombobox);
