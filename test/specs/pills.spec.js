import '../../src/index.js';
import { suite } from '../harness/core.js';

/* What's chosen in a field, the same in the three that show it (select/pills.js). */
const FIELDS = {
  multiselect: (attrs = '', value = 'a,b,c') => `<forgo-multiselect aria-label="F" value="${value}" ${attrs}><option value="a">Rye</option><option value="b" intent="danger">Spelt</option><option value="c" color="rebeccapurple">Oat</option><option value="d">Corn</option></forgo-multiselect>`,
  tags: (attrs = '', value = 'a,b,c') => `<forgo-tags aria-label="F" value="${value}" ${attrs}><option intent="danger">b</option><option color="rebeccapurple">c</option></forgo-tags>`,
  creatable: (attrs = '', value = 'a,b,c') => `<forgo-creatable aria-label="F" value="${value}" ${attrs}></forgo-creatable>`,
};
const all = h => [...h.shadowRoot.querySelectorAll('.forgo-combo-pill:not(.forgo-creatable-ghost)')];
const more = h => h.shadowRoot.querySelector('.forgo-combo-more');
const at = h => { const a = h.shadowRoot.activeElement; return a?.closest('.forgo-combo-pill')?.dataset.value ?? (a === more(h) ? 'more' : a ? 'field' : null); };
const css = (el, name) => getComputedStyle(el).getPropertyValue(name);

