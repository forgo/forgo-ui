/**
 * nav.js — every page of the docs, by group, in one list.
 *
 *   GROUPS → [[group, { name: label }], …]   name: docs/pages/<name>.html
 *   PAGES → every name     labelOf(name) → its label
 *   navLinks(current) → a <nav>'s groups of links, `current` marked
 */
export const GROUPS = [
  ['Foundations', { theme: 'Theme', sizes: 'Sizes', popups: 'Popups' }],
  ['Form', {
    button: 'Button', checkbox: 'Checkbox', 'color-picker': 'Color picker', 'color-swatch': 'Color swatch', combobox: 'Combobox',
    creatable: 'Creatable', 'date-picker': 'Date picker', 'datetime-picker': 'Datetime picker', 'file-drop': 'File drop', 'form-field': 'Form field', input: 'Input',
    multiselect: 'Multiselect', 'number-field': 'Number field', 'pin-input': 'PIN input', 'radio-group': 'Radio group', segmented: 'Segmented', select: 'Select',
    slider: 'Slider', switch: 'Switch', tags: 'Tags', textarea: 'Textarea', 'time-picker': 'Time picker',
  }],
  ['Display', {
    alert: 'Alert', badge: 'Badge', card: 'Card', code: 'Code', 'code-editor': 'Code editor', 'copy-button': 'Copy button', icon: 'Icon',
    'icon-button': 'Icon button', kbd: 'Keys', meter: 'Meter', progress: 'Progress', prose: 'Prose',
  }],
  ['Navigation', { accordion: 'Accordion', command: 'Command palette', nav: 'Nav', tabs: 'Tabs', toolbar: 'Toolbar', tree: 'Tree' }],
  ['Layout', { layout: 'Layout', 'scroll-area': 'Scroll area', splitter: 'Splitter' }],
  ['Overlays', {
    'context-menu': 'Context menu', drawer: 'Drawer', menu: 'Menu', modal: 'Modal', popover: 'Popover', toast: 'Toast', tooltip: 'Tooltip',
  }],
];

const LABELS = Object.assign({}, ...GROUPS.map(([, pages]) => pages));
export const PAGES = Object.keys(LABELS);
export const labelOf = name => LABELS[name] || name;

export function navLinks(current) {
  return GROUPS.map(([title, pages]) => {
    const group = document.createElement('div');
    group.className = 'showcase-nav-group';
    const heading = document.createElement('div');
    heading.className = 'showcase-nav-heading';
    heading.textContent = title;
    group.append(heading, ...Object.entries(pages).map(([name, label]) => {
      const a = document.createElement('a');
      a.className = 'showcase-nav-link';
      a.textContent = label;
      a.href = `./component.html?name=${name}`;
      if (name === current) { a.classList.add('active'); a.setAttribute('aria-current', 'page'); }
      return a;
    }));
    return group;
  });
}
