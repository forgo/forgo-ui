import { suite } from '../harness/core.js';
import { resizeHandle } from '../../src/shared/resize-handle.js';

/* a 10px handle driving a px value, logging set() calls */
async function setup(mount, opts = {}, dir = 'ltr') {
  const wrap = await mount(`<div dir="${dir}" style="padding:40px"><div data-h style="width:10px;height:80px;background:#666"></div></div>`);
  const el = wrap.querySelector('[data-h]');
  const state = { value: opts.value ?? 200, sets: [], toggles: 0, cancelled: null, dragging: [] };
  const handle = resizeHandle(el, {
    get: () => state.value,
    set: (v, { commit }) => { state.value = Math.min(400, Math.max(100, v)); state.sets.push({ v: state.value, commit }); },
    min: () => 100, max: () => 400, step: () => 10,
    label: 'Resize sidebar',
    toggle: () => { state.toggles++; },
    cancel: before => { state.cancelled = before; },
    dragging: on => state.dragging.push(on),
    ...opts,
  });
  return { el, state, handle };
}

suite('shared/resize-handle', ({ test, each }) => {
  test('a named, focusable window-splitter separator', async ({ mount, expect }) => {
    const { el } = await setup(mount);
    await expect(() => [el.getAttribute('role'), el.getAttribute('aria-orientation'), el.getAttribute('aria-label'), el.tabIndex])
      .toEqual(['separator', 'vertical', 'Resize sidebar', 0]);
    await expect(() => [el.getAttribute('aria-valuenow'), el.getAttribute('aria-valuemin'), el.getAttribute('aria-valuemax')]).toEqual(['200', '100', '400']);
  });

  each([
    { dir: 'ltr', reverse: false, grow: 'ArrowRight', shrink: 'ArrowLeft' },
    { dir: 'ltr', reverse: true, grow: 'ArrowLeft', shrink: 'ArrowRight' },
    { dir: 'rtl', reverse: false, grow: 'ArrowLeft', shrink: 'ArrowRight' },
    { dir: 'rtl', reverse: true, grow: 'ArrowRight', shrink: 'ArrowLeft' },
  ], r => `keys (${r.dir}${r.reverse ? ', reverse' : ''}): ${r.grow} grows, ${r.shrink} shrinks, Shift ×10, Home/End`, async ({ mount, user, expect }, r) => {
    const { el, state, handle } = await setup(mount, { reverse: r.reverse }, r.dir);
    el.focus();
    await user.press(r.grow);
    await expect(() => state.value).toBe(210);
    await user.press(r.shrink);
    await user.press(r.shrink);
    await expect(() => state.value).toBe(190);
    await user.press(`Shift+${r.grow}`);
    await expect(() => state.value).toBe(290);
    await user.press('End');
    await expect(() => state.value).toBe(400);
    await user.press('Home');
    await expect(() => state.value).toBe(100);
    handle.sync();
    await expect(() => el.getAttribute('aria-valuenow')).toBe('100');
  });

  test('vertical: ↓ grows (↑ when reverse); the separator line is horizontal', async ({ mount, user, expect }) => {
    const a = await setup(mount, { vertical: true });
    await expect(() => a.el.getAttribute('aria-orientation')).toBe('horizontal');
    a.el.focus();
    await user.press('ArrowDown');
    await expect(() => a.state.value).toBe(210);
    const b = await setup(mount, { vertical: () => true, reverse: true });
    b.el.focus();
    await user.press('ArrowUp');
    await expect(() => b.state.value).toBe(210);
  });

  test('drag moves by pixels from the press point; a click alone changes nothing', async ({ mount, user, expect }) => {
    const { el, state } = await setup(mount);
    await user.click(el);
    await expect(() => state.value).toBe(200);
    await user.drag(el, { x: 50, y: 0 });
    await expect(() => Math.round(state.value)).toBe(250);
    await expect(() => state.sets.at(-1).commit).toBe(true);
    await expect(() => state.dragging).toEqual([true, false, true, false]);
  });

  test('reverse drag: moving toward the start grows the pane', async ({ mount, user, expect }) => {
    const { el, state } = await setup(mount, { reverse: true });
    await user.drag(el, { x: -40, y: 0 });
    await expect(() => Math.round(state.value)).toBe(240);
  });

  test('Escape mid-drag restores the value', async ({ mount, user, expect }) => {
    const { el, state } = await setup(mount);
    const r = el.getBoundingClientRect();
    el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0, clientX: r.left + 5, clientY: r.top + 5 }));
    window.dispatchEvent(new PointerEvent('pointermove', { clientX: r.left + 65, clientY: r.top + 5 }));
    await user.press('Escape');
    await expect(() => [state.value, state.cancelled]).toEqual([200, 200]);
  });

  test('Enter and double-click toggle; a declining toggle leaves Enter alone', async ({ mount, user, expect }) => {
    const { el, state } = await setup(mount);
    el.focus();
    await user.press('Enter');
    el.dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
    await expect(() => state.toggles).toBe(2);
    const b = await setup(mount, { toggle: () => false });
    const ev = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true });
    b.el.dispatchEvent(ev);
    await expect(() => ev.defaultPrevented).toBe(false);
  });

  test('disabled: out of the tab order, keys and drags ignored; destroy() detaches', async ({ mount, user, expect }) => {
    let off = true;
    const { el, state, handle } = await setup(mount, { disabled: () => off });
    await expect(() => [el.tabIndex, el.getAttribute('aria-disabled')]).toEqual([-1, 'true']);
    el.dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true }));
    await expect(() => state.value).toBe(200);
    off = false;
    handle.sync();
    await expect(() => el.tabIndex).toBe(0);
    handle.destroy();
    el.dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true }));
    await expect(() => state.value).toBe(200);
  });
});
