import '../../src/components/tooltip/tooltip.js';
import { suite } from '../harness/core.js';
import { tipStyles } from '../../src/shared/tip.js';

suite('shared/tip', ({ test }) => {
  test('one sheet draws the tooltip and any .tip', async ({ mount, expect }) => {
    const box = await mount('<div style="--forgo-tooltip-bg: rgb(1, 2, 3)"><forgo-tooltip text="Hi" open></forgo-tooltip><span></span></div>');
    const root = box.querySelector('span').attachShadow({ mode: 'open' });
    root.adoptedStyleSheets = [tipStyles];
    root.innerHTML = '<div class="tip open">Hi</div>';
    const look = el => { const cs = getComputedStyle(el); return [cs.display, cs.backgroundColor, cs.fontSize, cs.borderRadius]; };
    const tooltip = box.querySelector('forgo-tooltip').shadowRoot.querySelector('.tip');
    await expect(() => look(tooltip)).toEqual(look(root.firstChild));
    await expect(() => look(tooltip)[1]).toBe('rgb(1, 2, 3)');
  });
});
