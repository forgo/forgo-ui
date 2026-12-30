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

  /* the size of all the words shown in it, wherever they're drawn: slotted words take the slot's */
  const px = n => Math.round(parseFloat(getComputedStyle(n).fontSize) * 10) / 10;
  const words = el => {
    const seen = new Set(), walk = n => {
      if (n.nodeType === 3) { if (n.data.trim()) seen.add(px(n.assignedSlot ?? n.parentElement)); return; }
      if (n.nodeType !== 1 || /^(style|script|option|datalist|svg)$/.test(n.localName) || n.matches('.sr') || (n.localName !== 'slot' && !n.checkVisibility())) return;   // a slot has no box of its own
      if (n.matches('input:not([type="checkbox"], [type="radio"], [type="color"]), textarea')) seen.add(px(n));
      for (const c of n.shadowRoot ? n.shadowRoot.childNodes : n.localName === 'slot' && n.assignedNodes().length ? n.assignedNodes() : n.childNodes) walk(c);
    };
    walk(el);
    return [...seen];
  };
  const TEXT = { sm: 13, md: 14, lg: 16 };
  const WORDED = {
    button: s => `<forgo-button ${s}>Save</forgo-button>`, input: s => `<forgo-input ${s} aria-label="I" value="a"></forgo-input>`, textarea: s => `<forgo-textarea ${s} aria-label="T" value="a"></forgo-textarea>`,
    select: s => `<forgo-select ${s} aria-label="S" value="a"><option value="a">Alpha</option></forgo-select>`, combobox: s => `<forgo-combobox ${s} aria-label="C" value="Alpha"><option>Alpha</option></forgo-combobox>`,
    'phone-input': s => `<forgo-phone-input ${s} aria-label="P" country="GB" value="+442079460958"></forgo-phone-input>`,
    'number-field': s => `<forgo-number-field ${s} aria-label="N" value="4"></forgo-number-field>`, segmented: s => `<forgo-segmented ${s} aria-label="Seg" values="A,B" value="A"></forgo-segmented>`,
    checkbox: s => `<forgo-checkbox ${s}>Check</forgo-checkbox>`, switch: s => `<forgo-switch ${s}>Switch</forgo-switch>`, 'radio-group': s => `<forgo-radio-group ${s} aria-label="R"><option>A</option></forgo-radio-group>`,
    'copy-button': s => `<forgo-copy-button ${s} value="x">Copy</forgo-copy-button>`, slider: s => `<forgo-slider ${s} aria-label="Sl" value="4" show-value></forgo-slider>`,
    'form-field': s => `<forgo-form-field ${s} label="Name"><forgo-input></forgo-input></forgo-form-field>`, nav: s => `<forgo-nav ${s}><a href="#a">Home</a></forgo-nav>`,
    breadcrumbs: s => `<forgo-breadcrumbs ${s}><a href="#a">Home</a><span>Bread</span></forgo-breadcrumbs>`, card: s => `<forgo-card ${s}>Flour</forgo-card>`, prose: s => `<forgo-prose ${s}><p>Flour</p></forgo-prose>`,
  };
  each(Object.keys(WORDED).map(tag => ({ tag })), r => `forgo-${r.tag}: a size word is one text size, here as everywhere`, async ({ mount, expect }, { tag }) => {
    const box = await mount(`<div>${['', 'size="sm"', 'size="md"', 'size="lg"'].map(s => WORDED[tag](s)).join('')}</div>`);
    await expect(() => [...box.children].map(words)).toEqual([[TEXT.md], [TEXT.sm], [TEXT.md], [TEXT.lg]]);
  });

  test('what is chosen in a multiselect is as large as any value', async ({ mount, expect }) => {
    const box = await mount(`<div>${['sm', 'md', 'lg'].map(s => `<forgo-multiselect size="${s}" aria-label="M"><option value="a" selected>Alpha</option></forgo-multiselect>`).join('')}</div>`);
    await expect(() => [...box.children].map(m => px(m.shadowRoot.querySelector('.forgo-combo-pill')))).toEqual([13, 14, 16]);
    await expect(() => [...box.children].map(m => px(m.shadowRoot.querySelector('.forgo-combo-pill-x')))).toEqual([13, 14, 16]);      // its × too
  });

  each([['the usual', 1, 1, ''], ['compact', 0.95, 0.875, ''], ['large', 1.3, 1, ''], ['another font', 1.06, 1.15, 'Georgia, serif']].map(([name, text, density, font]) => ({ name, text, density, font })),
    r => `pills have as much room above as below, in a field no higher than others (${r.name})`, async ({ mount, expect }, { text, density, font }) => {
      const box = await mount(`<div data-theme style="--forgo-text-scale: ${text}; --forgo-density: ${density}; ${font && `--forgo-font-sans: ${font}`}">${['sm', 'md', 'lg'].map(s => `<forgo-input size="${s}" aria-label="I"></forgo-input><forgo-multiselect size="${s}" aria-label="M"><option selected>gypsy</option></forgo-multiselect>
        <forgo-tags size="${s}" aria-label="T" value="gypsy"></forgo-tags><forgo-creatable size="${s}" aria-label="C" value="gypsy"></forgo-creatable>`).join('')}</div>`);
      const off = () => [...box.children].flatMap((e, i, all) => {
        const p = e.shadowRoot.querySelector('.forgo-combo-pill')?.getBoundingClientRect(), r = e.getBoundingClientRect(), h = all[i - i % 4].getBoundingClientRect().height;
        return p && (Math.abs(p.top - r.top - (r.bottom - p.bottom)) > 0.1 || Math.abs(r.height - h) > 0.1) ? [`${e.localName} ${e.getAttribute('size')}: ${p.top - r.top} above, ${r.bottom - p.bottom} below, ${r.height} high, not ${h}`] : [];
      });
      await expect(off).toEqual([]);
    });

  /* a browser's own font size, which people set: larger is theirs to have, smaller would leave every size at 12px in boxes that don't shrink */
  each([[12, [13, 14, 16]], [16, [13, 14, 16]], [24, [20, 21, 24]]].map(([root, sizes]) => ({ root, sizes })), r => `in a browser set to ${r.root}px, text is ${r.sizes.join(', ')}`, async ({ mount, expect }, { root, sizes }) => {
    const page = document.documentElement, was = page.style.fontSize;
    page.style.fontSize = `${root}px`;
    try {
      const box = await mount(`<div>${Object.keys(WORDED).flatMap(tag => ['sm', 'md', 'lg'].map(s => WORDED[tag](`size="${s}"`))).join('')}</div>`);
      const wrong = () => [...box.children].flatMap((el, i) => (String(words(el)) === String(sizes[i % 3]) ? [] : [`${el.localName} ${el.getAttribute('size')}: ${words(el)}`]));
      await expect(wrong).toEqual([]);
    } finally { page.style.fontSize = was; }
  });

  /* what a sized field opens, and what else has a size: main text as elsewhere, the rest a step below */
  each(['sm', 'md', 'lg'].map(size => ({ size })), r => `size=${r.size}: a calendar, a date picker's and a file drop's text and rows`, async ({ mount, expect }, { size }) => {
    const text = TEXT[size], note = { sm: 12, md: 13, lg: 14 }[size], high = { sm: 28, md: 32, lg: 40 }[size];
    const box = await mount(`<div><forgo-calendar size="${size}" aria-label="C" value="2027-01-05"></forgo-calendar><forgo-datetime-picker size="${size}" aria-label="D" value="2027-01-05T10:00"></forgo-datetime-picker><forgo-file-drop size="${size}" label="Receipts" accept=".pdf"></forgo-file-drop></div>`);
    const [cal, date, drop] = box.children;
    date.show();
    const of = (h, sel) => h.shadowRoot.querySelector(sel);
    await expect(() => [of(cal, '.day'), of(cal, '.heading'), of(date, '.day'), of(date, '.time'), of(drop, '.title'), of(drop, '.prompt')].map(px)).toEqual(Array(6).fill(text));
    await expect(() => [of(cal, 'th'), of(date, 'th'), of(drop, '.hint')].map(px)).toEqual([note, note, note]);
    await expect(() => [of(cal, '.day'), of(date, '.day')].map(n => n.getBoundingClientRect().height)).toEqual([high, high]);
    await expect(() => of(date, '.time').getBoundingClientRect().height % 2).toBe(0);
    date.hide();
  });

  test('a menu is as large as what opens it, its own size first, and never less than sm', async ({ mount, expect }) => {
    const menu = (attrs, btn) => `<forgo-menu ${attrs}><forgo-button ${btn}>M</forgo-button><forgo-menu-item icon="pencil">Edit</forgo-menu-item></forgo-menu>`;
    const box = await mount(`<div>${menu('', '')}${menu('', 'size="lg"')}${menu('', 'size="sm"')}${menu('', 'size="xs"')}${menu('size="lg"', '')}${menu('size="sm"', 'size="lg"')}<forgo-toolbar size="lg" aria-label="T">${menu('', '')}</forgo-toolbar></div>`);
    const seen = [];
    for (const m of box.querySelectorAll('forgo-menu')) {
      m.show();
      const e = m.shadowRoot.querySelector('.forgo-menu-entry');
      seen.push(`${px(m.querySelector('forgo-button').shadowRoot.querySelector('button'))} ${px(e)} ${e.getBoundingClientRect().height}`);
      m.hide();
    }
    await expect(seen).toEqual(['14 14 32', '16 16 40', '13 13 28', '12 13 28', '16 16 40', '16 13 28', '16 16 40']);
    box.querySelector('forgo-button').size = 'lg';
    box.firstElementChild.show();
    await expect(() => px(box.firstElementChild.shadowRoot.querySelector('.forgo-menu-entry'))).toBe(16);
    box.firstElementChild.hide();
  });

  each(['sm', 'md', 'lg'].map(size => ({ size })), r => `size=${r.size}: a color picker, and what a swatch opens`, async ({ mount, expect }, { size }) => {
    const box = await mount(`<div><forgo-color-picker size="${size}" aria-label="C" value="#7c3aed" palette="red, blue" format="rgb" alpha></forgo-color-picker><forgo-color-swatch size="${size}" label="S" value="#7c3aed" show-value></forgo-color-swatch></div>`);
    box.lastElementChild.show();
    const row = { sm: 24, md: 28, lg: 36 }[size], text = TEXT[size];
    for (const h of box.children) {
      const all = s => [...h.shadowRoot.querySelectorAll(s)].filter(n => n.checkVisibility());
      await expect(() => [...new Set([...all('.field-box input'), ...all('.model')].map(px))]).toEqual([text]);
      await expect(() => [...new Set([...all('.field-box'), ...all('.model'), ...all('.copy')].map(n => n.getBoundingClientRect().height))]).toEqual([row]);
      /* four numbers and two buttons in a row: they fit */
      await expect(() => { const i = all('.inputs')[0]; return i.scrollWidth <= i.clientWidth && all('.field-box input').every(n => n.scrollWidth <= n.clientWidth); }).toBe(true);
    }
    await expect(() => px(box.lastElementChild.shadowRoot.querySelector('.value'))).toBe(text);
    box.lastElementChild.hide();
  });

  test('a context menu is md, or what it says', async ({ mount, expect }) => {
    const seen = [];
    for (const size of ['', 'sm', 'md', 'lg']) {
      const box = await mount(`<div style="width: 90px; height: 40px"><forgo-context-menu ${size && `size="${size}"`}><forgo-menu-item icon="pencil">Edit</forgo-menu-item></forgo-context-menu></div>`), m = box.firstElementChild;
      m.show(20, 20);
      const e = m.shadowRoot.querySelector('.forgo-menu-entry');
      seen.push(`${px(e)} ${e.getBoundingClientRect().height} ${Math.round(e.querySelector('svg').getBoundingClientRect().width)}`);
      m.hide();
      m.size = 'lg';
      m.show(20, 20);
      seen.push(px(m.shadowRoot.querySelector('.forgo-menu-entry')));
      m.hide();
    }
    await expect(seen).toEqual(['14 32 14', 16, '13 28 13', 16, '14 32 14', 16, '16 40 16', 16]);
  });

  test('a file drop\'s title looks as a form field\'s label does, whatever a theme says of labels', async ({ mount, expect }) => {
    const box = await mount('<div style="--forgo-field-label-fg: rgb(9, 8, 7); --forgo-field-label-weight: 700"><forgo-file-drop label="A"></forgo-file-drop><forgo-form-field label="A"><forgo-input></forgo-input></forgo-form-field></div>');
    const look = (h, sel) => ['color', 'font-weight', 'font-size', 'font-family'].map(p => getComputedStyle(h.shadowRoot.querySelector(sel)).getPropertyValue(p));
    await expect(() => look(box.children[0], '.title')).toEqual(look(box.children[1], '.label'));
    await expect(() => look(box.children[0], '.title').slice(0, 2)).toEqual(['rgb(9, 8, 7)', '700']);
  });

  test('in the page, --forgo-text-lg is the size of a large control', async ({ mount, expect }) => {
    const box = await mount('<div style="--forgo-x: 0"><span style="font-size: var(--forgo-text-lg, 1rem)">a</span><forgo-input size="lg" aria-label="I" value="a"></forgo-input></div>');
    await expect(() => words(box.lastElementChild)).toEqual([px(box.firstElementChild)]);
  });

  test('controls in forgo-prose take its size, unless they say one or stand in .not-prose', async ({ mount, expect }) => {
    const input = '<forgo-input aria-label="I" value="a"></forgo-input>';
    const box = await mount(`<forgo-prose size="lg"><p>${input}</p><forgo-card>${input}</forgo-card>${input.replace(' ', ' size="sm" ')}<div class="not-prose">${input}<forgo-prose size="sm"><p>${input}</p></forgo-prose></div></forgo-prose>`);
    const all = () => [...box.querySelectorAll('forgo-input')].map(i => `${words(i)}@${Math.round(i.getBoundingClientRect().height)}`);
    await expect(all).toEqual(['16@40', '16@40', '13@28', '14@32', '13@28']);
    box.removeAttribute('size');
    await expect(all).toEqual(['14@32', '14@32', '13@28', '14@32', '13@28']);
  });

  test('headings in forgo-prose keep their proportion to its text', async ({ mount, expect }) => {
    const box = await mount(`<div>${['sm', 'md', 'lg'].map(s => `<forgo-prose size="${s}"><h1>A</h1><h2>B</h2><p>C</p></forgo-prose>`).join('')}</div>`);
    await expect(() => [...box.children].map(p => [...p.children].slice(0, 2).map(h => Math.round(parseFloat(getComputedStyle(h).fontSize) / parseFloat(getComputedStyle(p.lastElementChild).fontSize) * 10) / 10))).toEqual([[2.2, 1.4], [2.2, 1.4], [2.3, 1.4]]);
  });

  const heights = box => [...box.children].map(e => `${e.localName} ${Math.round(e.getBoundingClientRect().height * 100) / 100}`);
  each([['a compact theme', 0.95, 0.875], ['a roomy one', 1.06, 1.15], ['md at 16px', 16 / 14, 1.125], ['odd numbers', 1.12, 1.07]].flatMap(([name, text, density]) => ['sm', '', 'lg'].map(size => ({ name, text, density, size }))),
    r => `${r.name}, size=${r.size || 'md'}: controls are an even number of pixels, their text a whole one`, async ({ mount, expect }, { text, density, size }) => {
      const row = await mount(`<div data-theme style="--forgo-text-scale: ${text}; --forgo-density: ${density}; display: flex; align-items: flex-end">${BOXES(size).join('')}</div>`);
      await expect(() => heights(row).filter(h => h.split(' ')[1] % 2)).toEqual([]);
      await expect(() => [...row.children].flatMap(words).filter(n => n % 1)).toEqual([]);
    });
  test('at the usual scale, what holds text is a whole number of pixels high too', async ({ mount, expect }) => {
    const box = await mount(`<div style="width: 400px">${['sm', 'md', 'lg'].map(s => ['nav', 'card', 'form-field', 'slider', 'breadcrumbs'].map(t => WORDED[t](`size="${s}"`)).join('') + ['p', 'h1', 'h2', 'h3', 'h4'].map(h => `<forgo-prose size="${s}"><${h}>Rye</${h}></forgo-prose>`).join('') + `<forgo-alert size="${s}" heading="Rye">Bread</forgo-alert>`).join('')}</div>`);
    await expect(() => heights(box).filter(h => Math.abs(h.split(' ')[1] - Math.round(h.split(' ')[1])) > 0.05)).toEqual([]);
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
