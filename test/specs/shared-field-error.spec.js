import '../../src/index.js';
import { writeError } from '../../src/shared/field-error.js';
import { suite } from '../harness/core.js';
import { CONTROLS } from './shared-describe.spec.js';

/* What's wrong with a field is said the same way by every form component, alone and in a forgo-form-field. */
const ALL = { ...CONTROLS, 'color-picker': ['<forgo-color-picker aria-label="C"></forgo-color-picker>', '.area'], calendar: ['<forgo-calendar aria-label="C"></forgo-calendar>', '.day[tabindex="0"]'] };
const LOOK = ['color', 'font-size', 'font-weight', 'line-height', 'text-align', 'display'];
const message = h => h.shadowRoot.querySelector('.field-error');
const box = n => n.getBoundingClientRect();
const css = (n, p) => getComputedStyle(n).getPropertyValue(p);

suite('shared/field-error', ({ test, each }) => {
  const rows = Object.keys(ALL).map(name => ({ name }));
  const build = async (mount, name, attrs = '') => {
    const wrap = await mount(`<div style="overflow: clip; width: 300px; padding: 2px">${ALL[name][0].replace(/^<([\w-]+)/, `<$1 aria-label="F" ${attrs}`)}<p id="after" style="margin: 0">after</p></div>`);
    return [wrap.firstElementChild, wrap];
  };

  each(rows, r => `${r.name}: an error has room of its own under the field, and gives it back`, async ({ mount, expect }, { name }) => {
    const [h, wrap] = await build(mount, name), before = box(h).height;
    h.setAttribute('error', 'That name is taken');
    await expect(() => message(h)?.textContent).toBe('That name is taken');
    await expect(() => { const m = box(message(h)), a = box(h), w = box(wrap), t = box(message(h).lastElementChild); return [m.height > 10, t.width > 60, m.bottom <= a.bottom + 0.5, m.left >= a.left - 0.5, t.right <= w.right + 0.5, box(wrap.lastElementChild).top >= m.bottom - 0.5, a.height > before || name === 'textarea']; }).toEqual(Array(7).fill(true));
    /* (a text area's stands beside its count) nothing of the field is under it */
    const at = h.shadowRoot.querySelector(ALL[name][1]);
    await expect(() => box(at).bottom <= box(message(h)).top + 1 || at.contains(message(h)) || box(at).right <= box(message(h)).left + 1).toBe(true);
    h.removeAttribute('error');
    await expect(() => [message(h), box(h).height]).toEqual([null, before]);
  });

  each(rows, r => `${r.name}: it's invalid while there's an error, says so, and stops its form; setError() and the attribute agree`, async ({ mount, expect }, { name }) => {
    const [h] = await build(mount, name), at = h.shadowRoot.querySelector(ALL[name][1]), told = [];
    h.addEventListener('error-change', e => told.push(e.detail.message));
    h.setError('Taken');
    await expect([h.error, h.validationMessage, h.checkValidity(), h.validity.customError, h.matches(':state(invalid)')]).toEqual(['Taken', 'Taken', false, true, true]);
    if (CONTROLS[name]) await expect([at.getAttribute('aria-invalid'), at.getAttribute('aria-describedby').split(' ').includes('error')]).toEqual(['true', true]);
    h.setAttribute('error', 'Other');
    h.clearError();
    await expect(() => [h.error, h.validationMessage]).toEqual(['Other', 'Other']);
    h.error = null;
    await expect(() => [h.hasAttribute('error'), h.error, h.checkValidity(), h.matches(':state(invalid)'), at.hasAttribute('aria-invalid'), (at.getAttribute('aria-describedby') || '').split(' ').includes('error')]).toEqual([false, '', true, false, false, false]);
    await expect(told).toEqual(['Taken', 'Other', '']);
  });

  each(rows, r => `${r.name}: it looks as forgo-form-field's does, and inside one only that shows it`, async ({ mount, expect }, { name }) => {
    const [h, wrap] = await build(mount, name, 'error="Taken"');
    await expect(() => !!message(h)).toBe(true);
    const field = document.createElement('forgo-form-field');
    field.setAttribute('label', 'F');
    field.setAttribute('error', 'Taken');
    wrap.append(field);
    field.append(document.createElement('forgo-input'));
    const theirs = () => field.shadowRoot.querySelector('.error');
    await expect(() => theirs().textContent).toBe('Taken');
    await expect(() => LOOK.map(p => css(message(h), p))).toEqual(LOOK.map(p => css(theirs(), p)));
    await expect(() => box(message(h).querySelector('svg')).width).toBe(box(theirs().querySelector('svg')).width);
    /* into the field: said once, by it */
    field.removeAttribute('error');
    field.replaceChildren(h);
    await expect(() => [field.shown, css(message(h), 'display')]).toEqual(['Taken', 'none']);
    h.error = '';
    await expect(() => field.shown).toBe('');
  });

  each(rows, r => `${r.name}: nothing of it moves or changes size when an error comes`, async ({ mount, expect }, { name }) => {
    const [h] = await build(mount, name), at = h.shadowRoot.querySelector(ALL[name][1]), where = n => { const b = box(n); return [b.left, b.top, b.width, b.height].map(v => Math.round(v * 10) / 10); };
    const parts = [at, ...h.shadowRoot.querySelectorAll('.control, .forgo-combo, .wrap, .track, .label')], before = parts.map(where), wide = box(h).width;
    h.setAttribute('error', 'That name is taken, and so is every other one that you could think of');
    await expect(() => !!message(h)).toBe(true);
    await expect(() => parts.map(where)).toEqual(before);
    await expect(() => box(h).width).toBe(wide);
  });

  const LONG = 'That name is taken. Try another.';
  test('a message goes on past a narrow field as far as there is room, and wraps there', async ({ mount, expect }) => {
    const wrap = await mount(`<div style="width: 420px"><forgo-input width="90" aria-label="I" error="${LONG}"></forgo-input></div>`), h = wrap.firstElementChild;
    const lines = () => Math.round(box(message(h)).height / parseFloat(css(message(h), 'line-height'))), right = () => box(message(h).lastElementChild).right - box(h).left;
    await expect(() => [lines(), right() > 150, box(h).width]).toEqual([1, true, 90]);
    wrap.style.width = '160px';
    await expect(() => [lines() > 1, right() > 100, right() <= 160.5]).toEqual([true, true, true]);
    wrap.style.width = '420px';
    await expect(lines).toBe(1);
  });

  each(['ltr', 'rtl'].map(dir => ({ dir })), r => `what stands beside a field stops its message (${r.dir})`, async ({ mount, expect }, { dir }) => {
    const row = await mount(`<div dir="${dir}" style="display: flex; align-items: flex-start; gap: 10px; width: 500px"><forgo-input width="120" aria-label="I" error="${LONG}"></forgo-input><forgo-select width="120" aria-label="S"></forgo-select></div>`), [a, b] = row.children;
    await expect(() => { const t = box(message(a).lastElementChild), n = box(b); return dir === 'rtl' ? t.left >= n.right : t.right <= n.left; }).toBe(true);
    await expect(() => box(b).left - box(row).left).toBe(dir === 'rtl' ? 250 : 130);
  });

  test('what is chosen is what is wrong: a radio, a checkbox and a switch turn red, pills do not', async ({ mount, expect }) => {
    const box = await mount('<div style="--forgo-danger: rgb(200, 0, 0); --forgo-transition: 0s"><forgo-radio-group aria-label="R" value="a"><option value="a">A</option><option value="b">B</option></forgo-radio-group><forgo-checkbox checked>C</forgo-checkbox><forgo-switch checked>S</forgo-switch><forgo-multiselect aria-label="M" value="a"><option>a</option></forgo-multiselect></div>'), [r, c, s, m] = box.children;
    const of = (h, sel) => h.shadowRoot.querySelector(sel), pill = css(of(m, '.forgo-combo-pill'), 'background-color');
    for (const h of box.children) h.error = 'No';
    await expect(() => [css(of(r, '[aria-checked=true] .dot'), 'border-top-color'), css(of(c, '.control'), 'background-color'), css(of(s, '.track'), 'background-color')]).toEqual(Array(3).fill('rgb(200, 0, 0)'));
    await expect(() => getComputedStyle(of(r, '[aria-checked=true] .dot'), '::after').backgroundColor).toBe('rgb(200, 0, 0)');
    await expect(() => css(of(m, '.forgo-combo-pill'), 'background-color')).toBe(pill);
  });

  test('forgo-form-field keep-room: nothing below it moves when a message comes or goes, with a hint or without', async ({ mount, expect }) => {
    for (const hint of ['', 'hint="At least 8 characters"']) {
      const wrap = await mount(`<div style="width: 300px"><forgo-form-field label="L" keep-room ${hint}><forgo-input></forgo-input></forgo-form-field><p style="margin: 0">after</p></div>`), [f, after] = wrap.children;
      const top = box(after).top;
      f.setAttribute('error', 'Taken');
      await expect(() => f.shown).toBe('Taken');
      await expect(() => box(after).top).toBe(top);
      if (hint) await expect(() => f.control.getAttribute('aria-description')).toBe('Taken At least 8 characters');
      f.removeAttribute('error');
      await expect(() => box(after).top).toBe(top);
    }
  });

  test('written in the page it is there from the start; a reset takes away a script\'s, not the page\'s', async ({ mount, expect }) => {
    const form = await mount('<form><forgo-select error="Pick another" aria-label="S"><option>A</option></forgo-select><forgo-input aria-label="I"></forgo-input></form>'), [s, i] = form.children;
    await expect(() => [message(s)?.textContent, s.checkValidity()]).toEqual(['Pick another', false]);
    i.setError('Taken');
    form.reset();
    await expect(() => [s.error, i.error]).toEqual(['Pick another', '']);
  });

  test('the component\'s own check comes back when the error goes', async ({ mount, expect }) => {
    const h = await mount('<forgo-select required aria-label="S" placeholder="Pick"><option>A</option></forgo-select>'), own = h.validationMessage;
    await expect(own.length > 3).toBe(true);
    h.setError('Taken');
    h.value = 'A';
    await expect(() => h.validationMessage).toBe('Taken');
    h.value = '';
    h.clearError();
    await expect(() => [h.validationMessage, h.validity.valueMissing]).toEqual([own, true]);
  });

  test('a theme colors all of them at once; markup in a message stays text', async ({ mount, expect }) => {
    const wrap = await mount('<div style="--forgo-field-error-fg: rgb(1, 2, 3)"><forgo-select error="<b>x</b>" aria-label="S"></forgo-select><forgo-form-field label="L" error="y"><forgo-input></forgo-input></forgo-form-field></div>'), [s, f] = wrap.children;
    await expect(() => [css(message(s), 'color'), css(f.shadowRoot.querySelector('.error'), 'color')]).toEqual(['rgb(1, 2, 3)', 'rgb(1, 2, 3)']);
    await expect(() => [message(s).textContent, message(s).querySelector('b')]).toEqual(['<b>x</b>', null]);
    const el = document.createElement('div');
    writeError(el, 'a');
    writeError(el, '');
    await expect(el.childNodes.length).toBe(0);
  });

  test('a field stays as high as its size, with an error too, and the one beside it is not stretched', async ({ mount, expect }) => {
    const row = await mount('<div style="display: flex; align-items: flex-start; gap: 6px"><forgo-input error="Taken" aria-label="I" width="140"></forgo-input><forgo-select aria-label="S" width="140"></forgo-select></div>');
    await expect(() => [box(row.firstElementChild.shadowRoot.querySelector('.control')).height, box(row.lastElementChild).height, box(row.firstElementChild).top === box(row.lastElementChild).top]).toEqual([32, 32, true]);
  });
});
