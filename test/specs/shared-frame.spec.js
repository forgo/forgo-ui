import { frameThrottle } from '../../src/shared/frame.js';
import { suite } from '../harness/core.js';

const frame = () => new Promise(r => requestAnimationFrame(() => r()));

suite('shared/frame', ({ test }) => {
  test('leading call runs at once; a burst collapses into one trailing call with the latest args', async ({ expect }) => {
    const calls = [];
    const t = frameThrottle(v => calls.push(v));
    t(1); t(2); t(3);
    await expect(() => calls).toEqual([1]);
    await frame(); await frame();
    await expect(() => calls).toEqual([1, 3]);
  });

  test('after the frame, the next call is a leading call again', async ({ expect }) => {
    const calls = [];
    const t = frameThrottle(v => calls.push(v));
    t('a');
    await frame(); await frame();
    t('b');
    await expect(() => calls).toEqual(['a', 'b']);
  });

  test('flush runs the pending call now; cancel drops it', async ({ expect }) => {
    const calls = [];
    const t = frameThrottle(v => calls.push(v));
    t(1); t(2);
    t.flush();
    await expect(() => calls).toEqual([1, 2]);
    t(3); t(4);
    t.cancel();
    await frame(); await frame();
    await expect(() => calls).toEqual([1, 2, 3]);
    t(5);
    await expect(() => calls).toEqual([1, 2, 3, 5]);
  });
});
