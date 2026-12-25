import '../../src/components/tooltip/tooltip.js';
import { suite } from '../harness/core.js';
import { a11yContract, lifecycleContract } from '../harness/conformance.js';
import { deepQuery } from '../harness/dom.js';

const trigger = host => host.shadowRoot.querySelector('.trigger');
const tip = () => deepQuery('[role=tooltip]');
const tipText = () => tip()?.textContent;
const open = () => !!tip()?.classList.contains('open');
const markup = attrs => `<forgo-tooltip text="Rotates every 90 days" ${attrs}></forgo-tooltip>`;

suite('forgo-tooltip', api => {
  const { test } = api;
  lifecycleContract(api, {
    markup: markup(''),
    open: async ({ expect }, host) => { host.show(); await expect(() => host.isOpen).toBe(true); },
    isOpen: host => host.isOpen,
    works: async ({ expect }, host) => { host.show(); await expect(() => host.isOpen).toBe(true); host.hide(); },
  });

  a11yContract(api, {
    variants: { default: markup(''), labelled: markup('label="About key rotation"') },
    part: trigger, role: 'button', name: 'More info',
  });

  test('the tip text is the trigger\'s description', async ({ mount, expect }) => {
    const host = await mount(markup('label="About key rotation"'));
    await expect(trigger(host)).toHaveAccessibleName('About key rotation');
    await expect(trigger(host)).toHaveAxState({ description: 'Rotates every 90 days' });
  });

  test('hover shows; leaving hides', async ({ mount, user, expect }) => {
    const host = await mount(markup(''));
    await user.hover(trigger(host));
    await expect(() => open()).toBe(true);
    await expect(tipText).toBe('Rotates every 90 days');
    await user.unhover();
    await expect(() => open()).toBe(false);
  });

  test('hovering the tip itself keeps it open (WCAG 1.4.13)', async ({ mount, user, expect }) => {
    const host = await mount(markup(''));
    await user.hover(trigger(host));
    await expect(() => open()).toBe(true);
    await user.hover(tip);
    await expect(() => open()).toBe(true);
  });

  test('keyboard focus shows; Escape dismisses (WCAG 1.4.13)', async ({ mount, user, expect }) => {
    await mount(`<button id=before>before</button>${markup('')}`);
    const host = document.querySelector('forgo-tooltip');
    await user.click('#before');
    await user.press('Tab');
    await expect(trigger(host)).toBeFocused();
    await expect(() => open()).toBe(true);
    await user.press('Escape');
    await expect(() => open()).toBe(false);
    await expect(trigger(host)).toBeFocused();
  });

  test('Enter toggles (toggletip)', async ({ mount, user, expect }) => {
    await mount(`<button id=before>before</button>${markup('')}`);
    const host = document.querySelector('forgo-tooltip');
    await user.click('#before');
    await user.press('Tab');
    await user.press('Enter');
    await expect(() => open()).toBe(false);
    await user.press('Enter');
    await expect(() => open()).toBe(true);
    void host;
  });

  test('text updates live; moving the element does not break it', async ({ mount, note, user, expect }) => {
    const host = await mount(`<div id=a>${markup('')}</div><div id=b></div>`);
    const tt = document.querySelector('forgo-tooltip');
    await note('move to #b, set text');
    document.getElementById('b').appendChild(tt);
    tt.setAttribute('text', 'Updated');
    await user.hover(trigger(tt));
    await expect(tipText).toBe('Updated');
    void host;
  });

  test.fixme('offset="0" means no gap', async ({ mount, expect }) => {
    await mount('<div style="padding:80px"><forgo-tooltip text="Hint" offset="0"></forgo-tooltip></div>');
    const tip = document.querySelector('forgo-tooltip');
    tip.show();
    const box = s => tip.shadowRoot.querySelector(s).getBoundingClientRect();
    await expect(() => Math.abs(box('.trigger').top - box('.tip').bottom) <= 1).toBe(true);
  });
});
