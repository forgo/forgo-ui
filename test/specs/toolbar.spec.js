import '../../src/components/toolbar/toolbar.js';
import '../../src/components/icon-button/icon-button.js';
import '../../src/components/button/button.js';
import '../../src/components/segmented/segmented.js';
import { suite } from '../harness/core.js';
import { a11yContract, lifecycleContract } from '../harness/conformance.js';

const bar = (attrs = '') => `<forgo-toolbar aria-label="Formatting" ${attrs}>
  <forgo-icon-button id=b toggle icon="bold" label="Bold"></forgo-icon-button>
  <forgo-icon-button id=i toggle icon="italic" label="Italic"></forgo-icon-button>
  <forgo-icon-button id=u toggle icon="underline" label="Underline" disabled></forgo-icon-button>
  <hr>
  <button id=n type="button">Native</button>
  <forgo-button id=p size="sm">Publish</forgo-button>
</forgo-toolbar>`;
const page = attrs => `<button id=before>before</button>${bar(attrs)}<button id=after>after</button>`;
const $ = id => () => document.getElementById(id);

suite('forgo-toolbar', api => {
  const { test } = api;
  lifecycleContract(api, { markup: bar() });

  a11yContract(api, {
    variants: { default: bar(), vertical: bar('orientation="vertical"'), surface: bar('variant="soft"') },
    role: 'toolbar', name: 'Formatting', focusVisible: false,
  });

  test('exposes aria-orientation; separators run across the axis', async ({ mount, expect }) => {
    const wrap = await mount(bar());
    const host = wrap.localName === 'forgo-toolbar' ? wrap : wrap.querySelector('forgo-toolbar');
    await expect(() => host._internals.ariaOrientation).toBe('horizontal');
    await expect(() => host.querySelector('hr').getAttribute('aria-orientation')).toBe('vertical');
    host.setAttribute('orientation', 'vertical');
    await expect(() => [host._internals.ariaOrientation, host.querySelector('hr').getAttribute('aria-orientation')]).toEqual(['vertical', 'horizontal']);
  });

  test('one Tab stop: Tab enters at the first control and leaves in one press', async ({ mount, user, expect }) => {
    await mount(page());
    await user.click('#before');
    await user.press('Tab');
    await expect($('b')).toBeFocused();
    await user.press('Tab');
    await expect($('after')).toBeFocused();
    await user.press('Shift+Tab');
    await expect($('b')).toBeFocused();
    await user.press('Shift+Tab');
    await expect($('before')).toBeFocused();
  });

  test('arrows move, skip disabled and separators, and wrap; Home/End', async ({ mount, user, expect }) => {
    await mount(page());
    await user.click('#before');
    await user.press('Tab');
    await user.press('ArrowRight');
    await expect($('i')).toBeFocused();
    await user.press('ArrowRight');                       // skips disabled Underline and the <hr>
    await expect($('n')).toBeFocused();
    await user.press('ArrowRight');
    await expect($('p')).toBeFocused();
    await user.press('ArrowRight');                       // wraps
    await expect($('b')).toBeFocused();
    await user.press('ArrowLeft');
    await expect($('p')).toBeFocused();
    await user.press('Home');
    await expect($('b')).toBeFocused();
    await user.press('End');
    await expect($('p')).toBeFocused();
  });

  test('tabbing back in returns to the control last used', async ({ mount, user, expect }) => {
    await mount(page());
    await user.click('#before');
    await user.press('Tab');
    await user.press('End');
    await user.press('Tab');
    await expect($('after')).toBeFocused();
    await user.press('Shift+Tab');
    await expect($('p')).toBeFocused();
    await user.press('Shift+Tab');
    await expect($('before')).toBeFocused();
    await user.press('Tab');
    await expect($('p')).toBeFocused();
  });

  test('a click focuses that control and makes it the remembered one', async ({ mount, user, expect }) => {
    await mount(page());
    await user.click('#n');
    await user.press('Tab');
    await expect($('after')).toBeFocused();
    await user.press('Shift+Tab');
    await expect($('n')).toBeFocused();
  });

  test('vertical: ↑ ↓ move; ← → do nothing', async ({ mount, user, expect }) => {
    await mount(page('orientation="vertical"'));
    await user.click('#before');
    await user.press('Tab');
    await user.press('ArrowDown');
    await expect($('i')).toBeFocused();
    await user.press('ArrowRight');
    await expect($('i')).toBeFocused();
    await user.press('ArrowUp');
    await expect($('b')).toBeFocused();
  });

  test('RTL mirrors the horizontal arrows', async ({ mount, user, expect }) => {
    await mount(`<div dir="rtl">${page()}</div>`);
    await user.click('#b');
    await user.press('ArrowLeft');
    await expect($('i')).toBeFocused();
  });

  test('toggle buttons keep working inside', async ({ mount, user, expect }) => {
    await mount(page());
    await user.click('#before');
    await user.press('Tab');
    await user.press(' ');
    await expect(() => document.getElementById('b').pressed).toBe(true);
  });

  test('controls that own a key keep it: text field caret, segmented arrows', async ({ mount, user, expect }) => {
    await mount(`<forgo-toolbar aria-label="Find">
      <input id=q aria-label="Find" value="abc">
      <forgo-segmented id=s aria-label="Case"><option value="a">Aa</option><option value="b">ab</option></forgo-segmented>
      <button id=go type="button">Go</button>
    </forgo-toolbar><button id=after>after</button>`);
    await user.click('#q');
    await user.press('ArrowLeft');
    await expect($('q')).toBeFocused();
    await user.press('Tab');                              // leaves the toolbar
    await expect($('after')).toBeFocused();
    await user.click('#go');
    await user.press('ArrowLeft');
    await expect($('s')).toBeFocused();
    await user.press('ArrowRight');                       // the segmented control moves its own selection
    await expect($('s')).toBeFocused();
    await expect(() => document.getElementById('s').value).toBe('b');
  });

  test('programmatic focus lands where aimed (no redirect)', async ({ mount, user, expect }) => {
    await mount(page());
    await user.click('#before');
    await user.press('Tab');
    await user.press('End');
    await user.click('#before');
    document.getElementById('i').focus();
    await expect($('i')).toBeFocused();
  });

  test('mutations: removing the remembered control and adding new ones keep one working Tab stop', async ({ mount, user, expect }) => {
    await mount(page());
    await user.click('#before');
    await user.press('Tab');
    await user.press('End');                                   // remembered: #p
    await user.click('#before');
    document.getElementById('p').remove();
    document.querySelector('forgo-toolbar').insertAdjacentHTML('beforeend', '<button id=late type="button">Late</button>');
    await user.press('Tab');
    await expect($('b')).toBeFocused();
    await user.press('End');
    await expect($('late')).toBeFocused();
  });

  test('a page reset (* { margin: 0; padding: 0 }) leaves its spacing alone', async ({ mount, expect }) => {
    const wrap = await mount('<div><style>* { margin: 0; padding: 0; }</style><forgo-toolbar variant="soft" aria-label="T"><button>a</button><hr><button>b</button></forgo-toolbar></div>');
    const bar = wrap.querySelector('forgo-toolbar').shadowRoot.querySelector('.bar');
    await expect(() => getComputedStyle(bar).paddingTop).toBe('3px');
    await expect(() => getComputedStyle(wrap.querySelector('hr')).marginLeft).toBe('4px');
  });

  test('vertical: controls keep their own width', async ({ mount, expect }) => {
    const wrap = await mount('<div><forgo-toolbar orientation="vertical" aria-label="T"><button id=a style="width:30px">a</button><button style="width:120px">wide</button></forgo-toolbar></div>');
    await expect(() => wrap.querySelector('#a').offsetWidth).toBe(30);
  });
});
