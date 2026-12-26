import '../../src/components/tree/tree.js';
import { suite } from '../harness/core.js';
import { a11yContract, lifecycleContract } from '../harness/conformance.js';

const FILES = (attrs = '') => `<forgo-tree aria-label="Files" ${attrs}>
  <forgo-tree-item id=src value="src" expanded>src
    <forgo-tree-item id=index value="src/index.js">index.js</forgo-tree-item>
    <forgo-tree-item id=comp value="src/components">components
      <forgo-tree-item id=button value="src/components/button.js">button.js</forgo-tree-item>
    </forgo-tree-item>
    <forgo-tree-item id=app value="src/app.js">app.js</forgo-tree-item>
  </forgo-tree-item>
  <forgo-tree-item id=docs value="docs">docs
    <forgo-tree-item id=readme value="docs/readme.md">readme.md</forgo-tree-item>
  </forgo-tree-item>
  <forgo-tree-item id=locked value="locked" disabled>locked</forgo-tree-item>
  <forgo-tree-item id=pkg value="package.json">package.json</forgo-tree-item>
</forgo-tree>`;
const page = attrs => `<button id=before>before</button>${FILES(attrs)}<button id=after>after</button>`;
const $ = id => document.getElementById(id);
const tree = () => document.querySelector('forgo-tree');
const at = id => () => $(id);
/* macOS turns Ctrl+click into a context click; ⌘ is its toggle modifier */
const CMD = /Mac/.test(navigator.platform) ? 'Meta' : 'Control';

