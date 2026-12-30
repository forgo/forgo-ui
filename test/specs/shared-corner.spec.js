import '../../src/components/avatar/avatar.js';
import { cornerOf } from '../../src/shared/corner.js';
import { suite } from '../harness/core.js';

suite('shared/corner', ({ each, test }) => {
  each([
    ['sharp', '<div style="width:100px;height:40px"></div>', 0, 0],
    ['px', '<div style="width:100px;height:40px;border-radius:6px"></div>', 6, 6],
    ['more than fits', '<div style="width:100px;height:40px;border-radius:999px"></div>', 20, 20],
    ['percent', '<div style="width:100px;height:40px;border-radius:50%"></div>', 50, 20],
    ['only that corner', '<div style="width:100px;height:40px;border-radius:6px 12px 6px 6px"></div>', 12, 12],
    ['a link around a picture', '<a style="display:block;width:40px"><img alt="" style="display:block;width:40px;height:40px;border-radius:50%"></a>', 20, 20],
    ['a component', '<forgo-avatar name="Ada" style="--forgo-avatar-size:40px"></forgo-avatar>', 20, 20],
    ['something small and round inside', '<div style="width:100px;height:40px"><div style="width:20px;height:20px;border-radius:50%"></div></div>', 0, 0],
    ['not shown', '<div style="display:none;border-radius:6px"></div>', 0, 0],
  ].map(([what, html, x, y]) => ({ what, html, x, y })), r => `${r.what}: ${r.x} by ${r.y}`, async ({ mount, expect }, { html, x, y }) => {
    const el = await mount(html);
    await expect(() => cornerOf(el, 'TopRight')).toEqual({ x, y });
  });
  test('nothing at all', async ({ expect }) => { await expect(cornerOf(undefined, 'TopLeft')).toEqual({ x: 0, y: 0 }); });
});
