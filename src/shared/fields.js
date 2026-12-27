/**
 * Fields — the contract between a component that needs a value from someone (a table's cell, a filter)
 * and the form fields that can give one. Neither knows the other: a table asks for "a field for a
 * date", and gets whichever was introduced for dates, or the browser's own.
 *
 *   useFields({ date: 'forgo-date-picker', number: { tag, load, attrs } })
 *       introduce fields for the whole page (src/fields.js introduces ours). `load` brings the element in when it's first
 *       needed, `attrs` are always set. null goes back to the browser's
 *   loadFields(['date', 'number']) → Promise     have them ready before they're asked for
 *   fieldFor(kind, { label, rules, options, own }) → Field
 *       kind     one of KINDS
 *       rules    { required, min, max, step, pattern, maxlength } as the field understands them: text, ISO dates
 *       options  [{ value, label }] for choice and choices; values may be anything, not only text
 *       own      an element to use instead: it gets the rules it doesn't state itself
 *
 *   field.el          the element: put it in the page
 *   field.value       text; a boolean for boolean; for choice one of the options' values or null, for choices a list
 *   field.error       what's wrong with it now, in the field's words, or ''. Works while it isn't shown, too
 *   field.open        has it a popup open?     field.show()  opens it, if it has one
 *   field.focus(all)  all: what's in it is selected
 *
 * What an element needs to be a field — every one of ours and of the browser's has it (fieldContract in
 * test/harness/conformance.js): `value` as text (`checked` for a boolean), `validity` and
 * `validationMessage` as form controls have them, `change` when it's settled, focus(), and aria-label.
 */
export const KINDS = ['text', 'longtext', 'number', 'date', 'datetime', 'time', 'choice', 'choices', 'boolean'];

const NATIVE = { text: ['input', 'text'], longtext: ['textarea'], number: ['input', 'number'], date: ['input', 'date'], datetime: ['input', 'datetime-local'], time: ['input', 'time'], choice: ['select'], choices: ['select'], boolean: ['input', 'checkbox'] };
const introduced = new Map();

export function useFields(fields) {
  for (const [kind, how] of Object.entries(fields)) {
    if (!KINDS.includes(kind)) throw new Error(`fields: there is no kind "${kind}" (${KINDS.join(', ')})`);
    if (how) introduced.set(kind, typeof how === 'string' ? { tag: how } : how); else introduced.delete(kind);
  }
}

/** A field that doesn't arrive is no disaster: the browser's stands in. */
export function loadFields(kinds) {
  return Promise.all([...new Set(kinds)].map(async kind => {
    const how = introduced.get(kind);
    if (!how || customElements.get(how.tag)) return;
    try { await how.load?.(); } catch (error) { console.warn(`fields: <${how.tag}> didn't load, the browser's own stands in`, error); }
  }));
}

function make(kind) {
  const how = introduced.get(kind);
  if (how && customElements.get(how.tag)) { const el = document.createElement(how.tag); for (const [k, v] of Object.entries(how.attrs ?? {})) el.setAttribute(k, v); return el; }
  const [tag, type] = NATIVE[kind], el = document.createElement(tag);
  if (type) el.type = type;
  if (kind === 'choices') el.multiple = true;
  if (kind === 'longtext') el.rows = 3;
  return el;
}

class Field {
  constructor(kind, { label, rules = {}, options, own }) {
    this.kind = kind;
    this.el = own ?? make(kind);
    const { el } = this, native = !el.localName.includes('-');
    for (const [name, value] of Object.entries(rules)) if (value != null && value !== false && value !== '' && !el.hasAttribute(name)) el.setAttribute(name, value === true ? '' : value);
    if (kind === 'number' && !own && !el.hasAttribute('step')) el.setAttribute('step', 'any');              // else 2.5 is refused
    if (label && !el.hasAttribute('aria-label')) el.setAttribute('aria-label', label);
    /* its own options, if it came with some, have text for values; ours are numbered, so theirs may be anything */
    if ((kind === 'choice' || kind === 'choices') && options && !el.querySelector('option')) {
      this.options = options;
      if (kind === 'choice' && native) el.append(new Option('', ''));                             // nothing chosen yet, or no longer
      el.append(...options.map((o, i) => new Option(o.label ?? String(o.value), String(i))));
    }
    if (kind === 'choice' && native) el.value = '';
  }

  get value() {
    const { el, kind, options } = this;
    if (kind === 'boolean') return !!el.checked;
    if (kind === 'choices') { const list = el.selectedOptions ? [...el.selectedOptions].map(o => o.value) : el.selectedValues ?? String(el.value ?? '').split(',').filter(Boolean); return options ? list.map(v => options[Number(v)]?.value).filter(v => v !== undefined) : [...list]; }
    let v = el.value ?? '';
    if (kind === 'datetime' || kind === 'time') v = v.replace(/(\d\d:\d\d):00(\.0*)?$/, '$1');      // some say the seconds nobody asked for
    return kind !== 'choice' ? String(v) : v === '' ? null : options ? options[Number(v)]?.value ?? null : v;
  }
  set value(v) {
    const { el, kind, options } = this, code = x => (options ? String(options.findIndex(o => o.value === x)) : String(x)), known = x => x !== '-1';
    if (kind === 'boolean') el.checked = !!v;
    else if (kind === 'choices') { const list = (v ?? []).map(code).filter(known); if (el.selectedOptions) for (const o of el.options) o.selected = list.includes(o.value); else el.value = list.join(','); }
    else if (kind === 'choice') el.value = v == null || v === '' || !known(code(v)) ? '' : code(v);
    else el.value = v ?? '';
  }

  get error() {
    const { el } = this;
    if (!el.validity || el.validity.valid) return '';
    return el.validationMessage || 'That isn’t right.';
  }
  set invalid(on) { if (on) this.el.setAttribute('aria-invalid', 'true'); else this.el.removeAttribute('aria-invalid'); }

  get open() { return !!this.el.open; }
  show() { if (typeof this.el.show === 'function') this.el.show(); else try { this.el.showPicker?.(); } catch { /* only after a press */ } }
  focus(all) {
    this.el.focus();
    if (!all) return;
    let a = document.activeElement;
    while (a?.shadowRoot?.activeElement) a = a.shadowRoot.activeElement;
    try { a?.select?.(); } catch { /* nothing to select in it */ }
  }
}

export const fieldFor = (kind, how = {}) => new Field(kind, how);
