import { suite } from '../harness/core.js';
import { FloatingController } from '../../src/shared/floating-controller.js';
import { virtualAnchor } from '../../src/shared/positioning.js';

async function setup(mount, opts = {}) {
  const wrap = await mount('<div><button id=anchor style="margin:40px">Anchor</button><div id=panel style="position:fixed;display:none;width:120px;height:60px"><button id=inside>inside</button></div></div>');
  const anchor = wrap.querySelector('#anchor'), panel = wrap.querySelector('#panel');
  const style = document.createElement('style');
  style.textContent = '#panel.open { display: block !important; } #panel { inset: auto; margin: 0; }';
  wrap.append(style);
  return { anchor, panel, fc: new FloatingController(anchor, panel, { placement: 'bottom-start', offset: 2, ...opts }) };
}

suite('shared/floating-controller', ({ test }) => {
  test('open positions and reveals; close hides', async ({ mount, expect }) => {
    const { anchor, panel, fc } = await setup(mount);
    fc.open();
    await expect(() => panel.classList.contains('open')).toBe(true);
    await expect(() => Math.round(panel.getBoundingClientRect().top)).toBe(Math.round(anchor.getBoundingClientRect().bottom + 2));
    await expect(() => panel.dataset.placement).toBe('bottom-start');
    fc.close();
    await expect(() => panel.classList.contains('open')).toBe(false);
  });

  test('width: the anchor’s, a length, or its content (never narrower than the anchor)', async ({ mount, expect }) => {
    let width = 'var(--_anchor-w)';
    const { anchor, panel, fc } = await setup(mount, { width: () => width });
    const w = el => Math.round(el.getBoundingClientRect().width);
    fc.open();
    await expect(() => w(panel)).toBe(w(anchor));
    width = '300px';
    fc.reposition();
    await expect(() => w(panel)).toBe(300);
    width = 'max-content';
    fc.reposition();
    await expect(() => w(panel) >= w(anchor) && w(panel) !== 300).toBe(true);
  });

  test('closing with focus inside returns it to the anchor; otherwise leaves it', async ({ mount, expect }) => {
    const { anchor, panel, fc } = await setup(mount);
    fc.open();
    panel.querySelector('#inside').focus();
    fc.close();
    await expect(anchor).toBeFocused();
    fc.open();
    const other = document.createElement('button'); other.textContent = 'other';
    panel.parentElement.append(other);
    other.focus();
    fc.close();
    await expect(other).toBeFocused();
  });

  test('topLayer renders through the Popover API', async ({ mount, expect }) => {
    const { panel, fc } = await setup(mount, { topLayer: true });
    await expect(() => panel.getAttribute('popover')).toBe('manual');
    fc.open();
    await expect(() => panel.matches(':popover-open')).toBe(true);
    fc.close();
    await expect(() => panel.matches(':popover-open')).toBe(false);
  });

  test('virtual anchors: position at the point; focus falls back to contextElement', async ({ mount, expect }) => {
    const { anchor, panel } = await setup(mount);
    const fc = new FloatingController(virtualAnchor(150, 120, anchor), panel, { placement: 'bottom-start', offset: 0 });
    fc.open();
    await expect(() => [Math.round(panel.getBoundingClientRect().left), Math.round(panel.getBoundingClientRect().top)]).toEqual([150, 120]);
    panel.querySelector('#inside').focus();
    fc.close();
    await expect(anchor).toBeFocused();
  });

  test('a panel taller than the room available never covers its anchor', async ({ mount, expect }) => {
    const { anchor, panel, fc } = await setup(mount);
    anchor.style.cssText = 'position:fixed;left:40px;top:45vh;margin:0';
    panel.style.height = '3000px';
    fc.open();
    await expect(() => {
      const a = anchor.getBoundingClientRect(), p = panel.getBoundingClientRect();
      return p.top >= a.bottom || p.bottom <= a.top;
    }).toBe(true);
  });

  test('a panel above its anchor stays attached when it shrinks', async ({ mount, expect }) => {
    const { anchor, panel, fc } = await setup(mount);
    anchor.style.cssText = 'position:fixed;left:40px;bottom:10px;margin:0';
    panel.style.height = '200px';
    fc.open();
    await expect(() => panel.dataset.placement).toBe('top-start');
    await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));   // past the first resize callback
    panel.style.height = '60px';
    await expect(() => Math.round(anchor.getBoundingClientRect().top - panel.getBoundingClientRect().bottom)).toBe(2);
  });

  test('scrolling repositions at most once per frame', async ({ mount, expect }) => {
    let moves = 0;
    const { fc } = await setup(mount, { onReposition: () => moves++ });
    fc.open();
    await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
    moves = 0;
    for (let i = 0; i < 5; i++) window.dispatchEvent(new Event('scroll'));
    await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
    await expect(moves).toBe(1);
  });
});
