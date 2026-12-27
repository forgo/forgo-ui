import { suite } from '../harness/core.js';
import { space, radiusBox, around, lineCorner, within, panelPad, fieldPad, headingFont, trim, fieldLine, onLine } from '../../src/shared/shape.js';

const probe = (host, prop, value) => { host.style.setProperty(prop, value); return getComputedStyle(host).getPropertyValue(prop); };
const box = (mount, vars = '') => mount(`<div style="${vars}"><p style="margin:0;width:200px;height:100px"></p></div>`).then(d => d.firstElementChild);

suite('shared/shape', ({ test, each }) => {
  test('space(px) is that many px, follows the theme\'s spacing, and refuses nonsense', async ({ mount, expect }) => {
    const p = await box(mount);
    await expect(() => [3, 4, 6, 8, 9, 20].map(n => probe(p, 'padding-top', space(n)))).toEqual(['3px', '4px', '6px', '8px', '9px', '20px']);
    const wide = await box(mount, '--forgo-space-1: 8px; --forgo-space-2: 16px');
    await expect(() => [6, 8].map(n => probe(wide, 'padding-top', space(n)))).toEqual(['12px', '16px']);
    let threw = 0;
    for (const bad of [-1, NaN, undefined]) { try { space(bad); } catch { threw++; } }
    await expect(() => threw).toBe(3);
  });

  each([
    ['', '4px'], ['--forgo-radius-control: 10px', '10px'], ['--forgo-radius-control: 999px', '12px'],
    ['--forgo-radius-control: 999px; --forgo-radius-box: 30px', '30px'], ['--forgo-radius-control: 0px', '0px'],
  ].map(([vars, want]) => ({ vars, want })), r => `radiusBox with "${r.vars}" is ${r.want}`, async ({ mount, expect }, { vars, want }) => {
    const p = await box(mount, vars);
    await expect(() => probe(p, 'border-top-left-radius', radiusBox)).toBe(want);
  });

  test('inside a rounded panel: a smaller corner, never below 0; and padding that grows with the panel\'s', async ({ mount, expect }) => {
    const p = await box(mount, '--forgo-radius-panel: 20px'), flat = await box(mount, '--forgo-radius-panel: 0px');
    await expect(() => [p, flat].map(b => probe(b, 'border-top-left-radius', within('6px')))).toEqual(['14px', '0px']);
    await expect(() => [p, flat].map(b => probe(b, 'padding-top', panelPad('4px')))).toEqual(['8px', '4px']);
    await expect(() => probe(p, 'padding-top', panelPad('4px', '40px'))).toBe('16px');
  });

  test('a field stays half a line round when a popup squares off one side', async ({ mount, expect }) => {
    const p = await box(mount);
    await expect(() => ['4px', '999px'].map(r => probe(p, 'border-top-left-radius', lineCorner(r, '32px')))).toEqual(['4px', '16px']);
  });

  test('a box around rounded things follows their corner; around square ones it stays square', async ({ mount, expect }) => {
    const p = await box(mount);
    await expect(() => ['0px', '4px', '12px'].map(r => probe(p, 'border-top-left-radius', around('3px', r)))).toEqual(['0px', '7px', '15px']);
  });

  test('a pill field keeps its text clear of the curve', async ({ mount, expect }) => {
    const p = await box(mount), pill = await box(mount, '--forgo-radius-control: 999px');
    await expect(() => [p, pill].map(b => probe(b, 'padding-left', fieldPad('40px')))).toEqual(['8px', '12px']);
  });

  test('headings take the heading font, else the text font', async ({ mount, expect }) => {
    const p = await box(mount, '--forgo-font-sans: Georgia'), q = await box(mount, '--forgo-font-sans: Georgia; --forgo-font-heading: Courier');
    await expect(() => [p, q].map(b => probe(b, 'font-family', headingFont))).toEqual(['Georgia', 'Courier']);
  });

  test('fieldLine(): an input\'s letters stand in the middle of its box, whatever the font', async ({ mount, expect }) => {
    const s = new CSSStyleSheet();
    s.replaceSync(`div { display: flex; height: 40px; font: 20px Rockwell, Georgia, serif; } div::before { ${fieldLine('0')} } input { ${onLine} height: 100%; box-sizing: border-box; border: 0; font: inherit; }`);
    const host = await mount('<section></section>');
    host.attachShadow({ mode: 'open' }).adoptedStyleSheets = [s];
    host.shadowRoot.innerHTML = '<div><input value="Hxg"></div>';
    const box = host.shadowRoot.querySelector('div').getBoundingClientRect(), r = host.shadowRoot.querySelector('input').getBoundingClientRect();
    await expect(() => box.height).toBe(40);
    if (!CSS.supports('text-box', 'trim-both cap alphabetic')) return;
    const pen = document.createElement('canvas').getContext('2d');
    pen.font = '20px Rockwell, Georgia, serif';
    const m = pen.measureText('H'), letters = (r.top + r.bottom) / 2 + (m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 2 - m.actualBoundingBoxAscent / 2;
    await expect(() => Math.abs(letters - (box.top + box.bottom) / 2) <= 1.2).toBe(true);
  });

  test('trim() leaves the letters between two equal margins', async ({ mount, expect }) => {
    const s = new CSSStyleSheet();
    s.replaceSync(`div { font: 20px/1.4 Georgia; } span { display: block; ${trim('10px')} }`);
    const host = await mount('<section></section>');
    host.attachShadow({ mode: 'open' }).adoptedStyleSheets = [s];
    host.shadowRoot.innerHTML = '<div><span>Hxg</span></div>';
    if (!CSS.supports('text-box', 'trim-both cap alphabetic')) return;
    const pen = document.createElement('canvas').getContext('2d');
    pen.font = '20px Georgia';
    const cap = pen.measureText('H').actualBoundingBoxAscent;
    await expect(() => Math.abs(host.shadowRoot.querySelector('span').getBoundingClientRect().height - 20 - cap) < 1).toBe(true);
  });
});
