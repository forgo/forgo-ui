/**
 * A phone number, from anywhere, written the way people write theirs.
 *
 *   <forgo-phone-input name="phone" aria-label="Phone"></forgo-phone-input>
 *   <forgo-phone-input name="phone" country="GB" preferred="GB IE" required></forgo-phone-input>
 *   <forgo-phone-input name="phone" countries="US CA" format="split" value="+14155552671"></forgo-phone-input>
 *
 * One field: spaces, brackets, the 0 of home, a pasted +44…, the browser's autofill and 1-800-FLOWERS all work. A number with a + finds
 * its country by itself; one without belongs to the country in the button, which starts where the visitor's
 * language is from. Choosing another country never changes the digits. The form gets one unambiguous text, +442079460958
 * (E.164), or nothing while it isn't a number yet.
 *
 * What's wrong shows when people leave the field, not while they type, and goes as soon as it's right. By default
 * only the length has to fit, so a new range of numbers isn't turned away. check="range" is as strict as can be once
 * forgo-ui/shared/phone-rules.js is imported: it knows every range in use, and what it's for.
 * The same reading and writing without a field: shared/phone.js.
 *
 * @tag forgo-phone-input
 * @wraps input
 * @attr {string} value - The number, best with its + (+442079460958); without, it's the country's. Also the reset default (not the native value). What’s typed is `text`.
 * @attr {string} country - The country to start with, in two letters (GB). By default the one in the visitor's language settings.
 * @attr {string} countries - Only these, in two letters each ("US CA MX"). With just one there's nothing to choose.
 * @attr {string} preferred - These first in the list ("GB IE").
 * @attr {'national'|'international'|'split'} [format=national] - How it's written: as at home (020 7946 0958), with the code (+44 20 7946 0958), or the code by the flag and the rest in the field.
 * @attr {'length'|'range'|'none'} [check=length] - What a number has to pass: a length its country has, being in a range in use, or nothing.
 * @attr {boolean} extensions - Allow an extension ("ext. 12"). The value then ends in ";ext=12", as in a tel: link.
 * @attr {boolean} no-flags - Letters instead of flags. Where the visitor's fonts have no flags that happens by itself.
 * @attr {boolean} example - Show a number of the chosen country as the placeholder.
 * @attr {string} locale - Language of the countries' names. By default the page's.
 * @attr {string} placeholder - Native: Placeholder text.
 * @attr {string} [autocomplete=tel] - Native: Autofill hint ("work tel", "off").
 * @attr {boolean} readonly - Native: Read-only.
 * @attr {'sm'|'md'|'lg'} [size=md] - Size on the shared control scale (not the native size).
 * @attr {string} width - Fixed width ("200" = px, or any CSS length); fields fill their container by default (not the native width).
 * @attr {string} popup-width - The list's width: "match" the field, "content", or a length ("320", "20rem"). By default the field's, at least 18rem.
 * @attr {string} name - Native: Form field name.
 * @attr {boolean} required - Native: Must have a value to submit.
 * @attr {boolean} disabled - Native: Disabled (also via <fieldset disabled>).
 * @attr {boolean} open - The list of countries is open (set it, or use show() / hide()).
 * @prop {string} value - The number as +442079460958; '' while it isn't one. Set it in any form.
 * @prop {string} text - What's in the field, as written.
 * @prop {string|null} country - The country chosen or found, in two letters.
 * @prop {object} phone - Everything known about it: { country, code, national, extension, e164, error, kind } (shared/phone.js).
 * @prop {object} messages - Your words for what's wrong, by error: { 'too-short': phone => '…' }, or plain text.
 * @prop {Function|null} renderFlag - (country) → Node | string | null: your own flags; null for the usual one.
 * @prop {boolean} open - The list of countries is open.
 * @prop {HTMLFormElement|null} form - The owning form.
 * @method show() - Open the list of countries.
 * @method hide() - Close it.
 * @method toggle(force?) - Open or close it.
 * @method setError(message) - Show an error of yours and mark it invalid, until people type (also clearError()).
 * @method checkValidity() - Validity, like native controls (also reportValidity()).
 * @event input - Typing, or a country chosen.
 * @event change - Committed (leaving the field, Enter, a country chosen).
 * @event country-change - Another country, chosen or found in the number; detail { country, code }.
 * @event error-change - setError() or clearError() was called (bubbles; detail { message }).
 * @event open - The list opened (doesn't bubble).
 * @event close - The list closed (doesn't bubble).
 * @internal-event search
 * @csspart country - The button with the flag.
 * @csspart field - The text field.
 */