suite('pills', ({ test, each }) => {
  const rows = Object.keys(FIELDS).map(tag => ({ tag }));

  each(rows, r => `forgo-${r.tag}: the arrow goes in, arrows, Home and End move, past the end is the field again`, async ({ mount, user, expect }, { tag }) => {
    const h = await mount(FIELDS[tag]());
    h.focus();
    const seen = [];
    for (const key of ['ArrowLeft', 'ArrowLeft', 'ArrowLeft', 'ArrowLeft', 'End', 'Home', 'ArrowRight', 'End', 'ArrowRight']) { await user.press(key); seen.push(at(h)); }
    await expect(seen).toEqual(['c', 'b', 'a', 'a', 'c', 'a', 'b', 'c', 'field']);
    await expect(() => h.open).toBe(false);
  });

  each(rows, r => `forgo-${r.tag}: right to left, the other arrow`, async ({ mount, user, expect }, { tag }) => {
    const h = (await mount(`<div dir="rtl">${FIELDS[tag]()}</div>`)).firstElementChild;
    h.focus();
    await user.press('ArrowRight');
    await user.press('ArrowRight');
    await expect(() => at(h)).toBe('b');
    await user.press('ArrowLeft');
    await user.press('ArrowLeft');
    await expect(() => at(h)).toBe('field');
  });

  each(rows, r => `forgo-${r.tag}: Delete goes on to the next, Backspace to the one before, Enter presses the ×, and each is a change`, async ({ mount, user, expect }, { tag }) => {
    const h = await mount(FIELDS[tag]('', tag === 'multiselect' ? 'a,b,c,d' : 'a,b,c,d'));
    let changes = 0;
    h.addEventListener('change', () => changes++);
    h.focus();
    for (const key of ['ArrowLeft', 'ArrowLeft', 'ArrowLeft', 'Delete']) await user.press(key);
    await expect(() => [h.value, at(h), changes]).toEqual(['a,c,d', 'c', 1]);
    await user.press('Backspace');
    await expect(() => [h.value, at(h), changes]).toEqual(['a,d', 'a', 2]);
    await user.press('Enter');
    await expect(() => [h.value, at(h), changes, h.open]).toEqual(['d', 'field', 3, false]);
    await user.press('ArrowLeft');
    await user.press('Delete');
    await expect(() => [h.value, at(h), changes]).toEqual(['', 'field', 4]);
    await user.press('ArrowLeft');
    await expect(() => at(h)).toBe('field');
  });

  each(rows, r => `forgo-${r.tag}: one Tab stop; Tab and Escape leave the pills`, async ({ mount, user, expect }, { tag }) => {
    const box = await mount(`<div><button id="b1">a</button>${FIELDS[tag]()}<button id="b2">b</button></div>`), h = box.children[1];
    box.firstElementChild.focus();
    await user.press('Tab');
    await expect(() => at(h)).toBe('field');
    await user.press('ArrowLeft');
    await user.press('Escape');
    await expect(() => at(h)).toBe('field');
    await user.press('ArrowLeft');
    await user.press('Tab');
    await expect(() => document.activeElement.id).toBe('b2');
    h.focus();
    await user.press('ArrowLeft');
    await user.press('Shift+Tab');
    await expect(() => document.activeElement.id).toBe('b1');
  });

  test('typing on a pill types in the field', async ({ mount, user, expect }) => {
    const h = await mount(FIELDS.tags());
    h.focus();
    await user.press('ArrowLeft');
    await user.press('x');
    await expect(() => [at(h), h.shadowRoot.querySelector('input').value, h.value]).toEqual(['field', 'x', 'a,b,c']);
    /* and within what's typed the arrow is the text's */
    await user.press('ArrowLeft');
    await expect(() => at(h)).toBe('field');
    await user.press('ArrowLeft');
    await expect(() => at(h)).toBe('c');
  });

  each(rows.slice(0, 2), r => `forgo-${r.tag}: says what went`, async ({ mount, user, expect }, { tag }) => {
    const h = await mount(FIELDS[tag]());
    h.focus();
    await user.press('ArrowLeft');
    await user.press('Delete');
    await expect(() => h.shadowRoot.querySelector('.forgo-combo [aria-live]').textContent).toBe(`${tag === 'tags' ? 'c' : 'Oat'} removed. 2 left.`);
  });

  each(rows, r => `forgo-${r.tag}: disabled, nothing in it takes the focus or goes`, async ({ mount, expect }, { tag }) => {
    const h = await mount(FIELDS[tag]('disabled'));
    all(h)[0].querySelector('button').click();
    await expect(() => h.value).toBe('a,b,c');
  });

  each(rows.slice(0, 2), r => `forgo-${r.tag}: an option's intent and color are its pill's, before the field's own`, async ({ mount, expect }, { tag }) => {
    const h = await mount(FIELDS[tag](`style="--forgo-${tag}-pill-bg: rgb(1, 2, 3)"`));
    const bg = () => all(h).map(p => css(p, 'background-color'));
    await expect(() => bg()[0]).toBe('rgb(1, 2, 3)');
    await expect(() => new Set(bg()).size).toBe(3);
    h.querySelector('[intent]').removeAttribute('intent');
    await expect(() => bg()[1]).toBe('rgb(1, 2, 3)');
  });

  each(rows, r => `forgo-${r.tag}: renderPill draws what's in one; markup stays text, null is the label; the × stays`, async ({ mount, user, expect }, { tag }) => {
    const h = await mount(FIELDS[tag]());
    h.renderPill = o => (o.value === 'a' ? Object.assign(document.createElement('b'), { textContent: 'A!' }) : o.value === 'b' ? '<i>x</i>' : null);
    const words = () => all(h).map(p => p.firstElementChild.textContent);
    await expect(words).toEqual(['A!', '<i>x</i>', tag === 'multiselect' ? 'Oat' : 'c']);
    await expect(() => all(h).every(p => p.querySelector('button').getAttribute('aria-label').startsWith('Remove '))).toBe(true);
    h.focus();
    await user.press('ArrowLeft');
    await user.press('Home');
    await user.press('Delete');
    await expect(() => h.value).toBe('b,c');
    h.renderPill = null;
    await expect(words).toEqual(tag === 'multiselect' ? ['Spelt', 'Oat'] : ['b', 'c']);
  });

  const MANY = 'first,second,third,fourth,fifth,sixth';
  const many = (tag, attrs) => (tag === 'multiselect' ? `<forgo-multiselect aria-label="F" value="${MANY}" ${attrs}>${MANY.split(',').map(v => `<option>${v}</option>`).join('')}</forgo-multiselect>` : FIELDS[tag](attrs, MANY));
  each(rows, r => `forgo-${r.tag}: one-line keeps one line, counts the rest, and shows them until focus leaves`, async ({ mount, user, expect }, { tag }) => {
    const box = await mount(`<div style="width: 240px">${many(tag, 'one-line')}<button>x</button></div>`), h = box.firstElementChild;
    const shown = () => all(h).filter(p => !p.hidden).length, high = () => Math.round(h.getBoundingClientRect().height);
    await expect(high).toBe(32);
    await expect(() => shown() > 0 && more(h).textContent === `+${6 - shown()}`).toBe(true);
    await expect(() => { const a = h.getBoundingClientRect(), m = more(h).getBoundingClientRect(); return m.right <= a.right; }).toBe(true);
    const few = shown();
    h.focus();
    await user.press('ArrowLeft');
    await expect(() => at(h)).toBe('more');
    await user.press('Enter');
    await expect(() => [shown(), more(h).hidden, at(h), h.open]).toEqual([6, true, MANY.split(',')[few], false]);
    await expect(() => high() > 32).toBe(true);
    box.lastElementChild.focus();
    await expect(() => [shown(), high()]).toEqual([few, 32]);
    /* room enough: no count */
    box.style.width = '700px';
    await expect(() => [shown(), more(h).hidden]).toEqual([6, true]);
    h.removeAttribute('one-line');
    box.style.width = '240px';
    await expect(() => shown() === 6 && high() > 32).toBe(true);
  });

  test('a press on +3 shows the rest and doesn\'t open the list', async ({ mount, user, expect }) => {
    const h = (await mount(`<div style="width: 240px">${many('multiselect', 'one-line')}</div>`)).firstElementChild;
    await user.click(() => more(h));
    await expect(() => [all(h).some(p => p.hidden), h.open]).toEqual([false, false]);
  });

  each(rows, r => `forgo-${r.tag}: accessible, with a pill in focus and one line`, async ({ mount, user, expect }, { tag }) => {
    const h = (await mount(`<div style="width: 240px">${many(tag, 'one-line')}</div>`)).firstElementChild;
    h.focus();
    await user.press('ArrowLeft');
    await user.press('ArrowLeft');
    await expect(() => css(h.shadowRoot.activeElement.closest('.forgo-combo-pill'), 'outline-style')).toBe('solid');
    await expect(h).toHaveNoA11yViolations();
  });

  test('what is typed stands twice as far from the last pill as pills do from each other; with none, at the start', async ({ mount, expect }) => {
    const box = await mount(`<div>${['ltr', 'rtl'].map(dir => `<div dir="${dir}">${FIELDS.tags()}</div>`).join('')}${FIELDS.tags('', '')}</div>`);
    const gap = (a, b) => Math.round(Math.max(b.left - a.right, a.left - b.right)), r = n => n.getBoundingClientRect(), input = h => h.shadowRoot.querySelector('input');
    await expect(() => [...box.children].slice(0, 2).map(d => { const h = d.firstElementChild, p = all(h); return [gap(r(p[0]), r(p[1])), gap(r(p.at(-1)), r(input(h)))]; })).toEqual([[3, 6], [3, 6]]);
    await expect(() => css(input(box.lastElementChild), 'margin-left')).toBe('0px');
  });

  test('a theme draws all of them at once: --forgo-pill-*', async ({ mount, expect }) => {
    const box = await mount(`<div style="--forgo-pill-bg: rgb(4, 5, 6); --forgo-pill-radius: 7px">${Object.values(FIELDS).map(f => f('', 'a')).join('')}</div>`);
    await expect(() => [...box.children].map(h => `${css(all(h)[0], 'background-color')} ${css(all(h)[0], 'border-top-left-radius')}`)).toEqual(Array(3).fill('rgb(4, 5, 6) 7px'));
  });
});
