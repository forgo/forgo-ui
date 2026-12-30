/**
 * A label, a hint, and what's wrong, around one control: ours or the browser's.
 *
 *   <forgo-form-field label="Email" hint="Only for receipts.">
 *     <forgo-input type="email" name="email" required></forgo-input>
 *   </forgo-form-field>
 *
 * The label names the control, and clicking it goes there. Screen readers hear the hint and
 * the mistake with the control, wherever they are on screen.
 *
 * Mistakes show once you leave a field you've changed, or try to submit: never while you type.
 * After that they go as soon as it's right. Submitting goes to the first mistake, and shows
 * the message here instead of in the browser's bubble. The words are the control's own; write
 * better ones with `invalid-message`. An `error` of yours (from your server, say) shows at once,
 * instead of any other, until you take it away; it doesn't stop the form from being sent.
 * One mistake shows at a time, and the hint stays under it.
 *
 * With several controls inside, it's a group: the label names all of them.
 *
 * @tag forgo-form-field
 * @attr {string} label - What to fill in (or use the label slot).
 * @attr {string} hint - Help that's always there (or use the hint slot).
 * @attr {string} error - Something wrong right now that only you can know ("That name is taken"). Shows at once, until you remove it.
 * @attr {string} invalid-message - Better words for when the control finds the value wrong. Shows only then; an empty required field keeps its own words.
 * @attr {string} optional - A note after the label, for fields that may stay empty: "optional".
 * @attr {boolean} keep-room - Keeps room for a message of one line, so that nothing below moves when there is one. It takes the hint's place while it shows (screen readers hear both).
 * @attr {boolean} count - Shows how many characters there are, out of the control's maxlength if it has one.
 * @attr {'top'|'start'|'hidden'} [label-position=top] - top: above the control. start: beside it, for settings (above again where there's no room). hidden: only for screen readers.
 * @attr {'sm'|'md'|'lg'} [size=md] - The size of the label, and of a control that says no size itself.
 * @prop {string|function} invalidMessage - The same as invalid-message, or a function (validity, control) → text; return nothing for the control's own words.
 * @prop {HTMLElement|null} control - The control inside (the first, in a group).
 * @prop {string} shown - The mistake on show, or "".
 * @slot - The control.
 * @slot label - A rich label; a <label for> of your own is fine, and there before any script.
 * @slot hint - A rich hint, with a link in it say.
 * @csspart label - The label.
 * @csspart required - The mark on a required one.
 * @csspart optional - The note on an optional one.
 * @csspart hint - The hint.
 * @csspart error - The mistake.
 * @csspart count - The number of characters.
 * @cssstate invalid - A mistake is on show.
 * @cssstate slot-label - A label is slotted.
 * @cssstate slot-hint - A hint is slotted.
 */
import { ForgoBase, css, sizeInheritStyles } from '../base.js';
import { setState } from '../../shared/states.js';
import { slotText, trackSlots } from '../../shared/slots.js';
import { fieldError, fieldLabel, text } from '../../shared/look.js';
import { errorIcon, errorLook, writeError } from '../../shared/field-error.js';
import { space, trim } from '../../shared/shape.js';
import { whenUpgraded } from '../../shared/trigger.js';

