import { suite } from '../harness/core.js';
import { insetsOf, insetProps, clientRect, clips, regionOf, visibleRect } from '../../src/shared/insets.js';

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

  test('clientRect: the padding box minus borders and scrollbars', async ({ mount, expect }) => {
    const el = await mount('<div style="position:fixed;top:10px;left:20px;width:100px;height:50px;border:5px solid;overflow:scroll;scrollbar-width:auto"></div>');
    const r = clientRect(el);
    await expect(() => [r.top, r.left, Math.round(r.right - r.left), Math.round(r.bottom - r.top)])
      .toEqual([15, 25, el.clientWidth, el.clientHeight]);
  });

  test('regionOf: the nearest clipping ancestor it renders in — through slots and shadow roots', async ({ mount, expect }) => {
    const host = await mount('<div style="overflow:hidden;height:80px" id=outer><div id=host><b id=kid>x</b></div></div>');
    const inner = host.querySelector('#host');
    const root = inner.attachShadow({ mode: 'open' });
    root.innerHTML = '<div id=scroller style="overflow:auto;height:40px"><slot></slot></div>';
    await expect(() => regionOf(host.querySelector('#kid'))).toBe(root.getElementById('scroller'));
    await expect(() => regionOf(root.getElementById('scroller'))).toBe(host);
    await expect(() => [clips(host), clips(inner)]).toEqual([true, false]);
    const loose = await mount('<p>no clipping ancestor</p>');
    await expect(() => regionOf(loose)).toBe(null);
  });

  test('visibleRect: clipped by every clipping ancestor and the viewport', async ({ mount, expect }) => {
    const wrap = await mount(`<div style="position:fixed;top:50px;left:50px;width:200px;height:100px;overflow:hidden">
      <div id=big style="margin-top:60px;width:400px;height:400px"></div></div>`);
    const v = visibleRect(wrap.querySelector('#big'));
    await expect(() => [v.top, v.left, v.right, v.bottom].map(Math.round)).toEqual([110, 50, 250, 150]);
    wrap.style.top = '-500px';                                                      // scrolled away: empty
    const gone = visibleRect(wrap.querySelector('#big'));
    await expect(() => gone.bottom - gone.top).toBe(0);
  });
});
