import '../../src/index.js';
import { suite } from '../harness/core.js';
import { a11yContract, lifecycleContract } from '../harness/conformance.js';

const ROWS = [['1042', 'Ada', '€21.00'], ['1043', 'Grace', '€1,204.50'], ['999', 'Alan', '€3']];
const T = (a = '', { rows = ROWS, head = ['Order', 'Customer', 'Total'], foot = '', caption = '<caption>Orders</caption>' } = {}) =>
  `<forgo-table ${a}><table>${caption}<thead><tr>${head.map(h => `<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody>${foot}</table></forgo-table>`;
const col = (h, i) => [...h.table.tBodies[0].rows].map(r => r.cells[i].textContent);
const css = (el, p) => getComputedStyle(el).getPropertyValue(p);
const th = (h, i) => h.table.tHead.rows[0].cells[i], button = (h, i) => th(h, i).querySelector('.forgo-sort');
const note = h => h.shadowRoot.querySelector('.note'), scroller = h => h.shadowRoot.querySelector('.scroller');
const settle = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));

suite('forgo-table', api => {
  const { test, each } = api;
  a11yContract(api, { variants: { sortable: T('sortable'), plain: T(), waiting: T('loading', { rows: [] }), none: T('', { rows: [] }), cards: `<div style="width:160px">${T('narrow="cards"')}</div>` } });
  lifecycleContract(api, { markup: T('sortable'), works: async ({ user, expect }, h) => { await user.click(button(h, 1)); await expect(() => col(h, 1)).toEqual(['Ada', 'Alan', 'Grace']); } });

  test('your own table, dressed; nothing outside it, nor inside its cells', async ({ mount, expect }) => {
    const box = await mount(`<div><table id="other"><tr><td>x</td></tr></table>${T('', { rows: [['<table id="inner"><tr><td>in</td></tr></table>', 'b', 'c']] })}</div>`);
    const h = box.querySelector('forgo-table'), pad = el => css(el, 'padding-top');
    await expect(() => pad(h.table.tBodies[0].rows[0].cells[1]) !== pad(box.querySelector('#other td'))).toBe(true);
    await expect(pad(box.querySelector('#inner td'))).toBe(pad(box.querySelector('#other td')));
  });

  test('a reset loses, a class of yours wins', async ({ mount, expect }) => {
    const style = document.head.appendChild(Object.assign(document.createElement('style'), { textContent: 'td { padding: 0; text-align: center } .mine { padding: 33px; text-align: center }' }));
    try {
      const h = await mount(T()), [a, b] = h.table.tBodies[0].rows[0].cells;
      b.className = 'mine';
      await expect(() => [css(a, 'padding-top') !== '0px', css(a, 'text-align') !== 'center', css(b, 'padding-top'), css(b, 'text-align')]).toEqual([true, true, '33px', 'center']);
    } finally { style.remove(); }
  });

  test('sorts by what cells mean: up, down, as they came; only the sorted heading says so', async ({ mount, user, expect }) => {
    const h = await mount(T('sortable')), said = () => [0, 1, 2].map(i => th(h, i).getAttribute('aria-sort'));
    await user.click(button(h, 2));
    await expect(() => [col(h, 2), said()]).toEqual([['€3', '€21.00', '€1,204.50'], [null, null, 'ascending']]);
    await user.click(button(h, 2));
    await expect(() => [col(h, 2), said()]).toEqual([['€1,204.50', '€21.00', '€3'], [null, null, 'descending']]);
    await user.click(button(h, 2));
    await expect(() => [col(h, 0), said(), h.sort]).toEqual([['1042', '1043', '999'], [null, null, null], null]);
    button(h, 0).focus();
    await user.press('Enter');
    await expect(() => [col(h, 0), document.activeElement === button(h, 0)]).toEqual([['999', '1042', '1043'], true]);
    await expect(() => h.shadowRoot.querySelector('[aria-live]').textContent).toBe('Sorted by Order, ascending');
    await expect(() => h.table.tHead.textContent.replace(/\s+/g, ' ').trim()).toBe('OrderCustomerTotal');
  });

  test('values of HTML\'s own: <data> and <time>; rows added later find their place', async ({ mount, expect }) => {
    const h = await mount(T('sortable', { head: ['How many', 'When'], rows: [['<data value="3">three</data>', '<time datetime="2026-03-10">Tuesday</time>'], ['<data value="1">one</data>', '<time datetime="2026-01-01">New Year</time>']] }));
    h.sort = { column: 0, direction: 'ascending' };
    await expect(() => col(h, 0)).toEqual(['one', 'three']);
    h.sort = { column: 1, direction: 'descending' };
    await expect(() => col(h, 1)).toEqual(['Tuesday', 'New Year']);
    h.table.tBodies[0].insertAdjacentHTML('beforeend', '<tr><td><data value="2">two</data></td><td><time datetime="2026-02-01">February</time></td></tr>');
    await expect(() => col(h, 1)).toEqual(['Tuesday', 'February', 'New Year']);
  });

  test('sorting elsewhere: prevented, the rows stay and the heading shows it', async ({ mount, user, expect }) => {
    const h = await mount(T('sortable'));
    let asked;
    h.addEventListener('sort', e => { e.preventDefault(); asked = e.detail; });
    await user.click(button(h, 1));
    await expect(() => [asked, col(h, 1), th(h, 1).getAttribute('aria-sort')]).toEqual([{ column: 1, key: null, label: 'Customer', direction: 'ascending' }, ['Ada', 'Grace', 'Alan'], 'ascending']);
  });

  test('which headings sort: not "none", not empty, not one with a control in it; aria-sort starts it', async ({ mount, expect }) => {
    const h = await mount('<forgo-table sortable column-types="auto none"><table><thead><tr><th aria-sort="descending">A</th><th>B</th><th></th><th><input type="checkbox" aria-label="All"></th></tr></thead><tbody><tr><td>1<td>b<td>c<td>d<tr><td>2<td>b<td>c<td>d</tbody></table></forgo-table>');
    await expect(() => [0, 1, 2, 3].map(i => !!button(h, i))).toEqual([true, false, false, false]);
    await expect(() => col(h, 0)).toEqual(['2', '1']);
    h.removeAttribute('sortable');
    await expect(() => [!!button(h, 0), th(h, 0).textContent]).toEqual([false, 'A']);
  });

  test('numbers at the end, digits as wide as each other, decimals under decimals', async ({ mount, expect }) => {
    const h = await mount(`<div style="width:600px">${T('sortable', { rows: [['1', 'a', '1.5'], ['2', 'b', '20'], ['3', 'c', '3.25']], foot: '<tfoot><tr><th colspan="2">Total</th><td>24.75</td></tr></tfoot>' })}</div>`).then(w => w.firstElementChild);
    const cells = () => [...h.table.tBodies[0].rows].map(r => r.cells[2]);
    const ones = () => { const at = cells().map(c => { const r = document.createRange(), t = c.firstChild, dot = t.data.indexOf('.'), n = dot < 0 ? t.length : dot; r.setStart(t, 0); r.setEnd(t, n); return r.getBoundingClientRect().right; }); return Math.max(...at) - Math.min(...at) < 1; };
    await expect(() => [css(cells()[0], 'text-align'), css(cells()[0], 'font-variant-numeric'), ones()]).toEqual(['end', 'tabular-nums', true]);
    const foot = h.table.tFoot.rows[0].cells[1], right = el => { const r = document.createRange(); r.selectNodeContents(el); return r.getBoundingClientRect().right; };
    await expect(() => Math.abs(right(foot) - right(cells()[2])) < 1).toBe(true);
    await expect(() => css(button(h, 2), 'flex-direction')).toBe('row-reverse');
    const label = document.createRange();
    label.selectNodeContents(button(h, 2).firstChild);
    await expect(Math.abs(label.getBoundingClientRect().right - right(cells()[2])) < 1.5).toBe(true);
  });

  each(['ltr', 'rtl'].map(dir => ({ dir })), r => `narrow: it scrolls, and can be reached and named; the first column stays (${r.dir})`, async ({ mount, user, expect }, { dir }) => {
    const wrap = await mount(`<div dir="${dir}" style="width:240px"><button>before</button>${T('sticky="both"', { head: ['Order', 'Customer', 'Address', 'Total'], rows: [['1042', 'Ada', 'Wonderland&nbsp;Street&nbsp;12,&nbsp;London', '1']] })}</div>`), h = wrap.lastElementChild, box = scroller(h);
    await expect(() => [h.matches(':state(scrolls)'), h.matches(':state(more)'), box.getAttribute('role'), box.getAttribute('aria-label')]).toEqual([true, true, 'region', 'Orders']);
    await expect(h).toHaveNoA11yViolations();
    await user.click(wrap.firstElementChild);
    await user.press('Tab');
    await expect(() => h.shadowRoot.activeElement === box).toBe(true);
    const first = h.table.tBodies[0].rows[0].cells[0], left = () => Math.round(first.getBoundingClientRect().left - h.getBoundingClientRect().left), was = left();
    box.scrollLeft = dir === 'rtl' ? -80 : 80;
    await expect(() => [h.matches(':state(scrolled)'), Math.abs(left() - was) <= 1]).toEqual([true, true]);
    wrap.style.width = '900px';
    await expect(() => [h.matches(':state(scrolls)'), box.hasAttribute('tabindex'), box.hasAttribute('role')]).toEqual([false, false, false]);
  });

  test('sticky: with a height of its own, in it; without, at the top of the page', async ({ mount, expect }) => {
    const many = Array.from({ length: 60 }, (_, i) => [String(i), 'x', '1']);
    const h = await mount(T('sticky style="height:200px"', { rows: many })), top = el => Math.round(el.getBoundingClientRect().top);
    await expect(() => [Math.round(h.getBoundingClientRect().height), scroller(h).scrollHeight > 300]).toEqual([200, true]);
    scroller(h).scrollTop = 400;
    await expect(() => Math.abs(top(th(h, 0)) - top(scroller(h))) <= 1).toBe(true);
    const page = await mount(`<div id="page" style="height:200px;overflow:auto">${T('sticky', { rows: many })}</div>`), k = page.firstElementChild;
    await settle();
    page.scrollTop = 400;
    await expect(() => Math.abs(top(th(k, 0)) - top(page)) <= 1).toBe(true);
  });

  test('narrow=hide: the last goes first, or the ones you say; it says so and can show them', async ({ mount, user, expect }) => {
    const wide = { head: ['Order', 'Customer', 'Address', 'Total'], rows: [['1042', 'Ada', 'Wonderland&nbsp;Street&nbsp;12', '21']], foot: '<tfoot><tr><th colspan="3">Total</th><td>21</td></tr></tfoot>' };
    const wrap = await mount(`<div style="width:900px">${T('narrow="hide" hide-first="3"', wide)}</div>`), h = wrap.firstElementChild, seen = () => [0, 1, 2, 3].map(i => th(h, i).checkVisibility());
    await expect(() => [seen(), note(h).hidden]).toEqual([[true, true, true, true], true]);
    wrap.style.width = '260px';
    await expect(() => [seen(), note(h).textContent.trim(), h.table.tFoot.rows[0].cells[0].colSpan]).toEqual([[true, true, false, true], '1 column hiddenShow all', 2]);
    await expect(() => scroller(h).scrollWidth <= scroller(h).clientWidth + 1).toBe(true);
    wrap.style.width = '120px';
    await expect(() => seen().filter(Boolean).length < 3).toBe(true);
    await user.click(note(h).lastElementChild);
    await expect(() => [seen(), h.matches(':state(scrolls)')]).toEqual([[true, true, true, true], true]);
    wrap.style.width = '900px';
    await expect(() => [seen(), note(h).hidden, h.table.tFoot.rows[0].cells[0].colSpan]).toEqual([[true, true, true, true], true, 3]);
  });

  test('narrow=cards: a row is a card, each cell with its heading, and still a table to a screen reader', async ({ mount, expect }) => {
    const wrap = await mount(`<div style="width:170px">${T('narrow="cards" sortable', { rows: [['1042', 'Ada Lovelace', '€21.00']] })}</div>`), h = wrap.firstElementChild, cells = [...h.table.tBodies[0].rows[0].cells];
    await expect(() => [h.matches(':state(cards)'), getComputedStyle(cells[1], '::before').content, getComputedStyle(cells[2], '::before').content]).toEqual([true, '"Customer"', '"Total"']);
    await expect(() => [cells[1].getBoundingClientRect().top >= cells[0].getBoundingClientRect().bottom - 1, h.table.getAttribute('role'), cells[1].getAttribute('role'), th(h, 1).getAttribute('role')]).toEqual([true, 'table', 'cell', 'columnheader']);
    wrap.style.width = '900px';
    await expect(() => [h.matches(':state(cards)'), h.table.hasAttribute('role'), css(cells[1], 'display')]).toEqual([false, false, 'table-cell']);
  });

  test('nothing in it, and waiting for it', async ({ mount, expect }) => {
    const h = await mount(T('empty-text="No orders"', { rows: [] })), none = () => h.shadowRoot.querySelector('.empty').checkVisibility();
    await expect(() => [none(), h.matches(':state(empty)'), h.shadowRoot.querySelector('.empty').textContent]).toEqual([true, true, 'No orders']);
    h.loading = true;
    await expect(() => [none(), h.table.getAttribute('aria-busy'), h.table.querySelectorAll('.forgo-wait td').length]).toEqual([false, 'true', 15]);
    h.table.tBodies[0].insertAdjacentHTML('beforeend', '<tr><td>1</td><td>2</td><td>3</td></tr>');
    h.loading = false;
    await expect(() => [none(), h.table.querySelector('.forgo-wait'), h.table.hasAttribute('aria-busy')]).toEqual([false, null, false]);
  });

  test('from code: the same table; formats, totals, nodes; text is never markup', async ({ mount, expect }) => {
    const h = await mount('<div lang="en-US"><forgo-table sortable></forgo-table></div>').then(w => w.firstElementChild);
    h.columns = [{ key: 'id', label: 'Order' }, { key: 'who', label: 'Customer', cell: r => Object.assign(document.createElement('b'), { textContent: r.who }) }, { key: 'due', label: 'Due' }, { key: 'total', label: 'Total', format: { style: 'currency', currency: 'EUR' }, total: 'sum' }];
    h.rows = [{ id: 1042, who: '<i>Ada</i>', due: new Date(2026, 2, 10), total: 21 }, { id: 9, who: 'Grace', due: new Date(2026, 0, 1), total: 1204.5 }];
    await settle();
    await expect(() => [col(h, 1), col(h, 2), col(h, 3), h.table.tFoot.textContent]).toEqual([['<i>Ada</i>', 'Grace'], ['Mar 10, 2026', 'Jan 1, 2026'], ['€21.00', '€1,204.50'], 'Total€1,225.50']);
    await expect(() => [h.querySelectorAll('td > b').length, h.querySelector('i')]).toEqual([2, null]);
    await expect(h).toHaveNoA11yViolations();
    h.sort = { key: 'due', direction: 'ascending' };
    await expect(() => [col(h, 1), h.sort]).toEqual([['Grace', '<i>Ada</i>'], { column: 2, direction: 'ascending', key: 'due' }]);
    const kept = h.table.tBodies[0].rows[1];
    h.rows = [{ id: 1042, who: 'Ada', due: new Date(2026, 2, 10), total: 22 }, { id: 7, who: 'Alan', due: new Date(2025, 0, 1), total: 1 }];
    await expect(() => [col(h, 1), h.table.tBodies[0].rows[1] === kept, h.table.tFoot.rows[0].cells[3].textContent]).toEqual([['Alan', 'Ada'], true, '€23.00']);
  });

  test('sorted, the focus stays on what had it', async ({ mount, expect }) => {
    const h = await mount(T('sortable', { rows: [['2', '<button id="b2">x</button>', '1'], ['1', '<button id="b1">x</button>', '2']] }));
    document.getElementById('b2').focus();
    h.sort = { column: 0, direction: 'ascending' };
    await expect(() => [col(h, 0), document.activeElement.id]).toEqual([['1', '2'], 'b2']);
  });
});