const MUTED = 'var(--forgo-fg-muted, light-dark(#66666f, #8a8a94))';
const styles = css`
  /* as wide as there's room, like the fields in it: never as wide as its words */
  :host { display: block; box-sizing: border-box; width: 100%; min-width: 0; font-size: var(--_size-text, 0.875rem); }
  :host([hidden]) { display: none; }
  .field { display: grid; grid-template-columns: minmax(0, 1fr); gap: var(--forgo-form-field-gap, ${space(6)}) var(--forgo-form-field-column-gap, ${space(20)}); }
  .label {
    display: flex; align-items: baseline; gap: ${space(6)}; line-height: round(1.4em, 1px); min-height: round(up, 1.45em, 1px);
    color: var(--forgo-form-field-label-fg, ${fieldLabel.fg});
    font-size: var(--forgo-form-field-label-font-size, inherit); font-weight: var(--forgo-form-field-label-weight, ${fieldLabel.weight});
  }
  .name { ${trim()} min-width: 0; overflow-wrap: anywhere; cursor: default; }
  .required { color: ${text('danger')}; margin-inline-start: 0.2em; }
  .optional { color: ${MUTED}; font-size: var(--_size-note, 0.8125rem); font-weight: 400; }
  /* a control's own message steps back: it's shown here */
  .control { --_own-error: none; display: flex; flex-direction: column; align-items: stretch; gap: ${space(8)}; }
  /* beside, level with the control's first line, while there's room for both */
  :host([label-position="start"]) .box { container-type: inline-size; contain-intrinsic-inline-size: 26rem; }
  @container (min-width: 20rem) {
    :host([label-position="start"]) .field { grid-template-columns: min(var(--forgo-form-field-label-width, 9rem), 40%) minmax(0, 1fr); }
    :host([label-position="start"]) .label { align-self: start; align-items: center; min-height: var(--_size-h, 32px); }
    :host([label-position="start"]) .label.of-marks { min-height: 1.5em; }
  }
  .notes { display: flex; align-items: baseline; gap: ${space(12)}; font-size: var(--forgo-form-field-note-font-size, var(--_size-note, 0.8125rem)); line-height: calc(20 / 13); }
  :host(:is([size="sm"], [size="lg"])) .notes { line-height: 1.5; }
  .notes:not(.on) { display: none; }
  /* room for one line, always: a message takes the hint's place, and nothing below moves */
  :host([keep-room]) .notes { display: flex; min-height: round(1.55em, 1px); }
  :host([keep-room]:state(invalid)) .hint { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
  .notes { margin-block-start: var(--forgo-form-field-gap, ${space(6)}); }
  .words { position: relative; flex: 1; min-width: 0; overflow-wrap: anywhere; }
  .hint { color: var(--forgo-form-field-hint-fg, ${MUTED}); }
  .error { display: flex; ${errorLook} font-size: inherit; line-height: inherit; color: var(--forgo-form-field-error-fg, ${fieldError}); }
  .error:empty { display: none; }
  ${errorIcon('.error')}
  .count { flex: none; color: ${MUTED}; font-variant-numeric: tabular-nums; }
  .count.near { color: ${text('warn')}; }
  .count.over { color: ${text('danger')}; }
  [hidden] { display: none; }
`;

const CONTROLS = 'input:not([type="hidden"], [type="submit"], [type="reset"], [type="button"], [type="image"]), select, textarea';
/* one of ours, or anyone's form-associated element */
const inform = el => el.localName.includes('-') && 'validationMessage' in el && el.localName !== 'forgo-button';
/* what may change on a control that we show */
const WATCHED = ['aria-label', 'required', 'maxlength', 'disabled', 'name', 'id', 'for'];

export class ForgoFormField extends ForgoBase {
  static observedAttributes = ['label', 'hint', 'error', 'invalid-message', 'optional', 'count', 'label-position'];

