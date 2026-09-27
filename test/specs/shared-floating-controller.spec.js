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

  test('matchWidth sizes the panel to the anchor', async ({ mount, expect }) => {
    const { anchor, panel, fc } = await setup(mount, { matchWidth: true });
    fc.open();
    await expect(() => Math.round(panel.getBoundingClientRect().width)).toBe(Math.round(anchor.getBoundingClientRect().width));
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
});
