/* A kind's variable reaches every component of that kind, inner parts included, in and out of
   shadow roots; a component's own name still wins. */
import '../../src/index.js';
import { suite } from '../harness/core.js';

const OPT = '<option value="a">Alpha</option><option value="b">Beta</option>';
const inner = sel => h => h.shadowRoot.querySelector(sel);
const FIELDS = {
  input: ['<forgo-input aria-label="F"></forgo-input>', h => h],
  textarea: ['<forgo-textarea aria-label="F"></forgo-textarea>', inner('.field')],
  combobox: [`<forgo-combobox aria-label="F">${OPT}</forgo-combobox>`, inner('.control')],
  'number-field': ['<forgo-number-field aria-label="F"></forgo-number-field>', inner('.control')],
  'date-picker': ['<forgo-date-picker aria-label="F"></forgo-date-picker>', inner('.control')],
  select: [`<forgo-select aria-label="F">${OPT}</forgo-select>`, inner('.forgo-combo')],
  'pin-input': ['<forgo-pin-input aria-label="F"></forgo-pin-input>', inner('.box')],
  creatable: ['<forgo-creatable aria-label="F"></forgo-creatable>', inner('.forgo-combo')],
  'creatable’s entry': ['<forgo-creatable aria-label="F"></forgo-creatable>', inner('.forgo-combo-search-field'), h => h.show()],
  tags: ['<forgo-tags aria-label="F"></forgo-tags>', inner('.forgo-combo')],
  'code-editor': ['<forgo-code-editor aria-label="F"></forgo-code-editor>', inner('.frame')],
  'the color picker’s': ['<forgo-color-picker aria-label="F"></forgo-color-picker>', inner('.field-box')],
  'a list’s search': [`<forgo-select search="true" aria-label="F">${OPT}</forgo-select>`, inner('.forgo-combo-search-field'), h => h.show()],
};
const BUTTONS = {
  button: ['<forgo-button>B</forgo-button>', inner('button')],
  'icon-button': ['<forgo-icon-button variant="outline" icon="x" label="B"></forgo-icon-button>', inner('button')],
  'the color picker’s': ['<forgo-color-picker aria-label="F"></forgo-color-picker>', inner('.model')],
  'color-swatch': ['<forgo-color-swatch label="F"></forgo-color-swatch>', inner('.trigger')],
};
const css = (el, name) => getComputedStyle(el).getPropertyValue(name);
async function show(mount, vars, [html, part, open]) {
  const box = await mount(`<div style="${vars}">${html}</div>`), host = box.firstElementChild;
  open?.(host);
  await new Promise(r => setTimeout(r, 30));
  return part(host);
}

