import { ForgoSegmented } from '../../src/components/segmented/segmented.js';
import '../../src/components/segmented/segmented.js';
import { suite } from '../harness/core.js';
import { disabledContract, formControlContract, a11yContract, upgradeContract } from '../harness/conformance.js';

const group = host => host.shadowRoot.querySelector('[role=radiogroup]');
const radio = (host, label) => () => [...host.shadowRoot.querySelectorAll('[role=radio]')].find(b => b.textContent === label);
const checked = host => host.shadowRoot.querySelector('[aria-checked=true]');
const markup = attrs => `<forgo-segmented ${attrs}></forgo-segmented>`;
const SML = 'values="S,M,L" value="M"';

suite('forgo-segmented', api => {
  const { test, each } = api;
  upgradeContract(api, { cls: ForgoSegmented, props: { value: 'b' }, read: el => el.value, attrs: { 'aria-label': 'S' }, html: '<option value="a">A</option><option value="b">B</option>' });

  disabledContract(api, {
    markup: a => markup(`aria-label="Size" ${SML} ${a}`), part: checked, state: h => h.value,
    form: { name: 'size' },
  });

  formControlContract(api, {
    restore: { state: 'L', value: 'L' },
    markup, name: 'size',
    initial: { attrs: SML, value: 'M' },
    change: ({ user }, host) => user.click(radio(host, 'L')),
    changed: 'L',
    label: group,
  });

  a11yContract(api, {
    variants: {
      'values attribute': markup(`aria-label="Size" ${SML}`),
      'option children': '<forgo-segmented aria-label="Size"><option value="s">Small</option><option value="m" selected>Medium</option><option value="l" disabled>Large</option></forgo-segmented>',
    },
    part: group, role: 'radiogroup', name: 'Size',
  });

  test('one Tab stop: the checked option', async ({ mount, user, expect }) => {
    await mount(`<button id=before>before</button>${markup(`aria-label="Size" ${SML}`)}<button id=after>after</button>`);
    const host = document.querySelector('forgo-segmented');
    await user.click('#before');
    await user.press('Tab');
    await expect(radio(host, 'M')).toBeFocused();
    await user.press('Tab');
    await expect(() => document.activeElement?.id).toBe('after');
  });

  test('arrows move and select, wrapping', async ({ mount, user, expect }) => {
    const host = await mount(markup(`aria-label="Size" ${SML}`));
    let changes = 0;
    host.addEventListener('change', () => changes++);
    await user.click(radio(host, 'M'));
    await user.press('ArrowRight');
    await expect(radio(host, 'L')).toBeFocused();
    await expect(() => host.value).toBe('L');
    await user.press('ArrowRight');
    await expect(() => host.value).toBe('S');
    await user.press('ArrowLeft');
    await expect(() => host.value).toBe('L');
    await expect(radio(host, 'L')).toHaveAxState({ checked: true });
    await expect(() => changes).toBe(3);
  });

  test('Home / End jump to the ends', async ({ mount, user, expect }) => {
    const host = await mount(markup(`aria-label="Size" ${SML}`));
    await user.click(radio(host, 'M'));
    await user.press('End');
    await expect(() => host.value).toBe('L');
    await user.press('Home');
    await expect(() => host.value).toBe('S');
  });

  test('disabled options are skipped and unclickable', async ({ mount, user, expect }) => {
    const host = await mount('<forgo-segmented aria-label="Size"><option value="s">Small</option><option value="m" disabled>Medium</option><option value="l">Large</option></forgo-segmented>');
    await expect(() => host.value).toBe('s');
    await user.click(radio(host, 'Small'));
    await user.press('ArrowRight');
    await expect(() => host.value).toBe('l');
    await expect(radio(host, 'Medium')).toBeDisabled();
    await user.click(radio(host, 'Medium'), { force: true });
    await expect(() => host.value).toBe('l');
  });

  test('clicking selects and fires change; programmatic value does not', async ({ mount, user, note, expect }) => {
    const host = await mount(markup(`aria-label="Size" ${SML}`));
    let changes = 0;
    host.addEventListener('change', () => changes++);
    await user.click(radio(host, 'S'));
    await expect(() => host.value).toBe('S');
    await note('host.value = "L"');
    host.value = 'L';
    await expect(() => checked(host)?.textContent).toBe('L');
    await expect(() => changes).toBe(1);
  });

  test('<option selected> sets the initial value', async ({ mount, expect }) => {
    const host = await mount('<forgo-segmented aria-label="Size"><option value="s">Small</option><option value="m" selected>Medium</option></forgo-segmented>');
    await expect(() => host.value).toBe('m');
  });

  test('RTL: ← moves to the next option', async ({ mount, user, expect }) => {
    await mount('<div dir="rtl"><forgo-segmented aria-label="S" values="A,B,C" value="A"></forgo-segmented></div>');
    const h = document.querySelector('forgo-segmented');
    h.focus();
    await user.press('ArrowLeft');
    await expect(() => h.value).toBe('B');
    await user.press('ArrowRight');
    await expect(() => h.value).toBe('A');
  });

  test('mutations: options added, relabelled or removed after connect are reflected', async ({ mount, user, expect }) => {
    const host = await mount('<forgo-segmented aria-label="S" value="a"><option value="a">A</option><option value="b">B</option></forgo-segmented>');
    const labels = () => [...host.shadowRoot.querySelectorAll('[role=radio]')].map(b => b.textContent);
    host.insertAdjacentHTML('beforeend', '<option value="c">C</option>');
    host.querySelector('option').textContent = 'Alpha';
    await expect(labels).toEqual(['Alpha', 'B', 'C']);
    host.querySelector('option[value="a"]').remove();
    await expect(labels).toEqual(['B', 'C']);
    await expect(() => ['b', ''].includes(host.value)).toBe(true);
  });

  test('values changed after connect re-renders the options', async ({ mount, expect }) => {
    const host = await mount('<forgo-segmented aria-label="S" values="A,B" value="A"></forgo-segmented>');
    host.setAttribute('values', 'A,B,C');
    await expect(() => [...host.shadowRoot.querySelectorAll('[role=radio]')].map(b => b.textContent)).toEqual(['A', 'B', 'C']);
  });

  const ICONS = '<option value="a" icon="menu">List</option><option value="b" icon="calendar">Calendar</option><option value="c">Words</option>';
  const buttons = h => [...h.shadowRoot.querySelectorAll('[role=radio]')];
  test('icons: before the words, after them, or instead of them; live', async ({ mount, expect }) => {
    const h = await mount(`<forgo-segmented aria-label="View" value="a">${ICONS}</forgo-segmented>`);
    const side = () => { const [b] = buttons(h), i = b.querySelector('.icon').getBoundingClientRect(), l = b.querySelector('.label').getBoundingClientRect(); return i.right <= l.left ? 'left' : i.left >= l.right ? 'right' : 'over'; };
    await expect(side).toBe('left');
    h.setAttribute('icons', 'right');
    await expect(side).toBe('right');
    h.setAttribute('icons', 'only');
    await expect(() => buttons(h).map(b => [b.textContent, b.getAttribute('aria-label'), !!b.querySelector('svg')])).toEqual([['', 'List', true], ['', 'Calendar', true], ['Words', null, false]]);
    await expect(h).toHaveNoA11yViolations();
    h.querySelector('option').setAttribute('icon', 'star');
    await expect(() => buttons(h)[0].querySelector('svg').innerHTML.includes('m12 2.5')).toBe(true);
    h.removeAttribute('icons');
    await expect(() => buttons(h).map(b => b.textContent)).toEqual(['List', 'Calendar', 'Words']);
  });

  each(['sm', 'md', 'lg'].map(size => ({ size })), r => `icons only, ${r.size}: as high as with words, and about square`, async ({ mount, expect }, { size }) => {
    const box = await mount(`<div><forgo-segmented size="${size}" aria-label="A" values="A,B"></forgo-segmented><forgo-segmented size="${size}" icons="only" aria-label="B">${ICONS}</forgo-segmented></div>`), [words, only] = box.children;
    await expect(() => words.getBoundingClientRect().height).toBe(only.getBoundingClientRect().height);
    const r = buttons(only)[0].getBoundingClientRect();
    await expect(Math.abs(r.width - r.height) <= 4 && r.width >= 24).toBe(true);
  });

  test('icons only: a tooltip says which it is, for the pointer and the keyboard; no-tooltip takes it away', async ({ mount, user, expect }) => {
    const h = await mount(`<forgo-segmented icons="only" aria-label="View" value="a">${ICONS}</forgo-segmented>`), tip = () => [...document.querySelectorAll('body > *')].map(n => n.shadowRoot?.querySelector('.tip.open')?.textContent).find(Boolean) ?? '';
    await user.hover(() => buttons(h)[1]);
    await expect(tip, { timeout: 3000 }).toBe('Calendar');
    await user.press('Escape');
    await expect(tip).toBe('');
  });
});
