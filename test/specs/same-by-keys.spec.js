import '../../src/index.js';
import { suite } from '../harness/core.js';

/* What a mouse does and what a key does look the same. */
const LISTS = {
  select: '<forgo-select aria-label="L" value="b"><option value="a">Alpha</option><option value="b">Beta</option><option value="c">Gamma</option></forgo-select>',
  multiselect: '<forgo-multiselect aria-label="L"><option value="a">Alpha</option><option value="b">Beta</option><option value="c">Gamma</option></forgo-multiselect>',
  tags: '<forgo-tags aria-label="L"><option>Alpha</option><option>Beta</option><option>Gamma</option></forgo-tags>',
  combobox: '<forgo-combobox aria-label="L"><option>Alpha</option><option>Beta</option><option>Gamma</option></forgo-combobox>',
};
const rows = h => [...h.shadowRoot.querySelectorAll('[role="option"]')];
const css = (el, name) => getComputedStyle(el).getPropertyValue(name);
const look = el => ['background-color', 'color'].map(p => css(el, p)).join(' ');
const still = el => new Promise(r => setTimeout(r, 40)).then(() => Promise.all(el.getAnimations({ subtree: true }).map(a => a.finished.catch(() => {}))));

suite('same by keys', ({ test, each }) => {
  each(Object.keys(LISTS).map(tag => ({ tag })), r => `forgo-${r.tag}: the option under the pointer looks as the one the arrows are at, and is the one`, async ({ mount, user, expect }, { tag }) => {
    const h = await mount(LISTS[tag]);
    h.focus();
    if (tag !== 'multiselect' && tag !== 'select') { h.shadowRoot.querySelector('input').focus(); }
    h.show();
    await expect(() => rows(h).length).toBe(3);
    const lit = () => rows(h).filter(o => o.getAttribute('aria-selected') === 'true').map(o => o.textContent.trim());
    await user.hover(() => rows(h)[1]);
    await user.hover(() => rows(h)[2]);
    await expect(lit).toEqual([rows(h)[2].textContent.trim()]);
    const byMouse = look(rows(h)[2]);
    await user.press('ArrowUp');
    await expect(lit).toEqual([rows(h)[1].textContent.trim()]);
    await user.unhover();
    await user.press('ArrowDown');
    await expect(() => look(rows(h)[2])).toBe(byMouse);
    await expect(() => look(rows(h)[0]) === byMouse).toBe(false);
    h.hide();
  });

  test('forgo-combobox: Enter takes the one under the pointer; a disabled one is never it', async ({ mount, user, expect }) => {
    const h = await mount('<forgo-combobox aria-label="L"><option>Alpha</option><option>Beta</option><option disabled>Gamma</option></forgo-combobox>');
    h.focus();
    h.show();
    await user.hover(() => rows(h)[0]);
    await user.hover(() => rows(h)[1]);
    await user.hover(() => rows(h)[2]);
    await expect(() => rows(h).map(o => o.getAttribute('aria-selected'))).toEqual(['false', 'true', 'false']);
    await user.press('Enter');
    await expect(() => h.value).toBe('Beta');
  });

  test('forgo-combobox marks what is chosen when it opens again, as a select does', async ({ mount, expect }) => {
    const box = await mount(`<div>${LISTS.select}<forgo-combobox aria-label="L" value="b"><option value="a">Alpha</option><option value="b">Beta</option></forgo-combobox></div>`);
    for (const h of box.children) {
      h.show();
      await expect(() => rows(h).filter(o => o.hasAttribute('aria-current')).map(o => o.textContent.trim())).toEqual(['Beta']);
      h.hide();
    }
  });

  const BUTTONS = ['solid', 'soft', 'outline', 'ghost'].flatMap(variant => ['', 'accent', 'danger'].map(intent => ({ variant, intent })));
  each(BUTTONS, r => `Space held looks as the mouse held: ${r.variant} ${r.intent || 'neutral'}`, async ({ mount, user, expect }, { variant, intent }) => {
    const attrs = `variant="${variant}" ${intent && `intent="${intent}"`}`;
    const box = await mount(`<div style="--forgo-transition: 0s; --forgo-button-press: translateY(1px); padding: 20px"><forgo-button ${attrs}>Save</forgo-button><forgo-icon-button ${attrs} icon="pencil" label="Edit"></forgo-icon-button></div>`);
    for (const h of box.children) {
      const b = h.shadowRoot.querySelector('button'), all = () => ['background-color', 'color', 'border-top-color', 'box-shadow'].map(p => css(b, p)).join(' | ');
      let held;
      await user.unhover();
      const rest = all();
      /* less than one step: a move with the button down can end the press */
      await user.drag(h, { x: 0, y: 0 }, { steps: 0.5, beforeRelease: async () => { await still(b); held = all(); } });
      await user.unhover();
      h.focus();
      b.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true, composed: true }));
      await still(b);
      await expect(held === rest).toBe(false);
      await expect(all).toBe(held);
      b.dispatchEvent(new KeyboardEvent('keyup', { key: ' ', bubbles: true, composed: true }));
      await expect(all).toBe(rest);
      /* it never stays: focus may go while the key is down */
      b.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true, composed: true }));
      b.blur();
      await expect(all).toBe(rest);
    }
  });
});
