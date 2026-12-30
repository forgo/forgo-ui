/**
 * A free-form multi-value field: typed entries become removable pills.
 *
 *   <forgo-creatable name="emails" placeholder="Add email" delimiter=","></forgo-creatable>
 *
 * Enter (or the delimiter) commits text as a pill; paste splits on the delimiter
 * and newlines; Backspace in the empty field removes the last pill; Tab commits
 * pending text and moves on. Submits one delimiter-joined entry under `name`.
 *
 * @tag forgo-creatable
 * @wraps input
 * @attr {string} value - Native: Initial values, delimiter-separated.
 * @attr {string} placeholder - Native: Placeholder text.
 * @attr {string} delimiter - A character that commits an entry as it's typed (Enter always does), and joins the value (else a comma).
 * @attr {'sm'|'md'|'lg'} [size=md] - Size on the shared control scale (not the native size).
 * @attr {string} width - Fixed width ("200" = px, or any CSS length); fields fill their container by default (not the native width).
 * @attr {string} popup-width - The list's width: "match" the field (default), "content" (as wide as its options, at least the field), or a length ("320", "20rem").
 * @attr {boolean} one-line - Never grows taller: pills that don't fit wait behind a "+3", which shows them.
 * @attr {string} name - Native: Form field name.
 * @attr {boolean} required - Native: Needs at least one value to submit.
 * @attr {boolean} disabled - Native: Disabled (also via <fieldset disabled>).
 * @prop {string} value - The values, delimiter-joined (set a string or an array).
 * @prop {string[]} selectedValues - The values.
 * @method setValidate(fn, opts) - Validate entries (sync or async; returns an error message).
 * @method clear() - Remove every value.
 * @prop {Function|null} renderPill - (option, ctx) → Node | string | null: what's in one pill, before its ×; ctx { remove() }. The field keeps its size, its × and the keyboard. It renders in the shadow root, so style it inline or give it part names. null = the label.
 * @prop {HTMLFormElement|null} form - The owning form.
 * @method checkValidity() - Validity, like native controls (also reportValidity()).
 * @event input - The pending text changed.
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
 * @event change - Values added or removed by the user.
 * @event error-change - What `error` says changed (bubbles; detail { message }).
 * @csspart error - The message.
 */
import { esc } from '../../shared/escape.js';
import { css, isDisabled, syncLabel, syncWidth } from '../base.js';
import { FormControl } from '../form-control.js';
import { FloatingController, popupWidth } from '../../shared/floating-controller.js';
import { DismissController } from '../../shared/dismiss-controller.js';
import { liveRegion, announce } from '../../shared/announce.js';
import { readText } from '../../shared/clipboard.js';
import { popupApi, openAttribute, openOnConnect, popupStyles } from '../../shared/popup.js';
import { Pills, pillStyles } from '../select/pills.js';
import { _comboChevron, _comboFormSync, _comboParseState,
  comboTriggerStyles, comboDropdownStyles, _comboSyncTrigger } from '../select/combo-helpers.js';
import { cutTextTooltips } from '../../shared/cut-text.js';

/* this component's theming surface → the shared combo trigger styles */
const vars = css`
  :host {
    --_combo-h: var(--forgo-creatable-h);
    --_combo-border: var(--forgo-creatable-border);
    --_combo-radius: var(--forgo-creatable-radius);
    --_combo-bg: var(--forgo-creatable-bg);
    --_combo-border-focus: var(--forgo-creatable-border-focus);
    --_combo-focus-ring: var(--forgo-creatable-focus-ring);
    --_combo-text: var(--forgo-creatable-font-size);
    --_combo-fg: var(--forgo-creatable-fg);
    --_combo-placeholder: var(--forgo-creatable-placeholder);
    --_combo-pill-bg: var(--forgo-creatable-pill-bg);
    --_combo-pill-fg: var(--forgo-creatable-pill-fg);
  }
`;

export class ForgoCreatable extends FormControl {
  static observedAttributes = ['disabled', 'required', 'aria-label', 'width', 'placeholder', 'open', 'one-line'];

  constructor() {
    super();
    cutTextTooltips(this);
    this.createShadow([comboTriggerStyles, pillStyles]);
    this.shadowRoot.adoptedStyleSheets = [...this.shadowRoot.adoptedStyleSheets, vars];
  }

