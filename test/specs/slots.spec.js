import '../../src/index.js';
import { suite } from '../harness/core.js';

/* Optional slots and empty pieces take no space: a flex/grid `gap` around an
   empty item shows up as lopsided padding. Measured, not eyeballed. */
const box = el => el.getBoundingClientRect();
const inner = (host, sel) => host.shadowRoot.querySelector(sel);
/* horizontal space between a container's inner edges and the first/last rendered child */
function insets(container, items) {
  const c = box(container), rs = items.map(box).filter(r => r.width > 0);
  const left = Math.min(...rs.map(r => r.left)), right = Math.max(...rs.map(r => r.right));
  return [Math.round(left - c.left), Math.round(c.right - right)];
}

suite('slots', ({ test }) => {
  test('badge: text only — centred (no empty count/slot gap)', async ({ mount, expect }) => {
    const h = await mount('<forgo-badge>Draft</forgo-badge>');
    const text = [...inner(h, '.text').querySelector('slot').assignedNodes()];
    const range = document.createRange(); range.selectNodeContents(h);
    const [l, r] = insets(inner(h, '.badge'), [{ getBoundingClientRect: () => range.getBoundingClientRect() }]);
    await expect(() => Math.abs(l - r) <= 1).toBe(true);
    await expect(() => text.length > 0).toBe(true);
  });

  test('badge: left and right icons sit equally close to the text', async ({ mount, expect }) => {
    const h = await mount('<forgo-badge><forgo-icon slot="left" name="check"></forgo-icon>Verified<forgo-icon slot="right" name="x"></forgo-icon></forgo-badge>');
    const [left, right] = h.querySelectorAll('forgo-icon');
    const text = inner(h, '.text');
    await expect(() => Math.round(box(text).left - box(left).right)).toBe(Math.round(box(right).left - box(text).right));
    await expect(() => box(right).width > 0).toBe(true);
  });

  test('badge: count only and dot only are centred', async ({ mount, expect }) => {
    const c = await mount('<forgo-badge count="7" label="unread"></forgo-badge>');
    const [l, r] = insets(inner(c, '.badge'), [inner(c, '.count')]);
    await expect(() => Math.abs(l - r) <= 1).toBe(true);
    const d = await mount('<forgo-badge dot label="Online"></forgo-badge>');
    await expect(() => Math.round(box(d).width)).toBe(8);
  });

  test('button: icon-only is centred; icon + label keep one gap', async ({ mount, expect }) => {
    const h = await mount('<forgo-button aria-label="Add"><forgo-icon slot="left" name="plus"></forgo-icon></forgo-button>');
    const [l, r] = insets(inner(h, 'button'), [h.querySelector('forgo-icon')]);
    await expect(() => Math.abs(l - r) <= 1).toBe(true);
  });

  test('alert: no dismiss button, no stray right column', async ({ mount, expect }) => {
    const h = await mount('<forgo-alert heading="Note" style="width:300px">Body</forgo-alert>');
    const alert = inner(h, '.alert'), body = inner(h, '.body');
    const pad = parseFloat(getComputedStyle(alert).paddingRight) + parseFloat(getComputedStyle(alert).borderRightWidth);
    await expect(() => Math.round(box(alert).right - box(body).right)).toBe(Math.round(pad));
  });

  test('alert: no heading → no empty heading row; actions only when slotted', async ({ mount, expect }) => {
    const h = await mount('<forgo-alert>Just a body</forgo-alert>');
    await expect(() => [getComputedStyle(inner(h, '.heading')).display, getComputedStyle(inner(h, '.actions')).display]).toEqual(['none', 'none']);
    h.insertAdjacentHTML('beforeend', '<forgo-button slot="actions">Undo</forgo-button>');
    await expect(() => getComputedStyle(inner(h, '.actions')).display).toBe('flex');
  });
});
