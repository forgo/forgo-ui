import { suite } from '../harness/core.js';
import { tabbables, wrapTab, deepActive, neighborTabbable } from '../../src/shared/tabbables.js';

suite('shared/tabbables', ({ test }) => {
  test('composed order: shadow roots entered at the host, slots expanded, skips disabled/hidden/-1', async ({ mount, note, expect }) => {
    const wrap = await mount(`<div>
      <button id=a>a</button>
      <div id=host><button id=slotted slot=x>slotted</button></div>
      <button id=off tabindex="-1">off</button><button id=dis disabled>dis</button><button id=hid hidden>hid</button>
      <button id=z>z</button></div>`);
    await note('host shadow: [inner1] <slot name=x> [inner2]');
    const root = wrap.querySelector('#host').attachShadow({ mode: 'open' });
    root.innerHTML = '<button id=inner1>i1</button><slot name=x></slot><button id=inner2>i2</button>';
    await expect(() => tabbables(wrap).map(n => n.id)).toEqual(['a', 'inner1', 'slotted', 'inner2', 'z']);
  });

  test('positive tabindex goes first', async ({ mount, expect }) => {
    const wrap = await mount('<div><button id=a>a</button><button id=p tabindex="2">p</button><button id=q tabindex="1">q</button></div>');
    await expect(() => tabbables(wrap).map(n => n.id)).toEqual(['q', 'p', 'a']);
  });

  test('wrapTab cycles Tab / Shift+Tab inside a root', async ({ mount, user, expect }) => {
    const wrap = await mount('<div id=box><button id=first>1</button><button id=last>2</button></div><button id=out>out</button>');
    wrap.addEventListener('keydown', e => wrapTab(e, wrap));
    await user.click('#last');
    await user.press('Tab');
    await expect(() => document.activeElement.id).toBe('first');
    await user.press('Shift+Tab');
    await expect(() => document.activeElement.id).toBe('last');
  });

  test('wrapTab from something outside the order goes on from there, not to the end', async ({ mount, user, expect }) => {
    const wrap = await mount('<div><button id=a>a</button><div id=mid tabindex="-1"><button id=b>b</button></div><button id=c>c</button></div>'), at = () => document.activeElement.id;
    wrap.addEventListener('keydown', e => wrapTab(e, wrap));
    document.getElementById('mid').focus();
    await user.press('Shift+Tab');
    await expect(at).toBe('a');
    document.getElementById('mid').focus();
    await user.press('Tab');
    await expect(at).toBe('b');
  });

  test('deepActive descends shadow roots', async ({ mount, expect }) => {
    const host = await mount('<div></div>');
    const root = host.attachShadow({ mode: 'open' });
    root.innerHTML = '<button id=deep>deep</button>';
    root.querySelector('button').focus();
    await expect(() => deepActive().id).toBe('deep');
  });

  test('neighborTabbable: the next outside the element, else the previous', async ({ mount, expect }) => {
    const wrap = await mount('<div><button id=before>b</button><div id=gone><button id=inside>x</button></div><button id=after>a</button></div>');
    await expect(() => neighborTabbable(wrap.querySelector('#gone'), wrap).id).toBe('after');
    wrap.querySelector('#after').remove();
    await expect(() => neighborTabbable(wrap.querySelector('#gone'), wrap).id).toBe('before');
    wrap.querySelector('#before').remove();
    await expect(() => neighborTabbable(wrap.querySelector('#gone'), wrap)).toBe(null);
  });
});
