import { ForgoPinInput } from '../../src/components/pin-input/pin-input.js';
import { suite } from '../harness/core.js';
import { a11yContract, disabledContract, formControlContract, lifecycleContract, upgradeContract } from '../harness/conformance.js';

const entry = h => h.shadowRoot.querySelector('.entry');
const boxes = h => [...h.shadowRoot.querySelectorAll('.box')];
const shown = h => boxes(h).map(b => b.textContent || '_').join('');
const at = h => boxes(h).findIndex(b => b.classList.contains('on'));
/* the field lies over the boxes: a click at a box lands on it */
const press = (user, h, i) => { const b = boxes(h)[i].getBoundingClientRect(), r = entry(h).getBoundingClientRect(); return user.click(entry(h), { position: { x: b.left + b.width / 2 - r.left, y: r.height / 2 } }); };
/* how it's divided: '3 3', '2-2-2' */
const divided = h => [...h.shadowRoot.querySelectorAll('.line')].map(l => [...l.querySelectorAll('.box, .separator')].map(n => (n.matches('.separator') ? n.textContent : n.matches('.apart') ? '. ' : '.')).join('').replace(/\.+/g, d => d.length)).join('|');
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
    await expect(() => [h.value, divided(h)]).toEqual(['AB1C', '4 4']);
    h.setAttribute('mask', '');
    await expect(() => shown(h)).toBe('••••____');
    h.setAttribute('length', '3');
    await expect(() => [h.value, boxes(h).length]).toEqual(['AB1', 3]);
    h.removeAttribute('characters');
    h.value = '7x8';
    await expect(() => h.value).toBe('78');
  });

  const UUID = '550e8400-e29b-41d4-a716-446655440000';
  each([['group="3"', '3 3', 6], ['group="3" length="9"', '3 3 3', 9], ['group="8-4-4-4-12"', '8-4-4-4-12', 32], ['group="5-" length="15"', '5-5-5', 15], ['group="4 4-4"', '4 4-4', 12], ['group="2/2"', '2/2', 4], ['group="3" length="4"', '3 1', 4], ['length="4"', '4', 4], ['group="40-40"', '40-24', 64], ['group="4-4-\n4-4"', '4-4-|4-4', 16], ['group="4 4\\n4"', '4 4|4', 12], ['group="4-4\n" length="16"', '4-4|4-4', 16]]
    .map(([a, want, n]) => ({ a, want, n })), r => `${r.a.replace('\n', '⏎')}: ${r.want}`, async ({ mount, expect }, { a, want, n }) => {
    const h = await mount(markup(`aria-label="Code" ${a}`));
    await expect(() => [divided(h), boxes(h).length]).toEqual([want, n]);
  });

  test('a UUID: pasted with its dashes or without, in a sentence too; only hexadecimal characters are typed', async ({ mount, user, expect }) => {
    const h = await mount(markup('aria-label="ID" group="8-4-4-4-12" characters="hex"')), bare = UUID.replaceAll('-', '');
    await user.click(h);
    await user.type('g5z-5');
    await expect(() => h.value).toBe('55');
    for (const text of [UUID, bare, `The device is {${UUID}}.`]) {
      h.value = '';
      paste(h, text);
      await expect(() => [h.value, h.complete]).toEqual([bare, true]);
    }
  });

  test('keep-separators: they are in the value and the form, as far as it is typed; live', async ({ mount, user, fixture, expect }) => {
    await mount('<forgo-pin-input name="c" group="2-2-2" keep-separators aria-label="Sort code"></forgo-pin-input>', { form: true });
    const h = fixture.form.querySelector('forgo-pin-input'), sent = () => new FormData(fixture.form).get('c'), said = [];
    h.addEventListener('complete', e => said.push(e.detail.value));
    await user.click(h);
    await user.type('12');
    await expect(() => [h.value, sent(), h.complete]).toEqual(['12', '12', false]);
    await user.type('3');
    await expect(() => [h.value, sent()]).toEqual(['12-3', '12-3']);
    await user.type('456');
    await expect(() => [h.value, sent(), h.complete, said]).toEqual(['12-34-56', '12-34-56', true, ['12-34-56']]);
    h.value = '65-43-21';
    await expect(() => [h.value, shown(h)]).toEqual(['65-43-21', '654321']);
    h.removeAttribute('keep-separators');
    await expect(() => [h.value, sent()]).toEqual(['654321', '654321']);
    fixture.form.reset();
    await expect(() => h.value).toBe('');
  });

  test('all of it is copied as it looks', async ({ mount, expect }) => {
    const h = await mount(markup('aria-label="Code" group="2-2-2" value="123456"')), copy = () => { const data = new DataTransfer(); entry(h).dispatchEvent(Object.defineProperty(new Event('copy', { bubbles: true, cancelable: true }), 'clipboardData', { value: data })); return data.getData('text/plain'); };
    entry(h).focus();
    entry(h).select();
    await expect(copy()).toBe('12-34-56');
    h.setAttribute('mask', '');
    await expect(copy()).toBe('');
  });

  test('a long one goes on to the next line, and each box there can be clicked', async ({ mount, user, expect }) => {
    const wrap = await mount(`<div style="width:420px">${markup(`aria-label="ID" group="8-4-4-4-12" characters="hex" value="${UUID}"`)}</div>`), h = wrap.firstElementChild;
    const line = b => Math.round(b.getBoundingClientRect().top), lines = () => new Set(boxes(h).map(line)).size;
    await expect(() => lines() > 1 && wrap.scrollWidth <= wrap.clientWidth).toBe(true);
    /* an even grid: all as wide, and as many on a line as fit */
    await expect(new Set(boxes(h).map(b => Math.round(b.getBoundingClientRect().width * 10))).size).toBe(1);
    const first = boxes(h).filter(b => line(b) === line(boxes(h)[0]));
    await expect(first.length > 8 && first.length < 32 && first.length !== 12).toBe(true);
    /* a dash stays with the box before it */
    await expect([...h.shadowRoot.querySelectorAll('.separator')].every(s => Math.abs(s.getBoundingClientRect().top - s.previousElementSibling.getBoundingClientRect().top) < 30)).toBe(true);
    for (const i of [2, 13, 31, 20]) {
      const b = boxes(h)[i].getBoundingClientRect(), r = entry(h).getBoundingClientRect();
      await user.click(entry(h), { position: { x: b.left + b.width / 2 - r.left, y: b.top + b.height / 2 - r.top } });
      await expect(() => at(h)).toBe(i);
    }
  });

  test('in a crowded row it stays on one line', async ({ mount, expect }) => {
    const row = await mount(`<div style="display:flex;width:400px"><div style="flex:0 1 380px"></div>${markup('aria-label="Code"')}</div>`), h = row.lastElementChild;
    await expect(() => new Set(boxes(h).map(b => Math.round(b.getBoundingClientRect().top))).size).toBe(1);
  });

  test('divided another way while it is used: what is typed stays, and where you are', async ({ mount, user, expect }) => {
    const h = await mount(markup('aria-label="Code" group="3" value="1234"'));
    await press(user, h, 1);
    h.setAttribute('group', '2-2-2');
    await expect(() => [divided(h), h.value, at(h), h.shadowRoot.activeElement === entry(h)]).toEqual(['2-2-2', '1234', 1, true]);
  });

  test('right to left: the code still reads left to right', async ({ mount, expect }) => {
    const box = await mount(`<div dir="rtl">${markup('aria-label="Code" value="12"')}</div>`), h = box.firstElementChild;
    await expect(() => boxes(h)[0].getBoundingClientRect().left < boxes(h)[1].getBoundingClientRect().left).toBe(true);
  });

  each([['320px', 12], ['200px', 6]].map(([width, length]) => ({ width, length })), r => `${r.length} boxes stay inside ${r.width}`, async ({ mount, expect }, { width, length }) => {
    const box = await mount(`<div style="width:${width}">${markup(`aria-label="Code" length="${length}"`)}</div>`);
    await expect(() => box.scrollWidth <= box.clientWidth).toBe(true);
  });
});
