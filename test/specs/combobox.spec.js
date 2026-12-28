import { ForgoCombobox } from '../../src/components/combobox/combobox.js';
import '../../src/components/combobox/combobox.js';
import { suite } from '../harness/core.js';
import { disabledContract, formControlContract, a11yContract, focusFlowContract, lifecycleContract, upgradeContract } from '../harness/conformance.js';

const OPTS = '<option value="nyc">New York</option><option value="sf">San Francisco</option><option value="sea">Seattle</option><option value="la" disabled>Los Angeles</option>';
const markup = attrs => `<forgo-combobox ${attrs}>${OPTS}</forgo-combobox>`;
const field = host => host.shadowRoot.querySelector('input');
const list = host => host.shadowRoot.querySelector('[role=listbox]');
const panel = host => host.shadowRoot.querySelector('[part=list]');          // the popover: listbox + message
const options = host => [...host.shadowRoot.querySelectorAll('[role=option]')].map(o => o.textContent);
const option = (host, label) => () => [...host.shadowRoot.querySelectorAll('[role=option]')].find(o => o.textContent === label);
const msg = host => host.shadowRoot.querySelector('[part=message]').textContent;
const isOpen = host => () => panel(host).classList.contains('open');

suite('forgo-combobox', api => {
  const { test } = api;
  upgradeContract(api, { cls: ForgoCombobox, props: { value: 'Paris' }, read: el => el.value, attrs: { 'aria-label': 'C' } });

  disabledContract(api, {
    markup: a => markup(`aria-label="City" ${a}`), part: field, state: h => h.value,
    form: { name: 'city', valueAttrs: 'value="sf"' },
    open: async ({ user }, h) => { await user.click(field(h)); await user.press('ArrowDown'); },
    isOpen: h => panel(h).classList.contains('open'),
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
    isOpen: host => panel(host || document.querySelector('forgo-combobox')).classList.contains('open'),
    open: async ({ user, expect }, host) => { await user.click(field(host)); await user.press('ArrowDown'); await expect(isOpen(host)).toBe(true); },
  };
  focusFlowContract(api, popup);
  lifecycleContract(api, popup);

  test('the placeholder shows from the start, and follows the attribute', async ({ mount, expect }) => {
    const host = await mount('<forgo-combobox aria-label="City" placeholder="A city"></forgo-combobox>');
    const field = host.shadowRoot.querySelector('input');
    await expect(() => field.placeholder).toBe('A city');
    host.setAttribute('placeholder', 'A town');
    await expect(() => field.placeholder).toBe('A town');
  });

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
    await expect(() => [options(host), msg(host)]).toEqual([[], 'No matches']);   // said so, nothing to pick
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
    await expect(() => queries).toEqual(['', 'ann']);                         // initial results on focus, then the query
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
    await expect(() => panel(host).matches(':popover-open')).toBe(true);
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

  test('focus / click shows suggestions before typing; open-on="input" waits for typing', async ({ mount, user, expect }) => {
    const host = await mount(markup('aria-label="City"'));
    await user.click(field(host));
    await expect(isOpen(host)).toBe(true);
    await expect(() => options(host)).toEqual(['New York', 'San Francisco', 'Seattle', 'Los Angeles']);
    await user.press('Escape');
    host.setAttribute('open-on', 'input');
    await user.click(field(host));
    await expect(isOpen(host)).toBe(false);
    await user.type('se');
    await expect(isOpen(host)).toBe(true);
  });

  test('with a pick committed, reopening shows every option (not just the pick)', async ({ mount, user, expect }) => {
    const host = await mount(markup('aria-label="City" value="sf"'));
    await user.click(field(host));
    await expect(() => options(host).length).toBe(4);
  });

  test('limit caps the list and says how many more; sort=label orders alphabetically; relevance ranks starts-with first', async ({ mount, user, expect }) => {
    const many = Array.from({ length: 30 }, (_, i) => `<option value="c${i}">City ${String(i).padStart(2, '0')}</option>`).join('');
    const host = await mount(`<forgo-combobox aria-label="City" limit="5">${many}<option value="z">Ascot</option></forgo-combobox>`);
    await user.click(field(host));
    await expect(() => [options(host).length, msg(host)]).toEqual([5, 'Showing 5 of 31 — type to narrow']);
    await user.press('Escape');
    host.setAttribute('sort', 'label');
    await user.click(field(host));
    await expect(() => options(host)[0]).toBe('Ascot');
    await user.type('co');
    await expect(() => options(host)).toEqual(['Ascot']);                       // "co" only inside Ascot
    host.removeAttribute('sort');
    await user.fill(field(host), 'c');
    await expect(() => options(host)[0]).toBe('City 00');                       // starts-with outranks contains
  });

  test('matching is accent-insensitive and the highlight maps back to the label', async ({ mount, user, expect }) => {
    const host = await mount('<forgo-combobox aria-label="City"><option>Zürich</option><option>Bern</option></forgo-combobox>');
    await user.click(field(host));
    await user.type('zur');
    await expect(() => [options(host), host.shadowRoot.querySelector('mark')?.textContent]).toEqual([['Zürich'], 'Zür']);
  });

  test('source: sync function — no local filtering, limit passed through', async ({ mount, user, expect }) => {
    const host = await mount('<forgo-combobox aria-label="User" debounce="0"></forgo-combobox>');
    const asked = [];
    host.source = (query, { limit }) => { asked.push([query, limit]); return [`${query || 'any'} one`, `${query || 'any'} two`]; };
    await user.click(field(host));
    await expect(() => options(host)).toEqual(['any one', 'any two']);
    await user.type('bo');
    await expect(() => options(host)).toEqual(['bo one', 'bo two']);
    await expect(() => asked[0]).toEqual(['', 50]);
  });

  test('source: async — Loading… then results; a slower, older reply is dropped; errors are shown', async ({ mount, user, expect }) => {
    const host = await mount('<forgo-combobox aria-label="User" debounce="0"></forgo-combobox>');
    const signals = [];
    host.source = (query, { signal }) => {
      signals.push(signal);
      return new Promise(r => setTimeout(() => r([`${query}!`]), query === 'a' ? 150 : query === '' ? 300 : 20));   // the first long enough to be seen
    };
    await user.click(field(host));
    await expect(() => msg(host)).toBe('Loading…');
    await user.type('a');
    await user.type('b');
    await expect(() => options(host)).toEqual(['ab!']);
    await new Promise(r => setTimeout(r, 200));
    await expect(() => options(host)).toEqual(['ab!']);                        // "a" arrived late: ignored
    await expect(() => signals.some(s => s.aborted)).toBe(true);
    host.source = () => Promise.reject(new Error('offline'));
    await user.type('c');
    await expect(() => msg(host)).toBe("Couldn't load suggestions");
  });

  test('virtualized: 5000 suggestions render a window; arrows reach any of them with aria-activedescendant', async ({ mount, user, expect }) => {
    const host = await mount('<forgo-combobox aria-label="Item" limit="0"></forgo-combobox>');
    host.setOptions(Array.from({ length: 5000 }, (_, i) => ({ value: `v${i}`, label: `Item ${i}` })));
    await user.click(field(host));
    await expect(() => host.shadowRoot.querySelectorAll('[role=option]').length < 60).toBe(true);
    await user.press('ArrowDown');
    await user.press('ArrowUp');                                                // wraps to the last (Home / End move the caret)
    const active = () => host.shadowRoot.getElementById(field(host).getAttribute('aria-activedescendant'));
    await expect(() => [active()?.textContent, active()?.getAttribute('aria-posinset'), active()?.getAttribute('aria-setsize')]).toEqual(['Item 4999', '5000', '5000']);
    await user.press('Enter');
    await expect(() => host.value).toBe('v4999');
  });

  test('renderOption: custom content with a context payload; the row keeps its role and id', async ({ mount, user, expect }) => {
    const host = await mount(markup('aria-label="City" value="sf"'));
    const seen = [];
    host.renderOption = (o, ctx) => {
      seen.push({ label: o.label, selected: ctx.selected, index: ctx.index, match: ctx.match, query: ctx.query });
      const b = document.createElement('b');
      b.textContent = `${o.label}${ctx.selected ? ' ✓' : ''}`;
      return b;
    };
    await user.click(field(host));
    const sf = seen.find(x => x.label === 'San Francisco');
    await expect(() => [sf.selected, sf.index]).toEqual([true, 1]);
    const row = host.shadowRoot.querySelector('[role=option]');
    await expect(() => [row.getAttribute('role'), row.id.length > 0, row.querySelector('b')?.textContent]).toEqual(['option', true, 'New York']);
    await user.fill(field(host), 'se');
    await expect(() => seen.at(-1).query).toBe('se');
    host.renderOption = () => null;                                              // null → the default rendering
    await expect(() => host.shadowRoot.querySelector('mark')?.textContent).toBe('Se');
  });

  test('renderOption with rows of different heights still virtualizes and reaches the last row', async ({ mount, user, expect }) => {
    const host = await mount('<forgo-combobox aria-label="Item" limit="0"></forgo-combobox>');
    host.setOptions(Array.from({ length: 1000 }, (_, i) => ({ value: `v${i}`, label: `Item ${i}` })));
    host.renderOption = (o, { index }) => {
      const d = document.createElement('div');
      d.style.cssText = `padding:${index % 3 ? 2 : 14}px 0`;                    // two row heights
      d.textContent = o.label;
      return d;
    };
    await user.click(field(host));
    await user.press('ArrowDown');
    await user.press('ArrowUp');
    const active = () => host.shadowRoot.getElementById(field(host).getAttribute('aria-activedescendant'));
    await expect(() => active()?.textContent).toBe('Item 999');
    const list = host.shadowRoot.querySelector('[role=listbox]'), r = active().getBoundingClientRect(), v = list.getBoundingClientRect();
    await expect(() => r.bottom <= v.bottom + 1 && r.top >= v.top - 1).toBe(true);
  });

  test('displayValue: the field shows a custom text for the pick; typing it resolves the option', async ({ mount, user, expect }) => {
    const host = await mount(markup('aria-label="City"'));
    host.displayValue = o => `${o.label} (${o.value.toUpperCase()})`;
    await user.click(field(host));
    await user.click(option(host, 'Seattle'));
    await expect(() => [field(host).value, host.value]).toEqual(['Seattle (SEA)', 'sea']);
    host.value = 'nyc';
    await expect(() => field(host).value).toBe('New York (NYC)');
  });

  test('highlighting a match keeps the text whole, spaces included', async ({ mount, user, expect }) => {
    const host = await mount('<forgo-combobox aria-label="City"><option>San Francisco</option><option>Seattle</option></forgo-combobox>');
    await user.click(() => host.shadowRoot.querySelector('.field'));
    await user.type('fran');
    const row = () => host.shadowRoot.querySelector('.option');
    await expect(() => row().innerText).toBe('San Francisco');
    await expect(() => row().querySelector('mark').textContent).toBe('Fran');
  });

  test('limit and sort apply to the open list', async ({ mount, expect }) => {
    const el = await mount('<forgo-combobox aria-label="C"><option>pear</option><option>fig</option><option>apple</option></forgo-combobox>');
    const rows = () => [...el.shadowRoot.querySelectorAll('[role=option]')].map(o => o.textContent.trim());
    el.show();
    await expect(rows).toEqual(['pear', 'fig', 'apple']);
    el.setAttribute('sort', 'label');
    await expect(rows).toEqual(['apple', 'fig', 'pear']);
    el.setAttribute('limit', '1');
    await expect(() => rows()[0]).toBe('apple');
    await expect(() => rows().length).toBe(1);
    el.hide();
  });

  test('keywords find an option that is called something else', async ({ mount, user, expect }) => {
    const h = await mount('<forgo-combobox aria-label="C"><option keywords="holland">Netherlands</option><option>Norway</option></forgo-combobox>');
    await user.click(h);
    await user.type('holl');
    await expect(() => [...h.shadowRoot.querySelectorAll('[role=option]')].map(r => r.textContent.trim())).toEqual(['Netherlands']);
  });
});