  connectedCallback() {
    syncWidth(this);
    openOnConnect(this);
    if (this._built) { this._pills.start(); this._syncState(); return; }
    this._built = true;
    this._values = [];
    this._validateFn = null;
    this._validateDebounce = 0;
    this._validateTimer = null;
    this._validateSeq = 0;
    let ph = this.getAttribute('placeholder') || '';
    this._delim = this.getAttribute('delimiter') || '';

    /* -- Trigger: pills + placeholder, looks like forgo-combo ---------- */
    let wrap = document.createElement('div');
    wrap.className = 'forgo-combo';
    this._trigger = document.createElement('div');
    this._trigger.className = 'forgo-combo-trigger';
    this._trigger.tabIndex = 0;
    this._trigger.setAttribute('role', 'combobox');
    this._trigger.setAttribute('aria-expanded', 'false');
    this._trigger.setAttribute('aria-haspopup', 'dialog');

    this._pillArea = document.createElement('div');
    this._pillArea.className = 'forgo-combo-pills';
    this._trigger.appendChild(this._pillArea);

    /* Ghost pill -- live preview of what the user is typing */
    this._ghost = document.createElement('span');
    this._ghost.className = 'forgo-combo-pill forgo-creatable-ghost';
    this._ghost.style.display = 'none';
    this._ghost.setAttribute('aria-hidden', 'true');
    this._ghost.append(Object.assign(document.createElement('span'), { className: 'forgo-combo-pill-text' }));      // built like a real pill, so it sits like one
    this._pillArea.appendChild(this._ghost);
    this._pills = new Pills({ host: this, area: this._pillArea, before: this._ghost, home: () => this._trigger.focus(), remove: v => this._remove(v) });      // it says what went itself
    this._pills.renderPill = this._renderPillFn || null;
    this._pills.start();

    this._phEl = document.createElement('span');
    this._phEl.className = 'forgo-combo-value forgo-combo-placeholder';
    this._phEl.textContent = ph;
    this._trigger.appendChild(this._phEl);
    this._trigger.appendChild(_comboChevron());
    wrap.appendChild(this._trigger);

    /* Screen reader live region */
    this._live = liveRegion(wrap);

    this.shadowRoot.appendChild(wrap);
    this._wrap = wrap;
    this._ph = ph;

    /* -- Self-shadowed dropdown panel (appended to body) --------------- */
    /* Dropdown lives in our own shadow root, shown in the top layer. */
    let sr = this.shadowRoot;
    if (!sr.adoptedStyleSheets.includes(comboDropdownStyles))
      sr.adoptedStyleSheets = [...sr.adoptedStyleSheets, popupStyles, comboDropdownStyles];
    this._dropdown = document.createElement('div');
    this._dropdown.className = 'forgo-combo-dropdown joins-field';
    let dr = this._dropdown;
    let inputWrap = document.createElement('div');
    inputWrap.className = 'forgo-combo-search';
    this._input = document.createElement('input');
    this._input.type = 'text';
    this._input.placeholder = ph;
    this._input.setAttribute('aria-label', 'Add value');
    let box = document.createElement('div');
    box.className = 'forgo-combo-search-field';
    box.append(this._input);
    inputWrap.appendChild(box);
    dr.appendChild(inputWrap);

    this._feedbackEl = document.createElement('div');
    this._feedbackEl.className = 'forgo-creatable-feedback';
    this._feedbackEl.setAttribute('role', 'status');
    this._feedbackEl.setAttribute('aria-live', 'polite');
    dr.appendChild(this._feedbackEl);

    sr.appendChild(this._dropdown);
    this._floating = new FloatingController(this._wrap, this._dropdown, {
      host: this, box: this._wrap, topLayer: true, placement: 'bottom-start',
      width: () => popupWidth(this, 'var(--forgo-creatable-popup-width, var(--forgo-popup-width, var(--_anchor-w)))'),
      gap: 'var(--forgo-creatable-popup-gap, var(--forgo-popup-gap, 0px))',
      onHide: () => this._closeQuiet(),
      restoreFocus: false,   // creatable parks focus on its trigger itself (Tab / Escape / close)
    });
    this._dismiss = new DismissController({
      isInside: t => this.contains(t) || this._dropdown.contains(t),
      onDismiss: () => this.hide(),
      escape: false,
    });

    /* -- Open/close logic ------------------------------------------ */
    this._trigger.addEventListener('click', e => {
      this.toggle();
    });
    this._trigger.addEventListener('keydown', e => {
      if (!this.open && this._pills.enter(e)) return;
      if (e.key === 'ArrowDown' || e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        if (!this.open) this.show();
      } else if (e.key === 'Escape') {
        if (this.open) e.preventDefault();      // ours: an outer popup stays open
        this.hide();
      } else if (!this.open && e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
        /* Type-ahead: printable character opens dropdown and seeds input */
        e.preventDefault();
        this.show();
        this._input.value = e.key;
        this._input.dispatchEvent(new Event('input', { bubbles: true }));
      } else if (!this.open && e.key === 'v' && (e.ctrlKey || e.metaKey)) {
        /* Ctrl/Cmd+V on trigger: open dropdown and let paste land in input */
        e.preventDefault();
        this.show();
        readText().then(text => { if (text) this._commitMulti(text); });
      }
    });

    /* Paste on trigger element (fallback for browsers that block clipboard API) */
    this._trigger.addEventListener('paste', e => {
      if (this.open) return;
      e.preventDefault();
      let text = e.clipboardData.getData('text');
      if (text) {
        this.show();
        this._commitMulti(text);
      }
    });

    /* -- Keyboard: input ------------------------------------------- */
    /* stopPropagation on every handled key so nothing leaks to parent */
    this._input.addEventListener('keydown', e => {
      let val = this._input.value;
      if (e.key === 'Enter') {
        e.preventDefault();
        e.stopPropagation();
        let trimmed = val.trim();
        if (trimmed) this._commit(trimmed);
        else this.hide();
        return;
      }
      if (this._delim && e.key === this._delim) {
        e.preventDefault();
        e.stopPropagation();
        let before = val.trim();
        if (before) this._commit(before);
        return;
      }
      if (e.key === 'Tab') {
        e.stopPropagation();
        /* Commit leftover, close, and park focus on the trigger *without*
           preventDefault: the browser's own Tab then moves on from the trigger,
           in either direction, respecting shadow DOM and tabindex order. */
        let tab_text = val.trim();
        if (tab_text) this._commit(tab_text);
        this._input.value = '';
        this._closeQuiet();
        this._trigger.focus();
        return;
      }
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        this.hide();
        return;
      }
      if (e.key === 'Backspace' && !val && this._values.length) {
        e.preventDefault();
        e.stopPropagation();
        this._remove(this._values[this._values.length - 1]);
      }
    });