suite('shared/kinds', ({ test, each }) => {
  each(Object.keys(FIELDS).map(what => ({ what })), r => `every field: ${r.what}`, async ({ mount, expect }, { what }) => {
    const el = await show(mount, '--forgo-field-bg: rgb(1, 2, 3); --forgo-field-border: rgb(4, 5, 6); --forgo-field-border-focus: rgb(4, 5, 6); --forgo-field-ring: 0 0 0 1px rgb(7, 8, 9); --forgo-field-border-width: 0 0 3px; --forgo-field-radius: 7px; --forgo-field-shadow: inset 0 1px 0 rgb(7, 8, 9)', FIELDS[what]);
    await expect(() => ['background-color', 'border-bottom-color', 'border-top-width', 'border-bottom-width', 'border-top-left-radius'].map(p => css(el, p))).toEqual(['rgb(1, 2, 3)', 'rgb(4, 5, 6)', '0px', '3px', '7px']);
    await expect(() => css(el, 'box-shadow')).toMatch(/rgb\(7, 8, 9\)/);
  });

  each(Object.keys(BUTTONS).map(what => ({ what })), r => `every framed button: ${r.what}`, async ({ mount, expect }, { what }) => {
    const el = await show(mount, '--forgo-button-plain-bg: rgb(1, 2, 3); --forgo-button-plain-border: rgb(4, 5, 6); --forgo-button-border-width: 2px; --forgo-button-radius: 9px; --forgo-button-finish: linear-gradient(rgb(7, 8, 9), transparent); --forgo-button-shadow: 0 2px 0 rgb(10, 11, 12)', BUTTONS[what]);
    await expect(() => ['background-color', 'border-top-color', 'border-top-width', 'border-top-left-radius'].map(p => css(el, p))).toEqual(['rgb(1, 2, 3)', 'rgb(4, 5, 6)', '2px', '9px']);
    await expect(() => [css(el, 'background-image').includes('rgb(7, 8, 9)'), css(el, 'box-shadow').includes('rgb(10, 11, 12)')]).toEqual([true, true]);
  });

  test('a button without a body (ghost, soft) takes no finish and no shadow', async ({ mount, expect }) => {
    for (const variant of ['ghost', 'soft']) {
      const el = await show(mount, '--forgo-button-finish: linear-gradient(red, red); --forgo-button-shadow: 0 2px 0 red', [`<forgo-button variant="${variant}">B</forgo-button>`, inner('button')]);
      await expect(() => [css(el, 'background-image').includes('gradient'), css(el, 'box-shadow')]).toEqual([false, 'none']);
    }
  });

  test('the component’s own name wins over its kind', async ({ mount, expect }) => {
    const el = await show(mount, '--forgo-field-bg: rgb(1, 2, 3); --forgo-input-bg: rgb(9, 9, 9)', FIELDS.input);
    await expect(() => css(el, 'background-color')).toBe('rgb(9, 9, 9)');
  });

  test('popups, rows and marks', async ({ mount, expect }) => {
    const vars = '--forgo-popup-bg: rgb(1, 2, 3); --forgo-row-bg-highlighted: rgb(4, 5, 6); --forgo-row-bg-selected: rgb(7, 8, 9)';
    const list = await show(mount, vars, [`<forgo-select aria-label="F" value="b" search="false">${OPT}</forgo-select>`, h => h, h => h.show()]);
    const rows = () => [...list.shadowRoot.querySelectorAll('[role=option]')];
    await expect(() => css(inner('.forgo-combo-dropdown')(list), 'background-color')).toBe('rgb(1, 2, 3)');
    await expect(() => css(rows()[1], 'background-color')).toBe('rgb(7, 8, 9)');
    list.hide();
    const menu = await show(mount, vars, ['<forgo-menu><button>M</button><forgo-menu-item>One</forgo-menu-item></forgo-menu>', h => h, h => h.show()]);
    await expect(() => css(inner('.panel')(menu), 'background-color')).toBe('rgb(1, 2, 3)');
    await expect(() => css(inner('.forgo-menu-entry')(menu), 'background-color')).toBe('rgb(4, 5, 6)');
    menu.hide();
    const box = await show(mount, '--forgo-mark-bg-checked: rgb(1, 2, 3)', ['<div><forgo-checkbox checked>C</forgo-checkbox><forgo-switch checked>S</forgo-switch></div>', h => h]);
    await expect(() => [css(inner('.control')(box.children[0]), 'background-color'), css(inner('.track')(box.children[1]), 'background-color')]).toEqual(['rgb(1, 2, 3)', 'rgb(1, 2, 3)']);
  });

  test('pressing moves only what can be pressed', async ({ mount, expect }) => {
    const b = await show(mount, '--forgo-button-press: translateY(3px)', ['<forgo-button disabled>B</forgo-button>', inner('button')]);
    await expect(() => css(b, 'transform')).toBe('none');
  });

  /* a control a component forgot to dress looks like the browser's own */
  const OPEN = { 'forgo-creatable': h => h.show(), 'forgo-select': h => h.show(), 'forgo-multiselect': h => h.show(), 'forgo-command': h => h.show(), 'forgo-date-picker': h => h.show(), 'forgo-datetime-picker': h => h.show(), 'forgo-color-swatch': h => h.show(), 'forgo-drawer': h => h.show(), 'forgo-tabs-line': h => h.setAttribute('overflow', '') };
  const ALL = ['accordion-item', 'alert', 'button', 'checkbox', 'code', 'code-editor', 'color-picker', 'color-swatch', 'combobox', 'command', 'copy-button', 'creatable', 'date-picker', 'datetime-picker', 'drawer', 'file-drop', 'icon-button', 'input', 'multiselect', 'number-field', 'pin-input', 'segmented', 'select', 'switch', 'tabs-line', 'tags', 'textarea', 'time-picker'].map(t => `forgo-${t}`);
  each(ALL.map(tag => ({ tag })), r => `${r.tag}: no native control left as the browser draws it`, async ({ mount, expect }, { tag }) => {
    const box = await mount(`<div data-theme="dark"><${tag} aria-label="x" label="x" dismissible removable eyedropper type="${tag === 'forgo-input' ? 'password' : ''}">${/segmented|select|combo/.test(tag) ? OPT : ''}</${tag}><button>x</button><input></div>`);
    const host = box.firstElementChild, bare = Object.fromEntries([...box.children].slice(1).map(e => [e.localName, getComputedStyle(e)]));
    OPEN[tag]?.(host);
    await new Promise(r => setTimeout(r, 60));
    const left = [...host.shadowRoot.querySelectorAll('button, input')].filter(e => {
      const s = getComputedStyle(e), native = bare[e.localName];
      return s.display !== 'none' && s.opacity !== '0' && e.type !== 'file' && (/(in|out)set/.test(s.borderTopStyle) || (s.backgroundColor === native.backgroundColor && s.borderTopWidth === native.borderTopWidth && s.borderTopWidth !== '0px'));
    });
    await expect(left.map(e => `${e.localName}.${e.className}`)).toEqual([]);
    host.hide?.();
  });
});
