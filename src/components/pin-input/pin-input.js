/**
 * A field for a short code, one box per character: a one-time code from a text, an email,
 * an authenticator app or a security key, or a PIN.
 *
 *   <forgo-pin-input name="code" aria-label="Code from your email"></forgo-pin-input>
 *   <forgo-pin-input length="4" mask aria-label="PIN"></forgo-pin-input>
 *   <forgo-pin-input length="8" group="4" characters="any" uppercase aria-label="Recovery code"></forgo-pin-input>
 *
 * It's one real text field drawn as boxes, so everything that fills in a code works: the
 * phone's "from Messages" suggestion, password managers, a security key that types, and
 * paste. Paste a code, or the whole message it came in, with any box active: a full code
 * fills every box from the first. Typing over a character replaces it.
 *
 * Keyboard: ← → Home End move between boxes; Backspace deletes; Enter submits the form.
 *
 * @tag forgo-pin-input
 * @wraps input
 * @attr {number} [length=6] - How many characters.
 * @attr {'digits'|'letters'|'any'} [characters=digits] - What may be typed (any: letters and digits). Digits bring up the number pad on phones.
 * @attr {boolean} uppercase - Letters become capitals.
 * @attr {number} group - A wider space after every so many boxes: 3 shows 123 456.
 * @attr {boolean} mask - Show dots instead of the characters.
 * @attr {boolean} auto-submit - Submit the form as soon as the last box is filled.
 * @attr {string} value - Native: The value; also the reset default.
 * @attr {string} placeholder - One character, shown in every empty box, such as "0" (not the native placeholder).
 * @attr {string} [autocomplete=one-time-code] - Native: Autofill hint; "off" for a PIN people know by heart.
 * @attr {boolean} readonly - Native: Read-only.
 * @attr {boolean} autofocus - Native: Focus on connect.
 * @attr {'sm'|'md'|'lg'} [size=md] - Size on the shared control scale (not the native size).
 * @attr {string} name - Native: Form field name.
 * @attr {boolean} required - Native: Must be filled in to submit.
 * @attr {boolean} disabled - Native: Disabled (also via <fieldset disabled>).
 * @prop {string} value - What's typed so far.
 * @prop {boolean} complete - Is every box filled?
 * @prop {HTMLFormElement|null} form - The owning form.
 * @method setError(message) - Show an error and select what's typed, so typing starts over (also clearError()).
 * @method checkValidity() - Validity, like native controls (also reportValidity()).
 * @event input - The value changed.
 * @event change - Committed: filled in completely, or left.
 * @event complete - The last box was filled (detail { value }). preventDefault() stops auto-submit.
 * @event error-change - setError() or clearError() was called (bubbles; detail { message }).
 * @csspart boxes - The row.
 * @csspart box - One box.
 * @csspart error - The error message.
 * @cssstate complete - Every box is filled.
 * @cssstate invalid - It has an error.
 */
import { FormControl, css, isDisabled, syncLabel, implicitSubmit } from '../base.js';
import { describedBy, showInvalid } from '../../shared/describe.js';
import { setState } from '../../shared/states.js';
import { rest, text } from '../../shared/look.js';
import { centerText, lineCorner, space } from '../../shared/shape.js';
import { edge, field } from '../../shared/kinds.js';
import { allowed, extractCode } from '../../shared/one-time-code.js';

