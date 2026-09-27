import { suite } from '../harness/core.js';
import { startDrag, fractionsFor } from '../../src/shared/pointer-drag.js';

/* a 200×100 surface that starts a drag on pointerdown and records fractions */
async function surface(mount, extra = {}) {
  const el = await mount('<div style="width:200px;height:100px;background:#333;margin:20px" data-surface></div>');
  const log = { moves: [], end: null };
  el.addEventListener('pointerdown', e => {
    startDrag(e, { surface: el, onMove: p => log.moves.push(p), onEnd: r => { log.end = r; }, ...extra });
  });
  return { el, log };
}

suite('shared/pointer-drag', ({ test }) => {
  test('fractionsFor clamps to 0..1 and applies an offset', async ({ mount, expect }) => {
    const el = await mount('<div style="width:200px;height:100px"></div>');
    const r = el.getBoundingClientRect();
    await expect(() => fractionsFor(el, r.left + 50, r.top + 25)).toEqual({ x: r.left + 50, y: r.top + 25, fx: 0.25, fy: 0.25 });
    await expect(() => [fractionsFor(el, r.left - 99, r.top).fx, fractionsFor(el, r.right + 99, r.top).fx]).toEqual([0, 1]);
    await expect(() => fractionsFor(el, r.left + 60, r.top, { x: 10, y: 0 }).fx).toBe(0.25);
  });

  test('drag reports moves and ends at the release point', async ({ mount, user, expect }) => {
    const { el, log } = await surface(mount);
    await user.drag(el, { x: 60, y: 0 });        // from center (0.5) to +60px → 0.8
    await expect(() => log.end).toEqual({ cancelled: false });
    await expect(() => log.moves.length >= 2).toBe(true);
    await expect(() => Math.round(log.moves.at(-1).fx * 100)).toBe(80);
  });

  test('Escape cancels a drag in progress', async ({ mount, user, note, expect }) => {
    const { el, log } = await surface(mount);
    const r = el.getBoundingClientRect();
    await note('pointerdown, then Escape');
    el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, clientX: r.left + 10, clientY: r.top + 10 }));
    await user.press('Escape', { allowFocusLoss: true });
    await expect(() => log.end).toEqual({ cancelled: true });
  });

  test('the rect is read fresh: scrolling mid-drag keeps fractions right', async ({ mount, note, expect }) => {
    const wrap = await mount('<div style="height:200px;overflow:auto" id=scroller><div style="height:600px;padding-top:50px"><div id=s style="width:200px;height:100px;background:#333"></div></div></div>');
    const el = wrap.querySelector('#s');
    const scroller = wrap;
    const moves = [];
    el.addEventListener('pointerdown', e => startDrag(e, { surface: el, onMove: p => moves.push(p) }));
    let r = el.getBoundingClientRect();
    el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, clientX: r.left + 20, clientY: r.top + 10 }));
    await note('scroll the container 40px, then move to the new box position');
    scroller.scrollTop = 40;
    r = el.getBoundingClientRect();
    window.dispatchEvent(new PointerEvent('pointermove', { clientX: r.left + 150, clientY: r.top + 10 }));
    window.dispatchEvent(new PointerEvent('pointerup', { clientX: r.left + 150, clientY: r.top + 10 }));
    await expect(() => moves.at(-1).fx).toBe(0.75);
  });
});
