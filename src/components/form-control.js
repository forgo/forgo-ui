/**
 * FormControl — what every form-associated component extends. Apart from base.js, so that a
 * component that's in no form doesn't pay for it.
 */
import { ForgoBase, reflect } from './base.js';
import { showInvalid } from '../shared/describe.js';
import { errorStyles, ownError } from '../shared/field-error.js';

/* ── Form controls ───────────────────────────────────────────────────
   Every form-associated component extends this: ElementInternals, and the
   API a native control has (form, name, validity, checkValidity…). The
   component keeps its own formResetCallback / formStateRestoreCallback /
   formDisabledCallback and calls setFormValue + setValidity itself. */
export class FormControl extends ForgoBase {
  static formAssociated = true;

  constructor() {
    super();
    this._internals = this.attachInternals();
    this._ownError = ownError(this, this._internals);
  }

  createShadow(componentStyles, opts) { return super.createShadow([componentStyles, errorStyles].flat(), opts); }

  /* what's wrong, said by the page (shared/field-error.js): by attribute, or setError() until clearError() */
  get error() { return this._ownError.text; }
  set error(v) { reflect(this, 'error', v); }
  setError(message) { this._ownError.set(message); }
  clearError() { this._ownError.set(''); }

  get form() { return this._internals.form; }
  get labels() { return this._internals.labels; }
  get name() { return this.getAttribute('name') || ''; }
  set name(v) { this.setAttribute('name', v); }
  get disabled() { return this.hasAttribute('disabled'); }
  set disabled(v) { this.toggleAttribute('disabled', !!v); }
  get required() { return this.hasAttribute('required'); }
  set required(v) { this.toggleAttribute('required', !!v); }
  get validity() { return this._internals.validity; }
  get validationMessage() { return this._internals.validationMessage; }
  get willValidate() { return this._internals.willValidate; }
  checkValidity() { return this._internals.checkValidity(); }
  reportValidity() { return this._internals.reportValidity(); }

  /**
   * One validity ladder result → validity (anchored to the inner control),
   * aria-invalid and :state(invalid). `valueMissing` alone (an untouched
   * required field) isn't shown as an error — like native :user-invalid.
   */
  _applyValidity(flags, message, anchor) {
    this._internals.setValidity(message ? flags : {}, message || '', anchor);
    const invalid = !!message && !flags.valueMissing;
    showInvalid(this, this._internals, anchor, invalid);
    return invalid;
  }

  /** Fire `change` when the committed value moved (blur, Enter, pick…). */
  _commitChange(value) {
    if (this._committed === value) return false;
    this._committed = value;
    this.dispatchEvent(new Event('change', { bubbles: true }));
    return true;
  }

  /**
   * Properties set before the first build (createElement → el.value = x →
   * append): components build in connectedCallback and apply the attribute
   * default there, which would overwrite the property. Setters park the value
   * (`if (this._early('value', v)) return;`) and the first build replays it
   * after applying defaults (`this._replayEarly()`) — the property wins, as for
   * native elements. Components flag their first build with `_built`.
   */
  _early(name, v) {
    if (this._built) return false;
    (this._earlyProps ||= new Map()).set(name, v);
    return true;
  }

  _replayEarly() {
    const props = this._earlyProps;
    this._earlyProps = null;
    if (props) for (const [k, v] of props) this[k] = v;
  }

  /** Mirror `required` onto the inner control for AT. */
  _syncRequired(target) {
    if (this.required) target.setAttribute('aria-required', 'true');
    else target.removeAttribute('aria-required');
  }
}