import { FormControl, css, implicitSubmit, isDisabled, syncLabel, syncWidth } from '../base.js';
import { ForgoListbox } from '../select/listbox.js';
import { renderIcon } from '../icon/registry.js';
import { setContent } from '../../shared/content.js';
import { describedBy, showInvalid } from '../../shared/describe.js';
import { flagMark, flagsShow, flagStyles } from '../../shared/flag.js';
import { popupWidth } from '../../shared/floating-controller.js';
import { edge, field } from '../../shared/kinds.js';
import { focusInside, hoverBg, rest, text } from '../../shared/look.js';
import { matchContent } from '../../shared/match.js';
import { COUNTRIES, callingCode, examplePhone, formatPhone, groupPhone, placeCaret, readPhone } from '../../shared/phone.js';
import { openAttribute, openOnConnect, popupApi } from '../../shared/popup.js';
import { fieldLine, fieldPad, lineCorner, onLine, space, trim } from '../../shared/shape.js';
import { setState } from '../../shared/states.js';
import { focusIsWithin } from '../../shared/trigger.js';

const H = 'var(--forgo-phone-input-h, var(--_size-h, 32px))';
const RADIUS = `var(--forgo-phone-input-radius, ${field.radius})`;
const TEXT = 'var(--forgo-phone-input-font-size, var(--_size-text, 0.875rem))';
const MUTED = 'var(--forgo-phone-input-placeholder, var(--forgo-fg-muted, light-dark(#66666f, #8a8a94)))';
const styles = css`
  :host { position: relative; display: block; width: 100%; box-sizing: border-box; }
  .control {
    display: flex; align-items: center; box-sizing: border-box; height: ${H};
    border: 0 solid var(--forgo-phone-input-border, ${field.border}); ${edge(field)}
    border-radius: ${lineCorner(RADIUS, H)};
    background: var(--forgo-phone-input-bg, ${field.bg}); box-shadow: ${field.shadow};
    font-size: ${TEXT}; cursor: text;
    transition: border-color var(--forgo-transition, 150ms ease), box-shadow var(--forgo-transition, 150ms ease);
  }
  .control::before { ${fieldLine('0px')} }
  :host([open]) .control { border-color: var(--forgo-phone-input-border-focus, ${field.borderFocus}); }
  .control:has(.field:focus-visible) { border-color: var(--forgo-phone-input-border-focus, ${field.borderFocus}); box-shadow: var(--forgo-phone-input-focus-ring, ${field.ring}); }
  :host(:state(invalid)) .control { border-color: ${rest('danger')}; }
  :host(:state(invalid)) .control:not(:has(.field:focus-visible)) { box-shadow: ${field.shadowInvalid}; }
  :host(:state(invalid)) .control:has(.field:focus-visible) { box-shadow: var(--forgo-phone-input-focus-ring-danger, ${field.ringInvalid}); }
  /* a number reads from left to right in every language; only the row around it turns */
  .field {
    ${onLine} flex: 1; min-width: 0; width: 0; height: 100%; box-sizing: border-box; padding: 0; padding-inline: ${space(6)} ${fieldPad(H, RADIUS)};
    border: 0; outline: none; background: none; direction: ltr; text-align: left;
    color: var(--forgo-phone-input-fg, var(--forgo-fg, light-dark(#18181b, #fafafa))); font: inherit; font-weight: normal; font-variant-numeric: tabular-nums;
  }
  :host(:dir(rtl)) .field { text-align: right; padding-inline: ${fieldPad(H, RADIUS)} ${space(6)}; }
  .field::placeholder { color: ${MUTED}; }
  .country {
    align-self: stretch; flex: none; display: inline-flex; align-items: center; gap: ${space(4)}; margin: 0; padding: 0; padding-inline: ${fieldPad(H, RADIUS)} ${space(4)};
    border: 0; border-radius: inherit; border-start-end-radius: 0; border-end-end-radius: 0; background: none; font: inherit; font-weight: normal; line-height: 1; cursor: pointer;
    color: var(--forgo-phone-input-country-fg, var(--forgo-fg-2, light-dark(#52525b, #a1a1aa)));
  }
  .country:hover { background: var(--forgo-phone-input-country-bg-hover, ${hoverBg}); }
  .country:focus-visible { ${focusInside()} }
  .country > svg { flex: none; width: 12px; height: 12px; transition: transform var(--forgo-transition, 150ms ease); }
  .country .globe { display: inline-flex; }
  .country .globe svg { width: var(--_size-glyph, 16px); height: var(--_size-glyph, 16px); }
  :host([open]) .country > svg { transform: rotate(180deg); }
  .country .code { ${trim()} direction: ltr; font-variant-numeric: tabular-nums; }
  .country:disabled { cursor: inherit; background: none; }
  :host(:state(one)) .country > svg, :host([readonly]) .country > svg { display: none; }
  .row { flex: 1; min-width: 0; display: flex; align-items: center; gap: ${space(8)}; }
  .row .name { ${trim()} min-width: 0; overflow: clip; text-overflow: ellipsis; white-space: nowrap; }
  .row .code { ${trim()} flex: none; direction: ltr; color: inherit; opacity: 0.75; font-variant-numeric: tabular-nums; }
  .error { position: absolute; top: 100%; inset-inline-start: 0; margin-top: ${space(4)}; color: ${text('danger')}; font-size: var(--forgo-font-size-xs, 0.8125rem); display: none; }
  :host(:state(invalid)) .error:not(:empty) { display: var(--_own-error, block); }
`;

