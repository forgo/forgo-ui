import '../../src/components/accordion/accordion.js';
import { suite } from '../harness/core.js';
import { a11yContract } from '../harness/conformance.js';

const markup = (attrs = '') => `<forgo-accordion ${attrs}>
  <forgo-accordion-item heading="Shipping" open><a href="#x" id=ship-link>Rates</a> and times.</forgo-accordion-item>
  <forgo-accordion-item heading="Returns"><button id=ret-btn>Start a return</button></forgo-accordion-item>
  <forgo-accordion-item heading="Warranty" disabled>Two years.</forgo-accordion-item>
  <forgo-accordion-item heading="Contact">Email us.</forgo-accordion-item>
</forgo-accordion>`;
const item = label => () => [...document.querySelectorAll('forgo-accordion-item')].find(i => i.getAttribute('heading') === label);
const btn = label => () => item(label)().shadowRoot.querySelector('.trigger');
const panel = label => () => item(label)().shadowRoot.querySelector('[role=region]');

suite('forgo-accordion', api => {
  const { test } = api;
  a11yContract(api, {
    variants: { default: markup(), single: markup('single') },
    part: h => h.querySelector('forgo-accordion-item').shadowRoot.querySelector('.trigger'), role: 'button', name: 'Shipping',
  });
  test('semantics: heading > button[aria-expanded,aria-controls] → region labelled by it', async ({ mount, expect }) => {
    const acc = await mount(markup());
    await expect(btn('Shipping')).toHaveRole('button');
    await expect(btn('Shipping')).toHaveAccessibleName('Shipping');
    await expect(btn('Shipping')).toHaveAxState({ expanded: true });
    await expect(btn('Returns')).toHaveAxState({ expanded: false });
    await expect(panel('Shipping')).toHaveRole('region');
    await expect(panel('Shipping')).toHaveAccessibleName('Shipping');
    await expect(() => item('Shipping')().shadowRoot.querySelector('[role=heading]').getAttribute('aria-level')).toBe('3');
    await expect(acc).toHaveNoA11yViolations();
  });

  test('Enter / Space / click toggle; toggle event fires', async ({ mount, user, expect }) => {
    await mount(markup());
    const events = [];
    document.querySelector('forgo-accordion').addEventListener('toggle', e => events.push(e.detail.open));
    await user.click(btn('Returns'));
    await expect(btn('Returns')).toHaveAxState({ expanded: true });
    await user.press('Enter');
    await expect(btn('Returns')).toHaveAxState({ expanded: false });
    await user.press('Space');
    await expect(() => item('Returns')().open).toBe(true);
    await expect(() => events).toEqual([true, false, true]);
  });

  test('collapsed content is not tabbable; expanded content is', async ({ mount, user, expect }) => {
    await mount(markup());
    await user.click(btn('Shipping'));                   // collapse Shipping
    await user.press('Tab');                            // → Returns header, not the hidden link
    await expect(btn('Returns')).toBeFocused();
    await user.press('Enter');                          // expand Returns
    await user.press('Tab');
    await expect(() => document.activeElement?.id).toBe('ret-btn');
  });

  test('collapsed content is hidden from assistive tech', async ({ mount, expect }) => {
    await mount(markup());
    await expect(() => document.getElementById('ret-btn')).not.toBeVisible();
  });

  test('ArrowDown / ArrowUp / Home / End move between headers, skipping disabled, wrapping', async ({ mount, user, expect }) => {
    await mount(markup());
    await user.click(btn('Shipping'));
    await user.press('ArrowDown');
    await expect(btn('Returns')).toBeFocused();
    await user.press('ArrowDown');                     // skips disabled Warranty
    await expect(btn('Contact')).toBeFocused();
    await user.press('ArrowDown');                     // wraps
    await expect(btn('Shipping')).toBeFocused();
    await user.press('End');
    await expect(btn('Contact')).toBeFocused();
    await user.press('ArrowUp');
    await expect(btn('Returns')).toBeFocused();
    await user.press('Home');
    await expect(btn('Shipping')).toBeFocused();
  });

  test('single: opening one closes the others', async ({ mount, user, expect }) => {
    await mount(markup('single'));
    await user.click(btn('Returns'));
    await expect(() => [item('Shipping')().open, item('Returns')().open]).toEqual([false, true]);
    await user.click(btn('Contact'));
    await expect(() => [item('Returns')().open, item('Contact')().open]).toEqual([false, true]);
  });

  test('disabled item: not operable, exposed as disabled', async ({ mount, user, expect }) => {
    await mount(markup());
    await expect(btn('Warranty')).toBeDisabled();
    await user.click(btn('Warranty'), { force: true });
    await expect(() => item('Warranty')().open).toBe(false);
  });

  test('heading-level and slotted rich headings', async ({ mount, expect }) => {
    await mount(`<forgo-accordion heading-level="2">
      <forgo-accordion-item><span slot="heading">Rich <b>title</b></span>Body</forgo-accordion-item></forgo-accordion>`);
    const it = document.querySelector('forgo-accordion-item');
    await expect(() => it.shadowRoot.querySelector('[role=heading]').getAttribute('aria-level')).toBe('2');
    await expect(it.shadowRoot.querySelector('.trigger')).toHaveAccessibleName('Rich title');
  });

  test('programmatic open/toggle does not fire toggle', async ({ mount, note, expect }) => {
    await mount(markup());
    let n = 0;
    document.querySelector('forgo-accordion').addEventListener('toggle', () => n++);
    await note('item.open = true; item.toggle()');
    item('Contact')().open = true;
    item('Contact')().toggle();
    await expect(() => item('Contact')().open).toBe(false);
    await expect(() => n).toBe(0);
  });

  test('a standalone item works as a disclosure', async ({ mount, user, expect }) => {
    const it = await mount('<forgo-accordion-item heading="Details">More info</forgo-accordion-item>');
    await user.click(it.shadowRoot.querySelector('.trigger'));
    await expect(() => it.open).toBe(true);
  });

  test('collapsing a section that holds focus moves focus to its header', async ({ mount, user, note, expect }) => {
    await mount(markup());
    await user.click(btn('Returns'));
    await user.click('#ret-btn');
    await note('item.toggle(false) while focus is inside');
    item('Returns')().toggle(false);
    await expect(btn('Returns')).toBeFocused();
  });

  test('fills its container (even in a start-aligned flex column)', async ({ mount, expect }) => {
    const wrap = await mount(`<div style="display:flex;flex-direction:column;align-items:flex-start;width:500px">${markup()}</div>`);
    await expect(() => Math.round(wrap.querySelector('forgo-accordion').getBoundingClientRect().width)).toBe(500);
  });

  test('mutations: an item added after connect joins arrow navigation', async ({ mount, user, expect }) => {
    const host = await mount(markup());
    host.insertAdjacentHTML('beforeend', '<forgo-accordion-item heading="Late">x</forgo-accordion-item>');
    await user.click(btn('Contact'));
    await user.press('ArrowDown');
    await expect(btn('Late')).toBeFocused();
  });

  test('rapid toggles settle on the last state; single mode keeps one open', async ({ mount, user, expect }) => {
    const host = await mount(markup('single'));
    for (let i = 0; i < 5; i++) { await user.click(btn('Returns')); }
    await expect(() => item('Returns')().open).toBe(true);
    await expect(() => host.items.filter(i => i.open).length).toBe(1);
  });

  test('turning single on keeps only the first open section', async ({ mount, expect }) => {
    const host = await mount('<forgo-accordion><forgo-accordion-item heading="A" open>a</forgo-accordion-item><forgo-accordion-item heading="B" open>b</forgo-accordion-item></forgo-accordion>');
    host.setAttribute('single', '');
    await expect(() => host.items.map(i => i.open)).toEqual([true, false]);
  });
});
