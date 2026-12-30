import '../../src/index.js';
import { ForgoFormField } from '../../src/components/form-field/form-field.js';
import { suite } from '../harness/core.js';
import { a11yContract, lifecycleContract, upgradeContract } from '../harness/conformance.js';
import { CONTROLS } from './shared-describe.spec.js';

const $ = (h, s) => h.shadowRoot.querySelector(s);
const F = (inner, a = 'label="Email"') => `<forgo-form-field ${a}>${inner}</forgo-form-field>`;
const INPUT = '<forgo-input name="e" type="email" required></forgo-input>';
const field = f => f.control.shadowRoot?.querySelector('input') ?? f.control;

suite('forgo-form-field', api => {
  const { test, each } = api;
  upgradeContract(api, { cls: ForgoFormField, props: { invalidMessage: 'Write it like a@b.c' }, read: el => el.invalidMessage });
  a11yContract(api, { variants: {
    plain: F(INPUT, 'label="Email" hint="For receipts"'), wrong: F(INPUT, 'label="Email" error="Taken" count'), native: F('<input>', 'label="Name" optional'),
    group: F('<forgo-checkbox>Email</forgo-checkbox><forgo-checkbox>Text</forgo-checkbox>', 'label="Tell me by"'), beside: F(INPUT, 'label="Email" label-position="start"'),
  } });
  lifecycleContract(api, { markup: F(INPUT), works: async ({ user, expect }, h) => { h.control.value = ''; await user.click($(h, '.name')); await user.type('a'); await expect(() => h.control.value).toBe('a'); } });

  each(Object.keys(CONTROLS).map(name => ({ name })), r => `${r.name}: gets the name, the hint and the mistake`, async ({ mount, expect }, { name }) => {
    const [markup, inner] = CONTROLS[name], h = await mount(F(markup, 'label="Label" hint="Hint" error="Wrong"')), c = h.control;
    await expect(c?.localName).toBe(markup.match(/<([\w-]+)/)[1]);
    const at = c.shadowRoot.querySelector(inner);
    await expect(() => (at.getAttribute('aria-label') || '').startsWith('Label')).toBe(true);
    await expect(() => at.getAttribute('aria-describedby')?.split(' ').map(id => c.shadowRoot.getElementById(id).textContent).join(' ').endsWith('Wrong Hint')).toBe(true);
    await expect(() => at.getAttribute('aria-invalid')).toBe('true');
    h.setAttribute('label', 'New');
    h.removeAttribute('error');
    await expect(() => [(at.getAttribute('aria-label') || '').startsWith('New'), at.getAttribute('aria-invalid') ?? 'false', h.shown]).toEqual([true, 'false', '']);
  });

  each(['<input>', '<select><option>a</select>', '<textarea></textarea>', '<input type="checkbox">'].map(m => ({ m })), r => `the browser's own: ${r.m}`, async ({ mount, user, expect }, { m }) => {
    const h = await mount(F(m, 'label="Label" hint="Hint" error="Wrong"')), c = h.control;
    await expect(() => ['aria-label', 'aria-description', 'aria-invalid'].map(a => c.getAttribute(a))).toEqual(['Label', 'Wrong Hint', 'true']);
    if (m.startsWith('<select')) return;
    await user.click($(h, '.name'));
    await expect(c).toBeFocused();
    if (c.type === 'checkbox') await expect(() => c.checked).toBe(true);
  });

  test('an author\'s own aria-label stays, and comes to no harm', async ({ mount, expect }) => {
    const h = await mount(F('<forgo-input aria-label="Mine"></forgo-input>'));
    h.setAttribute('label', 'Other');
    await new Promise(r => setTimeout(r, 30));
    await expect(h.control.getAttribute('aria-label')).toBe('Mine');
  });

  test('a mistake shows on leaving, not while typing or passing through; it goes as soon as it\'s right', async ({ mount, user, expect }) => {
    await mount(`<button id=before>b</button>${F(INPUT)}<button id=after>a</button>`);
    const h = document.querySelector('forgo-form-field');
    await user.click('#before');
    await user.press('Tab');
    await user.press('Tab');
    await expect(() => h.shown).toBe('');                        // passed through
    await user.click(field(h));
    await user.type('ada');
    await expect(() => h.shown).toBe('');
    await user.press('Tab');
    await expect(() => [!!h.shown, $(h, '.error').textContent === h.shown, field(h).getAttribute('aria-invalid'), h.matches(':state(invalid)')]).toEqual([true, true, 'true', true]);
    await user.click(field(h));
    await user.press('End');
    await user.type('@x.org');
    await expect(() => [h.shown, field(h).hasAttribute('aria-invalid')]).toEqual(['', false]);
  });

  test('submitting shows every mistake and goes to the first; reset clears them', async ({ mount, user, fixture, expect }) => {
    await mount(`${F('<forgo-input name="ok" value="x"></forgo-input>', 'label="Ok"')}${F(INPUT)}${F('<input name="n" required>', 'label="Name"')}<button id=go>Go</button>`, { form: true });
    const [, a, b] = fixture.form.querySelectorAll('forgo-form-field');
    let sent = 0;
    fixture.form.addEventListener('submit', e => { e.preventDefault(); sent++; });
    await user.click('#go');
    await expect(() => [!!a.shown, !!b.shown, sent]).toEqual([true, true, 0]);
    await expect(field(a)).toBeFocused();
    fixture.form.reset();
    await expect(() => [a.shown, b.shown]).toEqual(['', '']);
    await user.click('#go');
    await user.click(field(a));
    await user.type('a@b.c');
    await user.click(b.control);
    await user.type('Ada');
    await user.click('#go');
    await expect(() => sent).toBe(1);
  });

  test('invalid-message: your words, as text or worked out; a missing value keeps its own', async ({ mount, user, fixture, expect }) => {
    await mount(`${F(INPUT, 'label="Email" invalid-message="Write it like a@b.c"')}<button id=go>Go</button>`, { form: true });
    const h = fixture.form.querySelector('forgo-form-field');
    fixture.form.addEventListener('submit', e => e.preventDefault());
    await user.click('#go');
    await expect(() => !!h.shown && h.shown !== 'Write it like a@b.c').toBe(true);
    await user.click(field(h));
    await user.type('ada');
    await expect(() => h.shown).toBe('Write it like a@b.c');
    h.invalidMessage = (v, c) => (v.typeMismatch ? `“${c.value}” isn’t an email.` : '');
    await expect(() => h.shown).toBe('“ada” isn’t an email.');
  });

  each(['forgo-input', 'forgo-textarea', 'forgo-pin-input'].map(tag => ({ tag })), r => `${r.tag}: setError() shows here, once`, async ({ mount, expect }, { tag }) => {
    const h = await mount(F(`<${tag}></${tag}>`)), own = () => (h.control ?? document.body.lastElementChild).shadowRoot.querySelector('.field-error');
    h.control.setError('Taken');
    await expect(() => [h.shown, getComputedStyle(own()).display]).toEqual(['Taken', 'none']);
    await expect(h.control.hasAttribute('aria-description')).toBe(false);          // it says so itself
    h.control.clearError();
    await expect(() => h.shown).toBe('');
    document.body.append(h.control);
    const loose = document.body.lastElementChild;
    loose.setError('Taken');
    await expect(() => getComputedStyle(own()).display !== 'none').toBe(true);
    loose.remove();
  });

  test('several controls: a group with the label\'s name; the one that\'s wrong is marked', async ({ mount, user, expect }) => {
    const h = (await mount(`<div>${F('<input required aria-label="Street"><input required aria-label="Town">', 'label="Address" hint="Where you live"')}<button>after</button></div>`)).firstElementChild;
    await expect(() => [h._internals.role, h._internals.ariaLabel, h._internals.ariaDescription]).toEqual(['group', 'Address', 'Where you live']);
    const [a, b] = h.querySelectorAll('input');
    await user.click(a);
    await user.type('x');
    await user.press('Tab');
    await user.press('Tab');
    await expect(() => [a.hasAttribute('aria-invalid'), b.getAttribute('aria-invalid'), !!h.shown]).toEqual([false, 'true', true]);
    b.remove();
    await expect(() => [h._internals.role, a.getAttribute('aria-label')]).toEqual([null, 'Street']);
  });

  test('required and optional marks, and a count, follow the control', async ({ mount, user, expect }) => {
    const h = await mount(F('<input maxlength="5">', 'label="Code" optional count'));
    await expect(() => [$(h, '.required').hidden, $(h, '.optional').hidden, $(h, '.count').textContent]).toEqual([true, false, '0 / 5']);
    await user.click(h.control);
    await user.type('abc');
    await expect(() => $(h, '.count').textContent).toBe('3 / 5');
    h.control.required = true;
    await expect(() => [$(h, '.required').hidden, $(h, '.optional').hidden]).toEqual([false, true]);
    await expect(h.control.getAttribute('aria-description')).toBe('Up to 5 characters.');
  });

  test('beside the control, and above it where it\'s narrow; hidden still names it', async ({ mount, expect }) => {
    const h = await mount(F(INPUT, 'label="Email" label-position="start" style="width:600px"')), top = s => $(h, s).getBoundingClientRect();
    await expect(() => top('.label').right <= top('.main').left && Math.abs(top('.name').top + top('.name').height / 2 - (top('.main').top + top('.main').height / 2)) < 2).toBe(true);
    h.style.width = '340px';
    await expect(() => top('.label').right <= top('.main').left).toBe(true);
    h.style.width = '240px';
    await expect(() => top('.label').bottom <= top('.main').top).toBe(true);
    h.setAttribute('label-position', 'hidden');
    await expect(() => [top('.label').width <= 1, field(h).getAttribute('aria-label')]).toEqual([true, 'Email']);
  });

  test('is as wide as there is room, whatever its words are; its error replaces the control\'s, never the hint', async ({ mount, user, expect }) => {
    const box = await mount(`<div style="display:flex;justify-content:center;width:500px">${F(INPUT, 'label="A" hint="H" invalid-message="Fix it"')}</div>`), h = box.firstElementChild;
    const wide = () => h.getBoundingClientRect().width;
    await expect(wide).toBe(500);
    for (const a of ['label', 'hint']) h.removeAttribute(a);
    await expect(wide).toBe(500);
    h.setAttribute('label-position', 'start');
    h.setAttribute('label', 'A');
    h.setAttribute('hint', 'H');
    await expect(wide).toBe(500);
    await user.click(field(h));
    await user.type('x');
    field(h).blur();
    await expect(() => h.shown).toBe('Fix it');
    h.setAttribute('error', 'Taken');
    await expect(() => [h.shown, $(h, '.hint').hidden]).toEqual(['Taken', false]);
    h.removeAttribute('error');
    await expect(() => h.shown).toBe('Fix it');
  });

  test('a slotted <label> and hint; a control added later', async ({ mount, user, expect }) => {
    const h = await mount('<forgo-form-field><label slot="label" for="x">Your <b>name</b></label><span slot="hint">See <a href="#h">help</a></span></forgo-form-field>');
    h.insertAdjacentHTML('beforeend', '<forgo-input id="x"></forgo-input>');
    await expect(() => [field(h).getAttribute('aria-label'), h.control.getAttribute('aria-description')]).toEqual(['Your name', 'See help']);
    await user.click(h.querySelector('label'));
    await expect(field(h)).toBeFocused();
  });
});
