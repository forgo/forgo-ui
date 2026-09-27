import { suite } from '../harness/core.js';
import { insetsOf, insetProps } from '../../src/shared/insets.js';

suite('shared/insets', ({ test }) => {
  test('insetsOf: distance from each viewport edge, rounded and never negative', async ({ expect }) => {
    const vp = { width: 1000, height: 800 };
    await expect(() => insetsOf({ top: 56.4, left: 240, right: 760, bottom: 760.6 }, vp)).toEqual({ top: 56, right: 240, bottom: 39, left: 240 });
    await expect(() => insetsOf({ top: -20, left: -5, right: 1100, bottom: 900 }, vp)).toEqual({ top: 0, right: 0, bottom: 0, left: 0 });
  });

  test('insetProps names one px custom property per side', async ({ expect }) => {
    await expect(() => insetProps('--x-body', { top: 10, right: 30, bottom: 10, left: 20 }))
      .toEqual({ '--x-body-top': '10px', '--x-body-right': '30px', '--x-body-bottom': '10px', '--x-body-left': '20px' });
  });

  test('defaults to the window viewport', async ({ mount, expect }) => {
    const el = await mount('<div style="position:fixed;top:5px;left:5px;width:50px;height:50px"></div>');
    const ins = insetsOf(el.getBoundingClientRect());
    await expect(() => [ins.top, ins.left, ins.right]).toEqual([5, 5, document.documentElement.clientWidth - 55]);
  });
});
