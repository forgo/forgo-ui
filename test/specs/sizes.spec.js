import '../../src/index.js';
import { suite } from '../harness/core.js';

/* Every inline control shares one height scale (base.js sizeStyles), so a row
   of analogous controls at one data-size lines up: same height, same bottom. */
const BOXES = size => {
  const s = size ? `data-size="${size}"` : '';
  return [
    `<forgo-button ${s}>Button</forgo-button>`,
    `<forgo-icon-button ${s} icon="pencil" label="Edit"></forgo-icon-button>`,
    `<forgo-input ${s} aria-label="Input" width="120"></forgo-input>`,
    `<forgo-select ${s} aria-label="Select" width="120"><option value="a">Alpha</option></forgo-select>`,
    `<forgo-multiselect ${s} aria-label="Multi" width="120"><option value="a">Alpha</option></forgo-multiselect>`,
    `<forgo-tags ${s} aria-label="Tags" width="120"></forgo-tags>`,
    `<forgo-creatable ${s} aria-label="Creatable" width="120"></forgo-creatable>`,
    `<forgo-combobox ${s} aria-label="Combo" width="120"><option>Alpha</option></forgo-combobox>`,
    `<forgo-number-field ${s} aria-label="Number" width="100"></forgo-number-field>`,
    `<forgo-date-picker ${s} aria-label="Date" width="150"></forgo-date-picker>`,
    `<forgo-segmented ${s} aria-label="Seg" values="A,B"></forgo-segmented>`,
    `<forgo-color-swatch ${s} label="Color" value="#6d9cff"></forgo-color-swatch>`,
    `<forgo-copy-button ${s} value="x"></forgo-copy-button>`,
  ];
};
const ROWS = size => {
  const s = size ? `data-size="${size}"` : '';
  return [`<forgo-checkbox ${s}>Check</forgo-checkbox>`, `<forgo-switch ${s}>Switch</forgo-switch>`];
};
const H = { sm: 24, '': 28, lg: 36 };

suite('sizes', ({ each }) => {
  each(['sm', '', 'lg'].map(size => ({ size })), r => `data-size=${r.size || 'md'}: boxes share the control height and baseline`, async ({ mount, expect }, { size }) => {
    const row = await mount(`<div style="display:flex;align-items:flex-end;gap:6px;flex-wrap:nowrap">${BOXES(size).join('')}</div>`);
    const els = [...row.children];
    const measure = () => els.map(e => { const r = e.getBoundingClientRect(); return `${e.localName}:${Math.round(r.height)}@${Math.round(r.bottom)}`; });
    const bottom = Math.round(row.getBoundingClientRect().bottom);
    await expect(measure).toEqual(els.map(e => `${e.localName}:${H[size]}@${bottom}`));
  });

  each(['sm', '', 'lg'].map(size => ({ size })), r => `data-size=${r.size || 'md'}: choice rows are one control high`, async ({ mount, expect }, { size }) => {
    const row = await mount(`<div style="display:flex;align-items:flex-start;gap:12px">${ROWS(size).join('')}</div>`);
    await expect(() => [...row.children].map(e => `${e.localName}:${Math.round(e.getBoundingClientRect().height)}`))
      .toEqual([...row.children].map(e => `${e.localName}:${H[size]}`));
  });
});
