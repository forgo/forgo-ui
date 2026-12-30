import '../../src/components/tabs/tab.js';
import '../../src/components/tabs/tabs-line.js';
import '../../src/components/tabs/tabs-box.js';
import '../../src/components/tabs/tabs-folder.js';
import { suite } from '../harness/core.js';
import { cursorAt, lifecycleContract, a11yContract } from '../harness/conformance.js';

const VARIANTS = ['forgo-tabs-line', 'forgo-tabs-box', 'forgo-tabs-folder'];
const tabsMarkup = (tag, attrs = '') => `<div>
  <${tag} value="b" aria-label="Sections" ${attrs}>
    <forgo-tab value="a" panel="pa">Alpha</forgo-tab>
    <forgo-tab value="b" panel="pb">Beta</forgo-tab>
    <forgo-tab value="c" panel="pc" disabled>Gamma</forgo-tab>
    <forgo-tab value="d" panel="pd">Delta</forgo-tab>
  </${tag}>
  <div id=pa>Panel A</div><div id=pb>Panel B</div><div id=pc>Panel C</div><div id=pd>Panel D</div>
</div>`;
const tab = v => () => document.querySelector(`forgo-tab[value="${v}"]`);
const panel = id => () => document.getElementById(id);
const tablist = host => host.shadowRoot.querySelector('[role=tablist]');

