import { suite } from '../harness/core.js';
import { position, virtualAnchor, scrollParents, anchorVisible } from '../../src/shared/positioning.js';

/* a fixed anchor box and a fixed-size floating box */
async function boxes(mount, anchorCss) {
  const wrap = await mount(`<div><div id=a style="position:fixed;width:100px;height:40px;${anchorCss}"></div><div id=f style="position:fixed;width:80px;height:30px"></div></div>`);
  return { a: wrap.querySelector('#a'), f: wrap.querySelector('#f') };
}

suite('shared/positioning', ({ test, each }) => {
  each([
    { placement: 'bottom', want: { x: 210, y: 244 } },
    { placement: 'bottom-start', want: { x: 200, y: 244 } },
    { placement: 'bottom-end', want: { x: 220, y: 244 } },
    { placement: 'top', want: { x: 210, y: 166 } },
    { placement: 'right', want: { x: 304, y: 205 } },
    { placement: 'left-start', want: { x: 116, y: 200 } },
  ], r => `placement ${r.placement}`, async ({ mount, expect }, { placement, want }) => {
    const { a, f } = await boxes(mount, 'left:200px;top:200px');
    await expect(() => { const p = position(a, f, { placement, offset: 4 }); return { x: p.x, y: p.y }; }).toEqual(want);
  });

  test('flips to the opposite side when the main side overflows', async ({ mount, expect }) => {
    const { a, f } = await boxes(mount, 'left:200px;top:4px');
    await expect(() => position(a, f, { placement: 'top' }).placement).toBe('bottom');
  });

  test('clamps into the viewport with padding', async ({ mount, expect }) => {
    const { a, f } = await boxes(mount, 'left:-50px;top:200px');
    await expect(() => position(a, f, { placement: 'bottom-start', padding: 8 }).x).toBe(8);
  });

  test('virtual anchors position at a point', async ({ mount, expect }) => {
    const { f } = await boxes(mount, 'left:0;top:0');
    await expect(() => { const p = position(virtualAnchor(300, 250), f, { placement: 'bottom-start', offset: 0 }); return [p.x, p.y]; }).toEqual([300, 250]);
  });

  test('scrollParents follows the flat tree: slotted content sees the shadow scroller that renders it', async ({ mount, expect }) => {
    const host = await mount('<div><span id=slotted>anchor</span></div>');
    const root = host.attachShadow({ mode: 'open' });
    root.innerHTML = '<div id=scroller style="overflow:auto;height:40px"><slot></slot></div>';
    const anchor = host.querySelector('#slotted');
    await expect(() => scrollParents(anchor).includes(root.getElementById('scroller'))).toBe(true);
  });

  test('scrollParents crosses shadow roots; anchorVisible follows clipping', async ({ mount, expect }) => {
    const sc = await mount('<div id=sc style="height:60px;overflow:auto"><div style="height:300px"><div id=host></div></div></div>');
    const host = sc.querySelector('#host');
    const inner = host.attachShadow({ mode: 'open' }).appendChild(document.createElement('span'));
    inner.textContent = 'x';
    await expect(() => scrollParents(inner).includes(sc)).toBe(true);
    await expect(() => anchorVisible(inner, [sc])).toBe(true);
    sc.scrollTop = 200;
    await expect(() => anchorVisible(inner, [sc])).toBe(false);
  });

  test.fixme('start and end follow the reading direction', async ({ mount, expect }) => {
    const { a, f } = await boxes(mount, 'left:200px;top:200px;direction:rtl');
    await expect(() => [position(a, f, { placement: 'bottom-start' }).x, position(a, f, { placement: 'bottom-end' }).x]).toEqual([220, 200]);
  });
});
