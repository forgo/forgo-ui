import '../../src/index.js';
import { suite } from '../harness/core.js';
import { a11yContract } from '../harness/conformance.js';

const shapes = h => [...h.shadowRoot.querySelectorAll('.shape')];
suite('forgo-skeleton', api => {
  const { test } = api;
  a11yContract(api, { variants: { lines: '<forgo-skeleton lines="3"></forgo-skeleton>', over: '<forgo-skeleton><button>Go</button></forgo-skeleton>' }, focusVisible: false });

  test('lines take exactly the room of as many lines of text', async ({ mount, expect }) => {
    const box = await mount('<div style="width:200px;font:15px/1.7 sans-serif"><p style="margin:0">a<br>b<br>c</p><forgo-skeleton lines="3"></forgo-skeleton></div>'), [p, h] = box.children;
    await expect(() => [shapes(h).length, Math.abs(p.offsetHeight - h.offsetHeight) <= 1]).toEqual([3, true]);
    await expect(() => shapes(h)[2].offsetWidth < shapes(h)[0].offsetWidth).toBe(true);
    h.setAttribute('lines', '1');
    await expect(() => shapes(h).length).toBe(1);
  });

  test('circle and box, in the sizes given', async ({ mount, expect }) => {
    const box = await mount('<div style="width:300px"><forgo-skeleton shape="circle" width="48"></forgo-skeleton><forgo-skeleton shape="box" height="80" width="50%"></forgo-skeleton></div>'), [c, b] = box.children;
    await expect(() => [shapes(c)[0].offsetWidth, shapes(c)[0].offsetHeight, shapes(b)[0].offsetHeight, shapes(b)[0].offsetWidth]).toEqual([48, 48, 80, 150]);
  });

  test('over something: its size, out of reach until loaded, and nothing moves then', async ({ mount, user, expect }) => {
    await mount('<div><button id=before>b</button><forgo-skeleton style="width:260px"><h3>Sourdough</h3><button id=in>Bake</button></forgo-skeleton><button id=after>a</button></div>');
    const h = document.querySelector('forgo-skeleton'), size = () => [h.offsetWidth, h.offsetHeight], was = size();
    await expect(shapes(h)[0].offsetHeight).toBe(was[1]);
    await user.click('#before');
    await user.press('Tab');
    await expect(() => document.activeElement.id).toBe('after');
    h.loaded = true;
    await expect(() => [size(), document.getElementById('in').checkVisibility({ visibilityProperty: true }), shapes(h)[0].checkVisibility()]).toEqual([was, true, false]);
    await user.press('Shift+Tab');
    await expect(() => document.activeElement.id).toBe('in');
  });

  test('pulse, sweep, or no motion at all', async ({ mount, expect }) => {
    const h = await mount('<forgo-skeleton lines="2"></forgo-skeleton>'), moves = () => h.shadowRoot.getAnimations().map(a => a.animationName);
    await expect(() => new Set(moves())).toEqual(new Set(['pulse']));
    h.setAttribute('animation', 'sweep');
    await expect(() => new Set(moves())).toEqual(new Set(['sweep']));
    h.setAttribute('animation', 'none');
    await expect(() => moves().length).toBe(0);
  });
});
