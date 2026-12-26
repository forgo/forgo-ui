import { ForgoColorPicker } from '../../src/components/color-picker/color-picker.js';
import '../../src/components/color-picker/color-picker.js';
import '../../src/components/color-picker/color-swatch.js';
import { suite } from '../harness/core.js';
import { withClipboard } from '../harness/stubs.js';
import { a11yContract, formControlContract, upgradeContract, lifecycleContract, disabledContract } from '../harness/conformance.js';

const sr = h => h.shadowRoot;
const area = h => sr(h).querySelector('.area');
const hue = h => sr(h).querySelector('.hue');
const alpha = h => sr(h).querySelector('.alpha');
const input = (h, k) => sr(h).querySelector(`input[data-k="${k}"]`);
const picker = () => document.querySelector('forgo-color-picker');
const swatch = () => document.querySelector('forgo-color-swatch');

suite('forgo-color-picker', api => {
  const { test } = api;
  upgradeContract(api, { cls: ForgoColorPicker, props: { value: '#ff0000' }, read: el => el.value, attrs: { 'aria-label': 'C' } });
  const markup = a => `<forgo-color-picker ${a}></forgo-color-picker>`;

  formControlContract(api, {
    markup, name: 'accent',
    restore: { state: '#00ff00', value: '#00ff00' },
    initial: { attrs: 'value="#336699"', value: '#336699' },
    change: async ({ user }, h) => { hue(h).focus(); await user.press('Home'); },   // hue 210° → 0°
    changed: '#993333',
  });

  a11yContract(api, {
    variants: { default: markup('aria-label="Accent" value="#336699"'), full: markup('aria-label="Fill" value="#00aaff80" alpha eyedropper palette="#f00, #0f0"') },
    part: area, role: 'slider', name: 'Saturation and brightness',
  });

  test('channels are sliders with values; the area is a 2D slider', async ({ mount, expect }) => {
    const h = await mount(markup('aria-label="C" value="#00aaff" alpha'));
    await expect(() => hue(h)).toHaveRole('slider');
    await expect(() => [hue(h).getAttribute('aria-valuenow'), alpha(h).getAttribute('aria-valuetext')]).toEqual(['200', '100%']);
    await expect(() => [area(h).getAttribute('aria-roledescription'), area(h).getAttribute('aria-valuetext')]).toEqual(['2D slider', 'Saturation 100%, brightness 100%']);
  });

  test('area keys: ← → saturation, ↑ ↓ brightness (Shift ×10); input + change', async ({ mount, user, expect }) => {
    const h = await mount(markup('aria-label="C" value="#ff0000"'));
    const ev = [];
    h.addEventListener('input', () => ev.push('input'));
    h.addEventListener('change', () => ev.push('change'));
    area(h).focus();
    await user.press('Shift+ArrowLeft');
    await user.press('ArrowDown');
    await expect(() => area(h).getAttribute('aria-valuetext')).toBe('Saturation 90%, brightness 99%');
    await expect(() => h.value).toBe('#fc1919');
    await expect(() => ev).toEqual(['input', 'change', 'input', 'change']);
  });

  test('dragging the area sets saturation and brightness; one change on release', async ({ mount, user, expect }) => {
    await mount(`<div style="padding:60px">${markup('aria-label="C" value="#ff0000"')}</div>`);
    const h = picker();
    let changes = 0;
    h.addEventListener('change', () => changes++);
    const r = area(h).getBoundingClientRect();
    /* 40px past the bottom-left corner (still inside the page): clamps */
    await user.drag(() => area(h), { x: -r.width / 2 - 40, y: r.height / 2 + 40 }, { position: { x: r.width / 2, y: r.height / 2 } });
    await expect(() => h.value).toBe('#000000');
    await expect(() => changes).toBe(1);
  });

  test('hue survives black and grey', async ({ mount, user, expect }) => {
    const h = await mount(markup('aria-label="C" value="#00aaff"'));
    area(h).focus();
    await user.press('End');                      // not an area key: ignored
    for (let i = 0; i < 10; i++) await user.press('Shift+ArrowDown');
    await expect(() => h.value).toBe('#000000');
    await expect(() => hue(h).getAttribute('aria-valuenow')).toBe('200');
  });

  test('alpha channel: value carries alpha as #rrggbbaa', async ({ mount, user, expect }) => {
    const h = await mount(markup('aria-label="C" value="#336699" alpha'));
    alpha(h).focus();
    await user.press('PageDown');
    await expect(() => [h.value, alpha(h).getAttribute('aria-valuetext')]).toEqual(['#336699e6', '90%']);
    await expect(() => input(h, 'a').value).toBe('90');
  });

  test('text inputs: hex, then RGB and HSL via the format button; junk is reverted', async ({ mount, user, expect }) => {
    const h = await mount(markup('aria-label="C" value="#000000"'));
    await user.fill(() => input(h, 'hex'), 'ff8800');
    await user.press('Enter');
    await expect(() => h.value).toBe('#ff8800');
    await user.click(() => sr(h).querySelector('.model'));
    await expect(() => [input(h, 'r').value, input(h, 'g').value, input(h, 'b').value]).toEqual(['255', '136', '0']);
    await user.fill(() => input(h, 'b'), '255');
    await user.press('Enter');
    await expect(() => h.value).toBe('#ff88ff');
    await user.click(() => sr(h).querySelector('.model'));
    await expect(() => sr(h).querySelector('.model').textContent).toBe('HSL');
    await user.click(() => sr(h).querySelector('.model'));
    await user.fill(() => input(h, 'hex'), 'not a color');
    await user.press('Enter');
    await expect(() => [h.value, input(h, 'hex').value]).toEqual(['#ff88ff', 'ff88ff']);
  });

  test('the color square keeps its corners whatever the theme rounds', async ({ mount, expect }) => {
    const box = await mount(`<div style="--forgo-radius-control:999px;--forgo-radius-box:40px;--forgo-radius-panel:40px">${markup('aria-label="C" value="#336699"')}</div>`);
    await expect(() => getComputedStyle(area(box.firstElementChild)).borderRadius).toBe('0px');
  });

  test('copy: the color in the format shown, opacity too; it says so and fires copy', async ({ mount, user, expect }) => {
    const h = await mount(markup('aria-label="C" value="#336699" alpha'));
    const copied = [], heard = [], copy = () => sr(h).querySelector('[part=copy]'), model = () => sr(h).querySelector('.model');
    h.addEventListener('copy', e => heard.push(e.detail.text));
    await withClipboard({ writeText: async t => { copied.push(t); } }, async () => {
      for (let i = 0; i < 3; i++) { await user.click(copy); await user.click(model); }
      await expect(() => copied).toEqual(['#336699', 'rgb(51 102 153)', 'hsl(210 50% 40%)']);
      await expect(copy).toHaveAccessibleName('Copy #336699');
      await expect(() => sr(h).querySelector('[role=status]').textContent).toMatch(/^Copied hsl/);
      h.value = '#33669980';
      for (let i = 0; i < 3; i++) { await user.click(copy); await user.click(model); }
      await expect(() => copied.slice(3)).toEqual(['#33669980', 'rgb(51 102 153 / 50%)', 'hsl(210 50% 40% / 50%)']);
    });
    await expect(() => heard).toEqual(copied);
  });

  test('a whole color typed or pasted into any box is understood, whatever the format', async ({ mount, user, expect }) => {
    const h = await mount(markup('aria-label="C" value="#000000"'));
    const changes = [];
    h.addEventListener('change', () => changes.push(h.value));
    const paste = (k, text) => { const data = new DataTransfer(); data.setData('text', text); const e = Object.defineProperty(new Event('paste', { bubbles: true, cancelable: true }), 'clipboardData', { value: data }); input(h, k).dispatchEvent(e); return e.defaultPrevented; };
    await expect(paste('hex', 'rgb(51 102 153)')).toBe(true);
    await expect(() => [h.value, input(h, 'hex').value]).toEqual(['#336699', '336699']);
    await user.click(() => sr(h).querySelector('.model'));
    await expect(paste('r', ' #ff8800 ')).toBe(true);
    await expect(() => [input(h, 'r').value, input(h, 'g').value, input(h, 'b').value]).toEqual(['255', '136', '0']);
    await expect(paste('g', '12')).toBe(false);                     // a number is just that channel
    await user.fill(() => input(h, 'b'), 'hsl(210 50% 40%)');
    await user.press('Enter');
    await expect(() => [h.value, changes]).toEqual(['#336699', ['#336699', '#ff8800', '#336699']]);
  });

  test('eyedropper: the browser\'s where there is one, else the system\'s color window', async ({ mount, user, expect }) => {
    const had = Object.getOwnPropertyDescriptor(window, 'EyeDropper'), show = HTMLInputElement.prototype.showPicker;
    try {
      Object.defineProperty(window, 'EyeDropper', { configurable: true, value: class { open() { return Promise.resolve({ sRGBHex: '#123456' }); } } });
      const h = await mount(markup('aria-label="C" value="#336699" eyedropper')), button = () => sr(h).querySelector('.eyedrop');
      await expect(button).toHaveAccessibleName('Pick a color from the screen');
      await user.click(button);
      await expect(() => h.value).toBe('#123456');

      delete window.EyeDropper;
      let opened = null;
      HTMLInputElement.prototype.showPicker = function showPicker() { opened = this; };
      const g = await mount(markup('aria-label="C" value="#336699" eyedropper')), other = () => sr(g).querySelector('.eyedrop');
      await expect(other).toHaveAccessibleName('Open the system color picker');
      await user.click(other);
      await expect(() => [opened?.type, opened?.value]).toEqual(['color', '#336699']);
      let changes = 0;
      g.addEventListener('change', () => changes++);
      opened.value = '#ff8800';
      opened.dispatchEvent(new Event('input'));
      await expect(() => [g.value, changes]).toEqual(['#ff8800', 0]);
      opened.dispatchEvent(new Event('change'));
      await expect(() => changes).toBe(1);
      const none = await mount(markup('aria-label="C" value="#336699"'));
      await expect(() => getComputedStyle(sr(none).querySelector('.eyedrop')).display).toBe('none');
    } finally {
      HTMLInputElement.prototype.showPicker = show;
      if (had) Object.defineProperty(window, 'EyeDropper', had); else delete window.EyeDropper;
    }
  });

  test('palette: radios, arrows select, the current color is checked', async ({ mount, user, expect }) => {
    const h = await mount(`<forgo-color-picker aria-label="C" value="#0000ff"><option value="#ff0000">Red</option><option value="#00ff00">Green</option><option value="#0000ff">Blue</option></forgo-color-picker>`);
    const sw = () => [...sr(h).querySelectorAll('.swatch')];
    await expect(() => sr(h).querySelector('.palette')).toHaveRole('radiogroup');
    await expect(() => sw().map(s => s.getAttribute('aria-checked'))).toEqual(['false', 'false', 'true']);
    await expect(() => sw()[0]).toHaveAccessibleName('Red');
    await user.click(() => sw()[0]);
    await expect(() => h.value).toBe('#ff0000');
    await user.press('ArrowRight');
    await expect(() => [h.value, sw()[1].matches(':focus')]).toEqual(['#00ff00', true]);
  });

  test('palette options added or changed after connect show up', async ({ mount, expect }) => {
    const h = await mount(`<forgo-color-picker aria-label="C" value="#000000"><option value="#ff0000">Red</option></forgo-color-picker>`);
    const names = () => [...sr(h).querySelectorAll('.swatch')].map(s => s.getAttribute('aria-label'));
    await expect(names).toEqual(['Red']);
    h.insertAdjacentHTML('beforeend', '<option value="#00ff00">Green</option>');
    h.querySelector('option').textContent = 'Crimson';
    await expect(names).toEqual(['Crimson', 'Green']);
  });

  disabledContract(api, {
    markup: a => markup(`aria-label="C" value="#336699" ${a}`), part: area, state: h => h.value,
    form: { name: 'c', valueAttrs: 'value="#336699"' },
  });

  test('disabled: nothing is focusable or draggable', async ({ mount, user, expect }) => {
    const h = await mount(markup('aria-label="C" value="#336699" disabled'));
    await expect(() => [area(h).tabIndex, hue(h).tabIndex, input(h, 'hex').disabled]).toEqual([-1, -1, true]);
    await user.drag(() => area(h), { x: 30, y: 30 }, { force: true });
    await expect(() => h.value).toBe('#336699');
  });
});