const H = 'var(--forgo-pin-input-h, var(--_size-h, 32px))';
const styles = css`
  :host { display: inline-block; vertical-align: middle; position: relative; max-width: 100%; }
  .row { position: relative; width: fit-content; max-width: 100%; }
  /* a code reads left to right in every language */
  .boxes { display: flex; direction: ltr; gap: var(--forgo-pin-input-gap, ${space(6)}); }
  .box {
    position: relative; flex: 0 1 auto; width: var(--forgo-pin-input-w, calc(${H} * 0.92)); min-width: 0; height: ${H}; box-sizing: border-box; text-align: center;
    border: 0 solid var(--forgo-pin-input-border, ${field.border}); ${edge(field)}
    border-radius: ${lineCorner(`var(--forgo-pin-input-radius, ${field.radius})`, H)};
    background: var(--forgo-pin-input-bg, ${field.bg}); box-shadow: ${field.shadow};
    color: var(--forgo-pin-input-fg, var(--forgo-fg, light-dark(#18181b, #fafafa)));
    font-size: var(--forgo-pin-input-font-size, calc(var(--_size-text, 0.875rem) * 1.15)); font-weight: var(--forgo-pin-input-weight, var(--forgo-weight-medium, 500)); font-variant-numeric: tabular-nums;
    ${centerText}
    transition: border-color var(--forgo-transition, 150ms ease), box-shadow var(--forgo-transition, 150ms ease);
  }
  .box.last { margin-inline-end: var(--forgo-pin-input-group-gap, ${space(12)}); }
  .box.hint { color: var(--forgo-fg-muted, light-dark(#66666f, #8a8a94)); font-weight: 400; }
  .box.on { border-color: ${field.borderFocus}; box-shadow: var(--forgo-pin-input-focus-ring, ${field.ring}); z-index: 1; }
  .box.picked { background: color-mix(in srgb, ${rest('accent')} 18%, transparent); }
  /* where the next character goes */
  .box.on.empty::after { content: ''; position: absolute; inset: 0; margin: auto; width: 1.5px; height: 1.15em; background: currentColor; color: var(--forgo-fg, light-dark(#18181b, #fafafa)); animation: blink 1.1s steps(1) infinite; }
  .box.on.empty.hint { color: transparent; }
  @keyframes blink { 50% { opacity: 0; } }
  :host(:state(invalid)) .box { border-color: ${rest('danger')}; }
  :host(:state(invalid)) .box:not(.on) { box-shadow: ${field.shadowInvalid}; }
  :host(:state(invalid)) .boxes { animation: nudge 280ms ease; }
  @keyframes nudge { 25% { transform: translateX(-4px); } 60% { transform: translateX(3px); } }
  /* the field itself: over the boxes, unseen. 16px, or iOS zooms the page in on it */
  .entry {
    position: absolute; inset: 0; width: 100%; height: 100%; margin: 0; padding: 0; border: 0; opacity: 0; font-size: max(16px, 1em); cursor: text;
    direction: ltr; outline: none; background: none;
  }
  .error { display: none; margin-top: ${space(6)}; color: ${text('danger')}; font-size: var(--forgo-font-size-xs, 0.8125rem); }
  .error:not(:empty) { display: var(--_own-error, block); }
`;

export class ForgoPinInput extends FormControl {
  static observedAttributes = ['length', 'characters', 'uppercase', 'group', 'mask', 'value', 'placeholder', 'autocomplete', 'readonly', 'required', 'disabled', 'aria-label'];

