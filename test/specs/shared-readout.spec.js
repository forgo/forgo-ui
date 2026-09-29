import { suite } from '../harness/core.js';
import { readoutStyles, syncReadout } from '../../src/shared/readout.js';

/* a 300px flex row host: [track][value], with the shared readout sheet */
async function host(mount, attrs = '') {
  const el = await mount(`<div ${attrs} style="width:300px;display:flex;gap:8px;align-items:center"></div>`);
  const root = el.attachShadow({ mode: 'open' });
  root.adoptedStyleSheets = [readoutStyles];
  root.innerHTML = '<div class="track" style="flex:1;height:10px"></div><span class="value"><span class="value-text">42%</span></span>';
  return { el, track: root.querySelector('.track'), value: root.querySelector('.value'), text: root.querySelector('.value-text') };
}
const box = n => n.getBoundingClientRect();

suite('shared/readout', ({ test }) => {
  test('default: beside the track, at the end', async ({ mount, expect }) => {
    const { track, value } = await host(mount);
    await expect(() => box(value).left > box(track).right).toBe(true);
  });

  test('value-position=start: before the track', async ({ mount, expect }) => {
    const { track, value } = await host(mount, 'value-position="start"');
    await expect(() => box(value).right < box(track).left).toBe(true);
  });

  test('value-width reserves a fixed width: the track keeps its size whatever the text', async ({ mount, expect }) => {
    const h = await host(mount, 'value-width="60"');
    syncReadout(h.value, h.el);
    const w = () => Math.round(box(h.track).width);
    const before = w();
    h.text.textContent = '100.00%';
    await expect(() => [w(), Math.round(box(h.value).width)]).toEqual([before, 60]);
    await expect(() => before).toBe(300 - 8 - 60);
  });

  test('top / bottom: a line of its own — the track spans the full width', async ({ mount, expect }) => {
    for (const pos of ['top', 'bottom']) {
      const h = await host(mount, `value-position="${pos}"`);
      await expect(() => Math.round(box(h.track).width)).toBe(300);
      await expect(() => (pos === 'top' ? box(h.value).bottom <= box(h.track).top : box(h.value).top >= box(h.track).bottom)).toBe(true);
    }
  });

  test('value-align start / center / end / thumb on a line of its own', async ({ mount, expect }) => {
    const h = await host(mount, 'value-position="top" value-align="start"');
    const textLeft = () => Math.round(box(h.text).left - box(h.el).left);
    await expect(textLeft).toBe(0);
    h.el.setAttribute('value-align', 'end');
    await expect(() => Math.round(box(h.el).right - box(h.text).right)).toBe(0);
    h.el.setAttribute('value-align', 'center');
    await expect(() => Math.abs((box(h.text).left + box(h.text).right) / 2 - (box(h.el).left + 150)) < 1).toBe(true);
    h.el.setAttribute('value-align', 'thumb');
    syncReadout(h.value, h.el, { at: 0.25, inset: '20px' });                  // thumb centre: 10 + 0.25 × 280 = 80
    await expect(() => Math.abs((box(h.text).left + box(h.text).right) / 2 - (box(h.el).left + 80)) < 1).toBe(true);
  });
});