const GLOBE = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20M2 12h20"/></svg>';

/* what else people call a place when they look for it */
const ALSO = { GB: 'UK Britain England Scotland Wales', US: 'USA America', AE: 'UAE Emirates', NL: 'Holland', CZ: 'Czech Republic', MM: 'Burma', CI: 'Ivory Coast', TR: 'Turkey', SZ: 'Swaziland', MK: 'Macedonia', CD: 'DRC Zaire', KR: 'Korea', KP: 'Korea', VA: 'Holy See' };
const NAMES = new Map();
function namesIn(locale) {
  if (!NAMES.has(locale)) { let names; try { names = new Intl.DisplayNames([locale], { type: 'region' }); } catch { names = new Intl.DisplayNames(['en'], { type: 'region' }); } NAMES.set(locale, names); }
  return NAMES.get(locale);
}
/* only a region somebody set counts ("en-GB"); "en" alone says nothing about where they are */
const homeOf = () => { for (const l of navigator.languages ?? []) { try { const { region } = new Intl.Locale(l); if (callingCode(region)) return region; } catch { /* not a language */ } } return null; };
const listed = s => (s || '').toUpperCase().split(/[\s,]+/).filter(c => callingCode(c));

const SAYS = {
  empty: 'Please enter a phone number.',
  'no-country': 'Choose a country, or start with + and its code.',
  'unknown-code': 'No country has that code.',
  'too-short': 'That’s too short for a phone number.',
  'too-long': 'That’s too long for a phone number.',
  'not-in-use': 'That number isn’t in use.',
  'not-accepted': 'Numbers from there aren’t accepted.',
  extension: 'Please leave out the extension.',
};
const FLAGS = { empty: 'valueMissing', 'too-short': 'tooShort', 'too-long': 'tooLong', 'no-country': 'badInput', 'unknown-code': 'badInput', 'not-in-use': 'patternMismatch', 'not-accepted': 'patternMismatch', extension: 'patternMismatch' };

export class ForgoPhoneInput extends FormControl {
  static observedAttributes = ['value', 'country', 'countries', 'preferred', 'format', 'check', 'extensions', 'no-flags', 'example', 'locale', 'placeholder', 'autocomplete', 'readonly', 'required', 'disabled', 'width', 'aria-label', 'open'];

