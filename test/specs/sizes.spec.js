import '../../src/index.js';
import { suite } from '../harness/core.js';

/* Every inline control shares one height scale (base.js sizeStyles), so a row
   of analogous controls at one size lines up: same height, same bottom. */
const BOXES = size => {
  const s = size ? `size="${size}"` : '';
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
    `<forgo-phone-input ${s} aria-label="Phone" country="GB" width="200"></forgo-phone-input>`,
    `<forgo-pin-input ${s} aria-label="Pin" length="3"></forgo-pin-input>`,
    `<forgo-date-picker ${s} aria-label="Date" width="150"></forgo-date-picker>`,
    `<forgo-time-picker ${s} aria-label="Time" width="90"></forgo-time-picker>`,
    `<forgo-datetime-picker ${s} aria-label="Moment" width="190"></forgo-datetime-picker>`,
    `<forgo-segmented ${s} aria-label="Seg" values="A,B"></forgo-segmented>`,
    `<forgo-color-swatch ${s} label="Color" value="#6d9cff"></forgo-color-swatch>`,
    `<forgo-copy-button ${s} value="x"></forgo-copy-button>`,
  ];
};
const ROWS = size => {
  const s = size ? `size="${size}"` : '';
  return [`<forgo-checkbox ${s}>Check</forgo-checkbox>`, `<forgo-switch ${s}>Switch</forgo-switch>`];
};
const H = { sm: 28, '': 32, lg: 40 };

suite('sizes', ({ test, each }) => {
  test('size / variant / color are reflecting properties (null or "" removes)', async ({ mount, expect }) => {
    const b = await mount('<forgo-button>Save</forgo-button>');
    b.size = 'sm';
    b.variant = 'primary';
    b.color = 'danger';
    await expect(() => ['size', 'variant', 'color'].map(a => b.getAttribute(a))).toEqual(['sm', 'primary', 'danger']);
    await expect(() => Math.round(b.getBoundingClientRect().height)).toBe(28);          // the sm control height
    b.setAttribute('size', 'lg');
    await expect(() => b.size).toBe('lg');
    b.size = null;
    b.variant = '';
    await expect(() => [b.hasAttribute('size'), b.hasAttribute('variant')]).toEqual([false, false]);
  });

  test('set before the element upgrades, the property still applies', async ({ mount, expect }) => {
    const host = await mount('<div></div>');
    const tag = `forgo-future-size-${Math.random().toString(36).slice(2, 8)}`;   // unique: runs may repeat in one page
    const el = document.createElement(tag);                                       // not defined yet
    el.size = 'sm';
    host.append(el);
    const { ForgoBase } = await import('../../src/components/base.js');
    customElements.define(tag, class extends ForgoBase { constructor() { super(); this.createShadow(); } });
    await expect(() => [el.getAttribute('size'), el.size]).toEqual(['sm', 'sm']);
  });

  each(['sm', '', 'lg'].map(size => ({ size })), r => `size=${r.size || 'md'}: boxes share the control height and baseline`, async ({ mount, expect }, { size }) => {
    const row = await mount(`<div style="display:flex;align-items:flex-end;gap:6px;flex-wrap:nowrap">${BOXES(size).join('')}</div>`);
    const els = [...row.children];
    const measure = () => els.map(e => { const r = e.getBoundingClientRect(); return `${e.localName}:${Math.round(r.height)}@${Math.round(r.bottom)}`; });
    const bottom = Math.round(row.getBoundingClientRect().bottom);
    await expect(measure).toEqual(els.map(e => `${e.localName}:${H[size]}@${bottom}`));
  });

  each(['sm', '', 'lg'].map(size => ({ size })), r => `size=${r.size || 'md'}: choice rows are one control high`, async ({ mount, expect }, { size }) => {
    const row = await mount(`<div style="display:flex;align-items:flex-start;gap:12px">${ROWS(size).join('')}</div>`);
    await expect(() => [...row.children].map(e => `${e.localName}:${Math.round(e.getBoundingClientRect().height)}`))
      .toEqual([...row.children].map(e => `${e.localName}:${H[size]}`));
  });

  /* things that aren't boxes in a row: a size has to be seen there too */
  const SEEN = {
    breadcrumbs: s => `<forgo-breadcrumbs ${s}><a href="#a">Home</a><a href="#b">Recipes</a><span>Bread</span></forgo-breadcrumbs>`,
    steps: s => `<forgo-steps ${s} orientation="vertical"><forgo-step heading="Basket"></forgo-step><forgo-step heading="Pay"></forgo-step></forgo-steps>`,
    pagination: s => `<forgo-pagination ${s} pages="5"></forgo-pagination>`,
    avatar: s => `<forgo-avatar ${s} name="Ada"></forgo-avatar>`, spinner: s => `<forgo-spinner ${s}></forgo-spinner>`,
    empty: s => `<forgo-empty ${s} icon="folder" heading="Nothing yet">Really</forgo-empty>`,
    nav: s => `<forgo-nav ${s}><a href="#a">Home</a><a href="#b">Recipes</a></forgo-nav>`,
    card: s => `<forgo-card ${s} heading="Bread">Flour</forgo-card>`,
    badge: s => `<forgo-badge ${s}>New</forgo-badge>`, 'radio-group': s => `<forgo-radio-group ${s} aria-label="R"><option>A</option><option>B</option></forgo-radio-group>`,
  };
  each(Object.keys(SEEN).map(tag => ({ tag })), r => `forgo-${r.tag}: sm, md and lg can be told apart`, async ({ mount, expect }, { tag }) => {
    const box = await mount(`<div>${['sm', 'md', 'lg'].map(s => `<div style="width:max-content">${SEEN[tag](`size="${s}"`)}</div>`).join('')}</div>`);
    const steps = () => { const a = [...box.children].map(c => { const r = c.getBoundingClientRect(); return r.width * r.height; }); return [a[1] / a[0], a[2] / a[1]].map(n => n > 1.1 || Math.round(n * 100) / 100); };
    await expect(steps).toEqual([true, true]);
  });
});