suite('forgo-tabs', api => {
  const { test, each } = api;
  a11yContract(api, {
    variants: Object.fromEntries(VARIANTS.map(tag => [tag, tabsMarkup(tag)])),
    part: h => h.querySelector('forgo-tab[value="b"]'), role: 'tab', name: 'Beta',
  });
  lifecycleContract(api, { markup: tabsMarkup('forgo-tabs-line') });
  each(VARIANTS.map(tag => ({ tag })), r => `${r.tag}: tablist/tab/tabpanel semantics audit clean`, async ({ mount, expect }, { tag }) => {
    const wrap = await mount(tabsMarkup(tag));
    const host = wrap.querySelector(tag);
    await expect(tablist(host)).toHaveRole('tablist');
    await expect(tab('b')).toHaveRole('tab');
    await expect(tab('b')).toHaveAxState({ selected: true });
    await expect(panel('pb')).toHaveRole('tabpanel');
    await expect(panel('pb')).toHaveAccessibleName('Beta');
    await expect(wrap).toHaveNoA11yViolations();
  });

  each(VARIANTS.map(tag => ({ tag })), r => `${r.tag}: click selects, shows its panel, fires change`, async ({ mount, user, expect }, { tag }) => {
    const wrap = await mount(tabsMarkup(tag));
    const host = wrap.querySelector(tag);
    let detail = null;
    host.addEventListener('change', e => { detail = e.detail; });
    await user.click(tab('d'));
    await expect(() => host.value).toBe('d');
    await expect(() => detail).toEqual({ value: 'd' });
    await expect(panel('pd')).toBeVisible();
    await expect(() => panel('pb')().hidden).toBe(true);
    await expect(tab('d')).toBeFocused();
  });

  test('arrows move + select (automatic activation), skip disabled, wrap', async ({ mount, user, expect }) => {
    await mount(tabsMarkup('forgo-tabs-line'));
    await user.click(tab('b'));
    await user.press('ArrowRight');                      // c is disabled → d
    await expect(tab('d')).toBeFocused();
    await expect(tab('d')).toHaveAxState({ selected: true });
    await user.press('ArrowRight');                      // wrap → a
    await expect(tab('a')).toBeFocused();
    await user.press('End');
    await expect(tab('d')).toBeFocused();
    await user.press('Home');
    await expect(tab('a')).toBeFocused();
    await expect(panel('pa')).toBeVisible();
  });

  test('vertical orientation uses ArrowUp/ArrowDown', async ({ mount, user, expect }) => {
    await mount(tabsMarkup('forgo-tabs-box', 'orientation="vertical"'));
    await user.click(tab('a'));
    await user.press('ArrowDown');
    await expect(tab('b')).toBeFocused();
    await user.press('ArrowRight');                      // ignored when vertical
    await expect(tab('b')).toBeFocused();
  });

  test('a panel with something to tab to is no stop of its own, also when that comes and goes; a tabindex of yours stays', async ({ mount, user, expect }) => {
    await mount('<forgo-tabs-line value="a"><forgo-tab id=t value="a" panel="px">A</forgo-tab><forgo-tab value="b" panel="py">B</forgo-tab></forgo-tabs-line><div id=px>Words <button id=in>In</button></div><div id=py tabindex="-1">Words</div><button id=after>after</button>');
    const at = id => () => document.activeElement.id === id;
    await user.click('#t');
    await user.press('Tab');
    await expect(at('in')).toBe(true);
    document.getElementById('in').remove();
    await user.click('#t');
    await user.press('Tab');
    await expect(at('px')).toBe(true);
    await user.press('Tab');
    await expect(at('after')).toBe(true);
    await expect(document.getElementById('py').getAttribute('tabindex')).toBe('-1');
  });

  test('one Tab stop, then Tab reaches the selected panel', async ({ mount, user, expect }) => {
    await mount(`<button id=before>before</button>${tabsMarkup('forgo-tabs-line')}`);
    await user.click('#before');
    await user.press('Tab');
    await expect(tab('b')).toBeFocused();
    await user.press('Tab');
    await expect(panel('pb')).toBeFocused();
  });

  test('disabled tab: not clickable, aria-disabled, not-allowed cursor', async ({ mount, user, expect }) => {
    await mount(tabsMarkup('forgo-tabs-line'));
    await expect(tab('c')).toBeDisabled();
    await user.click(tab('c'), { force: true });
    await expect(() => tab('c')().hasAttribute('selected')).toBe(false);
    await expect(() => cursorAt(tab('c')())).toBe('not-allowed');
  });

  test('disabling the selected tab at runtime moves selection', async ({ mount, note, expect }) => {
    const wrap = await mount(tabsMarkup('forgo-tabs-line'));
    const host = wrap.querySelector('forgo-tabs-line');
    await note('tab b .disabled = true');
    tab('b')().disabled = true;
    await expect(() => host.value).toBe('a');
    await expect(tab('b')).toBeDisabled();
    await expect(panel('pa')).toBeVisible();
  });

  test('value attribute selects without firing change', async ({ mount, note, expect }) => {
    const wrap = await mount(tabsMarkup('forgo-tabs-line'));
    const host = wrap.querySelector('forgo-tabs-line');
    let changes = 0;
    host.addEventListener('change', () => changes++);
    await note('host.value = "d"');
    host.value = 'd';
    await expect(tab('d')).toHaveAxState({ selected: true });
    await expect(() => changes).toBe(0);
  });

  test('keyboard works inside another shadow root', async ({ mount, user, note, expect }) => {
    const outer = await mount('<div id=outer></div>');
    await note('tabs rendered inside a shadow root');
    const root = outer.attachShadow({ mode: 'open' });
    root.innerHTML = '<forgo-tabs-line value="a"><forgo-tab value="a">A</forgo-tab><forgo-tab value="b">B</forgo-tab></forgo-tabs-line>';
    const inner = v => () => root.querySelector(`forgo-tab[value="${v}"]`);
    await user.click(inner('a'));
    await user.press('ArrowRight');
    await expect(inner('b')).toBeFocused();
    await expect(() => root.querySelector('forgo-tabs-line').value).toBe('b');
  });

  test('overflow: hidden tabs are reachable via a keyboard menu', async ({ mount, user, expect }) => {
    const wrap = await mount(`<div style="width:220px">
      <forgo-tabs-line overflow value="t1">
        ${Array.from({ length: 8 }, (_, i) => `<forgo-tab value="t${i + 1}">Tab number ${i + 1}</forgo-tab>`).join('')}
      </forgo-tabs-line></div>`);
    const host = wrap.querySelector('forgo-tabs-line');
    const more = () => host.shadowRoot.querySelector('.overflow');
    await expect(more).toBeVisible();
    await expect(more).toHaveAccessibleName('More tabs');
    await user.click(more);
    const items = () => [...host.shadowRoot.querySelectorAll('[role=menuitem]')];
    await expect(() => items()[0] === host.shadowRoot.activeElement).toBe(true);
    const second = items()[1].textContent;
    await user.press('ArrowDown');
    await expect(() => items()[1] === host.shadowRoot.activeElement).toBe(true);
    await user.press('Enter');
    const selected = () => host.querySelector('forgo-tab[selected]');
    await expect(() => selected().textContent).toBe(second);
    await expect(() => selected().hidden).toBe(false);            // swapped into the strip
    await expect(selected).toBeFocused();
  });

  test('overflow: Tab / Shift+Tab from the open overflow menu reach the neighbours', async ({ mount, user, expect }) => {
    const wrap = await mount(`<button id=before>before</button><div style="width:220px">
      <forgo-tabs-line overflow value="t1">
        ${Array.from({ length: 8 }, (_, i) => `<forgo-tab value="t${i + 1}">Tab number ${i + 1}</forgo-tab>`).join('')}
      </forgo-tabs-line></div><button id=after>after</button>`);
    const host = document.querySelector('forgo-tabs-line');
    const more = () => host.shadowRoot.querySelector('.overflow');
    await user.click(more);
    await user.press('Tab');
    await expect(() => document.activeElement?.id).toBe('after');
    await user.click(more);
    await user.press('Shift+Tab');
    await expect(() => document.activeElement?.getAttribute('aria-selected')).toBe('true');   // back to the selected tab
    void wrap;
  });

  test('tabs-line: line-width attribute sets the rule thickness', async ({ mount, expect }) => {
    const wrap = await mount('<div><forgo-tabs-line line-width="3" value="a"><forgo-tab value="a">A</forgo-tab></forgo-tabs-line></div>');
    const host = wrap.querySelector('forgo-tabs-line');
    await expect(() => host.style.getPropertyValue('--forgo-tabs-line-width')).toBe('3px');
  });

  test('RTL: horizontal tabs mirror ← →', async ({ mount, user, expect }) => {
    await mount(`<div dir="rtl">${tabsMarkup('forgo-tabs-line')}</div>`);
    const host = document.querySelector('forgo-tabs-line');
    await user.click(tab('b'));
    await user.press('ArrowLeft');
    await expect(() => host.value).toBe('d');                 // next enabled (c is disabled)
    await user.press('ArrowRight');
    await expect(() => host.value).toBe('b');
  });

  test('mutations: an added tab is reachable; removing the selected tab selects another', async ({ mount, user, expect }) => {
    await mount(tabsMarkup('forgo-tabs-line'));
    const host = document.querySelector('forgo-tabs-line');
    host.insertAdjacentHTML('beforeend', '<forgo-tab value="e">Epsilon</forgo-tab>');
    await user.click(tab('d'));
    await user.press('ArrowRight');
    await expect(() => host.value).toBe('e');
    tab('e')().remove();
    await expect(() => ['a', 'b', 'd'].includes(host.value)).toBe(true);
    await expect(() => document.activeElement === document.body).toBe(false);
  });

  test('overflow: a wide selected tab from the end still fits in the strip', async ({ mount, expect }) => {
    await mount(`<div style="width:300px"><forgo-tabs-line overflow value="wide">${[1, 2, 3, 4, 5, 6].map(i => `<forgo-tab value="t${i}">Tab ${i}</forgo-tab>`).join('')}<forgo-tab value="wide">A much longer tab title</forgo-tab></forgo-tabs-line></div>`);
    const host = document.querySelector('forgo-tabs-line');
    const right = el => el.getBoundingClientRect().right;
    await expect(() => host.querySelector('[value="wide"]').hidden).toBe(false);
    await expect(() => right(host.shadowRoot.querySelector('.overflow')) <= right(host) + 0.5).toBe(true);
  });

  test('a tab\'s value can be set from code', async ({ mount, expect }) => {
    const host = await mount('<forgo-tabs-line value="b"><forgo-tab>A</forgo-tab><forgo-tab value="b">B</forgo-tab></forgo-tabs-line>');
    host.querySelector('forgo-tab').value = 'a';
    host.value = 'a';
    await expect(() => host.querySelector('[value="a"]').hasAttribute('selected')).toBe(true);
  });

  const many = (attrs, n = 14) => `<div style="width:420px"><forgo-tabs-line ${attrs}>${Array.from({ length: n }, (_, i) => `<forgo-tab value="t${i}">Tab number ${i}</forgo-tab>`).join('')}</forgo-tabs-line></div>`;
  const strip = host => host.shadowRoot.querySelector('.strip');
  const settle = () => new Promise(r => setTimeout(r, 80));

  test('overflow="scroll-menu": the menu lists only what is out of view, and follows scrolling', async ({ mount, user, expect }) => {
    await mount(many('overflow="scroll-menu" value="t0" aria-label="T"'));
    const host = document.querySelector('forgo-tabs-line');
    const listed = () => (host._hiddenTabs || []).map(t => +t.getAttribute('value').slice(1));
    await expect(() => listed().length > 0 && !listed().includes(0) && listed().includes(13)).toBe(true);
    strip(host).scrollLeft = 1e6;
    await expect(() => listed().includes(0) && !listed().includes(13)).toBe(true);
    await user.click(() => host.shadowRoot.querySelector('.overflow'));
    await expect(() => host.shadowRoot.querySelectorAll('.forgo-menu-entry').length).toBe(listed().length);
    await user.press('Enter');                                           // the first one listed: t0
    await expect(() => host.value).toBe('t0');
    await expect(() => { const t = host.tabs[0].getBoundingClientRect(), s = strip(host).getBoundingClientRect(); return t.left >= s.left && t.right <= s.right; }).toBe(true);
  });

  test('overflow="scroll": selecting by keyboard brings the tab into view; scrolling away is left alone', async ({ mount, user, expect }) => {
    await mount(many('overflow="scroll" value="t0" aria-label="T"'));
    const host = document.querySelector('forgo-tabs-line');
    await user.click(() => host.tabs[0]);
    await user.press('End');
    const inView = i => { const t = host.tabs[i].getBoundingClientRect(), s = strip(host).getBoundingClientRect(); return t.left >= s.left - 1 && t.right <= s.right + 1; };
    await expect(() => inView(13)).toBe(true);
    await expect(() => host.shadowRoot.querySelector('.overflow').classList.contains('visible')).toBe(false);
    await settle();
    strip(host).scrollLeft = 0;
    await settle();
    host.style.width = '400px';                                          // a resize must not pull it back
    await settle();
    await expect(strip(host).scrollLeft).toBe(0);
  });

  each(['line', 'box', 'folder'].map(style => ({ style })), r => `forgo-tabs-${r.style}: without a word about it, tabs that don't fit scroll, and those that do are left alone`, async ({ mount, expect }, { style }) => {
    const make = n => mount(many('value="t0" aria-label="T"', n).replaceAll('forgo-tabs-line', `forgo-tabs-${style}`)), wrap = await make(14), host = wrap.firstElementChild;
    await expect(() => [host.matches(':state(scrolls)'), wrap.scrollWidth <= wrap.clientWidth, strip(host).scrollWidth > strip(host).clientWidth]).toEqual([true, true, true]);
    host.value = 't13';
    const last = () => host.tabs.at(-1).getBoundingClientRect();
    await expect(() => last().right <= wrap.getBoundingClientRect().right + 1).toBe(true);
    wrap.style.width = '3000px';
    await expect(() => host.matches(':state(scrolls)')).toBe(false);
    wrap.style.width = '300px';
    await expect(() => host.matches(':state(scrolls)')).toBe(true);
    host.setAttribute('span', 'fill');                                   // they share the row, whatever there is of it
    await expect(() => host.matches(':state(scrolls)')).toBe(false);
  });

  test('overflow="scroll-menu": the current tab is checked in the menu, and the button shows it is in there', async ({ mount, user, expect }) => {
    const wrap = await mount(many('overflow="scroll-menu" value="t0" aria-label="T"')), host = wrap.firstElementChild, more = () => host.shadowRoot.querySelector('.overflow');
    await expect(() => more().classList.contains('visible')).toBe(true);
    await expect(more().classList.contains('current')).toBe(false);
    strip(host).scrollLeft = 1e6;
    await expect(() => more().classList.contains('current')).toBe(true);
    await user.click(more);
    const checked = () => [...host.shadowRoot.querySelectorAll('.forgo-menu-entry[aria-checked="true"]')];
    await expect(() => checked().map(e => [e.textContent, e.getAttribute('role')])).toEqual([['Tab number 0', 'menuitemradio']]);
    await expect(getComputedStyle(checked()[0], '::after').content.includes('✓')).toBe(true);
    await expect(host).toHaveNoA11yViolations();
  });

  test('a tab wider than the row ends in "…", inside it', async ({ mount, expect }) => {
    const wrap = await mount(`<div style="width:160px"><forgo-tabs-line value="a" aria-label="T"><forgo-tab value="a">${'Supercalifragilistic'.repeat(4)}</forgo-tab><forgo-tab value="b">B</forgo-tab></forgo-tabs-line></div>`), first = wrap.querySelector('forgo-tab'), label = first.shadowRoot.querySelector('.label');
    await expect(() => first.getBoundingClientRect().right <= wrap.getBoundingClientRect().right + 1 && label.scrollWidth > label.clientWidth).toBe(true);
  });

  test('overflow="menu": the tabs start where the row does', async ({ mount, expect }) => {
    for (const style of ['line', 'box', 'folder']) {
      const wrap = await mount(many('overflow="menu" value="t0" aria-label="T"').replaceAll('forgo-tabs-line', `forgo-tabs-${style}`)), host = wrap.firstElementChild;
      await expect(() => host.tabs[0].getBoundingClientRect().left - host.getBoundingClientRect().left < 8).toBe(true);
    }
  });

  test('scrolling tabs still sit on the rule', async ({ mount, expect }) => {
    const bottoms = [];
    for (const n of [2, 14]) {
      const wrap = await mount(many('value="t0"', n));
      const host = wrap.querySelector('forgo-tabs-line');
      bottoms.push(Math.round((host.shadowRoot.querySelector('.tablist').getBoundingClientRect().bottom - host.tabs[0].getBoundingClientRect().bottom) * 10) / 10);
    }
    await expect(bottoms[1]).toBe(bottoms[0]);
  });

  each(['line', 'box', 'folder'].flatMap(style => ['horizontal', 'vertical'].map(way => ({ style, way }))), r => `forgo-tabs-${r.style}, ${r.way}: justify and span show`, async ({ mount, expect }, { style, way }) => {
    const box = await mount(`<div style="width:400px"><forgo-tabs-${style} aria-label="T" value="a" orientation="${way}" style="width:100%"><forgo-tab value="a">Aa</forgo-tab><forgo-tab value="b">Bbbbb</forgo-tab></forgo-tabs-${style}></div>`);
    const tabs = box.firstElementChild, tab = tabs.children[0];
    /* where the word sits, as a share of the space it has */
    const word = () => { const l = tab.shadowRoot.querySelector('.label').getBoundingClientRect(), o = tabs.getBoundingClientRect(); return Math.round(l.left - o.left); };
    const seen = {};
    for (const justify of ['left', 'center', 'right']) { tabs.setAttribute('justify', justify); await new Promise(r => setTimeout(r, 30)); seen[justify] = word(); }
    await expect(seen.left < seen.center && seen.center < seen.right).toBe(true);
    tabs.setAttribute('span', 'fill');
    await expect(() => Math.round(tab.getBoundingClientRect().width) >= (way === 'vertical' ? 380 : 180)).toBe(true);
    for (const justify of ['left', 'center', 'right']) { tabs.setAttribute('justify', justify); await new Promise(r => setTimeout(r, 30)); seen[justify] = word(); }
    await expect(seen.left < seen.center && seen.center < seen.right).toBe(true);
    tabs.setAttribute('span', 'fit-content');
    await expect(() => tab.getBoundingClientRect().width < 120).toBe(true);
  });

  test('folder tabs in a column: the selected one has an edge on every side but the one it opens to', async ({ mount, expect }) => {
    for (const [side, open] of [['left', 'right'], ['right', 'left']]) {
      const t = await mount(`<forgo-tabs-folder aria-label="T" value="a" orientation="vertical" separator tab-position="${side}"><forgo-tab value="a">A</forgo-tab><forgo-tab value="b">B</forgo-tab></forgo-tabs-folder>`);
      const seen = tab => ['top', 'right', 'bottom', 'left'].filter(e => { const s = getComputedStyle(tab); return parseFloat(s.getPropertyValue(`border-${e}-width`)) > 0 && !/, 0\)|transparent/.test(s.getPropertyValue(`border-${e}-color`)); });
      await expect(() => seen(t.children[0])).toEqual(['top', 'right', 'bottom', 'left'].filter(e => e !== open));
      await expect(() => seen(t.children[1])).toEqual([]);
    }
  });

  each(['line', 'folder'].flatMap(style => [['horizontal', ['left', 'right']], ['vertical', ['top', 'bottom']]].flatMap(([way, sides]) => sides.map(side => ({ style, way, side })))), r => `forgo-tabs-${r.style}, ${r.way}: tab-position="${r.side}" means the usual side`, async ({ mount, expect }, { style, way, side }) => {
    const make = extra => `<forgo-tabs-${style} aria-label="T" value="a" separator orientation="${way}" ${extra}><forgo-tab value="a">A</forgo-tab><forgo-tab value="b">B</forgo-tab></forgo-tabs-${style}>`;
    const box = await mount(`<div>${make('')}${make(`tab-position="${side}"`)}</div>`);
    const look = t => [t.shadowRoot.querySelector('.tablist'), ...t.children].map(e => { const s = getComputedStyle(e); return [s.borderWidth, s.borderColor, s.margin, s.boxShadow, s.borderRadius].join('|'); });
    await expect(() => look(box.children[1])).toEqual(look(box.children[0]));
  });
});