  constructor() {
    super();
    const root = this.createShadow([flagStyles, styles]);
    root.innerHTML =
      '<div class="control">' +
        '<button class="country" part="country" type="button" aria-haspopup="listbox" aria-expanded="false"></button>' +
        '<input class="field" part="field" type="tel" inputmode="tel">' +
      '</div><span class="error" id="error" role="alert"></span>';
    this._control = root.querySelector('.control');
    this._button = root.querySelector('.country');
    this._field = root.querySelector('.field');
    this._error = root.querySelector('.error');
    this._country = null;
    this._past = [];
    this._ahead = [];
  }

  connectedCallback() {
    syncWidth(this);
    openOnConnect(this);
    if (this._built) { this._sync(); return; }
    this._built = true;
    this._start();
    this._replayEarly();

    const f = this._field;
    f.addEventListener('beforeinput', () => { this._was = this._now(); });
    f.addEventListener('input', e => this._typed(e));
    f.addEventListener('change', e => e.stopPropagation());               // ours comes with the finished number
    f.addEventListener('blur', () => this._leave());
    f.addEventListener('keydown', e => this._onKey(e));
    this._button.addEventListener('click', () => this.toggle());
    this._button.addEventListener('keydown', e => { if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && !this.open) { e.preventDefault(); this.show(); } });
    this.addEventListener('click', e => { if (!e.composedPath().some(n => n === this._button || n === f || n === this._listbox?.dropdown)) f.focus(); });
    /* the form was sent, or asked, and this isn't right: say so, unless someone is just typing here */
    this.addEventListener('invalid', () => { if (this.shadowRoot.activeElement !== f && !this._left) { this._left = true; this._sync(); } });
    this._sync();
  }

  disconnectedCallback() { this._listbox?.close(); this._button.setAttribute('aria-expanded', 'false'); }

  attributeChangedCallback(name, old, val) {
    if (name === 'width') { syncWidth(this); return; }
    if (!this._built || old === val || openAttribute(this, name)) return;
    if (name === 'value') this.value = val || '';
    else if (name === 'country') this.country = val;
    else {
      if (['countries', 'preferred', 'locale', 'no-flags'].includes(name)) this._options = null;
      if (name === 'countries' && !this._allows(this._country)) this._setCountry(this._first());
      if (name === 'format') this._write();
      this._sync();
    }
  }

  /* ── form-associated lifecycle ── */
  formDisabledCallback() { if (this._built) this._sync(); }
  formResetCallback() { this.clearError(); this._left = false; this._start(); this._sync(); }
  formStateRestoreCallback(state) {
    if (typeof state !== 'string') return;
    const [, country, written] = /^([A-Z]{2})?\|(.*)$/.exec(state) ?? [];
    if (country) this._setCountry(country);
    this.value = written ?? state;
  }

  /* ── what it holds ── */
  get text() { return this._field.value; }
  get phone() { return this._phone ?? readPhone(this._field.value, { country: this._country }); }
  get value() {
    if (!this._built) return this._earlyProps?.get('value') ?? (this.getAttribute('value') || '');
    const { e164, extension } = this.phone;
    return this._wrong() || !e164 ? '' : e164 + (extension ? `;ext=${extension}` : '');
  }
  set value(v) {
    if (this._early('value', v)) return;
    this._past = []; this._ahead = [];
    this._left = false;
    this._field.value = v == null ? '' : String(v);
    this._read();
    this._write();
    this._committed = this._settled();
    this._last = this._now();
    this._sync();
  }
  get country() { return this._built ? this._country : this._earlyProps?.get('country') ?? (listed(this.getAttribute('country'))[0] || null); }
  set country(v) {
    if (this._early('country', v)) return;
    this._choose(listed(v)[0] ?? this._first());
  }
  get messages() { return this._messages ?? {}; }
  set messages(v) { this._messages = v; if (this._built) this._sync(); }
  get renderFlag() { return this._renderFlag ?? null; }
  set renderFlag(fn) { this._renderFlag = typeof fn === 'function' ? fn : null; this._drawn = null; if (this._built) this._sync(); }

  _start() {
    this._setCountry(this._first());
    this._field.value = this.getAttribute('value') || '';
    this._past = []; this._ahead = [];
    this._read();
    this._write();
    this._committed = this._settled();
    this._last = this._now();
  }
  /* half a number is a change too: something may want to say so */
  _settled() { return this.value || this._field.value; }
  _only() { return listed(this.getAttribute('countries')); }
  _allows(country) { const only = this._only(); return !only.length || only.includes(country); }
  _first() {
    const only = this._only(), want = [listed(this.getAttribute('country'))[0], homeOf()].find(c => c && this._allows(c));
    return want ?? only[0] ?? null;
  }
  _setCountry(country) {
    if (country === this._country) return false;
    this._country = country;
    return true;
  }

  /** Reads what's written, and finds its country if it says one. */
  _read() {
    const p = readPhone(this._field.value, { country: this._country });
    /* half a number says little: +1 could still be Canada, if that's what was chosen */
    const says = p.country?.length === 2 && this._allows(p.country) && (!p.error || p.code !== callingCode(this._country));
    const found = says && this._setCountry(p.country);
    this._phone = readPhone(this._field.value, { country: this._country });
    return found;
  }
  /** Writes it properly, once it's a number. */
  _write() {
    const p = this._phone;
    if (!p.e164 || (p.error && p.error !== 'not-in-use')) { this._field.value = groupPhone(this._field.value, { country: this._country }); return; }
    const how = this.getAttribute('format'), whole = formatPhone(p, how === 'international' || how === 'split' || p.country !== this._country ? 'international' : 'national');
    this._field.value = how === 'split' && p.country === this._country ? whole.replace(`+${p.code} `, '') : whole;
    this._phone = readPhone(this._field.value, { country: this._country });
  }
  _wrong() {
    const { error, country, extension } = this._phone ?? {}, check = this.getAttribute('check');
    if (error === 'empty') return this._field.value.trim() ? 'too-short' : 'empty';
    if (error === 'no-country' || error === 'unknown-code') return error;
    if (this._only().length && !this._allows(country)) return 'not-accepted';
    if (extension && !this.hasAttribute('extensions')) return 'extension';
    if (check === 'none' || (error === 'not-in-use' && check !== 'range')) return null;
    return error;
  }

  /* ── typing ── */
  _now() { return { text: this._field.value, at: this._field.selectionStart ?? 0, country: this._country, end: this._field.selectionEnd ?? 0 }; }
  _typed(e) {
    const was = this._was ?? this._last, f = this._field;                  // autofill doesn't say it's coming
    this._was = null;
    if (e.isComposing) { this._read(); this._sync(); return; }
    /* a space or bracket was deleted, and would come right back: take the digit behind it */
    const digits = s => s.replace(/\D/g, '');
    if (was.at === was.end && digits(was.text) === digits(f.value) && was.text.length === f.value.length + 1 && groupPhone(f.value, { country: this._country }) === was.text) {
      const at = f.selectionStart, back = e.inputType === 'deleteContentBackward', i = back ? f.value.slice(0, at).search(/\d\D*$/) : at + f.value.slice(at).search(/\d/);
      if (i >= 0 && (back || /\d/.test(f.value.slice(at)))) { f.value = f.value.slice(0, i) + f.value.slice(i + 1); f.setSelectionRange(i, i); }
    }
    const quick = e.inputType === 'insertText' && this._lastType === 'insertText' && e.timeStamp - this._lastAt < 700;
    if (!quick) this._past.push(was);
    if (this._past.length > 100) this._past.shift();
    this._ahead = [];
    this._lastType = e.inputType; this._lastAt = e.timeStamp;
    if (this._customError) this.clearError();
    this._found(this._read());
    this._group();
    this._last = this._now();
    this._sync();
  }
  _group() {
    const f = this._field, before = f.value, at = f.selectionStart ?? before.length, after = groupPhone(before, { country: this._country });
    if (after === before) return;
    const caret = placeCaret(before, at, after);
    f.value = after;
    if (this.shadowRoot.activeElement === f) f.setSelectionRange(caret, caret);
    this._phone = readPhone(after, { country: this._country });
  }
  /* writing into a field empties the browser's own undo, so it has ours */
  _undo(from, to) {
    const then = from.pop();
    if (!then) return;
    to.push(this._now());
    this._field.value = then.text;
    this._field.setSelectionRange(then.at, then.end);
    this._lastType = null;
    const moved = this._setCountry(then.country);
    this._read();
    this._found(moved);
    this._sync();
    this.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
  }
  _onKey(e) {
    if (e.isComposing) return;
    const mod = e.metaKey || e.ctrlKey, key = e.key.toLowerCase();
    if (mod && !e.altKey && (key === 'z' || (key === 'y' && !e.shiftKey))) {
      e.preventDefault();
      if (isDisabled(this) || this.hasAttribute('readonly')) return;
      if (key === 'y' || e.shiftKey) this._undo(this._ahead, this._past); else this._undo(this._past, this._ahead);
    } else if (e.key === 'ArrowDown' && e.altKey) { e.preventDefault(); this.show(); }
    else if (e.key === 'Enter' && !e.defaultPrevented) { this._leave(); implicitSubmit(this._internals); }
  }
  _leave() {
    this._read();
    this._write();
    this._left = !!this._field.value;
    this._last = this._now();
    this._sync();
    this._commitChange(this._settled());
  }
  _found(changed) { if (changed) this.dispatchEvent(new CustomEvent('country-change', { bubbles: true, detail: { country: this._country, code: callingCode(this._country) } })); }

  /* ── countries ── */
  _locale() { return this.getAttribute('locale') || this.closest('[lang]')?.lang || document.documentElement.lang || navigator.language || 'en'; }
  _nameOf(country) { return namesIn(this._locale()).of(country); }
  _flag(country) { const own = document.createElement('span'); return setContent(own, this._renderFlag?.(country)) ? own : flagMark(country, { flags: !this.hasAttribute('no-flags') && flagsShow() }); }
  _buildOptions() {
    const only = this._only(), first = listed(this.getAttribute('preferred')).filter(c => this._allows(c)), english = namesIn('en');
    const make = c => { const code = callingCode(c); return { value: c, label: this._nameOf(c), keywords: `+${code} ${code} ${english.of(c)} ${ALSO[c] ?? ''}` }; };
    const { compare } = new Intl.Collator(undefined, { sensitivity: 'base' }), others = (only.length ? only : COUNTRIES).filter(c => !first.includes(c)).map(make).sort((a, b) => compare(a.label, b.label));
    return first.length && others.length ? [{ group: 'Suggested', options: first.map(make) }, { group: 'All countries', options: others }] : [...first.map(make), ...others];
  }
  /* 250 rows nobody may ever ask for: made when they do */
  _listOf() {
    if (!this._listbox) {
      this._listbox = new ForgoListbox(this, v => this._pick(v), {
        box: this._control, searchable: true,
        gap: 'var(--forgo-phone-input-popup-gap, var(--forgo-popup-gap, 0px))',
        width: () => popupWidth(this, 'var(--forgo-phone-input-popup-width, max(var(--_anchor-w), 18rem))'),
        isSelected: v => v === this._country,
        enterMode: () => 'best',
        onClose: () => this._close(), onEscape: () => this._close(this._from ?? this._button),
      });
      /* what's typed to find a country isn't input of this field */
      for (const type of ['input', 'change']) this._listbox.dropdown.addEventListener(type, e => e.stopPropagation());
      /* Tab goes on from between the two: to the number, or back to the button */
      this._listbox.dropdown.addEventListener('keydown', e => { if (e.key === 'Tab') this._close(e.shiftKey ? this._field : this._button); }, { capture: true });
      this._listbox.searchInput.placeholder = 'Country or code';
      this._listbox.searchInput.setAttribute('aria-label', 'Search countries');
      this._listbox.setLabel('Countries');
      this._listbox.renderOption = (o, { match }) => {
        const row = document.createElement('span'), name = document.createElement('span'), code = document.createElement('span');
        row.className = 'row'; name.className = 'name'; code.className = 'code';
        name.append(matchContent(o.label, match));
        code.textContent = `+${callingCode(o.value)}`;
        row.append(this._flag(o.value), name, code);
        return row;
      };
      this._button.setAttribute('aria-controls', this._listbox.dropdown.id);
    }
    if (!this._options) this._listbox.setOptions(this._options = this._buildOptions());
    return this._listbox;
  }
  show() {
    if (!this._built || this.open || isDisabled(this) || this.hasAttribute('readonly') || this._only().length === 1) return;
    this._from = this.shadowRoot.activeElement;
    this._listOf().open();
    this._button.setAttribute('aria-expanded', 'true');
  }
  hide() { if (this.open) this._close(focusIsWithin(this._listbox.dropdown) ? this._from ?? this._button : null); }
  _close(focus) {
    this._listbox?.close();
    this._button.setAttribute('aria-expanded', 'false');
    focus?.focus();
  }
  _pick(country) {
    this._close(this._field);                      // on with the number
    const f = this._field;
    f.setSelectionRange(f.value.length, f.value.length);
    if (country === this._country) return;
    this._past.push(this._now());
    this._choose(country);
    this._found(true);
    this.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
    this._commitChange(this._settled());
  }
  /** Another country, the same digits; a code that was written becomes the new one's. */
  _choose(country) {
    const { national, code } = this.phone, written = this._field.value;
    this._setCountry(country);
    if (country && code && /^\s*(\+|00)/.test(written)) this._field.value = `+${callingCode(country)}${national}`;
    this._phone = readPhone(this._field.value, { country });
    this._group();
    if (this.shadowRoot.activeElement !== this._field) this._write();
    this._sync();
  }

  /* ── everything that follows from it ── */
  _drawButton() {
    const c = this._country, split = this.getAttribute('format') === 'split' && !/^\s*\+/.test(this._field.value), key = [c, split, this.hasAttribute('no-flags'), this._locale()].join();
    if (key !== this._drawn) {
      this._drawn = key;
      const parts = [];
      if (c) parts.push(this._flag(c)); else { const g = document.createElement('span'); g.className = 'globe'; g.innerHTML = GLOBE; parts.push(g); } // tenet-ok: static SVG constant
      if (c && split) { const code = document.createElement('span'); code.className = 'code'; code.textContent = `+${callingCode(c)}`; parts.push(code); }
      const down = document.createElement('template');
      down.innerHTML = renderIcon('chevron-down'); // tenet-ok: registry SVG
      this._button.replaceChildren(...parts, down.content);
    }
    this._button.setAttribute('aria-label', c ? `Country: ${this._nameOf(c)}, +${callingCode(c)}` : 'Country: none chosen');
  }
  _sync() {
    if (!this._built) return;
    const f = this._field, disabled = isDisabled(this), readonly = this.hasAttribute('readonly'), one = this._only().length === 1;
    f.disabled = disabled;
    f.readOnly = readonly;
    f.autocomplete = this.getAttribute('autocomplete') ?? 'tel';
    f.placeholder = this.getAttribute('placeholder') ?? (this.hasAttribute('example') && this._country ? this._sample() : '');
    this._button.disabled = disabled || readonly || one;
    setState(this._internals, 'one', one);
    if ((disabled || readonly) && this.open) this._close(readonly ? f : null);
    this._drawButton();
    this._syncRequired(f);
    syncLabel(this, this._internals, f);

    const wrong = this._wrong(), said = this.messages[wrong], words = typeof said === 'function' ? said(this.phone) : said ?? SAYS[wrong];
    this._internals.setFormValue(this.value, `${this._country ?? ''}|${f.value}`);
    if (this._customError) this._internals.setValidity({ customError: true }, this._customError, f);
    else if (wrong && (wrong !== 'empty' || this.required)) this._internals.setValidity({ [FLAGS[wrong]]: true }, words, f);
    else { this._internals.setValidity({}); this._left = false; }
    showInvalid(this, this._internals, f, !!this._customError || (!!wrong && wrong !== 'empty' && !!this._left));
  }
  _sample() {
    const how = this.getAttribute('format'), c = this._country;
    return how === 'split' ? examplePhone(c, 'international').replace(`+${callingCode(c)} `, '') : examplePhone(c, how === 'international' ? how : 'national');
  }

  setError(message) {
    this._customError = message;
    this._error.textContent = message;
    describedBy(this._field, 'error', true);
    this._sync();
    this._said(message);
  }
  clearError() {
    if (!this._customError) return;
    this._customError = '';
    this._error.textContent = '';
    describedBy(this._field, 'error', false);
    this._sync();
    this._said('');
  }
  focus(opts) { this._field.focus(opts); }
}

popupApi(ForgoPhoneInput, el => el._listbox?.isOpen);
customElements.define('forgo-phone-input', ForgoPhoneInput);