suite('forgo-tree', api => {
  const { test } = api;
  lifecycleContract(api, { markup: FILES() });

  a11yContract(api, {
    variants: { single: FILES(), multiple: FILES('selection="multiple"'), none: FILES('selection="none"') },
    role: 'tree', name: 'Files',
  });

  test('items expose treeitem, name from their own label, level/position/expanded', async ({ mount, expect }) => {
    await mount(FILES());
    await expect(at('comp')).toHaveRole('treeitem');
    await expect(at('comp')).toHaveAccessibleName('components');
    const i = id => $(id)._internals;
    await expect(() => [i('comp').ariaLevel, i('comp').ariaPosInSet, i('comp').ariaSetSize, i('comp').ariaExpanded]).toEqual(['2', '2', '3', 'false']);
    await expect(() => [i('src').ariaExpanded, i('index').ariaExpanded, i('index').ariaSelected]).toEqual(['true', null, 'false']);
    await expect(() => i('locked').ariaDisabled).toBe('true');
  });

  test('one Tab stop: Tab enters on the first item (or the selected one) and leaves', async ({ mount, user, expect }) => {
    await mount(page());
    await user.click('#before');
    await user.press('Tab');
    await expect(at('src')).toBeFocused();
    await user.press('Tab');
    await expect(at('after')).toBeFocused();
    $('app').selected = true;
    tree()._active = null; tree()._refresh();
    await user.press('Shift+Tab');
    await expect(at('app')).toBeFocused();              // nested, yet reachable
    await user.press('Shift+Tab');
    await expect(at('before')).toBeFocused();
    await user.press('Tab');
    await expect(at('app')).toBeFocused();
    await user.press('Tab');
    await expect(at('after')).toBeFocused();
  });

  test('↓ ↑ walk visible items, skipping collapsed children and disabled items; Home/End', async ({ mount, user, expect }) => {
    await mount(page());
    await user.click('#before');
    await user.press('Tab');
    const seen = [];
    for (let k = 0; k < 5; k++) { await user.press('ArrowDown'); seen.push(document.activeElement.id); }
    await expect(() => seen).toEqual(['index', 'comp', 'app', 'docs', 'pkg']);
    await user.press('ArrowUp');
    await expect(at('docs')).toBeFocused();
    await user.press('Home');
    await expect(at('src')).toBeFocused();
    await user.press('End');
    await expect(at('pkg')).toBeFocused();
  });

  test('→ expands then enters; ← collapses then goes to the parent', async ({ mount, user, expect }) => {
    await mount(FILES());
    await user.click(() => $('comp').shadowRoot.querySelector('.label'));
    await user.press('ArrowRight');
    await expect(() => $('comp').expanded).toBe(true);
    await expect(at('comp')).toBeFocused();
    await user.press('ArrowRight');
    await expect(at('button')).toBeFocused();
    await user.press('ArrowRight');                        // leaf: nothing
    await expect(at('button')).toBeFocused();
    await user.press('ArrowLeft');
    await expect(at('comp')).toBeFocused();
    await user.press('ArrowLeft');
    await expect(() => $('comp').expanded).toBe(false);
    await user.press('ArrowLeft');
    await expect(at('src')).toBeFocused();
  });

  test('collapsing a branch that holds focus moves focus to the branch', async ({ mount, user, expect }) => {
    await mount(FILES());
    await user.click(() => $('index').shadowRoot.querySelector('.label'));
    $('src').expanded = false;
    await expect(at('src')).toBeFocused();
    await expect(() => $('src').tabIndex).toBe(0);
  });

  test('clicking the chevron toggles; clicking the row selects (single)', async ({ mount, user, expect }) => {
    await mount(FILES());
    let changes = 0, toggles = 0;
    tree().addEventListener('change', () => changes++);
    tree().addEventListener('toggle', () => toggles++);
    await user.click(() => $('docs').shadowRoot.querySelector('.toggle'));
    await expect(() => [$('docs').expanded, toggles, changes]).toEqual([true, 1, 0]);
    await user.click(() => $('readme').shadowRoot.querySelector('.label'));
    await user.click(() => $('pkg').shadowRoot.querySelector('.label'));
    await expect(() => [tree().value, changes]).toEqual(['package.json', 2]);
    await expect(() => $('readme')._internals.ariaSelected).toBe('false');
  });

  test('Enter and Space select and fire select', async ({ mount, user, expect }) => {
    await mount(page());
    const got = [];
    tree().addEventListener('select', e => got.push(e.detail.value));
    await user.click('#before');
    await user.press('Tab');
    await user.press('ArrowDown');
    await user.press('Enter');
    await user.press('ArrowDown');
    await user.press(' ');
    await expect(() => [got, tree().value]).toEqual([['src/index.js', 'src/components'], 'src/components']);
  });

  test('disabled items ignore clicks', async ({ mount, user, expect }) => {
    await mount(FILES());
    await user.click(() => $('locked').shadowRoot.querySelector('.label'), { force: true });
    await expect(() => tree().value).toBe('');
  });

  test('* expands every sibling branch', async ({ mount, user, expect }) => {
    await mount(FILES());
    $('src').expanded = false;
    await user.click(() => $('pkg').shadowRoot.querySelector('.label'));
    await user.press('*');
    await expect(() => [$('src').expanded, $('docs').expanded]).toEqual([true, true]);
  });

  test('typeahead jumps to a label; repeats cycle', async ({ mount, user, expect }) => {
    await mount(FILES());
    await user.click(() => $('src').shadowRoot.querySelector('.label'));
    await user.press('p');
    await expect(at('pkg')).toBeFocused();
    await user.press('a');                                 // "pa" still matches package.json
    await expect(at('pkg')).toBeFocused();
    await new Promise(r => setTimeout(r, 600));
    await user.press('a');
    await expect(at('app')).toBeFocused();
  });

  test('multiple: Ctrl-click toggles, Shift-click ranges, Shift+↓ extends, Ctrl+A all', async ({ mount, user, expect }) => {
    await mount(FILES('selection="multiple"'));
    const label = id => () => $(id).shadowRoot.querySelector('.label');
    await expect(() => tree()._internals.ariaMultiSelectable).toBe('true');
    await user.click(label('index'));
    await user.click(label('app'), { modifiers: [CMD] });
    await expect(() => tree().value).toEqual(['src/index.js', 'src/app.js']);
    await user.click(label('docs'), { modifiers: ['Shift'] });
    await expect(() => tree().value).toEqual(['src/app.js', 'docs']);
    await user.click(label('src'));
    await user.press('Shift+ArrowDown');
    await expect(() => tree().value).toEqual(['src', 'src/index.js']);
    await user.press(' ');                                  // toggles the focused one off
    await expect(() => tree().value).toEqual(['src']);
    await user.press(`${CMD}+a`);
    await expect(() => tree().value.length).toBe(6);        // every visible, enabled item
  });

  test('selection="none": activation toggles branches; no aria-selected', async ({ mount, user, expect }) => {
    await mount(FILES('selection="none"'));
    let selects = 0;
    tree().addEventListener('select', () => selects++);
    await expect(() => $('index')._internals.ariaSelected).toBe(null);
    await user.click(() => $('docs').shadowRoot.querySelector('.label'));
    await expect(() => [$('docs').expanded, selects, tree().value]).toEqual([true, 1, '']);
  });

  test('lazy: expander before children; loading until children arrive', async ({ mount, user, expect }) => {
    await mount(`<forgo-tree aria-label="Lazy"><forgo-tree-item id=lazy lazy>remote</forgo-tree-item></forgo-tree>`);
    tree().addEventListener('toggle', e => {
      if (!e.detail.expanded) return;
      setTimeout(() => { e.target.insertAdjacentHTML('beforeend', '<forgo-tree-item id=child>child</forgo-tree-item>'); }, 50);
    });
    await expect(() => $('lazy')._internals.ariaExpanded).toBe('false');
    await user.click(() => $('lazy').shadowRoot.querySelector('.label'));
    await user.press('ArrowRight');
    await expect(() => $('lazy')._internals.ariaBusy).toBe('true');
    await expect(() => $('lazy').shadowRoot.querySelector('.loading')).toBeVisible();
    await expect(() => $('child')?.getBoundingClientRect().height > 0).toBe(true);
    await expect(() => $('lazy')._internals.ariaBusy).toBe(null);
    await user.press('ArrowRight');
    await expect(at('child')).toBeFocused();
  });

  test('value setter selects by value; expandAll/collapseAll', async ({ mount, expect }) => {
    await mount(FILES());
    tree().value = 'src/components/button.js';
    await expect(() => $('button').selected).toBe(true);
    tree().expandAll();
    await expect(() => $('comp').expanded && $('docs').expanded).toBe(true);
    tree().collapseAll();
    await expect(() => tree().visibleItems.map(i => i.id)).toEqual(['src', 'docs', 'locked', 'pkg']);
  });

  test('RTL mirrors ← →', async ({ mount, user, expect }) => {
    await mount(`<div dir="rtl">${FILES()}</div>`);
    await user.click(() => $('docs').shadowRoot.querySelector('.label'));
    await user.press('ArrowLeft');
    await expect(() => $('docs').expanded).toBe(true);
  });

  test('mutations: removing the focused item moves focus to a neighbour; added items are navigable', async ({ mount, user, expect }) => {
    await mount(FILES());
    await user.click(() => $('app').shadowRoot.querySelector('.label'));
    $('app').remove();
    await expect(() => ['comp', 'src', 'docs'].includes(document.activeElement?.id)).toBe(true);
    $('docs').insertAdjacentHTML('afterend', '<forgo-tree-item id=late>late.txt</forgo-tree-item>');
    await user.click(() => $('docs').shadowRoot.querySelector('.label'));
    await user.press('ArrowDown');
    await expect(at('late')).toBeFocused();
  });

  test('selection="none" after something was selected: nothing looks or counts as selected; switching back finds it', async ({ mount, expect }) => {
    const tree = await mount('<forgo-tree aria-label="T"><forgo-tree-item selected>One</forgo-tree-item><forgo-tree-item>Two</forgo-tree-item></forgo-tree>');
    const one = tree.querySelector('forgo-tree-item'), bg = () => getComputedStyle(one.shadowRoot.querySelector('.row')).backgroundColor;
    await expect(() => one.matches(':state(selected)')).toBe(true);
    tree.setAttribute('selection', 'none');
    await expect(() => [one.matches(':state(selected)'), bg(), tree.value]).toEqual([false, 'rgba(0, 0, 0, 0)', '']);
    tree.setAttribute('selection', 'single');
    await expect(() => [one.matches(':state(selected)'), tree.value]).toEqual([true, 'One']);
  });
});
