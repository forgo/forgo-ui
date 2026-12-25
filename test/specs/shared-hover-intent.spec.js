import '../../src/components/popover/popover.js';
import { suite } from '../harness/core.js';
import { betweenRects } from '../../src/shared/hover-intent.js';

const R = (left, top, right, bottom) => ({ left, top, right, bottom });

suite('shared/hover-intent', ({ test, each }) => {
  const trigger = R(100, 100, 140, 120);
  each([
    { name: 'straight down into the panel', p: [120, 140], panel: R(60, 160, 260, 300), want: true },
    { name: 'diagonally toward its far corner', p: [180, 145], panel: R(60, 160, 260, 300), want: true },
    { name: 'beside the trigger, off the path', p: [200, 124], panel: R(60, 160, 260, 300), want: false },
    { name: 'past the panel', p: [120, 320], panel: R(60, 160, 260, 300), want: false },
    { name: 'panel above', p: [120, 90], panel: R(60, 10, 260, 80), want: true },
    { name: 'panel to the right', p: [150, 110], panel: R(160, 60, 300, 200), want: true },
    { name: 'touching boxes', p: [120, 120], panel: R(60, 120, 260, 300), want: true },
  ], r => r.name, async ({ expect }, { p, panel, want }) => {
    await expect(betweenRects(...p, trigger, panel)).toBe(want);
  });

  test('a hover popover survives a wide gap crossed slowly, and closes when the pointer leaves', async ({ mount, expect }) => {
    await mount('<div style="padding:100px"><forgo-popover trigger="hover" offset="60" hover-close-delay="50" label="P"><button id=t style="width:80px">Hover</button><p style="width:200px;height:60px">Hi</p></forgo-popover></div>');
    const pop = document.querySelector('forgo-popover'), t = document.getElementById('t').getBoundingClientRect();
    const move = (x, y) => document.dispatchEvent(new PointerEvent('pointermove', { clientX: x, clientY: y }));
    pop.dispatchEvent(new PointerEvent('pointerenter', { pointerType: 'mouse' }));
    await expect(() => pop.open).toBe(true);
    const x = t.left + 40;
    for (let y = t.bottom + 5; y < t.bottom + 60; y += 10) { move(x, y); await new Promise(r => setTimeout(r, 70)); }
    await expect(pop.open).toBe(true);
    move(x + 400, t.bottom + 20);
    await expect(() => pop.open).toBe(false);
  });
});
