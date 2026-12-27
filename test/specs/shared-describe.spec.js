import '../../src/index.js';
import { describedBy } from '../../src/shared/describe.js';
import { suite } from '../harness/core.js';

const OPT = '<option value="a">A</option><option value="b">B</option>';
/* every control: its markup, and the element inside that has the focus */
export const CONTROLS = {
  input: ['<forgo-input></forgo-input>', '.field'], textarea: ['<forgo-textarea show-count></forgo-textarea>', '.field'], 'number-field': ['<forgo-number-field></forgo-number-field>', 'input'],
  'pin-input': ['<forgo-pin-input></forgo-pin-input>', '.entry'], select: [`<forgo-select>${OPT}</forgo-select>`, '[role=combobox]'], multiselect: [`<forgo-multiselect>${OPT}</forgo-multiselect>`, '[role=combobox]'],
  combobox: [`<forgo-combobox>${OPT}</forgo-combobox>`, 'input'], tags: ['<forgo-tags></forgo-tags>', 'input'], creatable: [`<forgo-creatable>${OPT}</forgo-creatable>`, '[role=combobox]'],
  checkbox: ['<forgo-checkbox description="More">Yes</forgo-checkbox>', '.control'], switch: ['<forgo-switch>On</forgo-switch>', '[role=switch]'], 'radio-group': [`<forgo-radio-group>${OPT}</forgo-radio-group>`, '[role=radiogroup]'],
  segmented: [`<forgo-segmented>${OPT}</forgo-segmented>`, '[role=radiogroup]'], slider: ['<forgo-slider></forgo-slider>', '[role=slider]'], range: ['<forgo-slider range value="2,5"></forgo-slider>', '[role=slider]'],
  'date-picker': ['<forgo-date-picker></forgo-date-picker>', '.field'], 'time-picker': ['<forgo-time-picker></forgo-time-picker>', '.field'], 'datetime-picker': ['<forgo-datetime-picker></forgo-datetime-picker>', '.field'],
  'file-drop': ['<forgo-file-drop></forgo-file-drop>', '.zone'], 'color-swatch': ['<forgo-color-swatch></forgo-color-swatch>', 'button'], 'code-editor': ['<forgo-code-editor></forgo-code-editor>', '.input'],
};
const said = el => (el.getAttribute('aria-describedby') || '').split(' ').filter(Boolean).map(id => el.getRootNode().getElementById(id)?.textContent ?? '?').filter(Boolean).join(' | ');

suite('shared/describe', ({ test, each }) => {
  test('describedBy adds and takes one id, and leaves the rest', async ({ mount, expect }) => {
    const el = await mount('<i aria-describedby="a b"></i>');
    describedBy(el, 'c', true);
    describedBy(el, 'a', false);
    describedBy(el, 'c', true);
    await expect(el.getAttribute('aria-describedby')).toBe('b c');
    describedBy(el, 'b', false);
    describedBy(el, 'c', false);
    await expect(el.hasAttribute('aria-describedby')).toBe(false);
  });

  each(Object.keys(CONTROLS).map(name => ({ name })), r => `${r.name}: what the host is said to be reaches the control inside, live`, async ({ mount, expect }, { name }) => {
    const [markup, inner] = CONTROLS[name], h = await mount(markup), at = h.shadowRoot.querySelector(inner);
    await expect(!!at).toBe(true);
    const before = said(at);
    await expect(before.includes('?')).toBe(false);
    h.setAttribute('aria-description', 'Only for receipts');
    h.setAttribute('aria-invalid', 'true');
    await expect(() => [said(at), at.getAttribute('aria-invalid'), h.matches(':state(invalid)')]).toEqual([[before, 'Only for receipts'].filter(Boolean).join(' | '), 'true', true]);
    h.setAttribute('aria-description', 'Other words');
    await expect(() => said(at).endsWith('Other words')).toBe(true);
    h.removeAttribute('aria-description');
    h.removeAttribute('aria-invalid');
    await expect(() => [said(at), at.getAttribute('aria-invalid') ?? 'false', h.matches(':state(invalid)')]).toEqual([before, 'false', false]);
  });

  test('the control\'s own mistake and the page\'s word on it add up', async ({ mount, expect }) => {
    const h = await mount('<forgo-input></forgo-input>'), at = h.shadowRoot.querySelector('.field');
    h.setError('Taken');
    h.setAttribute('aria-invalid', 'true');
    h.clearError();
    await expect(() => at.getAttribute('aria-invalid')).toBe('true');
    h.setError('Taken');
    h.removeAttribute('aria-invalid');
    await expect(() => [at.getAttribute('aria-invalid'), said(at)]).toEqual(['true', 'Taken']);
  });
});
