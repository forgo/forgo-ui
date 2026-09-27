import '../../src/components/splitter/splitter.js';
import { suite } from '../harness/core.js';
import { a11yContract, disabledContract, lifecycleContract } from '../harness/conformance.js';

const S = (attrs = '') => `<forgo-splitter label="Sidebar width" style="width:400px;height:200px" ${attrs}>
  <div slot="start" id=a>Sidebar</div><div slot="end" id=b>Main</div></forgo-splitter>`;
const host = () => document.querySelector('forgo-splitter');
const div = () => host().shadowRoot.querySelector('.divider');
const width = id => document.getElementById(id).parentElement ? host().shadowRoot.querySelector(`[part="${id === 'a' ? 'start' : 'end'}"]`).getBoundingClientRect() : null;

suite('forgo-splitter', api => {
  const { test } = api;
  lifecycleContract(api, { markup: S('value="40"') });

  a11yContract(api, {
    variants: { default: S('value="30"'), vertical: S('vertical'), disabled: S('disabled') },
    part: h => h.shadowRoot.querySelector('.divider'), role: 'separator', name: 'Sidebar width',
  });

  disabledContract(api, {
    markup: a => S(`value="50" ${a}`),
    part: h => h.shadowRoot.querySelector('.divider'),
    state: h => h.value,
  });

  test('exposes value, limits and orientation on the separator', async ({ mount, expect }) => {
    await mount(S('value="30" min="10" max="80"'));
    await expect(() => ['aria-valuenow', 'aria-valuemin', 'aria-valuemax', 'aria-orientation'].map(a => div().getAttribute(a)))
      .toEqual(['30', '10', '80', 'vertical']);
    host().setAttribute('vertical', '');
    await expect(() => div().getAttribute('aria-orientation')).toBe('horizontal');
  });

  test('value sizes the start pane', async ({ mount, expect }) => {
    await mount(S('value="25"'));
    await expect(() => Math.round(width('a').width)).toBe(Math.round((400 - 1) * 0.25));
    host().value = 60;
    await expect(() => Math.round(width('a').width)).toBe(Math.round((400 - 1) * 0.6));
  });

  test('arrows step (Shift ×10), Home/End hit the limits; input + change fire', async ({ mount, user, expect }) => {
    await mount(S('value="30" min="10" max="80" step="5"'));
    const ev = [];
    host().addEventListener('input', () => ev.push('input'));
    host().addEventListener('change', () => ev.push('change'));
    await user.click(div);
    await user.press('ArrowRight');
    await expect(() => host().value).toBe(35);
    await user.press('Shift+ArrowLeft');
    await expect(() => host().value).toBe(10);          // 35 − 50 clamps to min
    await user.press('End');
    await expect(() => host().value).toBe(80);
    await user.press('End');                            // no change: no events
    await user.press('Home');
    await expect(() => [host().value, ev]).toEqual([10, ['input', 'change', 'input', 'change', 'input', 'change', 'input', 'change']]);
  });

  test('vertical uses ↑ ↓; RTL mirrors ← →', async ({ mount, user, expect }) => {
    await mount(S('vertical value="50"'));
    await user.click(div);
    await user.press('ArrowDown');
    await expect(() => host().value).toBe(51);
    await mount(`<div dir="rtl">${S('value="50"')}</div>`);
    await user.click(div);
    await user.press('ArrowLeft');
    await expect(() => host().value).toBe(51);
  });

  test('drag moves the divider with the pointer, then commits', async ({ mount, user, expect }) => {
    await mount(S('value="50"'));
    const ev = [];
    host().addEventListener('input', () => ev.push('input'));
    host().addEventListener('change', () => ev.push('change'));
    await user.drag(div, { x: -100, y: 0 });
    await expect(() => Math.round(host().value)).toBe(25);     // −100px of a 399px span
    await expect(() => [ev.includes('input'), ev.filter(e => e === 'change').length, ev.at(-1)]).toEqual([true, 1, 'change']);
    await expect(() => div()).toBeFocused();
  });

  test('Escape mid-drag restores the size, without change', async ({ mount, user, expect }) => {
    await mount(S('value="50"'));
    let changes = 0;
    host().addEventListener('change', () => changes++);
    await user.drag(div, { x: 80, y: 0 }, {
      beforeRelease: async d => { await d.keyDown('Escape'); await d.keyUp('Escape'); },
    });
    await expect(() => [host().value, changes]).toEqual([50, 0]);
  });

  test('collapsible: Enter collapses to min and restores; so does double-click', async ({ mount, user, expect }) => {
    await mount(S('value="40" min="5" collapsible'));
    await user.click(div);
    await user.press('Enter');
    await expect(() => [host().value, host().collapsed, host()._internals.states.has('collapsed')]).toEqual([5, true, true]);
    await user.press('Enter');
    await expect(() => [host().value, host().collapsed]).toEqual([40, false]);
    div().dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
    await expect(() => host().value).toBe(5);
    await user.press('ArrowRight');                     // moving away forgets the collapse
    await expect(() => host().collapsed).toBe(false);
  });

  test('disabled: drags do nothing', async ({ mount, user, expect }) => {
    await mount(S('value="50" disabled'));
    await user.drag(div, { x: -100, y: 0 }, { force: true });
    await expect(() => host().value).toBe(50);
  });
});