  constructor() {
    super();
    this._internals = this.attachInternals();
    const root = this.createShadow([sizeInheritStyles, styles]);
    root.innerHTML = '<div class="box"><div class="field"><div class="label"><span class="name" part="label"><slot name="label"></slot><span class="required" part="required" aria-hidden="true" hidden>*</span></span>' +
      '<span class="optional" part="optional" hidden></span></div>' +
      '<div class="main"><div class="control"><slot></slot></div>' +
      '<div class="notes"><div class="words"><div class="error" part="error" aria-live="polite"></div><div class="hint" part="hint"><slot name="hint"></slot></div></div>' +
      '<span class="count" part="count" hidden></span></div></div></div></div>';
    const $ = s => root.querySelector(s);
    this._els = { label: $('.label'), name: $('.name'), required: $('.required'), optional: $('.optional'), notes: $('.notes'), error: $('.error'), hint: $('.hint'), count: $('.count') };
    [this._labelSlot, , this._hintSlot] = root.querySelectorAll('slot');
    this._mine = new WeakMap();                    // control → the aria-label we wrote on it
    this._els.name.addEventListener('click', e => this._toControl(e));
    this.addEventListener('input', () => this._edited());
    this.addEventListener('change', () => this._edited());
    this.addEventListener('focusout', e => { if (!this.contains(e.relatedTarget)) this._leave(); });
    this.addEventListener('invalid', e => this._refused(e), true);        // it doesn't bubble
    this.addEventListener('error-change', e => { if (this._controls.includes(e.target)) this._show(); });
    this._controls = [];
    trackSlots(this, this._internals);
    for (const slot of [this._labelSlot, this._hintSlot]) slot.addEventListener('slotchange', () => this._sync());
  }