  constructor() {
    super();
    const root = this.createShadow(styles);
    root.innerHTML = '<div class="row"><div class="boxes" part="boxes" aria-hidden="true"></div><input class="entry" type="text" spellcheck="false" autocapitalize="off" autocorrect="off"></div><div class="error" part="error" id="error" role="alert"></div>';
    this._boxes = root.querySelector('.boxes');
    this._input = root.querySelector('.entry');
    this._errorEl = root.querySelector('.error');
    this._wasComplete = false;
    this._followCaret = () => { if (this.shadowRoot.activeElement === this._input) this._settle(); };

    const input = this._input;
    input.addEventListener('beforeinput', e => {
      /* one character at a time, only those that count; paste and autofill are read whole, below */
      if (e.inputType === 'insertText' && e.data != null && !e.isComposing && !allowed(e.data, this._rules)) e.preventDefault();
    });
    input.addEventListener('input', e => {
      e.stopPropagation();                                  // ours follows, once the value is a code
      if (e.isComposing) return;
      this._take(input.value);
      this._emit();
    });
    input.addEventListener('compositionend', () => { this._take(input.value); this._emit(); });
    input.addEventListener('paste', e => {
      const said = e.clipboardData?.getData('text');
      if (said == null) return;
      e.preventDefault();
      if (input.readOnly || isDisabled(this)) return;
      const code = extractCode(said, { length: this._length, ...this._rules });
      if (!code) return;
      /* a whole code starts at the first box, whichever is active; a piece of one goes where you are */
      if (code.length >= this._length) this._write(code, code.length);
      else { const at = input.selectionStart; this._write((input.value.slice(0, at) + code + input.value.slice(at + code.length)).slice(0, this._length), at + code.length); }
      this._emit();
    });
    input.addEventListener('keydown', e => this._onKey(e));
    input.addEventListener('pointerdown', e => {
      const boxes = this._cells, at = boxes.findIndex(b => e.clientX <= b.getBoundingClientRect().right);
      requestAnimationFrame(() => this._place(at < 0 ? boxes.length : at));
    });
    for (const type of ['keyup', 'pointerup']) input.addEventListener(type, () => this._settle());
    input.addEventListener('focus', () => {
      this._place(input.value.length);                      // the first empty box; a click then goes where it was
      document.addEventListener('selectionchange', this._followCaret);
    });
    input.addEventListener('blur', () => {
      document.removeEventListener('selectionchange', this._followCaret);
      this._left = true;
      this._render();
      this._validate();
      this._commitChange(input.value);
    });
  }

  connectedCallback() {
    if (!this._built) {
      this._built = true;
      this._value(this.getAttribute('value'));
      this._replayEarly();
      this._committed = this._input.value;
      if (this.hasAttribute('autofocus')) requestAnimationFrame(() => this._input.focus());
    }
    this._sync();
  }

  disconnectedCallback() { document.removeEventListener('selectionchange', this._followCaret); }

  attributeChangedCallback(name, _old, val) {
    if (!this._built) return;
    if (name === 'value') this._value(val);
    this._sync();
  }

  formDisabledCallback() { this._sync(); }
  formResetCallback() { this.clearError(); this._left = false; this._value(this.getAttribute('value')); this._committed = this._input.value; }
  formStateRestoreCallback(state) { if (typeof state === 'string') this._value(state); }

  get _length() { return Math.min(64, Math.max(1, Math.round(Number(this.getAttribute('length'))) || 6)); }
  get _rules() { const c = this.getAttribute('characters'); return { characters: c === 'letters' || c === 'any' ? c : 'digits', uppercase: this.hasAttribute('uppercase') }; }
  get _cells() { return [...this._boxes.children]; }

  get value() { return this._built ? this._input.value : allowed(this.getAttribute('value') || '', this._rules); }
  set value(v) { if (this._early('value', v)) return; this._value(v); }
  get complete() { return this.value.length === this._length; }
  focus(opts) { this._input.focus(opts); }

  setError(message) {
    this._error = String(message || '');
    this._errorEl.textContent = this._error;
    describedBy(this._input, 'error', !!this._error);
    this._validate();
    if (this.shadowRoot.activeElement === this._input) this._input.select();
    this._render();
    this._said(this._error);
  }
  clearError() {
    const had = !!this._error;
    this._error = '';
    this._errorEl.textContent = '';
    describedBy(this._input, 'error', false);
    this._validate();
    if (had) this._said('');
  }

  /* ── what's in it ── */
  _value(v) { this._take(allowed(v ?? '', this._rules)); this._wasComplete = this.complete; }

  _take(said) {
    const code = extractCode(said, { length: this._length, ...this._rules }) || allowed(said, this._rules).slice(0, this._length), at = this._input.selectionStart;
    if (this._input.value !== code) this._write(code, Math.min(at, code.length)); else this._settle();
    this._changed();
  }

  _write(code, at) { this._input.value = code; this._changed(); if (this.shadowRoot.activeElement === this._input) this._place(at); }

  _changed() {
    this._internals.setFormValue(this._input.value);
    setState(this._internals, 'complete', this.complete);
    this._render();
    this._validate();
  }

