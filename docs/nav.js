/**
 * nav.js — every page of the docs, by group, in one list.
 *
 *   GROUPS → [[group, { name: label }], …]   name: docs/pages/<name>.html
 *   PAGES → every name     labelOf(name) → its label
 *   navLinks() → a <forgo-nav>'s groups of links
 */
export const GROUPS = [
  ['Foundations', { theme: 'Theme', sizes: 'Sizes', popups: 'Popups', icons: 'Icons', 'icon-browser': 'Icon browser' }],
  ['Form', {
    button: 'Button', calendar: 'Calendar', checkbox: 'Checkbox', 'color-picker': 'Color picker', 'color-swatch': 'Color swatch', combobox: 'Combobox',
    creatable: 'Creatable', 'date-picker': 'Date picker', 'datetime-picker': 'Datetime picker', 'file-drop': 'File drop', 'form-field': 'Form field', input: 'Input',
    multiselect: 'Multiselect', 'number-field': 'Number field', 'phone-input': 'Phone input', 'pin-input': 'PIN input', 'radio-group': 'Radio group', segmented: 'Segmented', select: 'Select',
    slider: 'Slider', switch: 'Switch', tags: 'Tags', textarea: 'Textarea', 'time-picker': 'Time picker',
  }],
  ['Display', {
    alert: 'Alert', avatar: 'Avatar', badge: 'Badge', card: 'Card', code: 'Code', 'code-editor': 'Code editor', 'copy-button': 'Copy button', empty: 'Empty state', icon: 'Icon',
    'icon-button': 'Icon button', indicator: 'Indicator', kbd: 'Keys', meter: 'Meter', progress: 'Progress', prose: 'Prose', skeleton: 'Skeleton', spinner: 'Spinner', table: 'Table',
  }],
  ['Navigation', { accordion: 'Accordion', breadcrumbs: 'Breadcrumbs', command: 'Command palette', nav: 'Nav', pagination: 'Pagination', steps: 'Steps', tabs: 'Tabs', toolbar: 'Toolbar', tree: 'Tree' }],
  ['Layout', { layout: 'Layout', 'scroll-area': 'Scroll area', splitter: 'Splitter' }],
  ['Overlays', {
    'context-menu': 'Context menu', drawer: 'Drawer', menu: 'Menu', modal: 'Modal', popover: 'Popover', toast: 'Toast', tooltip: 'Tooltip',
  }],
];

const LABELS = Object.assign({}, ...GROUPS.map(([, pages]) => pages));
export const PAGES = Object.keys(LABELS);
export const labelOf = name => LABELS[name] || name;

const link = (href, text) => Object.assign(document.createElement('a'), { href, textContent: text });
export function navLinks() {
  return GROUPS.map(([title, pages]) => {
    const group = document.createElement('forgo-nav-group');
    group.setAttribute('heading', title);
    group.append(...Object.entries(pages).map(([name, label]) => link(`./component.html?name=${name}`, label)));
    return group;
  });
}