    this._input.addEventListener('input', () => {
      /* Strip leading whitespace so "alice, bob" feels natural */
      if (this._input.value !== this._input.value.trimStart()) {
        this._input.value = this._input.value.trimStart();
      }
      let v = this._input.value;
      if (this._delim && v.indexOf(this._delim) !== -1) { this._commitMulti(v); return; }
      /* Update ghost text but clear invalid state until validation resolves */
      let text = v.trim();
      this._setGhost(text);
      this._ghost.classList.remove('invalid');
      if (this._validateDebounce > 0) {
        clearTimeout(this._validateTimer);
        this._validateTimer = setTimeout(() => this._syncFeedback(), this._validateDebounce);
      } else {
        this._syncFeedback();
      }
    });

    this._input.addEventListener('paste', e => {
      e.preventDefault();
      let text = e.clipboardData.getData('text');
      if (text) this._commitMulti(text);
    });

    /* Pre-populate (no validation, no change event) — also the reset target */
    this._default = this._split(this.getAttribute('value') || '');
    this._setValues(this._default);
    this._replayEarly();
    this._syncState();
  }

  attributeChangedCallback(name) {
    if (name === 'width') { syncWidth(this); return; }
    if (!this._built || openAttribute(this, name)) return;
    if (name === 'placeholder') { this._ph = this._phEl.textContent = this._input.placeholder = this.getAttribute('placeholder') || ''; return; }
    if (name === 'one-line') { this._pills.fit(); return; }
    this._syncState();
  }

  /* ── form-associated lifecycle ── */
  formDisabledCallback() { this._syncState(); }
  formResetCallback() { this.clearError(); this._setValues(this._default || []); this._input.value = ''; this._clearError(); }
  formStateRestoreCallback(state) { this._setValues(_comboParseState(state)); }

  _split(text) {
    let re = this._delim ? new RegExp('[' + this._escRegex(this._delim) + '\\n\\r]+') : /[\n\r,]+/;
    return text.split(re).map(s => s.trim()).filter(Boolean);
  }

  /* Programmatic: replace all values (no change event). */
  _setValues(values) {
    if (!this._built) return;
    this._values = [...new Set(values)];
    this._syncPlaceholder();
    this._renderPills();
  }

  /* Disabled + name; form value/validity live in _syncPlaceholder. */
  _syncState() {
    let disabled = isDisabled(this);
    _comboSyncTrigger(this, this._trigger, disabled, () => this._closeQuiet());
    this._syncRequired(this._trigger);
    syncLabel(this, this._internals, this._trigger);
    let name = this._trigger.getAttribute('aria-label');
    this._input.setAttribute('aria-label', name ? 'Add to ' + name : 'Add value');
    this._syncPlaceholder();
  }

  /* the panel lives in our shadow root: just close it (moving the element keeps it working) */
  disconnectedCallback() { this._pills?.stop(); if (this._built) this._closeQuiet(); }

  /* -- Open/close -------------------------------------------------- */

  show() {
    if (!this._built || this.open || isDisabled(this)) return;
    this._trigger.setAttribute('aria-expanded', 'true');
    this._phEl.style.display = 'none';
    this._floating.open();
    this._dismiss.enable();
    this._syncFeedback();
    requestAnimationFrame(() => this._input.focus());
  }

  hide() {
    if (!this.open) return;
    this._closeQuiet();
    this._trigger.focus();
  }

  /* Close without stealing focus -- used by Tab to let browser handle focus order */
  _closeQuiet() {
    if (!this.open) return;
    this._trigger.setAttribute('aria-expanded', 'false');
    this._floating.close();
    this._dismiss.disable();
    this._setGhost('');
    this._syncPlaceholder();
  }

  /* -- Add/remove logic -------------------------------------------- */

  _commit(text) {
    text = text.trim();
    if (!text) return;
    this._clearError();
    if (this._values.includes(text)) {
      this._showError('\u201c' + text + '\u201d is already added.');
      this._input.value = '';
      this._syncGhost();
      return;
    }
    if (this._validateFn) {
      let result = this._validateFn(text);
      if (result && typeof result.then === 'function') {
        /* Async validator -- await before adding */
        result.then(err => {
          if (err) {
            this._showError('\u201c' + text + '\u201d \u2014 ' + err);
            this._input.value = '';
            this._syncGhost();
          } else {
            this._addPill(text);
          }
        });
        return;
      }
      if (result) {
        this._showError('\u201c' + text + '\u201d \u2014 ' + result);
        this._input.value = '';
        this._syncGhost();
        return;
      }
    }
    this._addPill(text);
  }

  _addPill(text) {
    if (this._values.includes(text)) return;
    this._values.push(text);
    this._input.value = '';
    this._syncGhost();
    this._syncFeedback();
    this._syncPlaceholder();
    this._renderPills();
    this.dispatchEvent(new Event('change', { bubbles: true }));
    this._announce(text + ' added. ' + this._values.length + ' total.');
  }

  _commitMulti(text) {
    this._clearError();
    let re = this._delim
      ? new RegExp('[' + this._escRegex(this._delim) + '\\n\\r]+')
      : /[\n\r]+/;
    let parts = text.split(re).map(s => s.trim()).filter(Boolean);

    /* Validate all parts (some may be async) then add valid ones */
    let validations = parts.map(part => {
      if (this._values.includes(part)) return { part, err: '' }; /* skip duplicates silently */
      if (!this._validateFn) return { part, err: '' };
      let result = this._validateFn(part);
      if (result && typeof result.then === 'function') {
        return result.then(err => ({ part, err: err || '' }));
      }
      return { part: part, err: result || '' };
    });

    Promise.all(validations).then(results => {
      let added = 0, errors = [];
      for (let i = 0; i < results.length; i++) {
        if (results[i].err) {
          errors.push('\u201c' + results[i].part + '\u201d \u2014 ' + results[i].err);
        } else if (!this._values.includes(results[i].part)) {
          this._values.push(results[i].part);
          added++;
        }
      }
      this._input.value = '';
      this._syncGhost();
      this._syncFeedback();
      this._syncPlaceholder();
      this._renderPills();
      if (added) this.dispatchEvent(new Event('change', { bubbles: true }));
      if (errors.length) this._showError(errors.join('; '));
      if (added) this._announce(added + ' added. ' + this._values.length + ' total.');
    });
  }

  _remove(val) {
    let idx = this._values.indexOf(val);
    if (idx === -1 || isDisabled(this)) return;
    this._values.splice(idx, 1);
    this._syncPlaceholder();
    this._renderPills();
    this.dispatchEvent(new Event('change', { bubbles: true }));
    this._announce(val + ' removed. ' + this._values.length + ' remaining.');
    /* keep focus where the user is: the entry while open, else the trigger
       (the removed pill's × may have held it) */
    if (this.open) this._input.focus();
    else this._trigger.focus();
  }

  /* -- Pill DOM ---------------------------------------------------- */

  get renderPill() { return this._renderPillFn || null; }
  set renderPill(fn) { this._renderPillFn = typeof fn === 'function' ? fn : null; if (this._pills) { this._pills.renderPill = this._renderPillFn; this._renderPills(); } }

  _renderPills() { this._pills.render(this._values.map(value => ({ value, label: value }))); }

  /* -- Helpers ----------------------------------------------------- */

  _syncPlaceholder() {
    _comboFormSync(this, this._internals, this._values, this._trigger, this._delim || ',');
    let hasPills = this._values.length > 0;
    this._pillArea.style.display = hasPills || this._ghost.style.display !== 'none' ? '' : 'none';
    if (!this.open) {
      this._phEl.textContent = hasPills ? '' : this._ph;
      this._phEl.style.display = hasPills ? 'none' : '';
    }
  }

  _announce(text) {
    announce(this._live, text);
  }

  /* what's being typed, as the pill it would become */
  _setGhost(text) {
    this._ghost.firstChild.textContent = text;
    this._ghost.style.display = this.open && text ? '' : 'none';
    if (this._values.length === 0) this._pillArea.style.display = this._ghost.style.display;
  }

  _syncGhost() {
    let text = this._input.value.trim();
    this._setGhost(text);
    /* Ghost reflects invalid state from the feedback area (which handles
       both sync and async validation) plus the local duplicate check */
    let invalid = false;
    if (text) {
      if (this._values.includes(text)) invalid = true;
      else invalid = this._feedbackEl.classList.contains('has-error');
    }
    this._ghost.classList.toggle('invalid', invalid);
  }

  _escRegex(c) { return c.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }

  _hintKeys() {
    if (!this._delim) return '<kbd>Enter</kbd>';
    let labels = { ',': ',', ' ': 'Space', '|': '|', '/': '/' };
    return '<kbd>' + esc(labels[this._delim] || this._delim) + '</kbd> or <kbd>Enter</kbd>';
  }

  _syncFeedback() {
    let text = this._input.value.trim();
    let keys = this._hintKeys();
    if (!text) {
      this._feedbackEl.innerHTML = '';
      this._feedbackEl.className = 'forgo-creatable-feedback';
      return;
    }
    if (this._values.includes(text)) {
      this._feedbackEl.innerHTML = '<span class="forgo-creatable-err">\u201c' +
        esc(text) + '\u201d is already added</span>';
      this._feedbackEl.className = 'forgo-creatable-feedback has-error';
      this._syncGhost();
      return;
    }
    if (!this._validateFn) {
      this._showValidationResult(text, '', keys);
      this._syncGhost();
      return;
    }
    let result = this._validateFn(text);
    if (result && typeof result.then === 'function') {
      /* Async validator -- show loading, resolve with stale guard */
      let seq = ++this._validateSeq;
      this._feedbackEl.innerHTML = '<span class="forgo-creatable-hint">Checking\u2026</span>';
      this._feedbackEl.className = 'forgo-creatable-feedback';
      result.then(err => {
        if (this._validateSeq !== seq) return;
        this._showValidationResult(text, err || '', keys);
        this._syncGhost();
      });
    } else {
      /* Sync validator */
      this._showValidationResult(text, result || '', keys);
      this._syncGhost();
    }
  }

  _showValidationResult(text, err, keys) {
    if (err) {
      this._feedbackEl.innerHTML = '<span class="forgo-creatable-err">' + esc(err) + '</span>';
      this._feedbackEl.className = 'forgo-creatable-feedback has-error';
    } else {
      this._feedbackEl.innerHTML = '<span class="forgo-creatable-hint">Press ' + keys + // tenet-ok: keys is escaped markup from _hintKeys
        ' to add <strong>' + esc(text) + '</strong></span>';
      this._feedbackEl.className = 'forgo-creatable-feedback';
    }
  }

  _showError(text) {
    if (!this._feedbackEl) return;
    this._feedbackEl.innerHTML = '<span class="forgo-creatable-err">' + esc(text) + '</span>';
    this._feedbackEl.className = 'forgo-creatable-feedback has-error';
    this._announce(text);
  }

  _clearError() {
    this._syncFeedback();
  }

  /* -- Public API -------------------------------------------------- */

  get value() { return this._values.join(this._delim || ','); }
  set value(v) { if (this._early('value', v)) return; this._setValues(Array.isArray(v) ? v : this._split(String(v ?? ''))); }
  get selectedValues() { return this._values.slice(); }
  focus(opts) { if (this._trigger) this._trigger.focus(opts); }

  setValidate(fn, opts) {
    this._validateFn = fn;
    this._validateDebounce = (opts && opts.debounce) || 0;
  }

  clear() {
    this._setValues([]);
    this._input.value = '';
    this._clearError();
  }

}

popupApi(ForgoCreatable, el => el._floating?.isOpen);
customElements.define('forgo-creatable', ForgoCreatable);
