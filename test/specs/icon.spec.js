import '../../src/components/icon/icon.js';
import { suite } from '../harness/core.js';

const svg = host => host.shadowRoot.querySelector('svg');

suite('forgo-icon', ({ test }) => {
  test('renders the named icon', async ({ mount, expect }) => {
    const host = await mount('<forgo-icon name="check"></forgo-icon>');
    await expect(() => !!svg(host)).toBe(true);
    await expect(() => Math.round(host.getBoundingClientRect().width)).toBe(20);
  });

  test('unknown names render nothing (no throw)', async ({ mount, expect }) => {
    const host = await mount('<forgo-icon name="no-such-icon"></forgo-icon>');
    await expect(() => svg(host)).toBe(null);
  });

  test('decorative by default: hidden from assistive tech', async ({ mount, expect }) => {
    const host = await mount('<p>Saved <forgo-icon name="check"></forgo-icon></p>');
    await expect(host).toHaveAccessibleName('');
    await expect(host.querySelector('forgo-icon')).toHaveNoA11yViolations();
  });

  test('label makes it a named image', async ({ mount, expect }) => {
    const host = await mount('<forgo-icon name="check" label="Verified"></forgo-icon>');
    await expect(host).toHaveRole('img');
    await expect(host).toHaveAccessibleName('Verified');
    await expect(() => host.hasAttribute('role')).toBe(false);   // via ElementInternals, no sprouted attrs
  });

  test('fit follows the parent font size', async ({ mount, expect }) => {
    const wrap = await mount('<span style="font-size:40px"><forgo-icon name="check" fit></forgo-icon></span>');
    const host = wrap.firstElementChild;
    await expect(() => Math.round(host.getBoundingClientRect().width)).toBe(40);
    await expect(() => svg(host).getAttribute('preserveAspectRatio')).toBe('xMidYMid slice');
  });

  test('--forgo-icon-size themes the size', async ({ mount, expect }) => {
    const host = await mount('<forgo-icon name="check" style="--forgo-icon-size: 32px"></forgo-icon>');
    await expect(() => Math.round(svg(host).getBoundingClientRect().width)).toBe(32);
  });

  test('changing name swaps the glyph', async ({ mount, note, expect }) => {
    const host = await mount('<forgo-icon name="check"></forgo-icon>');
    const before = svg(host).innerHTML;
    await note('name = "trash"');
    host.setAttribute('name', 'trash');
    await expect(() => svg(host)?.innerHTML !== before).toBe(true);
  });
});