  /* someone changed it (not a script) */
  _emit() {
    if (this._error) this.clearError();
    this.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
    const now = this.complete;
    if (now && !this._wasComplete) {
      const go = this.dispatchEvent(new CustomEvent('complete', { bubbles: true, cancelable: true, detail: { value: this.value } }));
      this._commitChange(this.value);
      if (go && this.hasAttribute('auto-submit')) implicitSubmit(this._internals);
    }
    this._wasComplete = now;
  }

  /* ── where you are: a box, not a gap between two characters, so what's typed replaces what's there ── */
  _place(at) {
    const n = this._input.value.length, i = Math.min(Math.max(0, at), n, this._length - 1);
    this._input.setSelectionRange(i, Math.min(i + 1, n));
    this._render();
  }
  _settle() {
    const { selectionStart: a, selectionEnd: b, value } = this._input;
    if (a === b && a < this._length && a < value.length || a === b && a === this._length) this._place(a);
    else this._render();
  }

  _onKey(e) {
    if (e.key === 'Enter' && !e.isComposing) { implicitSubmit(this._internals); return; }
    if (e.shiftKey || e.altKey) return;
    const at = this._input.selectionStart, all = e.metaKey || e.ctrlKey;
    const to = { ArrowLeft: all ? 0 : at - 1, ArrowRight: all ? Infinity : at + 1, Home: 0, End: Infinity, ArrowUp: 0, ArrowDown: Infinity }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    this._place(to);
  }

  /* ── drawing ── */
  _sync() {
    const n = this._length, group = Math.round(Number(this.getAttribute('group'))) || 0, input = this._input;
    while (this._boxes.children.length > n) this._boxes.lastChild.remove();
    while (this._boxes.children.length < n) { const b = document.createElement('span'); b.className = 'box'; b.setAttribute('part', 'box'); this._boxes.append(b); }
    this._cells.forEach((b, i) => b.classList.toggle('last', group > 0 && (i + 1) % group === 0 && i < n - 1));
    input.maxLength = 256;                                  // room for a pasted or autofilled message; _take keeps the code
    input.inputMode = this._rules.characters === 'digits' ? 'numeric' : 'text';
    input.setAttribute('autocomplete', this.getAttribute('autocomplete') || 'one-time-code');      // as text: Firefox's property doesn't know the word
    input.readOnly = this.hasAttribute('readonly');
    input.disabled = isDisabled(this);
    syncLabel(this, this._internals, input, { fallback: `Code, ${n} characters` });
    this._syncRequired(input);
    if (input.value.length > n) input.value = input.value.slice(0, n);
    this._changed();
  }

  _render() {
    const { value, selectionStart: a, selectionEnd: b } = this._input, here = this.shadowRoot.activeElement === this._input;
    const hint = [...(this.getAttribute('placeholder') || '')][0] || '', mask = this.hasAttribute('mask');
    this._cells.forEach((box, i) => {
      const ch = value[i], on = here && (i === a || (i > a && i < b) || (a === this._length && i === a - 1));
      const shown = ch ? (mask ? '•' : ch) : hint;
      if (box.textContent !== shown) box.textContent = shown;
      box.classList.toggle('on', on);
      box.classList.toggle('picked', here && b - a > 1 && i >= a && i < b);
      box.classList.toggle('empty', !ch);
      box.classList.toggle('hint', !ch && !!hint);
    });
  }

  _validate() {
    const { value } = this._input, short = value && !this.complete;
    const flags = this._error ? { customError: true } : !value && this.required ? { valueMissing: true } : short ? { tooShort: true } : {};
    const message = this._error || (flags.valueMissing ? 'Please fill out this field.' : short ? `Please fill in all ${this._length} characters.` : '');
    this._internals.setValidity(message ? flags : {}, message, this._input);
    /* half a code isn't wrong while you're typing it: only once you leave */
    const shows = !!this._error || (short && this._left && this.shadowRoot.activeElement !== this._input);
    showInvalid(this, this._internals, this._input, !!shows);
  }
}

customElements.define('forgo-pin-input', ForgoPinInput);
