import { FIELDS } from '../../src/fields.js';
import { KINDS, fieldFor, loadFields, useFields } from '../../src/shared/fields.js';
import { suite } from '../harness/core.js';
import { fieldContract } from '../harness/conformance.js';

const DAY = new Date(), options = [{ value: 1, label: 'One' }, { value: null, label: 'Nothing' }, { value: DAY, label: 'a, b' }];
const type = text => async ({ user }) => { await user.type(text); await user.press('Tab', { allowFocusLoss: true }); };
const CASES = {
  text: { good: ['abc', 'a, b'], bad: [['', { required: true }], ['12', { pattern: '[a-z]+' }]], change: type('x') },
  longtext: { good: ['a\nb'], bad: [['', { required: true }]], change: type('x') },
  number: { good: ['2.5', '-3'], bad: [['', { required: true }], ['1', { min: '2' }], ['9', { max: '5' }], ['3', { step: '2', min: '0' }]], change: type('4') },
  date: { good: ['2026-03-10'], bad: [['', { required: true }], ['2020-01-01', { min: '2026-01-01' }]] },
  datetime: { good: ['2026-03-10T14:30'], bad: [['', { required: true }]] },
  time: { good: ['14:30'], bad: [['', { required: true }]] },
  choice: { good: [1, DAY], bad: [[null, { required: true }]] },
  choices: { good: [[1, DAY], [DAY]], bad: [[[], { required: true }]] },
  boolean: { good: [true, false] },
};
suite('shared/fields', api => {
  const ours = async fn => { await loadFields(KINDS); useFields(FIELDS); return fn(); };
  api.test('every kind has one of ours, and they load', async ({ expect }) => { await ours(() => {}); await expect(KINDS.map(k => fieldFor(k).el.localName)).toEqual(KINDS.map(k => FIELDS[k].tag)); });
  for (const kind of KINDS) {
    const how = rules => ({ label: 'Name', rules, options });
    fieldContract(api, { name: `${kind}, ours`, kind, make: rules => fieldFor(kind, how(rules)), ...CASES[kind] });
    fieldContract(api, { name: `${kind}, the browser's`, kind, make: rules => { useFields({ [kind]: null }); try { return fieldFor(kind, how(rules)); } finally { useFields({ [kind]: FIELDS[kind] }); } }, ...CASES[kind] });
  }

  api.test('one of your own: as it is, with the rules it doesn\'t state itself', async ({ expect }) => {
    const own = Object.assign(document.createElement('input'), { type: 'number', min: '3' }), f = fieldFor('number', { own, rules: { min: '0', max: '9' }, label: 'N' });
    await expect([f.el === own, own.min, own.max, own.getAttribute('aria-label')]).toEqual([true, '3', '9', 'N']);
    const select = document.createElement('select');
    select.innerHTML = '<option value="x">X</option><option value="y">Y</option>';
    const s = fieldFor('choice', { own: select });
    s.value = 'y';
    await expect(s.value).toBe('y');
  });

  api.test('one that doesn\'t load leaves the browser\'s own; an unknown kind is a mistake', async ({ expect }) => {
    useFields({ time: { tag: 'no-such-field', load: async () => { throw new Error('offline'); } } });
    try { await loadFields(['time']); await expect(fieldFor('time').el.type).toBe('time'); } finally { useFields({ time: FIELDS.time }); }
    let said = '';
    try { useFields({ dates: 'x' }); } catch (e) { said = e.message; }
    await expect(said).toMatch(/no kind "dates"/);
  });
});
