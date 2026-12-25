import '../../src/index.js';
import { suite } from '../harness/core.js';
import { canAdd, enterPick } from '../../src/shared/enter-pick.js';
import { normalizeOptions } from '../../src/shared/option-query.js';

const opts = (...list) => normalizeOptions(list);
const row = (query, mode, items, want, more = {}) => ({ query, mode, items: normalizeOptions(items), want, ...more });
const OPTS = '<option value="react">React</option><option value="redux">Redux</option><option value="java">Java</option><option value="js">JavaScript</option>';
const make = (tag, attrs = '') => `<${tag} aria-label="X" ${attrs}>${OPTS}</${tag}>`;
const rows = h => [...h.shadowRoot.querySelectorAll('[role=option]')];
const texts = h => rows(h).map(r => r.textContent);
const marked = h => { const r = h.shadowRoot.querySelector('[data-enter]'); return r ? `${r.textContent} ${r.dataset.enter}` : null; };
const field = h => h.shadowRoot.querySelector('.forgo-combo-search input, .forgo-combo-tag-input, input');

suite('shared/enter-pick', ({ test, each }) => {
  each([
    row('rea', 'only', ['React'], 0),
    row('re', 'only', ['React', 'Redux'], -1),
    row('java', 'only', ['Java', 'JavaScript'], 0),
    row('', 'only', ['React'], -1),
    row('re', 'only', [{ value: 'a', label: 'React', disabled: true }, 'Redux'], 1),
    row('rea', 'only', ['React'], -1, { more: true }),
    row('script', 'best', ['JavaScript', 'Script tag', 'Type script'], 1),
    row('tag', 'best', ['Stage', 'Html tag'], 1),
    row('re', 'best', ['React', 'Redux'], 0),
    row('re', 'best', ['Core', 'React'], 0, { ranked: true }),
    row('rea', 'none', ['React'], -1),
  ], r => `${r.mode}: "${r.query}" in ${r.items.map(o => o.label + (o.disabled ? ' (off)' : '')).join(', ')} → ${r.want}`, async ({ expect }, { query, mode, items, want, ranked, more }) => {
    await expect(enterPick(items, { query, mode, ranked, more })).toBe(want);
  });

  test('canAdd: only text no option already says', async ({ expect }) => {
    await expect([canAdd(opts('React'), 'rea'), canAdd(opts('React'), 'REACT '), canAdd(opts('React'), ' ')]).toEqual([true, false, false]);
  });

  test('select: the last match is marked, Enter picks it and closes; several left, Enter does nothing', async ({ mount, user, expect }) => {
    const h = await mount(make('forgo-select'));
    h.focus();
    await user.type('re');                                   // on the closed trigger: opens, and lands in the search
    await expect(() => [h.open, field(h).value, texts(h), marked(h)]).toEqual([true, 're', ['React', 'Redux'], null]);
    await user.press('Enter');
    await expect(() => [h.open, h.value]).toEqual([true, '']);
    await user.type('a');
    await expect(() => marked(h)).toBe('React pick');
    await expect(() => rows(h)[0].getAttribute('aria-description')).toBe('Press Enter to select and close');
    await expect(rows(h)[0]).toHaveAccessibleName('React');
    await user.press('Enter');
    await expect(() => [h.open, h.value]).toEqual([false, 'react']);
  });

  test('select: opens at the current choice; Escape clears the search, then closes; the same choice is no change', async ({ mount, user, expect }) => {
    const h = await mount(make('forgo-select', 'value="java"'));
    let changes = 0;
    h.addEventListener('change', () => changes++);
    await user.click(h);
    await expect(() => [marked(h), h.shadowRoot.querySelector('[aria-current]').textContent]).toEqual(['Java pick', 'Java']);
    await user.press('ArrowDown');
    await expect(() => marked(h)).toBe('JavaScript pick');
    await user.type('zz');
    await user.press('Escape');
    await expect(() => [h.open, field(h).value, marked(h)]).toEqual([true, '', 'Java pick']);
    await user.press('Enter');
    await expect(() => [h.open, h.value, changes]).toEqual([false, 'java', 0]);
  });

  test('select close-on="never": stays open, on the new choice', async ({ mount, user, expect }) => {
    const h = await mount(make('forgo-select', 'close-on="never"'));
    await user.click(h);
    await user.type('redux');
    await expect(() => marked(h)).toBe('Redux keep');
    await user.press('Enter');
    await expect(() => [h.open, h.value, field(h).value, marked(h)]).toEqual([true, 'redux', '', 'Redux keep']);
  });

  test('enter-picks="best": the strongest match, with several left; "none": arrows only', async ({ mount, user, expect }) => {
    const h = await mount(make('forgo-select', 'enter-picks="best"'));
    await user.click(h);
    await user.type('re');
    await expect(() => marked(h)).toBe('React pick');
    await user.press('ArrowDown');
    await expect(() => marked(h)).toBe('Redux pick');
    await user.press('Enter');
    await expect(() => h.value).toBe('redux');
    h.setAttribute('enter-picks', 'none');
    await user.click(h);
    await user.type('rea');
    await expect(() => marked(h)).toBe(null);
  });

  test('multiselect: a pick clears the search and stays open; the last one closes; Backspace takes one back', async ({ mount, user, expect }) => {
    const h = await mount(make('forgo-multiselect'));
    h.focus();
    await user.type('rea');
    await expect(() => marked(h)).toBe('React keep');
    await user.press('Enter');
    await expect(() => [h.open, h.value, field(h).value, texts(h)]).toEqual([true, 'react', '', ['Redux', 'Java', 'JavaScript']]);
    await user.press('Enter');                                // nothing typed: nothing picked
    await expect(() => h.value).toBe('react');
    await user.press('Backspace');
    await expect(() => [h.open, h.value]).toEqual([true, '']);
    h.value = 'react,redux,java';
    await user.press('Escape');
    await user.click(h.shadowRoot.querySelector('.forgo-combo-trigger > :last-child'));
    await user.type('java');
    await expect(() => marked(h)).toBe('JavaScript pick');    // the last: this closes
    await user.press('Enter');
    await expect(() => [h.open, h.value]).toEqual([false, 'react,redux,java,js']);
    await expect(h.shadowRoot.querySelector('.forgo-combo-trigger')).toBeFocused();
  });

  test('multiselect close-on: "pick" closes each time; "never" says everything is selected', async ({ mount, user, expect }) => {
    const h = await mount(make('forgo-multiselect', 'close-on="pick"'));
    h.focus();
    await user.type('rea');
    await user.press('Enter');
    await expect(() => [h.open, h.value]).toEqual([false, 'react']);
    h.setAttribute('close-on', 'never');
    h.value = 'react,redux,java';
    h.focus();
    await user.type('j');
    await user.press('Enter');
    await expect(() => [h.open, h.shadowRoot.querySelector('.forgo-combo-empty')?.textContent]).toEqual([true, 'Everything is selected']);
  });

  test('tags: off by default; opted in, Enter takes the match and Backspace gives back what was typed', async ({ mount, user, expect }) => {
    const h = await mount(make('forgo-tags'));
    await user.click(field(h));
    await user.type('rea');
    await expect(() => [marked(h), texts(h)]).toEqual([null, ['React']]);
    await user.press('Enter');
    await expect(() => h.value).toBe('rea');
    h.value = '';
    h.setAttribute('enter-picks', 'only');
    await user.type('rea');
    await expect(() => [marked(h), texts(h)]).toEqual(['React keep', ['React', 'Add “rea”']]);
    await user.press('Enter');
    await expect(() => [h.value, field(h).value, h.open]).toEqual(['react', '', true]);
    await user.press('Backspace');
    await expect(() => [h.value, field(h).value, marked(h)]).toEqual(['', 'rea', 'Add “rea” keep']);
    await user.press('Enter');
    await expect(() => h.value).toBe('rea');
    await user.press('Backspace');                            // only right after a match was taken
    await expect(() => [h.value, field(h).value]).toEqual(['', '']);
  });

  test('combobox: strict takes the last match; free text opts in, with the same way back', async ({ mount, user, expect }) => {
    const h = await mount(make('forgo-combobox', 'strict'));
    await user.click(h);
    await user.type('redu');
    await expect(() => marked(h)).toBe('Redux pick');
    await user.press('Enter');
    await expect(() => [h.value, h.text, h.open]).toEqual(['redux', 'Redux', false]);
    const f = await mount(make('forgo-combobox', 'enter-picks="only"'));
    const log = [];
    f.addEventListener('change', () => log.push(f.value));
    await user.click(f);
    await user.type('rea');
    await expect(() => [marked(f), texts(f)]).toEqual(['React pick', ['React', 'Use “rea”']]);
    await user.press('Enter');
    await expect(() => [f.value, f.open]).toEqual(['react', false]);
    await user.press('Backspace');
    await expect(() => [f.text, f.open, marked(f)]).toEqual(['rea', true, 'Use “rea” pick']);
    await user.press('Enter');
    await expect(() => [f.value, f.open, log]).toEqual(['rea', false, ['react', 'rea']]);
  });

  test('combobox, async source: Enter never takes a stale match', async ({ mount, user, expect }) => {
    const h = await mount('<forgo-combobox aria-label="X" strict debounce="0"></forgo-combobox>');
    let answer;
    h.source = q => new Promise(r => { answer = () => r(q ? [q + '-1'] : ['old']); });
    await user.click(h);
    answer();
    await expect(() => texts(h)).toEqual(['old']);
    await user.type('n');
    await user.press('Enter');
    await expect(() => [h.text, h.open]).toEqual(['n', true]);
    await new Promise(r => setTimeout(r, 30));
    answer();
    await expect(() => marked(h)).toBe('n-1 pick');
    await user.press('Enter');
    await expect(() => h.value).toBe('n-1');
  });

  test('select, async event: setOptions answers a search once, without asking again', async ({ mount, user, expect }) => {
    const h = await mount(make('forgo-select'));
    const asked = [];
    h.enableAsync(1);
    h.addEventListener('search', e => { asked.push(e.detail.query); h.setOptions([{ value: 'x', label: 'Xylo' }]); });
    await user.click(h);
    await new Promise(r => setTimeout(r, 60));
    await expect(asked).toEqual(['']);
    await user.type('x');
    await expect(() => marked(h)).toBe('Xylo pick');
  });
});
