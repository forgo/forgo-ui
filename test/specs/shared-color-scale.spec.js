import { suite } from '../harness/core.js';
import { rest } from '../../src/shared/look.js';
import { themeColor, colorScale } from '../../src/shared/color-scale.js';

suite('shared/color-scale', ({ test }) => {
  test('themeColor: library names → tokens, CSS colors pass, junk → null', async ({ expect }) => {
    await expect(() => [themeColor('danger'), themeColor('Success'), themeColor('#0af'), themeColor('rgb(1 2 3)'), themeColor('nope'), themeColor('')])
      .toEqual([rest('danger'), rest('success'), '#0af', 'rgb(1 2 3)', null, null]);
  });

  test('colorScale: even stops, endpoints and midpoints mixed by the browser', async ({ expect }) => {
    const s = colorScale('success, warn, danger');
    await expect(() => [s(0), s(-1), s(1), s(2)]).toEqual([themeColor('success'), themeColor('success'), themeColor('danger'), themeColor('danger')]);
    await expect(() => s(0.25)).toBe(`color-mix(in oklch, ${themeColor('success')} 50%, ${themeColor('warn')})`);
    await expect(() => s(0.5)).toBe(themeColor('warn'));
  });

  test('colorScale: explicit positions, arrays, other spaces, functional colors; the result is a valid CSS color', async ({ expect }) => {
    const s = colorScale(['#00f', 'rgb(255, 0, 0) 80%']);
    await expect(() => s(0.4)).toBe('color-mix(in oklch, #00f 50%, rgb(255, 0, 0))');
    await expect(() => colorScale('red, blue', { space: 'srgb' })(0.5)).toBe('color-mix(in srgb, red 50%, blue)');
    await expect(() => CSS.supports('color', colorScale('success, danger')(0.3))).toBe(true);
    await expect(() => colorScale('')(0.5)).toBe(null);
  });
});
