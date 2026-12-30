import { ForgoPhoneInput } from '../../src/components/phone-input/phone-input.js';
import { suite } from '../harness/core.js';
import { a11yContract, disabledContract, formControlContract, lifecycleContract, upgradeContract } from '../harness/conformance.js';

const entry = h => h.shadowRoot.querySelector('.field');
const button = h => h.shadowRoot.querySelector('.country');
const search = h => h.shadowRoot.querySelector('.forgo-combo-search input');
const rows = h => [...h.shadowRoot.querySelectorAll('.forgo-combo-option')];
const names = h => rows(h).map(r => r.querySelector('.name').textContent);
const markup = (a = '') => `<forgo-phone-input ${/country=/.test(a) ? '' : 'country="GB"'} locale="en" ${a}></forgo-phone-input>`;
const named = (a = '') => markup(`aria-label="Phone" ${a}`);
const opened = async ({ expect }, h) => { h.show(); await expect(() => h.shadowRoot.activeElement === search(h)).toBe(true); };
const invalid = h => h.matches(':state(invalid)');
const paste = (h, text) => { const f = entry(h); f.focus(); f.setSelectionRange(0, f.value.length); f.setRangeText(text, 0, f.value.length, 'end'); f.dispatchEvent(new InputEvent('input', { bubbles: true, composed: true, inputType: 'insertFromPaste' })); };

