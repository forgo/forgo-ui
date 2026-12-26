import { ForgoSelect } from '../../src/components/select/select.js';
import '../../src/components/select/select.js';
import '../../src/components/icon/icon.js';
import { suite } from '../harness/core.js';
import { disabledContract, formControlContract, a11yContract, focusFlowContract, lifecycleContract, upgradeContract } from '../harness/conformance.js';
import { deepQuery } from '../harness/dom.js';

const OPTIONS = '<option value="a">Alpha</option><option value="b">Beta</option><option value="c">Gamma</option>';
const markup = attrs => `<forgo-select ${attrs}>${OPTIONS}</forgo-select>`;
const trigger = host => host.shadowRoot.querySelector('.forgo-combo-trigger');
const option = value => () => deepQuery(`[role=option][data-value="${value}"]`);
const search = () => deepQuery('.forgo-combo-search input');
const panelOpen = () => !!deepQuery('[role=listbox]')?.closest('.forgo-combo-dropdown')?.classList.contains('open');

async function pick({ user }, host, value) {
  await user.click(trigger(host));
  await user.click(option(value));
}

suite('forgo-select', api => {
  const { test } = api;
  upgradeContract(api, { cls: ForgoSelect, props: { value: 'b' }, read: el => el.value, attrs: { 'aria-label': 'F' }, html: '<option value="a">A</option><option value="b">B</option>' });

  const popup = {
    markup: markup('aria-label="Fruit"'),
    isOpen: () => panelOpen(),
    open: async ({ user, expect }, host) => { await user.click(trigger(host)); await expect(search).toBeFocused(); },
  };
  focusFlowContract(api, popup);
  lifecycleContract(api, popup);

  disabledContract(api, {
    markup: a => markup(`aria-label="Fruit" ${a}`), part: trigger, state: h => h.value,
    form: { name: 's', valueAttrs: 'value="a"' },
    open: (ctx, h) => popup.open(ctx, h), isOpen: h => popup.isOpen(h),
  });

  formControlContract(api, {
    restore: { state: 'c', value: 'c' },
    markup, name: 's',
    initial: { attrs: 'value="a"', value: 'a' },
    change: (ctx, host) => pick(ctx, host, 'b'),
    changed: 'b',
    label: trigger,
    required: { attrs: 'required' },
  });

  a11yContract(api, {
    variants: {
      'with value': markup('aria-label="Fruit" value="a"'),
      'placeholder only': markup('aria-label="Fruit" placeholder="Pick one"'),
    },
    part: trigger, role: 'combobox', name: 'Fruit',
  });

  test('click opens the list and exposes aria-expanded', async ({ mount, user, expect }) => {
    const host = await mount(markup('aria-label="Fruit"'));
    await user.click(trigger(host));
    await expect(() => panelOpen()).toBe(true);
    await expect(trigger(host)).toHaveAttribute('aria-expanded', 'true');
    await expect(search).toBeFocused();
  });

  test('picking an option sets value, fires change, returns focus', async (ctx) => {
    const host = await ctx.mount(markup('aria-label="Fruit"'));
    let changes = 0;
    host.addEventListener('change', () => changes++);
    await pick(ctx, host, 'c');
    await ctx.expect(() => host.value).toBe('c');
    await ctx.expect(() => changes).toBe(1);
    await ctx.expect(trigger(host)).toHaveText('Gamma');
    await ctx.expect(trigger(host)).toBeFocused();
    await ctx.expect(trigger(host)).toHaveAttribute('aria-expanded', 'false');
  });

  test('keyboard: ArrowDown opens, arrows move the active option, Enter picks', async ({ mount, user, expect }) => {
    const host = await mount(`<button id=before>before</button>${markup('aria-label="Fruit"')}`);
    const sel = document.querySelector('forgo-select');
    await user.click('#before');
    await user.press('Tab');
    await expect(trigger(sel)).toBeFocused();
    await user.press('ArrowDown');
    await expect(search).toBeFocused();
    await expect(search).toHaveRole('combobox');
    await user.press('ArrowDown');
    await user.press('ArrowDown');
    await expect(search).toHaveAttribute('aria-activedescendant', option('b')().id);
    await expect(option('b')).toHaveAxState({ selected: true });
    await user.press('Enter');
    await expect(() => sel.value).toBe('b');
    await expect(trigger(sel)).toBeFocused();
    void host;
  });

  test('typing filters the options', async ({ mount, user, expect }) => {
    const host = await mount(markup('aria-label="Fruit"'));
    await user.click(trigger(host));
    await expect(search).toBeFocused();
    await user.type('gam');
    await expect(() => option('a')()).toBe(null);
    await expect(option('c')).toBeVisible();
  });

  test('Escape closes and returns focus to the trigger', async ({ mount, user, expect }) => {
    const host = await mount(markup('aria-label="Fruit"'));
    await user.click(trigger(host));
    await expect(search).toBeFocused();
    await user.press('Escape');
    await expect(() => panelOpen()).toBe(false);
    await expect(trigger(host)).toBeFocused();
  });

  test('clicking outside closes the list', async ({ mount, user, expect }) => {
    await mount(`<button id=elsewhere>elsewhere</button>${markup('aria-label="Fruit"')}`);
    const host = document.querySelector('forgo-select');
    await user.click(trigger(host));
    await expect(() => panelOpen()).toBe(true);
    await user.click('#elsewhere');
    await expect(() => panelOpen()).toBe(false);
  });

  test('search=false: Enter opens, arrows + Enter pick without a search field', async ({ mount, user, expect }) => {
    const host = await mount(markup('aria-label="Fruit" search="false"'));
    await user.click(trigger(host));
    await user.press('Escape');
    await user.press('Enter');
    await expect(() => panelOpen()).toBe(true);
    await expect(() => search()).toBe(null);
    await user.press('ArrowDown');
    await user.press('Enter');
    await expect(() => host.value).toBe('a');
  });

  test('disabling while open closes the list', async ({ mount, user, note, expect }) => {
    const host = await mount(markup('aria-label="Fruit"'));
    await user.click(trigger(host));
    await expect(() => panelOpen()).toBe(true);
    await note('host.disabled = true');
    host.disabled = true;
    await expect(() => panelOpen()).toBe(false);
  });

  test('width attribute sizes the host (CSS length or bare number = px)', async ({ mount, note, expect }) => {
    const host = await mount(markup('aria-label="W" width="200px"'));
    await expect(() => Math.round(host.getBoundingClientRect().width)).toBe(200);
    await note('width = "150"');
    host.setAttribute('width', '150');
    await expect(() => Math.round(host.getBoundingClientRect().width)).toBe(150);
    await note('remove width → fills the container again');
    host.removeAttribute('width');
    await expect(() => host.style.width).toBe('');
  });

  test('search=false: the trigger announces the active option (aria-activedescendant)', async ({ mount, user, expect }) => {
    const host = await mount(markup('aria-label="Fruit" search="false"'));
    await user.click(trigger(host));
    await user.press('ArrowDown');
    await expect(trigger(host)).toHaveAttribute('aria-activedescendant', option('a')().id);
    await expect(trigger(host)).toHaveAttribute('aria-controls', deepQuery('[role=listbox]').id);
    await expect(option('a')).toHaveAxState({ selected: true });
    await user.press('Escape');
    await expect(() => trigger(host).hasAttribute('aria-activedescendant')).toBe(false);
  });

  test('the list renders in the top layer: not clipped by overflow:hidden ancestors', async ({ mount, user, expect }) => {
    const wrap = await mount(`<div style="overflow:hidden;height:40px;position:relative">${markup('aria-label="Fruit"')}</div>`);
    const host = wrap.querySelector('forgo-select');
    await user.click(trigger(host));
    await expect(() => deepQuery('.forgo-combo-dropdown').matches(':popover-open')).toBe(true);
    await user.hover(option('c'));        // actionability: hit-testable outside the clip box
  });

  test('moving the element keeps it working', async ({ mount, note, user, expect }) => {
    const wrap = await mount(`<div id=a>${markup('aria-label="Fruit"')}</div><div id=b></div>`);
    const host = wrap.querySelector('forgo-select');
    await note('move to #b');
    document.getElementById('b').appendChild(host);
    await user.click(trigger(host));
    await user.click(option('b'));
    await expect(() => host.value).toBe('b');
  });

  test('select-only: Space opens the list, then picks (and is a space in the middle of a word)', async ({ mount, user, expect }) => {
    const host = await mount(`<forgo-select aria-label="City" search="false">
      <option value="ny">New York</option><option value="no">New Orleans</option><option value="p">Paris</option></forgo-select>`);
    const active = () => host.shadowRoot.querySelector('.active')?.textContent.trim();
    host.focus();
    await user.press(' ');
    await expect(() => host.open).toBe(true);
    await user.press('End');
    await user.press(' ');
    await expect(() => [host.value, host.open]).toEqual(['p', false]);
    for (const key of 'new o') await user.press(key);
    await expect(() => [active(), host.open, host.value]).toEqual(['New Orleans', true, 'p']);
  });

  test('group headings are the color of the list they stick to', async ({ mount, expect }) => {
    const host = await mount(`<forgo-select aria-label="F" style="--forgo-listbox-bg: rgb(1, 2, 3)"><optgroup label="G"><option>a</option></optgroup></forgo-select>`);
    host.show();
    await expect(() => getComputedStyle(host.shadowRoot.querySelector('.forgo-combo-group')).backgroundColor).toBe('rgb(1, 2, 3)');
  });

  test('select-only (search="false"): typing jumps to an option; Home/End', async ({ mount, user, expect }) => {
    const host = await mount(`<forgo-select aria-label="Fruit" search="false">
      <option value="a">Apple</option><option value="b">Banana</option><option value="c">Cherry</option><option value="d">Blueberry</option>
    </forgo-select>`);
    const active = () => host.shadowRoot.querySelector('.active')?.textContent.trim();
    host.focus();
    await user.press('b');
    await expect(active).toBe('Banana');
    await user.press('b');
    await expect(active).toBe('Blueberry');
    await user.press('Home');
    await expect(active).toBe('Apple');
    await user.press('Enter');
    await expect(() => host.value).toBe('a');
  });

  test('keyboard through a long list scrolls the list, never the page', async ({ mount, user, expect }) => {
    const opts = Array.from({ length: 40 }, (_, i) => `<option value="v${i}">Option ${i}</option>`).join('');
    const host = await mount(`<forgo-select aria-label="Many" search="false">${opts}</forgo-select>`);
    host.focus();
    await user.press('ArrowDown');
    const y = window.scrollY;
    for (let i = 0; i < 20; i++) await user.press('ArrowDown');
    const vp = host.shadowRoot.querySelector('.forgo-combo-viewport');
    await expect(() => vp.scrollTop > 0).toBe(true);
    await expect(() => window.scrollY).toBe(y);
  });

  test('mutations: options added after connect appear in the list', async ({ mount, user, expect }) => {
    const host = await mount('<forgo-select aria-label="F" search="false"><option value="a">A</option></forgo-select>');
    host.insertAdjacentHTML('beforeend', '<option value="z">Zed</option>');
    host.focus();
    await user.press('ArrowDown');
    const opts = () => [...host.shadowRoot.querySelectorAll('[role=option]')].map(o => o.textContent.trim());
    await expect(opts).toEqual(['A', 'Zed']);
    await user.press('Escape');
  });

  test('renderOption and renderValue: custom option rows and trigger — including nothing selected', async ({ mount, user, expect }) => {
    const host = await mount('<forgo-select aria-label="Role" placeholder="Choose"><option value="a">Admin</option><option value="v">Viewer</option></forgo-select>');
    const ctxs = [];
    host.renderOption = (o, ctx) => { ctxs.push([o.value, ctx.selected, ctx.index]); return `★ ${o.label}`; };
    host.renderValue = (o, ctx) => (o ? `Role: ${o.label}` : `(${ctx.placeholder})`);
    const trigger = host.shadowRoot.querySelector('[role=combobox]');
    await expect(() => trigger.textContent).toContain('(Choose)');
    await user.click(trigger);
    await expect(() => [...host.shadowRoot.querySelectorAll('[role=option]')].map(o => o.textContent)).toEqual(['★ Admin', '★ Viewer']);
    await user.click(() => [...host.shadowRoot.querySelectorAll('[role=option]')][1]);
    await expect(() => [host.value, trigger.textContent.includes('Role: Viewer')]).toEqual(['v', true]);
    await user.click(trigger);
    await expect(() => ctxs.filter(c => c[0] === 'v').at(-1)[1]).toBe(true);    // ctx.selected
  });

  test('the list closes when its field scrolls out of view', async ({ mount, user, expect }) => {
    const box = await mount(`<div style="height:120px;overflow:auto"><forgo-select id=s aria-label="S"><option value=a>A</option><option value=b>B</option></forgo-select><div style="height:900px"></div></div>`);
    const list = () => document.getElementById('s').shadowRoot.querySelector('.forgo-combo-dropdown');
    await user.click('#s');
    await expect(() => list().matches(':popover-open')).toBe(true);
    box.scrollTop = 500;
    await expect(() => list().matches(':popover-open')).toBe(false);
  });

  test('group headings stay when a long list is virtualized', async ({ mount, user, expect }) => {
    const opts = g => Array.from({ length: 150 }, (_, i) => `<option value="${g}${i}">${g} ${i}</option>`).join('');
    await mount(`<forgo-select id=s aria-label="S"><optgroup label="Fruit">${opts('f')}</optgroup><optgroup label="Tools">${opts('t')}</optgroup></forgo-select>`);
    await user.click('#s');
    await expect(() => document.getElementById('s').shadowRoot.querySelector('.forgo-combo-group')?.textContent).toBe('Fruit');
  });

  test('searching highlights the matching text', async ({ mount, user, expect }) => {
    await mount('<forgo-select id=s search aria-label="S"><option value=a>Apple</option><option value=b>Banana</option></forgo-select>');
    await user.click('#s');
    await expect(() => document.getElementById('s').shadowRoot.activeElement?.localName).toBe('input');
    await user.type('nan');
    await expect(() => document.getElementById('s').shadowRoot.querySelector('.forgo-combo-option mark')?.textContent).toBe('nan');
  });

  test('placeholder is live', async ({ mount, expect }) => {
    const host = await mount('<forgo-select aria-label="S" placeholder="One"><option value=a>A</option></forgo-select>');
    host.setAttribute('placeholder', 'Two');
    await expect(() => host.shadowRoot.querySelector('.forgo-combo-placeholder').textContent).toBe('Two');
  });

  test('search and popup-width are live, open or not', async ({ mount, expect }) => {
    const el = await mount('<forgo-select aria-label="S" width="150"><option>One</option><option>Two</option></forgo-select>');
    const box = () => !!el.shadowRoot.querySelector('.forgo-combo-search input');
    el.setAttribute('search', 'false');
    await expect(box).toBe(false);
    el.show();
    el.setAttribute('search', 'true');
    await expect(box).toBe(true);
    el.setAttribute('popup-width', '300');
    await expect(() => Math.round(el.shadowRoot.querySelector('.forgo-combo-dropdown').getBoundingClientRect().width)).toBe(300);
    el.hide();
  });
});
