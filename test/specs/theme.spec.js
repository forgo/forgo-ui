/**
 * Theme tokens: scoped [data-theme] islands must fully re-resolve — tier-1
 * primitives *and* tier-2 aliases — in both directions, and components inside
 * follow their island, not the page.
 */
import '../../src/index.js';
import { suite } from '../harness/core.js';

const prop = (el, name) => getComputedStyle(el).getPropertyValue(name).trim();
const bg = el => getComputedStyle(el.shadowRoot.querySelector('button')).backgroundColor;

suite('theme', ({ test, each }) => {
  test('a light island inside the (dark) page re-resolves tier-2 aliases', async ({ mount, expect }) => {
    const wrap = await mount('<div><div id=page>page</div><div id=island data-theme="light">island</div></div>');
    const page = wrap.querySelector('#page'), island = wrap.querySelector('#island');
    await expect(() => prop(page, '--forgo-surface')).toBe('#1a1a1f');
    await expect(() => prop(island, '--forgo-surface')).toBe('#f1f1f4');
    await expect(() => prop(island, '--forgo-text')).toBe('#18181b');
    await expect(() => prop(island, 'color-scheme')).toBe('light');
  });

  test('a dark island nested in a light scope restores dark tokens (incl. ring, shadow)', async ({ mount, expect }) => {
    const wrap = await mount('<div data-theme="light"><div id=dark data-theme="dark">x</div></div>');
    const dark = wrap.querySelector('#dark');
    await expect(() => prop(dark, '--forgo-surface')).toBe('#1a1a1f');
    await expect(() => prop(dark, '--forgo-ring')).toBe('0 0 0 1px #09090b, 0 0 0 3px #6d9cff');
    await expect(() => prop(dark, '--forgo-shadow-lg')).toBe('0 4px 12px rgba(0, 0, 0, 0.5)');
  });

  test('components follow their island, not the page', async ({ mount, expect }) => {
    const wrap = await mount('<div><forgo-button id=a>Dark</forgo-button><div data-theme="light"><forgo-button id=b>Light</forgo-button></div></div>');
    await expect(() => bg(wrap.querySelector('#a'))).toBe('rgb(26, 26, 31)');
    await expect(() => bg(wrap.querySelector('#b'))).toBe('rgb(241, 241, 244)');
  });

  /* Every component follows a [data-theme] island: its rendered colors (host
     and whole shadow tree) differ between a light and a dark island. A
     component with hard-coded colors — or tier-3 variables that skip the
     tier-2 chain — fails here. */
  const THEMED = {
    'forgo-button': '<forgo-button>Save</forgo-button>',
    'forgo-icon-button': '<forgo-icon-button icon="pencil" label="Edit"></forgo-icon-button>',
    'forgo-input': '<forgo-input aria-label="I" placeholder="x"></forgo-input>',
    'forgo-textarea': '<forgo-textarea aria-label="T"></forgo-textarea>',
    'forgo-checkbox': '<forgo-checkbox checked>C</forgo-checkbox>',
    'forgo-switch': '<forgo-switch checked>S</forgo-switch>',
    'forgo-radio-group': '<forgo-radio-group aria-label="R" value="a"><option value="a">A</option></forgo-radio-group>',
    'forgo-segmented': '<forgo-segmented aria-label="S" values="A,B"></forgo-segmented>',
    'forgo-select': '<forgo-select aria-label="S"><option value="a">A</option></forgo-select>',
    'forgo-multiselect': '<forgo-multiselect aria-label="M" value="a"><option value="a">A</option></forgo-multiselect>',
    'forgo-tags': '<forgo-tags aria-label="T" value="x"></forgo-tags>',
    'forgo-creatable': '<forgo-creatable aria-label="C" value="a"></forgo-creatable>',
    'forgo-combobox': '<forgo-combobox aria-label="C"><option>A</option></forgo-combobox>',
    'forgo-number-field': '<forgo-number-field aria-label="N" value="1"></forgo-number-field>',
    'forgo-date-picker': '<forgo-date-picker aria-label="D"></forgo-date-picker>',
    'forgo-slider': '<forgo-slider aria-label="V" value="40"></forgo-slider>',
    'forgo-tabs-line': '<forgo-tabs-line value="a"><forgo-tab value="a">A</forgo-tab><forgo-tab value="b">B</forgo-tab></forgo-tabs-line>',
    'forgo-tabs-box': '<forgo-tabs-box value="a"><forgo-tab value="a">A</forgo-tab><forgo-tab value="b">B</forgo-tab></forgo-tabs-box>',
    'forgo-accordion': '<forgo-accordion><forgo-accordion-item heading="H" open>Body</forgo-accordion-item></forgo-accordion>',
    'forgo-badge': '<forgo-badge color="accent">B</forgo-badge>',
    'forgo-alert': '<forgo-alert heading="H">Body</forgo-alert>',
    'forgo-progress': '<forgo-progress aria-label="P" value="40"></forgo-progress>',
    'forgo-code': '<forgo-code code="x"></forgo-code>',
    'forgo-code-editor': '<forgo-code-editor aria-label="C" value="x"></forgo-code-editor>',
    'forgo-copy-button': '<forgo-copy-button value="x"></forgo-copy-button>',
    'forgo-toolbar': '<forgo-toolbar aria-label="T" variant="surface"><button>x</button></forgo-toolbar>',
    'forgo-tree': '<forgo-tree aria-label="T"><forgo-tree-item selected>Item</forgo-tree-item></forgo-tree>',
    'forgo-scroll-area': '<forgo-scroll-area label="S" style="height:40px"><p style="height:200px">x</p></forgo-scroll-area>',
    'forgo-splitter': '<forgo-splitter style="height:60px"><div slot="start">a</div><div slot="end">b</div></forgo-splitter>',
    'forgo-layout': '<div style="height:80px"><forgo-layout fill="container"><div slot="header">h</div><div slot="left">l</div>m</forgo-layout></div>',
    'forgo-file-drop': '<forgo-file-drop aria-label="F"></forgo-file-drop>',
    'forgo-color-picker': '<forgo-color-picker aria-label="C" value="#336699"></forgo-color-picker>',
    'forgo-color-swatch': '<forgo-color-swatch label="C" value="#336699"></forgo-color-swatch>',
  };
  const PROPS = ['color', 'background-color', 'border-top-color', 'border-left-color', 'box-shadow', 'fill', 'stroke'];
  const colors = root => {
    const els = [root, ...(root.shadowRoot ? root.shadowRoot.querySelectorAll('*') : [])];
    return els.map(el => PROPS.map(p => getComputedStyle(el).getPropertyValue(p)).join('|')).join('\n');
  };
  each(Object.entries(THEMED).map(([tag, html]) => ({ tag, html })), r => `${r.tag} follows light/dark islands`, async ({ mount, expect }, { tag, html }) => {
    const wrap = await mount(`<div><div data-theme="dark">${html}</div><div data-theme="light">${html}</div></div>`);
    const [dark, light] = [...wrap.querySelectorAll(tag)];
    await expect(() => colors(dark) !== colors(light)).toBe(true);
  });

  test.fixme('setting --forgo-accent on any element moves its tint and focus ring too', async ({ mount, expect }) => {
    await mount('<div style="--forgo-accent: rgb(200, 0, 100)"><forgo-icon-button icon="check" label="On" toggle pressed></forgo-icon-button></div><forgo-icon-button id=plain icon="check" label="On" toggle pressed></forgo-icon-button>');
    const tint = sel => getComputedStyle(document.querySelector(sel).shadowRoot.querySelector('button')).backgroundColor;
    await expect(() => tint('div > forgo-icon-button') !== tint('#plain')).toBe(true);
  });

  test.fixme('text on the primary button has at least 4.5:1 contrast in dark and light', async ({ mount, expect }) => {
    await mount('<div><div data-theme=dark><forgo-button variant=primary>Save</forgo-button></div><div data-theme=light><forgo-button variant=primary>Save</forgo-button></div></div>');
    const ratio = mode => {
      const s = getComputedStyle(document.querySelector(`[data-theme=${mode}] forgo-button`).shadowRoot.querySelector('button'));
      const lum = c => { const [r, g, b] = c.match(/[\d.]+/g).slice(0, 3).map(v => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
      const [hi, lo] = [lum(s.color), lum(s.backgroundColor)].sort((a, b) => b - a);
      return (hi + 0.05) / (lo + 0.05);
    };
    await expect(() => [ratio('dark') >= 4.5, ratio('light') >= 4.5]).toEqual([true, true]);
  });
});