suite('forgo-color-swatch', api => {
  const { test } = api;
  const markup = a => `<forgo-color-swatch ${a}></forgo-color-swatch>`;
  const btn = h => sr(h).querySelector('.trigger');

  disabledContract(api, {
    markup: a => markup(`label="C" value="#123456" ${a}`), part: btn, state: h => h.value,
    form: { name: 'c', valueAttrs: 'value="#123456"' },
    open: async ({ user }, h) => { await user.click(btn(h)); },
    isOpen: h => h.open,
  });

  lifecycleContract(api, {
    markup: markup('label="C" value="#123456"'),
    open: async ({ user, expect }, host) => { await user.click(btn(host)); await expect(() => host.open).toBe(true); },
    isOpen: host => host.open,
    works: async ({ user, expect }, host) => { await user.click(btn(host)); await expect(() => host.open).toBe(true); await user.press('Escape'); await expect(() => host.open).toBe(false); },
  });

  formControlContract(api, {
    markup, name: 'bg',
    restore: { state: '#ff8800', value: '#ff8800' },
    initial: { attrs: 'label="Background" value="#1e293b"', value: '#1e293b' },
    change: async ({ user }, h) => { await user.click(btn(h)); await user.press('Shift+ArrowUp'); await user.press('Escape'); },
    changed: '#2b3a54',                          // brightness 23% → 33%
  });

  a11yContract(api, {
    variants: { default: markup('label="Background" value="#1e293b"') },
    part: btn, role: 'button', name: 'Background: #1e293b',
  });

  /* a dialog with several controls: Tab walks through it, then on out */
  test('focus: Tab walks the popup, then leaves to the next element and closes it', async ({ mount, user, expect }) => {
    await mount(`<button id=before>before</button>${markup('label="C" value="#1e293b"')}<button id=after>after</button>`);
    await user.click(() => btn(swatch()));
    const stops = [];
    for (let i = 0; i < 8 && document.activeElement?.id !== 'after'; i++) {
      await user.press('Tab');
      stops.push(document.activeElement?.id || 'swatch');
    }
    await expect(() => stops.at(-1)).toBe('after');
    await expect(() => swatch().open).toBe(false);
  });

  test('focus: Shift+Tab from the popup reaches the button, then the previous element', async ({ mount, user, expect }) => {
    await mount(`<button id=before>before</button>${markup('label="C" value="#1e293b"')}<button id=after>after</button>`);
    await user.click(() => btn(swatch()));
    await user.press('Shift+Tab');
    await expect(() => btn(swatch())).toBeFocused();
    await user.press('Shift+Tab');
    await expect(() => document.activeElement?.id).toBe('before');
    await expect(() => swatch().open).toBe(false);
  });

  test('opens a labelled dialog with focus in the picker; Escape returns to the button', async ({ mount, user, expect }) => {
    const h = await mount(markup('label="Background" value="#1e293b"'));
    await user.click(btn(h));
    await expect(() => [h.open, btn(h).getAttribute('aria-expanded')]).toEqual([true, 'true']);
    await expect(() => sr(h).querySelector('.panel')).toHaveRole('dialog');
    await expect(() => sr(h).querySelector('.panel')).toHaveAccessibleName('Background');
    await expect(() => area(h)).toBeFocused();
    await user.press('Escape');
    await expect(() => h.open).toBe(false);
    await expect(() => btn(h)).toBeFocused();
  });

  test('picking updates the chip, the name and the form live', async ({ mount, user, expect }) => {
    const h = await mount(markup('label="Tag" show-value value="#22c55e" palette="#ef4444, #22c55e"'));
    await user.click(btn(h));
    await user.click(() => sr(h).querySelector('.swatch'));
    await expect(() => [h.value, sr(h).querySelector('.value').textContent]).toEqual(['#ef4444', '#ef4444']);
    await expect(() => btn(h)).toHaveAccessibleName('Tag: #ef4444');
  });

  test('an outside click closes without stealing focus', async ({ mount, user, expect }) => {
    await mount(`<input id=other aria-label="other">${markup('label="C" value="#123456"')}`);
    await user.click(() => btn(swatch()));
    await user.click('#other');
    await expect(() => swatch().open).toBe(false);
    await expect(() => document.getElementById('other')).toBeFocused();
  });
});
