import { trapFocus } from '../../src/shared/focus-trap.js';
import { suite } from '../harness/core.js';

/* legacy (kept as a public export); modals now use <dialog> + wrapTab */
suite('shared/focus-trap', ({ test }) => {
  test('marks the dialog, focuses the first control, wraps Tab, inerts and restores siblings', async ({ mount, user, expect }) => {
    const wrap = await mount(`<div><button id=outside>outside</button></div>`);
    const overlay = document.createElement('div');
    overlay.innerHTML = '<div class="dialog"><button id=a>a</button><button id=b>b</button></div>';
    document.body.appendChild(overlay);
    try {
      const dialog = overlay.querySelector('.dialog');
      const release = trapFocus(overlay, dialog);
      await expect(() => [dialog.getAttribute('role'), dialog.getAttribute('aria-modal')]).toEqual(['dialog', 'true']);
      await expect(() => document.getElementById('a')).toBeFocused();
      await expect(() => wrap.closest('[inert]') !== null).toBe(true);
      await user.press('Shift+Tab');
      await expect(() => document.getElementById('b')).toBeFocused();
      await user.press('Tab');
      await expect(() => document.getElementById('a')).toBeFocused();
      release();
      await expect(() => wrap.closest('[inert]')).toBe(null);
    } finally {
      overlay.remove();
    }
  });
});
