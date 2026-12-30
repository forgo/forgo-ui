import { ForgoPinInput } from '../../src/components/pin-input/pin-input.js';
import { suite } from '../harness/core.js';
import { a11yContract, disabledContract, formControlContract, lifecycleContract, upgradeContract } from '../harness/conformance.js';

const entry = h => h.shadowRoot.querySelector('.entry');
const boxes = h => [...h.shadowRoot.querySelectorAll('.box')];
const shown = h => boxes(h).map(b => b.textContent || '_').join('');
const at = h => boxes(h).findIndex(b => b.classList.contains('on'));
/* the field lies over the boxes: a click at a box lands on it */
const press = (user, h, i) => { const b = boxes(h)[i].getBoundingClientRect(), r = entry(h).getBoundingClientRect(); return user.click(entry(h), { position: { x: b.left + b.width / 2 - r.left, y: r.height / 2 } }); };
const markup = (a = '') => `<forgo-pin-input ${a}></forgo-pin-input>`;
const paste = (h, text) => { const data = new DataTransfer(); data.setData('text', text); entry(h).dispatchEvent(Object.defineProperty(new Event('paste', { bubbles: true, cancelable: true }), 'clipboardData', { value: data })); };

suite('forgo-pin-input', api => {
  const { test, each } = api;
  upgradeContract(api, { cls: ForgoPinInput, props: { value: '123' }, read: el => el.value });
  disabledContract(api, { markup: a => markup(`aria-label="Code" ${a}`), part: entry, state: h => h.value, form: { name: 'c', valueAttrs: 'value="123456"' } });
  formControlContract(api, {
    markup, name: 'code', restore: { state: '654321', value: '654321' },
    initial: { attrs: 'value="123456"', value: '123456' },
    change: async ({ user }, h) => { await press(user, h, 0); await user.type('9'); }, changed: '923456',
    label: entry, required: { attrs: 'required' },
  });
  a11yContract(api, { variants: { empty: markup('aria-label="Code"'), full: markup('aria-label="Code" value="123456" group="3"'), masked: markup('aria-label="Code" mask value="12"') }, part: entry, role: 'textbox', name: 'Code', focusVisible: false });
  lifecycleContract(api, { markup: markup('aria-label="Code"'), works: async ({ user, expect }, h) => { h.value = ''; await user.click(h); await user.type('1'); await expect(() => h.value).toBe('1'); } });

  test('typing fills one box after another; complete and change fire once, at the last', async ({ mount, user, expect }) => {
    const h = await mount(markup('aria-label="Code" length="4"')), said = [];
    for (const type of ['input', 'complete', 'change']) h.addEventListener(type, e => said.push(type + (e.detail?.value ?? '')));
    await user.click(h);
    await expect(() => at(h)).toBe(0);
    await user.type('12');
    await expect(() => [shown(h), at(h), h.complete]).toEqual(['12__', 2, false]);
    await user.type('x-3 4');                                              // what doesn't count isn't typed
    await expect(() => [shown(h), at(h), h.complete, h.value]).toEqual(['1234', 3, true, '1234']);
    await expect(() => said).toEqual(['input', 'input', 'input', 'input', 'complete1234', 'change']);
  });

  test('focus shows on the box you are at', async ({ mount, user, expect }) => {
    const h = await mount(markup('aria-label="Code" value="12"'));
    await user.press('Tab');
    await expect(() => [at(h) >= 0, boxes(h).filter(b => getComputedStyle(b).boxShadow !== 'none').length]).toEqual([true, 1]);
  });

  test('keys: move between boxes, replace, delete', async ({ mount, user, expect }) => {
    const h = await mount(markup('aria-label="Code" value="12345"'));
    await press(user, h, 1);
    await expect(() => at(h)).toBe(1);
    await user.type('9');
    await expect(() => [h.value, at(h)]).toEqual(['19345', 2]);
    await user.press('ArrowLeft');
    await user.press('ArrowLeft');
    await expect(() => at(h)).toBe(0);
    await user.press('End');
    await expect(() => at(h)).toBe(5);
    await user.press('Backspace');
    await user.press('Backspace');
    await expect(() => [h.value, at(h)]).toEqual(['193', 3]);
    await user.press('Home');
    await user.press('Backspace');
    await expect(() => [h.value, at(h)]).toEqual(['93', 0]);
  });

  test('paste: a whole code starts at the first box wherever you are; a piece goes where you are; a message gives its code', async ({ mount, user, expect }) => {
    const h = await mount(markup('aria-label="Code" value="1234"'));
    await press(user, h, 3);
    paste(h, '482-913');
    await expect(() => [h.value, at(h)]).toEqual(['482913', 5]);
    await press(user, h, 2);
    paste(h, '77');
    await expect(() => [h.value, at(h)]).toEqual(['487713', 4]);
    paste(h, 'Order 99887766. Your code is 555 010, valid for ten minutes.');
    await expect(() => h.value).toBe('555010');
    paste(h, 'nothing to see');
    await expect(() => h.value).toBe('555010');
  });

  test('autofill puts the whole thing in at once', async ({ mount, expect }) => {
    const h = await mount(markup('aria-label="Code"'));
    let done = 0;
    h.addEventListener('complete', () => done++);
    entry(h).value = 'G-482913';
    entry(h).dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertReplacementText' }));
    await expect(() => [h.value, done]).toEqual(['482913', 1]);
    await expect(() => [entry(h).getAttribute('autocomplete'), entry(h).inputMode]).toEqual(['one-time-code', 'numeric']);
  });

  test('auto-submit sends the form when it is full; Enter always does; preventDefault stops it', async ({ mount, user, fixture, expect }) => {
    await mount(`<forgo-pin-input name="c" length="3" auto-submit aria-label="Code"></forgo-pin-input>`, { form: true });
    const h = fixture.form.querySelector('forgo-pin-input');
    let sent = 0;
    fixture.form.addEventListener('submit', e => { e.preventDefault(); sent++; });
    await user.click(h);
    await user.type('123');
    await expect(() => sent).toBe(1);
    await user.press('Enter');
    await expect(() => sent).toBe(2);
    h.addEventListener('complete', e => e.preventDefault());
    await user.press('Backspace');
    await user.type('4');
    await expect(() => [h.value, sent]).toEqual(['124', 2]);
  });

  test('half a code is an error only once you leave; setError selects it and goes when you type', async ({ mount, user, expect }) => {
    await mount(`${markup('aria-label="Code" length="4"')}<button>after</button>`);
    const h = document.querySelector('forgo-pin-input');
    await user.click(h);
    await user.type('12');
    await expect(() => [h.matches(':state(invalid)'), h.checkValidity(), h.validity.tooShort]).toEqual([false, false, true]);
    await user.press('Tab');
    await expect(() => h.matches(':state(invalid)')).toBe(true);
    await press(user, h, 2);
    await user.type('34');
    await expect(() => [h.matches(':state(invalid)'), h.checkValidity()]).toEqual([false, true]);
    h.setError('Expired');
    await expect(() => [h.validationMessage, entry(h).getAttribute('aria-invalid'), h.shadowRoot.querySelector('.field-error').textContent]).toEqual(['Expired', 'true', 'Expired']);
    await user.type('9');
    await expect(() => [h.value, h.checkValidity(), h.validity.customError]).toEqual(['9', false, false]);
  });

  test('letters, capitals, mask, groups and length, changed live', async ({ mount, user, expect }) => {
    const h = await mount(markup('aria-label="Code" characters="any" uppercase length="8" group="4"'));
    await user.click(h);
    await user.type('ab1-c');
    await expect(() => [h.value, boxes(h).filter(b => b.classList.contains('last')).length]).toEqual(['AB1C', 1]);
    h.setAttribute('mask', '');
    await expect(() => shown(h)).toBe('••••____');
    h.setAttribute('length', '3');
    await expect(() => [h.value, boxes(h).length]).toEqual(['AB1', 3]);
    h.removeAttribute('characters');
    h.value = '7x8';
    await expect(() => h.value).toBe('78');
  });

  test('right to left: the code still reads left to right', async ({ mount, expect }) => {
    const box = await mount(`<div dir="rtl">${markup('aria-label="Code" value="12"')}</div>`), h = box.firstElementChild;
    await expect(() => boxes(h)[0].getBoundingClientRect().left < boxes(h)[1].getBoundingClientRect().left).toBe(true);
  });

  each([['320px', 12], ['200px', 6]].map(([width, length]) => ({ width, length })), r => `${r.length} boxes shrink to fit ${r.width}`, async ({ mount, expect }, { width, length }) => {
    const box = await mount(`<div style="width:${width}">${markup(`aria-label="Code" length="${length}"`)}</div>`);
    await expect(() => box.scrollWidth <= box.clientWidth).toBe(true);
  });
});
