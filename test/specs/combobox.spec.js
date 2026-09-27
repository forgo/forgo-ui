import { ForgoCombobox } from '../../src/components/combobox/combobox.js';
import '../../src/components/combobox/combobox.js';
import { suite } from '../harness/core.js';
import { disabledContract, formControlContract, a11yContract, focusFlowContract, lifecycleContract, upgradeContract } from '../harness/conformance.js';

const OPTS = '<option value="nyc">New York</option><option value="sf">San Francisco</option><option value="sea">Seattle</option><option value="la" disabled>Los Angeles</option>';
const markup = attrs => `<forgo-combobox ${attrs}>${OPTS}</forgo-combobox>`;
const field = host => host.shadowRoot.querySelector('input');
const list = host => host.shadowRoot.querySelector('[role=listbox]');
const options = host => [...host.shadowRoot.querySelectorAll('[role=option]')].map(o => o.textContent);
const option = (host, label) => () => [...host.shadowRoot.querySelectorAll('[role=option]')].find(o => o.textContent === label);
const isOpen = host => () => list(host).classList.contains('open');

suite('forgo-combobox', api => {
  const { test } = api;
  upgradeContract(api, { cls: ForgoCombobox, props: { value: 'Paris' }, read: el => el.value, attrs: { 'aria-label': 'C' } });

  disabledContract(api, {
    markup: a => markup(`aria-label="City" ${a}`), part: field, state: h => h.value,
    form: { name: 'city', valueAttrs: 'value="sf"' },
    open: async ({ user }, h) => { await user.click(field(h)); await user.press('ArrowDown'); },
    isOpen: h => list(h).classList.contains('open'),
  });

  formControlContract(api, {
    restore: { state: 'sf', value: 'sf' },
    markup, name: 'city',
    initial: { attrs: 'value="nyc"', value: 'nyc' },
    change: async ({ user }, host) => { await user.fill(field(host), 'sea'); await user.click(option(host, 'Seattle')); },
    changed: 'sea',
    label: field,
    required: { attrs: 'required' },
  });

  a11yContract(api, {
    variants: { empty: markup('aria-label="City"'), 'with value': markup('aria-label="City" value="sf"') },
    part: field, role: 'combobox', name: 'City',
  });

  const popup = {
    markup: markup('aria-label="City"'),
    isOpen: host => list(host || document.querySelector('forgo-combobox')).classList.contains('open'),
    open: async ({ user, expect }, host) => { await user.click(field(host)); await user.press('ArrowDown'); await expect(isOpen(host)).toBe(true); },
  };
  focusFlowContract(api, popup);
  lifecycleContract(api, popup);

  test('typing filters, opens, and highlights the match', async ({ mount, user, expect }) => {
    const host = await mount(markup('aria-label="City"'));
    await user.click(field(host));
    await user.type('san');
    await expect(isOpen(host)).toBe(true);
    await expect(() => options(host)).toEqual(['San Francisco']);
    await expect(field(host)).toHaveAttribute('aria-expanded', 'true');
    await expect(() => host.shadowRoot.querySelector('mark')?.textContent).toBe('San');
    await expect(() => host.shadowRoot.querySelector('[role=status]').textContent).toBe('1 suggestion');
  });

  test('arrows move the active option via aria-activedescendant; focus stays in the field', async ({ mount, user, expect }) => {
    const host = await mount(markup('aria-label="City"'));
    await user.click(field(host));
    await user.press('ArrowDown');
    await expect(field(host)).toHaveAttribute('aria-activedescendant', option(host, 'New York')().id);
    await user.press('ArrowDown');
    await user.press('ArrowDown');
    await user.press('ArrowDown');                         // skips disabled Los Angeles → wraps
    await expect(field(host)).toHaveAttribute('aria-activedescendant', option(host, 'New York')().id);
    await expect(option(host, 'New York')).toHaveAxState({ selected: true });
    await expect(field(host)).toBeFocused();
    await user.press('ArrowUp');
    await expect(field(host)).toHaveAttribute('aria-activedescendant', option(host, 'Seattle')().id);
  });

  test('Enter picks: field shows the label, value is the option value, change fires once', async ({ mount, user, expect }) => {
    const host = await mount(markup('aria-label="City"'));
    let changes = 0;
    host.addEventListener('change', () => changes++);
    await user.click(field(host));
    await user.type('fran');
    await user.press('ArrowDown');
    await user.press('Enter');
    await expect(() => [field(host).value, host.value]).toEqual(['San Francisco', 'sf']);
    await expect(isOpen(host)).toBe(false);
    await expect(() => changes).toBe(1);
  });

  test('Escape closes; Escape again clears the field', async ({ mount, user, expect }) => {
    const host = await mount(markup('aria-label="City"'));
    await user.click(field(host));
    await user.type('se');
    await expect(isOpen(host)).toBe(true);
    await user.press('Escape');
    await expect(isOpen(host)).toBe(false);
    await expect(() => field(host).value).toBe('se');
    await user.press('Escape');
    await expect(() => field(host).value).toBe('');
  });

  test('free text is submitted when it matches no option', async ({ mount, user, fixture, expect }) => {
    const host = await mount(markup('name="city" aria-label="City"'), { form: true });
    await user.click(field(host));
    await user.type('Boston');
    await expect(isOpen(host)).toBe(false);              // nothing matches
    await expect(fixture.form).toHaveFormValue('city', 'Boston');
  });

  test('typing an option label exactly resolves to its value', async ({ mount, user, fixture, expect }) => {
    const host = await mount(markup('name="city" aria-label="City"'), { form: true });
    await user.click(field(host));
    await user.type('seattle');
    await expect(fixture.form).toHaveFormValue('city', 'sea');
  });

  test('strict: unmatched text is invalid and submits nothing', async ({ mount, user, fixture, expect }) => {
    const host = await mount(markup('name="city" aria-label="City" strict'), { form: true });
    await user.click(field(host));
    await user.type('Boston');
    await expect(host).not.toBeValid();
    await expect(field(host)).toHaveAxState({ invalid: true });
    await expect(fixture.form).toHaveFormValue('city', '');
    await user.fill(field(host), 'new york');
    await expect(host).toBeValid();
    await expect(fixture.form).toHaveFormValue('city', 'nyc');
  });

  test('Enter with the list closed submits the form (implicit submission)', async ({ mount, user, fixture, expect }) => {
    await mount(`${markup('name="city" aria-label="City" value="sf"')}<button>Go</button>`, { form: true });
    const host = fixture.form.querySelector('forgo-combobox');
    let submits = 0;
    fixture.form.addEventListener('submit', () => submits++);
    await user.click(field(host));
    await user.press('Escape');
    await user.press('Enter');
    await expect(() => submits).toBe(1);
  });

  test('async: search events are debounced; setOptions feeds the list', async ({ mount, user, note, expect }) => {
    const host = await mount('<forgo-combobox aria-label="User" async debounce="50"></forgo-combobox>');
    const queries = [];
    host.addEventListener('search', e => {
      queries.push(e.detail.query);
      host.setOptions([{ value: 'u1', label: `${e.detail.query} Smith` }, { value: 'u2', label: `${e.detail.query} Jones` }]);
    });
    await user.click(field(host));
    await user.type('ann');
    await expect(() => queries).toEqual(['ann']);
    await expect(() => options(host)).toEqual(['ann Smith', 'ann Jones']);
    await expect(isOpen(host)).toBe(true);
    await note('pick the second suggestion');
    await user.click(option(host, 'ann Jones'));
    await expect(() => host.value).toBe('u2');
  });

  test('list renders in the top layer: not clipped by overflow:hidden ancestors', async ({ mount, user, expect }) => {
    const wrap = await mount(`<div style="overflow:hidden;height:40px;position:relative">${markup('aria-label="City"')}</div>`);
    const host = wrap.querySelector('forgo-combobox');
    await user.click(field(host));
    await user.press('ArrowDown');
    await expect(() => list(host).matches(':popover-open')).toBe(true);
    await expect(option(host, 'Seattle')).toBeVisible();
    await user.hover(option(host, 'Seattle'));   // actionability: really hit-testable outside the clip box
  });

  test('clicking outside closes', async ({ mount, user, expect }) => {
    await mount(`<button id=elsewhere>x</button>${markup('aria-label="City"')}`);
    const host = document.querySelector('forgo-combobox');
    await user.click(field(host));
    await user.press('ArrowDown');
    await expect(isOpen(host)).toBe(true);
    await user.click('#elsewhere');
    await expect(isOpen(host)).toBe(false);
  });

  test('mutations: options added after connect are suggested', async ({ mount, user, expect }) => {
    const host = await mount(markup('aria-label="City"'));
    host.insertAdjacentHTML('beforeend', '<option value="zrh">Zurich</option>');
    await user.click(field(host));
    await user.type('Zu');
    await expect(() => [...list(host).querySelectorAll('[role=option]')].map(o => o.textContent)).toEqual(['Zurich']);
  });
});
