import '../../src/components/slider/slider.js';
import { suite } from '../harness/core.js';
import { disabledContract, formControlContract, a11yContract } from '../harness/conformance.js';

const thumb = host => host.shadowRoot.querySelector('[role=slider]');
const track = host => host.shadowRoot.querySelector('.track');
const markup = attrs => `<forgo-slider ${attrs}></forgo-slider>`;

suite('forgo-slider', api => {
  const { test, each } = api;

  disabledContract(api, {
    markup: a => markup(`aria-label="Volume" value="40" ${a}`), part: thumb, state: h => h.value,
    form: { name: 'vol', valueAttrs: 'value="40"' },
  });

  formControlContract(api, {
    markup, name: 'vol',
    initial: { attrs: 'value="40"', value: '40' },
    change: async ({ user }, host) => { await user.click(thumb(host)); await user.press('End'); },
    changed: '100',
    label: thumb,
  });

  a11yContract(api, {
    variants: { default: markup('aria-label="Volume" value="40"'), 'with value text': markup('aria-label="Zoom" value="100" min="50" max="200" value-text="{value}%" show-value') },
    part: thumb, role: 'slider', name: 'Volume',
  });

  test('exposes min / max / now and a value text', async ({ mount, expect }) => {
    const host = await mount(markup('aria-label="Zoom" min="50" max="200" step="10" value="100" value-text="{value}%"'));
    await expect(thumb(host)).toHaveAttribute('aria-valuemin', '50');
    await expect(thumb(host)).toHaveAttribute('aria-valuemax', '200');
    await expect(thumb(host)).toHaveAttribute('aria-valuenow', '100');
    await expect(thumb(host)).toHaveAttribute('aria-valuetext', '100%');
  });

  test('keys: arrows ±step, PageUp/Down ±10%, Home/End; input + change each key', async ({ mount, user, expect }) => {
    const host = await mount(markup('aria-label="V" value="50"'));
    let inputs = 0, changes = 0;
    host.addEventListener('input', () => inputs++);
    host.addEventListener('change', () => changes++);
    await user.click(thumb(host));
    const at = n => expect(() => host.value).toBe(n);
    await user.press('ArrowRight'); await at(51);
    await user.press('ArrowDown'); await at(50);
    await user.press('PageUp'); await at(60);
    await user.press('PageDown'); await at(50);
    await user.press('End'); await at(100);
    await user.press('ArrowRight'); await at(100);          // clamped, no event
    await user.press('Home'); await at(0);
    await expect(() => [inputs, changes]).toEqual([6, 6]);
  });

  test('clicking the track jumps there', async ({ mount, user, expect }) => {
    const host = await mount(`<div style="width:300px">${markup('aria-label="V" value="0"')}</div>`);
    const s = host.querySelector('forgo-slider');
    await user.click(track(s), { position: { x: track(s).getBoundingClientRect().width * 0.75, y: 8 } });
    await expect(() => Math.abs(s.value - 75) <= 3).toBe(true);
    await expect(thumb(s)).toBeFocused();
  });

  test('dragging the thumb: input while moving, one change on release', async ({ mount, user, expect }) => {
    const host = await mount(`<div style="width:300px">${markup('aria-label="V" value="10"')}</div>`);
    const s = host.querySelector('forgo-slider');
    let inputs = 0, changes = 0;
    s.addEventListener('input', () => inputs++);
    s.addEventListener('change', () => changes++);
    await user.drag(thumb(s), { x: 140, y: 0 });
    await expect(() => s.value > 50).toBe(true);
    await expect(() => inputs > 1).toBe(true);
    await expect(() => changes).toBe(1);
  });

  test('values snap to step without float drift', async ({ mount, user, expect }) => {
    const host = await mount(markup('aria-label="Opacity" min="0" max="1" step="0.1" value="0.3"'));
    await user.click(thumb(host));
    await user.press('ArrowRight');
    await expect(() => host.value).toBe(0.4);
    await expect(thumb(host)).toHaveAttribute('aria-valuenow', '0.4');
  });

  test('out-of-range / off-step values are clamped and snapped', async ({ mount, note, expect }) => {
    const host = await mount(markup('aria-label="V" min="0" max="10" step="2" value="7"'));
    await expect(() => host.value).toBe(8);
    await note('value = 99');
    host.value = 99;
    await expect(() => host.value).toBe(10);
  });

  test('no value → midpoint (like <input type=range>)', async ({ mount, expect }) => {
    const host = await mount(markup('aria-label="V" min="0" max="10"'));
    await expect(() => host.value).toBe(5);
  });

  each([{ size: '12px' }, { size: '24px' }], r => `themes via --forgo-slider-thumb-size=${r.size}`, async ({ mount, expect }, { size }) => {
    const host = await mount(`<forgo-slider aria-label="V" style="--forgo-slider-thumb-size:${size}"></forgo-slider>`);
    await expect(() => `${Math.round(thumb(host).getBoundingClientRect().width)}px`).toBe(size);
  });
});