  connectedCallback() {
    this._off = new AbortController();
    const on = { capture: true, signal: this._off.signal }, root = this.getRootNode();
    const asked = () => { this._asked = true; setTimeout(() => { this._asked = false; }); };
    root.addEventListener('click', asked, on);
    root.addEventListener('keydown', e => { if (e.key === 'Enter') asked(); }, on);
    root.addEventListener('reset', e => { if (this.control && e.target === this.control.form) this._fresh(); }, { signal: this._off.signal });
    this._watch ||= new MutationObserver(() => this._sync());
    this._watch.observe(this, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: WATCHED });
    this._sync();
  }

  disconnectedCallback() { this._off.abort(); this._watch.disconnect(); }
  attributeChangedCallback() { if (this.isConnected) this._sync(); }

  get control() { return this._find()[0] || null; }
  get shown() { return this._message || ''; }
  get invalidMessage() { return this._say ?? this.getAttribute('invalid-message') ?? ''; }
  set invalidMessage(v) { if (typeof v === 'function') { this._say = v; this._show(); } else { this._say = null; if (v) this.setAttribute('invalid-message', v); else this.removeAttribute('invalid-message'); } }

  focus(opts) { this.control?.focus(opts); }

  /* ── who's inside ── */
  _find() {
    const all = [...this.querySelectorAll('*')].filter(el => el.closest('forgo-form-field') === this);
    for (const el of all) if (el.localName.includes('-') && !customElements.get(el.localName)) whenUpgraded(el).then(() => { if (this.isConnected) this._sync(); });
    return all.filter(el => el.matches(CONTROLS) || inform(el));
  }

  _sync() {
    const { required, optional, hint, label } = this._els;
    this._controls = this._find();
    const group = this._controls.length > 1, [one] = this._controls;
    for (const [slot, attr] of [[this._labelSlot, 'label'], [this._hintSlot, 'hint']]) {
      const said = this.getAttribute(attr) || '';
      if (!slot.assignedNodes().length && slot.textContent !== said) slot.textContent = said;
    }
    const words = this._words(this._labelSlot), beside = this.getAttribute('label-position');
    label.hidden = !words;
    label.classList.toggle('sr', beside === 'hidden');
    label.classList.toggle('of-marks', !!one && (one.matches('[type="checkbox"], [type="radio"]') || /-(checkbox|switch|radio-group)$/.test(one.localName)));      // a line high, not a field
    hint.hidden = !this._words(this._hintSlot);
    required.hidden = group || !(one?.hasAttribute('required'));
    const note = this.getAttribute('optional');
    optional.hidden = !required.hidden || note == null;
    if (optional.textContent !== (note || 'optional')) optional.textContent = note || 'optional';
    /* a group is named itself; one control gets the name */
    this._internals.role = group ? 'group' : null;
    this._internals.ariaLabel = group && words ? words : null;
    for (const c of this._controls) {
      const own = c.getAttribute('aria-label'), mine = this._mine.get(c);
      if (own != null && own !== mine) { this._mine.delete(c); continue; }                   // the author's
      if (group || !words) { if (mine != null) { c.removeAttribute('aria-label'); this._mine.delete(c); } } else if (own !== words) { this._mine.set(c, words); c.setAttribute('aria-label', words); }
    }
    this._show();
  }

  _words(slot) { return slot.assignedNodes().length ? slotText(slot) : slot.textContent.trim(); }

  /* what a <label> does: focus, and press */
  _toControl(e) {
    if (e.target.closest?.('a, button, label[for]') || this._controls.length !== 1) { if (this._controls.length > 1) this.focus(); return; }
    this.focus();
    this.control.click();
  }

  /* ── when a mistake shows ── */
  _edited() { this._changed = true; this._show(); }
  _leave() { if (this._changed) this._left = true; this._show(); }
  _fresh() { this._changed = this._left = false; setTimeout(() => { if (this.isConnected) this._show(); }); }

  _refused(e) {
    if (!this._controls.includes(e.target)) return;
    this._left = true;
    this._show();
    if (!this._asked) return;                                 // a script asked: the browser's own bubble is what it asked for
    e.preventDefault();
    const first = [...(e.target.form?.elements ?? [])].find(c => c.willValidate && !c.validity.valid);
    if (first === e.target) { e.target.focus(); this.scrollIntoView({ block: 'nearest' }); }
  }

  _show() {
    const { error, notes, hint, count } = this._els;
    const bad = this._left ? this._controls.filter(c => c.willValidate && !c.validity.valid) : [];
    const told = this.getAttribute('error') || '', own = bad.length ? this._explain(bad[0]) : '';
    /* one of ours says what the page told it */
    this._said = this._controls.map(c => (inform(c) && typeof c.error === 'string' ? c.error : '')).find(Boolean) || '';
    const message = told || this._said || own;
    if (message !== this._message) {
      this._message = message;
      writeError(error, message);
    }
    setState(this._internals, 'invalid', !!message);
    this._number(count);
    notes.classList.toggle('on', !!message || !hint.hidden || !count.hidden);
    /* what the control says about itself: a message it shows too would be heard twice */
    const max = this._max(), limit = !count.hidden && max ? `Up to ${max} characters.` : '';
    const words = [message === this._said ? '' : message, hint.hidden ? '' : this._words(this._hintSlot), limit].filter(Boolean).join(' ');
    const group = this._controls.length > 1;
    if (group) this._internals.ariaDescription = words;
    for (const c of this._controls) {
      this._write(c, 'aria-description', group ? '' : words);
      this._write(c, 'aria-invalid', bad.includes(c) || (told && c === this._controls[0]) ? 'true' : '');
    }
  }

  _explain(c) {
    const own = this._say ? this._say(c.validity, c) : c.validity.valueMissing ? '' : this.getAttribute('invalid-message');
    return own || c.validationMessage;
  }

  /* only what we wrote ourselves is taken away again */
  _write(c, name, value) {
    const ours = (this._wrote ||= new WeakMap()).get(c) ?? {};
    if (value) { if (c.getAttribute(name) !== value) c.setAttribute(name, value); ours[name] = true; } else if (ours[name]) { c.removeAttribute(name); ours[name] = false; }
    this._wrote.set(c, ours);
  }

  /* ── characters ── */
  _max() { return Math.max(0, parseInt(this._controls[0]?.getAttribute('maxlength'), 10) || 0); }
  _number(count) {
    const on = this.hasAttribute('count') && this._controls.length === 1;
    count.hidden = !on;
    if (!on) return;
    const n = String(this._controls[0].value ?? '').length, max = this._max(), left = max - n, near = max > 0 && left <= Math.max(10, max * 0.1);
    count.textContent = max ? `${n} / ${max}` : String(n);
    count.classList.toggle('near', near && left >= 0);
    count.classList.toggle('over', max > 0 && left < 0);
  }
}

customElements.define('forgo-form-field', ForgoFormField);
