import { parse, rgbToHsv, hsvToRgb, rgbToHsl, hslToRgb, toHex, toRgbString, toHslString, contrast, readableText, mix } from '../../src/shared/color.js';
import { suite } from '../harness/core.js';

suite('shared/color', ({ test }) => {
  test('parse: hex (3/4/6/8), rgb and hsl in comma and space syntax, alpha forms', async ({ expect }) => {
    await expect(() => [
      parse('#0af'), parse('#00aaff80'), parse('#0af8'),
      parse('rgb(0, 170, 255)'), parse('rgba(0,170,255,.5)'), parse('rgb(0 170 255 / 50%)'), parse('rgb(0% 100% 50%)'),
      parse('hsl(200, 100%, 50%)'), parse('hsl(0.5turn 100% 50% / 0.25)'),
    ].map(c => c && toHex(c))).toEqual([
      '#00aaff', '#00aaff80', '#00aaff88',
      '#00aaff', '#00aaff80', '#00aaff80', '#00ff80',
      '#00aaff', '#00ffff40',
    ]);
  });

  test('parse: names via the platform, transparent, objects, junk → null', async ({ expect }) => {
    await expect(() => [toHex(parse('rebeccapurple')), parse('transparent').a, toHex(parse({ r: 300, g: -4, b: 10.4 })), parse('nope'), parse(''), parse('rgb(1,2)'), parse(null)])
      .toEqual(['#663399', 0, '#ff000a', null, null, null, null]);
  });

  test('HSV and HSL round-trip through RGB', async ({ expect }) => {
    const samples = ['#000000', '#ffffff', '#ff0000', '#00aaff', '#7f3fbf', '#123456', '#fedcba'];
    await expect(() => samples.map(h => toHex(hsvToRgb(rgbToHsv(parse(h)))))).toEqual(samples);
    await expect(() => samples.map(h => toHex(hslToRgb(rgbToHsl(parse(h)))))).toEqual(samples);
    const hsv = rgbToHsv(parse('#00aaff'));
    await expect(() => [Math.round(hsv.h), hsv.s, hsv.v]).toEqual([200, 1, 1]);
  });

  test('format: hex with alpha only when needed; rgb/hsl strings', async ({ expect }) => {
    const c = parse('#00aaff');
    await expect(() => [toHex(c), toHex({ ...c, a: 0.5 }), toHex(c, { alpha: true }), toRgbString({ ...c, a: 0.5 }), toHslString(c)])
      .toEqual(['#00aaff', '#00aaff80', '#00aaffff', 'rgb(0 170 255 / 50%)', 'hsl(200 100% 50%)']);
  });

  test('contrast (WCAG), readable text, mix', async ({ expect }) => {
    const black = parse('#000'), white = parse('#fff');
    await expect(() => [contrast(black, white), contrast(white, white), contrast(parse('#777'), white)]).toEqual([21, 1, 4.48]);
    await expect(() => [readableText(parse('#ffcc00')), readableText(parse('#1e3a8a'))]).toEqual(['#000000', '#ffffff']);
    await expect(() => toHex(mix(black, white, 0.5))).toBe('#808080');
  });
});
