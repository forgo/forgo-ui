import { liveRegion, announce } from '../../src/shared/announce.js';
import { suite } from '../harness/core.js';

suite('shared/announce', ({ test }) => {
  test('liveRegion is hidden and polite; assertive uses role=alert', async ({ mount, expect }) => {
    const wrap = await mount('<div></div>');
    const polite = liveRegion(wrap), loud = liveRegion(wrap, 'assertive');
    await expect(() => [polite.getAttribute('aria-live'), loud.getAttribute('role'), polite.getBoundingClientRect().width <= 1]).toEqual(['polite', 'alert', true]);
  });

  test('announce clears first, so repeated text changes again; clearAfter empties it', async ({ mount, expect }) => {
    const live = liveRegion(await mount('<div></div>'));
    const seen = [];
    new MutationObserver(() => seen.push(live.textContent)).observe(live, { childList: true, characterData: true, subtree: true });
    announce(live, 'Copied');
    await expect(() => live.textContent).toBe('Copied');
    announce(live, 'Copied', { clearAfter: 30 });
    await expect(() => seen.filter(t => t === 'Copied').length).toBe(2);
    await expect(() => live.textContent).toBe('');
  });
});