suite('forgo-phone-input', api => {
  const { test, each } = api;
  upgradeContract(api, { cls: ForgoPhoneInput, attrs: { country: 'GB' }, props: { value: '+442079460958' }, read: el => el.value });
  disabledContract(api, { markup: a => named(a), part: entry, state: h => h.text, open: opened, isOpen: h => h.open, form: { name: 'p', valueAttrs: 'value="+442079460958"' } });
  formControlContract(api, {
    markup, name: 'phone', restore: { state: 'FR|06 12 34 56 78', value: '+33612345678' },
    initial: { attrs: 'value="+442079460958"', value: '+442079460958' },
    change: async ({ user }, h) => { h.value = ''; await user.click(entry(h)); await user.type('07400123456'); }, changed: '+447400123456',
    label: entry, required: { attrs: 'required' },
  });
  a11yContract(api, { variants: { empty: named(), full: named('value="+442079460958"'), split: named('format="split" value="+442079460958"'), one: named('countries="GB"') }, part: entry, role: 'textbox', name: 'Phone' });
  lifecycleContract(api, { markup: named(), open: opened, isOpen: h => h.open, works: async ({ user, expect }, h) => { h.value = ''; await user.click(entry(h)); await user.type('07400123456'); await expect(() => h.value).toBe('+447400123456'); } });

  test('typing groups the number; the form gets E.164, and nothing before it is a number', async ({ mount, user, expect }) => {
    const h = await mount(named('country="US"'));
    await user.click(entry(h));
    await user.type('41555526');
    await expect(() => [h.value, invalid(h), h.checkValidity()]).toEqual(['', false, false]);
    await user.type('71');
    await expect(() => [h.text, h.value, h.phone.national, h.checkValidity()]).toEqual(['(415) 555-2671', '+14155552671', '4155552671', true]);
  });

  test('a + finds the country, says so once, and leaving writes it as at home', async ({ mount, user, expect }) => {
    await mount(`${named('country="US"')}<button>after</button>`);
    const h = document.querySelector('forgo-phone-input'), said = [];
    h.addEventListener('country-change', e => said.push(`${e.detail.country} ${e.detail.code}`));
    h.addEventListener('change', () => said.push(`change ${h.value}`));
    await user.click(entry(h));
    await user.type('+442079460958');
    await expect(() => [h.text, h.country]).toEqual(['+44 20 7946 0958', 'GB']);
    await user.press('Tab');
    await expect(() => [h.text, said]).toEqual(['020 7946 0958', ['GB 44', 'change +442079460958']]);
  });

  test('what autofill and paste put in at once is read whole', async ({ mount, expect }) => {
    const h = await mount(named('country="US"'));
    paste(h, '+61 412 345 678');
    await expect(() => [h.country, h.value]).toEqual(['AU', '+61412345678']);
    paste(h, 'Call me: +44 (0)20 7946-0958');
    entry(h).blur();
    await expect(() => [h.country, h.value, h.text]).toEqual(['GB', '+442079460958', '020 7946 0958']);
    await expect(() => [entry(h).autocomplete, entry(h).inputMode, entry(h).type]).toEqual(['tel', 'tel', 'tel']);
  });

  test('typing in the middle keeps the caret behind its digit', async ({ mount, user, expect }) => {
    const h = await mount(named('country="US" value="+14155552671"'));
    entry(h).focus();
    entry(h).setSelectionRange(3, 3);                          // (41|5
    await user.press('Backspace');
    await user.type('2');
    await expect(() => [h.text, entry(h).selectionStart]).toEqual(['(425) 555-2671', 3]);
  });

  test('deleting a space or bracket takes the digit behind it, both ways', async ({ mount, user, expect }) => {
    const h = await mount(named('value="+442079460958"'));     // 020 7946 0958
    entry(h).focus();
    entry(h).setSelectionRange(4, 4);
    await user.press('Backspace');
    await expect(() => h.text.replace(/\D/g, '')).toBe('0279460958');
    h.value = '+442079460958';
    entry(h).setSelectionRange(3, 3);
    await user.press('Delete');
    await expect(() => h.text.replace(/\D/g, '')).toBe('0209460958');
  });

  test('undo and redo work, though the field is written to', async ({ mount, user, expect }) => {
    const h = await mount(named('country="US" value="+14155552671"'));
    paste(h, '+442079460958');
    await expect(() => h.country).toBe('GB');
    await user.press('Control+z');
    await expect(() => [h.text, h.country, h.value]).toEqual(['(415) 555-2671', 'US', '+14155552671']);
    await user.press('Control+Shift+z');
    await expect(() => [h.country, h.value]).toEqual(['GB', '+442079460958']);
  });

  test('another country: the same digits, never lost; a written code becomes the new one', async ({ mount, user, expect }) => {
    const h = await mount(named('country="US"')), said = [];
    for (const t of ['input', 'change', 'country-change']) h.addEventListener(t, () => said.push(t));
    await user.click(entry(h));
    await user.type('612345678');
    await expect(() => said.filter(t => t === 'input').length).toBe(9);
    said.length = 0;
    await user.click(button(h));
    await expect(() => h.open).toBe(true);
    await expect(() => h.shadowRoot.activeElement === search(h)).toBe(true);
    await user.type('france');
    await user.press('Enter');
    await expect(() => [h.open, h.country, h.value, h.shadowRoot.activeElement === entry(h)]).toEqual([false, 'FR', '+33612345678', true]);
    await expect(() => said.filter(t => t !== 'change')).toEqual(['country-change', 'input']);
    h.value = '+33612345678';
    h.setAttribute('format', 'international');
    h.country = 'DE';
    await expect(() => h.text.startsWith('+49')).toBe(true);
    await expect(() => h.text.replace(/\D/g, '')).toBe('49612345678');
  });

  each([['+44', 'United Kingdom'], ['44', 'United Kingdom'], ['uk', 'United Kingdom'], ['cote', 'Côte d’Ivoire'], ['usa', 'United States'], ['holland', 'Netherlands'], ['ch', 'Chad']].map(([q, want]) => ({ q, want })),
    r => `the list finds "${r.q}"`, async ({ mount, user, expect }, r) => {
      const h = await mount(named());
      h.show();
      await expect(() => h.shadowRoot.activeElement === search(h)).toBe(true);
      await user.type(r.q);
      await expect(() => names(h).includes(r.want)).toBe(true);
    });

  test('preferred ones come first, and countries keeps to its own', async ({ mount, expect }) => {
    const h = await mount(named('preferred="IE GB"'));
    h.show();
    await expect(() => names(h).slice(0, 3)).toEqual(['Ireland', 'United Kingdom', 'Afghanistan']);
    h.hide();
    h.setAttribute('countries', 'US CA MX');
    h.removeAttribute('preferred');
    h.show();
    await expect(() => names(h)).toEqual(['Canada', 'Mexico', 'United States']);
    await expect(() => h.country).toBe('US');
    h.hide();
    h.value = '+442079460958';
    await expect(() => [h.value, h.checkValidity(), h.country]).toEqual(['', false, 'US']);
    h.value = '+16045550100';
    await expect(() => [h.value, h.country]).toEqual(['+16045550100', 'CA']);
  });

  test('one country: nothing to choose, and nothing opens', async ({ mount, user, expect }) => {
    const h = await mount(named('countries="GB"'));
    await user.click(button(h));
    h.show();
    await expect(() => [h.open, button(h).disabled, h.country]).toEqual([false, true, 'GB']);
  });

  each([
    { format: 'national', text: '020 7946 0958', code: false }, { format: 'international', text: '+44 20 7946 0958', code: false }, { format: 'split', text: '20 7946 0958', code: true },
  ], r => `format ${r.format}`, async ({ mount, expect }, r) => {
    const h = await mount(named(`format="${r.format}" value="02079460958"`));
    await expect(() => [h.text, !!button(h).querySelector('.code'), h.value]).toEqual([r.text, r.code, '+442079460958']);
    await expect(() => button(h).getAttribute('aria-label')).toBe('Country: United Kingdom, +44');
  });

  test('what is wrong shows after leaving, goes as soon as it is right, and in your words', async ({ mount, user, expect }) => {
    await mount(`${named()}<button>after</button>`);
    const h = document.querySelector('forgo-phone-input');
    h.messages = { 'too-short': p => `Too short: ${p.national}` };
    await user.click(entry(h));
    await user.type('0740012345');
    await expect(() => [invalid(h), h.validity.tooShort]).toEqual([false, true]);
    await user.press('Tab');
    await expect(() => [invalid(h), h.validationMessage, entry(h).getAttribute('aria-invalid')]).toEqual([true, 'Too short: 740012345', 'true']);
    await user.click(entry(h));
    await user.press('End');
    await user.type('6');
    await expect(() => [invalid(h), h.checkValidity()]).toEqual([false, true]);
  });

  test('check: a length that fits is enough, unless you want more or less', async ({ mount, expect }) => {
    const h = await mount(named('country="US" value="0000000000"'));
    await expect(() => h.checkValidity()).toBe(true);
    h.setAttribute('check', 'range');
    await expect(() => [h.checkValidity(), h.validity.patternMismatch, h.value]).toEqual([false, true, '']);
    h.setAttribute('check', 'none');
    h.value = '23';
    await expect(() => [h.checkValidity(), h.value]).toEqual([true, '+123']);
  });

  test('half a number to start with is grouped, kept, and only called wrong later', async ({ mount, expect }) => {
    const h = await mount(named('value="0740012345"'));
    await expect(() => [h.text, h.value, h.validity.tooShort, invalid(h)]).toEqual(['07400 12345', '', true, false]);
  });

  test('an extension: refused by name, or kept if allowed', async ({ mount, expect }) => {
    const h = await mount(named('country="US" value="415 555 2671 ext. 12"'));
    await expect(() => [h.value, h.validationMessage]).toEqual(['', 'Please leave out the extension.']);
    h.setAttribute('extensions', '');
    await expect(() => [h.value, h.checkValidity()]).toEqual(['+14155552671;ext=12', true]);
  });

  test('setError holds until people type', async ({ mount, user, expect }) => {
    const h = await mount(named('value="+442079460958"'));
    h.setError('We couldn’t reach that number.');
    await expect(() => [h.validationMessage, invalid(h), h.shadowRoot.querySelector('.field-error').textContent]).toEqual(['We couldn’t reach that number.', true, 'We couldn’t reach that number.']);
    await user.click(entry(h));
    await user.press('End');
    await user.press('Backspace');
    await expect(() => [h.validity.customError, invalid(h)]).toEqual([false, false]);
  });

  test('keys: Alt+↓ opens from the field, Escape goes back to it, Enter sends the form', async ({ mount, user, fixture, expect }) => {
    await mount(named('name="p" value="+442079460958"'), { form: true });
    const h = fixture.form.querySelector('forgo-phone-input');
    let sent = 0;
    fixture.form.addEventListener('submit', e => { e.preventDefault(); sent++; });
    entry(h).focus();
    await user.press('Alt+ArrowDown');
    await expect(() => h.open).toBe(true);
    await expect(() => h.shadowRoot.activeElement === search(h)).toBe(true);
    await user.press('Escape');
    await expect(() => [h.open, h.shadowRoot.activeElement === entry(h)]).toEqual([false, true]);
    await user.press('Enter');
    await expect(() => sent).toBe(1);
  });

  test('Tab in the list goes on to the number, Shift+Tab back to the button; both close it', async ({ mount, user, expect }) => {
    const h = await mount(named());
    for (const [keys, to] of [['Tab', entry], ['Shift+Tab', button]]) {
      await opened({ expect }, h);
      await user.press(keys);
      await expect(() => [h.open, h.shadowRoot.activeElement === to(h)]).toEqual([false, true]);
    }
  });

  test('flags: letters on request, and your own', async ({ mount, expect }) => {
    const h = await mount(named('no-flags'));
    await expect(() => button(h).querySelector('.flag').textContent).toBe('GB');
    h.renderFlag = c => Object.assign(document.createElement('i'), { textContent: c.toLowerCase() });
    await expect(() => button(h).querySelector('i').textContent).toBe('gb');
  });

  test('a placeholder that follows the country, names in the page’s language', async ({ mount, expect }) => {
    const h = await mount('<forgo-phone-input aria-label="P" country="GB" locale="de" example></forgo-phone-input>');
    await expect(() => entry(h).placeholder).toBe('07400 123456');
    h.country = 'US';
    await expect(() => [entry(h).placeholder, button(h).getAttribute('aria-label')]).toEqual(['(201) 555-0123', 'Country: Vereinigte Staaten, +1']);
  });

  test('right to left: the button is on the right, the number still reads from the left', async ({ mount, expect }) => {
    const box = await mount(`<div dir="rtl">${named('value="+442079460958"')}</div>`), h = box.querySelector('forgo-phone-input');
    await expect(() => [button(h).getBoundingClientRect().left > entry(h).getBoundingClientRect().left, getComputedStyle(entry(h)).direction, getComputedStyle(entry(h)).textAlign]).toEqual([true, 'ltr', 'right']);
  });
});
