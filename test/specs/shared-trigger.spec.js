import { controlOf, focusControl, focusIsWithin, composedContains, whenUpgraded, onFocusLeave } from '../../src/shared/trigger.js';
import '../../src/components/button/button.js';
import { suite } from '../harness/core.js';

suite('shared/trigger', ({ test }) => {
  test('controlOf finds the real control: forgo button, light-DOM button, else itself', async ({ mount, expect }) => {
    const wrap = await mount('<div><forgo-button id=f>F</forgo-button><span id=s><button id=inner>i</button></span><em id=e>e</em></div>');
    const f = wrap.querySelector('#f');
    await expect(() => [controlOf(f).localName, controlOf(f).getRootNode() === f.shadowRoot, controlOf(wrap.querySelector('#s')).id, controlOf(wrap.querySelector('#e')).id, controlOf(null)])
      .toEqual(['button', true, 'inner', 'e', null]);
  });

  test('focusControl / focusIsWithin / composedContains cross shadow roots and slots', async ({ mount, expect }) => {
    const wrap = await mount('<div id=outer><forgo-button id=f>F</forgo-button></div><button id=other>o</button>');
    const f = document.getElementById('f');
    focusControl(f);
    await expect(() => [focusIsWithin(wrap), focusIsWithin(document.getElementById('other'))]).toEqual([true, false]);
    const host = document.createElement('div');
    wrap.appendChild(host);
    const root = host.attachShadow({ mode: 'open' });
    root.innerHTML = '<p><slot></slot></p>';
    const child = document.createElement('i');
    host.appendChild(child);
    await expect(() => [composedContains(root.querySelector('p'), child), composedContains(host, root.querySelector('p')), composedContains(child, host)]).toEqual([true, true, false]);
  });

  test('whenUpgraded resolves for plain and custom elements', async ({ expect }) => {
    const tag = `x-late-${Date.now()}`;
    const el = document.createElement(tag);
    let done = false;
    whenUpgraded(el).then(() => { done = true; });
    await new Promise(r => setTimeout(r, 10));
    const before = done;
    customElements.define(tag, class extends HTMLElement {});
    await expect(() => [before, done]).toEqual([false, true]);
    let plain = false;
    whenUpgraded(document.createElement('div')).then(() => { plain = true; });
    await expect(() => plain).toBe(true);
  });

  test('onFocusLeave fires only when focus leaves the host', async ({ mount, user, expect }) => {
    const host = await mount('<div><button id=a>a</button><button id=b>b</button></div>');
    document.body.insertAdjacentHTML('beforeend', '<button id=away>away</button>');
    let left = 0;
    onFocusLeave(host, () => left++);
    try {
      await user.click('#a');
      await user.click('#b');
      await expect(() => left).toBe(0);
      await user.click('#away');
      await expect(() => left).toBe(1);
    } finally { document.getElementById('away').remove(); }
  });
});
