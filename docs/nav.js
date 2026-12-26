/**
 * nav.js — every component the docs cover, by group, in one list.
 *
 *   GROUPS → [[group, [[label, name | { old: section }], …]], …]
 *     name: its page is docs/pages/<name>.html; { old }: still a section of the one-page showcase
 *   navLinks(current) → a <nav>'s groups of links, `current` marked
 */
const old = section => ({ old: section });
export const GROUPS = [
  ['Form', [
    ['Button', old('button')], ['Checkbox', old('checkbox')], ['Color picker', old('color')], ['Color swatch', old('color')],
    ['Combobox', old('combobox')], ['Creatable', old('creatable')], ['Date picker', old('date-picker')], ['Datetime picker', old('datetime-picker')],
    ['File drop', old('file-drop')], ['Input', old('input')], ['Multiselect', old('select')], ['Number field', old('number-field')],
    ['Radio group', old('radio-group')], ['Segmented', old('segmented')], ['Select', 'select'], ['Slider', old('slider')],
    ['Switch', old('switch')], ['Tags', old('select')], ['Textarea', old('textarea')], ['Time picker', old('time-picker')],
  ]],
  ['Display', [
    ['Alert', old('alert')], ['Badge', old('badge')], ['Code', old('code')], ['Code editor', old('code-editor')], ['Copy button', old('code')],
    ['Icon', old('icon')], ['Icon button', old('icon')], ['Meter', old('progress')], ['Progress', old('progress')],
  ]],
  ['Navigation', [['Accordion', old('accordion')], ['Tabs', old('tabs')], ['Toolbar', old('toolbar')], ['Tree', old('tree')]]],
  ['Layout', [['Layout', old('layout')], ['Scroll area', old('scroll-area')], ['Splitter', old('splitter')]]],
  ['Overlays', [
    ['Context menu', old('popover-menu')], ['Drawer', old('drawer')], ['Menu', old('popover-menu')], ['Modal', old('modal')],
    ['Popover', old('popover-menu')], ['Toast', old('modal')], ['Tooltip', old('tooltip')],
  ]],
];

export const PAGES = GROUPS.flatMap(([, items]) => items.map(([, to]) => to)).filter(to => typeof to === 'string');

export function navLinks(current) {
  return GROUPS.map(([title, items]) => {
    const group = document.createElement('div');
    group.className = 'showcase-nav-group';
    const heading = document.createElement('div');
    heading.className = 'showcase-nav-heading';
    heading.textContent = title;
    group.append(heading, ...items.map(([label, to]) => {
      const a = document.createElement('a');
      a.className = 'showcase-nav-link';
      a.textContent = label;
      a.href = to.old ? `./components_showcase.html#${to.old}` : `./component.html?name=${to}`;
      if (to === current) { a.classList.add('active'); a.setAttribute('aria-current', 'page'); }
      return a;
    }));
    return group;
  });
}
