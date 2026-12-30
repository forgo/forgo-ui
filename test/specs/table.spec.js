import '../../src/index.js';
import { FIELDS } from '../../src/fields.js';
import { ForgoTable } from '../../src/components/table/table.js';
import { isCut } from '../../src/shared/cut-text.js';
import { loadFields, useFields } from '../../src/shared/fields.js';
import { deepActive } from '../../src/shared/tabbables.js';
import { READY } from '../../docs/palettes.js';
import { mix, themeVars } from '../../docs/theme-make.js';
import { putOn } from '../../docs/theme-drift.js';
import { suite } from '../harness/core.js';
import { a11yContract, lifecycleContract } from '../harness/conformance.js';

const ROWS = [['1042', 'Ada', '€21.00'], ['1043', 'Grace', '€1,204.50'], ['999', 'Alan', '€3']];
const T = (a = '', { cols = '', rows = ROWS, head = ['Order', 'Customer', 'Total'], foot = '', caption = '<caption>Orders</caption>' } = {}) =>
  `<forgo-table ${a}>${cols}<table>${caption}<thead><tr>${head.map(h => `<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody>${foot}</table></forgo-table>`;
const col = (h, i) => [...h.table.tBodies[0].rows].map(r => r.cells[i].textContent);
const css = (el, p) => getComputedStyle(el).getPropertyValue(p);
const th = (h, i) => [...h.table.tHead.rows[0].cells].filter(c => !c.classList.contains('forgo-lead'))[i], button = (h, i) => th(h, i).querySelector('.forgo-sort');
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

  test('a row you put first stays first, until it is sorted; then unsorted, all are as they came', async ({ mount, expect }) => {
    const h = await mount(T('sortable'));
    h.table.tBodies[0].insertAdjacentHTML('afterbegin', '<tr><td>5</td><td>Zoe</td><td>€2</td></tr>');
    await settle();
    await expect(col(h, 1)).toEqual(['Zoe', 'Ada', 'Grace', 'Alan']);
    h.sort = { column: 1, direction: 'ascending' };
    await expect(() => col(h, 1)).toEqual(['Ada', 'Alan', 'Grace', 'Zoe']);
    h.sort = null;
    await expect(() => col(h, 1)).toEqual(['Zoe', 'Ada', 'Grace', 'Alan']);
  });

  test('sorting elsewhere: prevented, the rows stay and the heading shows it', async ({ mount, user, expect }) => {
    const h = await mount(T('sortable'));
    let asked;
    h.addEventListener('sort', e => { e.preventDefault(); asked = e.detail; });
    await user.click(button(h, 1));
    await expect(() => [asked, col(h, 1), th(h, 1).getAttribute('aria-sort')]).toEqual([{ column: 1, key: null, label: 'Customer', direction: 'ascending' }, ['Ada', 'Grace', 'Alan'], 'ascending']);
  });

  test('which headings sort: not no-sort, not empty, not one with a control in it; aria-sort starts it', async ({ mount, expect }) => {
    const h = await mount('<forgo-table sortable><forgo-column></forgo-column><forgo-column no-sort></forgo-column><table><thead><tr><th aria-sort="descending">A</th><th>B</th><th></th><th><input type="checkbox" aria-label="All"></th></tr></thead><tbody><tr><td>1<td>b<td>c<td>d<tr><td>2<td>b<td>c<td>d</tbody></table></forgo-table>');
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
    const wrap = await mount(`<div style="width:900px">${T('narrow="hide"', { ...wide, cols: '<forgo-column label="Address" hide-first></forgo-column>' })}</div>`), h = wrap.firstElementChild, seen = () => [0, 1, 2, 3].map(i => th(h, i).checkVisibility());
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
    await expect(() => [none(), h.matches(':state(empty)'), h.shadowRoot.querySelector('slot[name=empty]').textContent]).toEqual([true, true, 'No orders']);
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

  /* ── working with rows ── */
  const PEOPLE = Array.from({ length: 60 }, (_, i) => ({ id: i + 1, who: ['Ada', 'Grace', 'Alan', 'Radia'][i % 4] + ' ' + (i + 1), city: ['Oslo', 'Lima', 'Kraków'][i % 3], age: 20 + (i * 7) % 50, born: new Date(2000, 0, i + 1) }));
  const COLS = [{ key: 'who', label: 'Name' }, { key: 'city', label: 'City', filter: 'values' }, { key: 'age', label: 'Age' }, { key: 'born', label: 'Born' }];
  const code = async (mount, attrs, more = {}) => { const h = await mount(`<forgo-table ${attrs}></forgo-table>`); Object.assign(h, { columns: COLS, rows: PEOPLE, ...more }); await settle(); return h; };
  const seen = h => [...h.table.tBodies[0].rows].filter(r => !r.hidden && !r.classList.contains('forgo-detail')), names = h => seen(h).map(r => [...r.cells].find(c => !c.classList.contains('forgo-lead')).textContent);
  const $ = (h, s) => h.shadowRoot.querySelector(s), box = (h, i) => seen(h)[i].querySelector('.forgo-lead > input'), foot = h => $(h, '.count').textContent;
  const inner = () => { let a = document.activeElement; while (a?.shadowRoot?.activeElement) a = a.shadowRoot.activeElement; return a; };

  lifecycleContract(api, { markup: T('sortable filterable resizable selectable'), open: async ({ user }, h) => user.click(th(h, 2).querySelector('.forgo-filter')), isOpen: h => $(h, '.panel').classList.contains('open') });

  test('search: words in any order, whatever the accents; it says how many; nothing found offers a way back', async ({ mount, user, expect }) => {
    const h = await code(mount, 'searchable');
    await user.click($(h, '[part=search]').firstElementChild);
    await user.type('krakow ada');
    await expect(() => [names(h), foot(h)]).toEqual([['Ada 9', 'Ada 21', 'Ada 33', 'Ada 45', 'Ada 57'], '5 rows (60 in all)']);
    await user.type('zz');
    await expect(() => [names(h).length, $(h, '.nothing p').textContent, h.matches(':state(empty)')]).toEqual([0, 'Nothing found.', true]);
    await user.click($(h, '.nothing button'));
    await expect(() => [names(h).length, h.query, $(h, '[part=search]').contains(h.shadowRoot.activeElement)]).toEqual([60, '', true]);
    const own = await mount(T('searchable query="gra"'));
    await expect(() => names(own)).toEqual(['1043']);
    own.query = '';
    await expect(() => names(own)).toEqual(['1042', '1043', '999']);
  });

  each(['', 'variant="outline"', 'striped', 'selectable'].flatMap(a => ['ltr', 'rtl'].map(dir => ({ a, dir }))), r => `with a filter or without, a heading starts where its column does (${r.a || 'plain'}, ${r.dir})`, async ({ mount, expect }, { a, dir }) => {
    const start = n => { const r = document.createRange(); r.selectNodeContents(n); const b = r.getBoundingClientRect(); return dir === 'rtl' ? b.right : b.left; };
    for (const more of ['', 'sortable', 'sortable filterable', 'filterable']) {
      const h = await mount(`<div dir="${dir}" style="width:600px">${T(`${a} ${more}`)}</div>`).then(w => w.firstElementChild), word = i => [...(th(h, i).querySelector('.forgo-name') ?? th(h, i)).childNodes].find(n => n.nodeType === 3 && n.data.trim());
      const cells = [...h.table.tBodies[0].rows[0].cells].filter(c => !c.classList.contains('forgo-lead'));
      await expect(() => [more, Math.abs(start(word(1)) - start(cells[1])) < 1]).toEqual([more, true]);
      h.columns = [{ type: 'text' }];
      await expect(() => [more, Math.abs(start(word(0)) - start(cells[0])) < 1]).toEqual([more, true]);
    }
  });

  test('what was searched for lights up, without a change to the cells', async ({ mount, expect }) => {
    if (!window.Highlight) return;
    const h = await mount(T('query="GRA"')), lit = () => [...(CSS.highlights.get('forgo-found') ?? [])].map(r => r.startContainer.data.slice(r.startOffset, r.endOffset));
    await expect(() => [lit(), td(h, 0, 1).innerHTML]).toEqual([['Gra'], 'Grace']);
    h.query = '';
    await expect(lit).toEqual([]);
    h.query = '9';
    await expect(() => lit().length > 0).toBe(true);
    h.remove();
    await expect(lit).toEqual([]);
  });

  test('a filter on a heading: values, from and to, dates; and from code', async ({ mount, user, expect }) => {
    const h = await code(mount, 'filterable sortable'), filter = i => th(h, i).querySelector('.forgo-filter'), panel = $(h, '.panel');
    await user.click(filter(1));
    await expect(() => [panel.classList.contains('open'), panel.getAttribute('aria-label'), [...panel.querySelectorAll('.choice')].map(c => c.textContent)]).toEqual([true, 'Filter City', ['Kraków20', 'Lima20', 'Oslo20']]);
    await expect(h).toHaveNoA11yViolations();
    await user.click(panel.querySelector('.choice'));
    await expect(() => [names(h).length, filter(1).getAttribute('aria-label'), h.filters]).toEqual([20, 'Filter City, on', { city: { values: ['Kraków'] } }]);
    await user.press('Escape');
    await expect(() => [panel.classList.contains('open'), inner() === filter(1), filter(1).getAttribute('aria-expanded')]).toEqual([false, true, 'false']);
    await user.click(filter(2));
    await user.type('60');
    await expect(() => seen(h).every(r => Number(r.cells[2].textContent) >= 60) && names(h).length > 0 && names(h).length < 20).toBe(true);
    h.filters = { born: { from: '2000-01-02', to: '2000-01-03' } };
    await expect(() => names(h)).toEqual(['Grace 2', 'Alan 3']);
    h.filters = null;
    h.filter = r => r.age === 20;
    await expect(() => names(h)).toEqual(PEOPLE.filter(p => p.age === 20).map(p => p.who));
  });

  test('a filter holds what the options are, not what they say: in the page, from code and for a source', async ({ mount, user, expect }) => {
    const options = [{ value: 1, label: 'Active' }, { value: 2, label: 'Disabled' }], rows = [{ id: 1, who: 'Ada', state: 1 }, { id: 2, who: 'Alan', state: 2 }];
    const h = await mount('<forgo-table filterable></forgo-table>'), panel = $(h, '.panel'), pick = async n => { await user.click(th(h, 1).querySelector('.forgo-filter')); await user.click(panel.querySelectorAll('.choice')[n]); };
    h.columns = [{ key: 'who' }, { key: 'state', type: 'choice', options }];
    h.rows = rows;
    await pick(1);
    await expect(() => [[...panel.querySelectorAll('.choice')].map(c => c.textContent), h.filters, names(h)]).toEqual([['Active1', 'Disabled1'], { state: { values: [2] } }, ['Alan']]);
    await user.press('Escape');
    h.filters = { state: { values: [1] } };
    await expect(() => names(h)).toEqual(['Ada']);
    h.filters = null;
    const asked = [];
    h.source = ({ filters }) => { asked.push(filters.state?.values ?? null); return { rows, total: 2 }; };
    await pick(1);
    await expect(() => asked.at(-1)).toEqual([2]);
  });

  test('its search and its menu of columns use the page\'s fields, too', async ({ mount, user, expect }) => {
    const h = await code(mount, 'searchable column-menu'), find = () => $(h, '[part=search]').firstElementChild;
    await expect(() => find().localName).toBe('forgo-input');
    await user.click(find());
    await user.type('grace');
    await expect(() => names(h).every(n => n.startsWith('Grace')) && h.query).toBe('grace');
    h.query = '';
    await user.click($(h, '.columns'));
    const boxes = () => [...$(h, '.panel').querySelectorAll('.choice forgo-checkbox')];
    await expect(() => boxes().length).toBe(COLS.length);
    await user.click(boxes()[1]);
    await expect(() => [boxes()[1].checked, th(h, 1) && getComputedStyle(th(h, 1)).display]).toEqual([false, 'none']);
  });

  test('one-line on a column keeps its text whole; the others give way', async ({ mount, expect }) => {
    const h = await mount('<forgo-table style="width:320px"><forgo-column key="ip" one-line></forgo-column><forgo-column key="text"></forgo-column></forgo-table>');
    h.rows = [{ id: 1, ip: '192.168.100 .200', text: 'Several words that need more than one line here' }];
    const range = c => { const r = document.createRange(); r.selectNodeContents(c); return new Set([...r.getClientRects()].map(x => Math.round(x.top))).size; };
    await expect(() => [range(td(h, 0, 0)), range(td(h, 0, 1)) > 1]).toEqual([1, true]);
  });

  each([{ type: 'number', kind: 'range' }, { type: 'date', kind: 'range' }, { type: 'text', kind: 'contains' }, { type: 'choice', kind: 'values' }], r => `a filter by keyboard: Tab goes round in it, Enter is done with it (${r.type})`, async ({ mount, user, expect }, { type }) => {
    const h = await mount('<forgo-table filterable sortable></forgo-table>'), panel = $(h, '.panel'), open = () => panel.classList.contains('open'), filter = () => th(h, 0).querySelector('.forgo-filter');
    const v = { number: [1, 2], date: ['2026-01-01', '2026-01-02'], text: ['a', 'b'], choice: ['a', 'b'] }[type];
    h.columns = [{ key: 'v', type }];
    h.rows = v.map((x, id) => ({ id, v: x }));
    h.filters = { v: type === 'text' ? { contains: 'a' } : type === 'choice' ? { values: ['a'] } : { from: v[0] } };
    await expect(() => !!filter() && filter().classList.contains('forgo-on')).toBe(true);
    await loadFields(['number', 'date', 'choice', 'boolean', 'text']);
    button(h, 0).focus();
    await user.press(type === 'number' ? 'Shift+Tab' : 'Tab');          // it stands before the words of a number's heading
    await expect(() => inner() === filter()).toBe(true);
    await user.press('Enter');
    await expect(open).toBe(true);
    const first = deepActive(), been = new Set([first]);
    for (let n = 0; n < 12; n++) { await user.press('Tab'); if (deepActive() === first) break; been.add(deepActive()); }
    await expect([open(), deepActive() === first, been.size >= (type === 'text' ? 2 : 3), [...been].some(n => n.textContent.trim() === 'Clear')]).toEqual([true, true, true, true]);
    await user.press('Shift+Tab');
    await expect(() => [open(), deepActive().textContent.trim()]).toEqual([true, 'Clear']);
    await user.press('Tab');
    await user.press('Enter');
    await expect(() => [open(), inner() === filter(), filter().getAttribute('aria-expanded'), h.filters.v != null]).toEqual([false, true, 'false', true]);
    button(h, 0).focus();
    await user.press('Alt+ArrowDown');
    await expect(open).toBe(true);
    await user.press('Escape');
    await expect(() => [open(), inner() === filter()]).toEqual([false, true]);
  });

  test('cells to move through: a heading and its filter come before them, and arrows go from button to button', async ({ mount, user, expect }) => {
    const h = await grid(mount, 'cells sortable filterable', { columns: [{ key: 'a' }, { key: 'n', type: 'number' }], rows: [{ id: 1, a: 'x', n: 1 }, { id: 2, a: 'y', n: 2 }] });
    const at = () => { const n = document.activeElement; return `${n.className.replace(/forgo-(on|at)/g, '').trim() || n.textContent} ${n.closest('th, td')?.cellIndex}`; };
    await user.click(td(h, 1, 1));
    await expect(at).toBe('2 1');
    await user.press('Shift+Tab');
    await user.press('Shift+Tab');
    await expect(() => at().startsWith('forgo-') && at().endsWith(' 1')).toBe(true);
    await user.press('Tab');
    await user.press('Tab');
    await expect(at).toBe('2 1');
    td(h, 0, 0).focus();
    await user.press('ArrowUp');
    await expect(at).toBe('forgo-sort 0');
    await user.press('ArrowRight');
    await expect(at).toBe('forgo-filter 0');
    await user.press('ArrowRight');
    await expect(at).toBe('forgo-filter 1');        // numbers: the filter stands first
    await user.press('ArrowRight');
    await expect(at).toBe('forgo-sort 1');
    await user.press('ArrowLeft');
    await user.press('ArrowLeft');
    await expect(at).toBe('forgo-filter 0');
    await user.press('ArrowDown');
    await expect(at).toBe('x 0');
    await expect(() => h.table.querySelectorAll('[tabindex="0"]').length).toBe(3);
    await expect(h).toHaveNoA11yViolations();
  });

  test('a cell scrolled into view keeps clear of the round corners', async ({ mount, user, expect }) => {
    const h = await grid(mount, 'cells variant="outline" style="height:200px;width:300px;--forgo-table-radius:18px"', { columns: ['a', 'b', 'c', 'd', 'e', 'f'].map(key => ({ key, width: '120px' })), rows: Array.from({ length: 40 }, (_, id) => ({ id, a: `long words ${id}`, b: 'long words', c: 'long words', d: 'long words', e: 'long words', f: 'long words' })) });
    td(h, 0, 0).focus();
    for (let n = 0; n < 12; n++) await user.press('ArrowDown');
    const room = () => { const c = document.activeElement.getBoundingClientRect(), f = $(h, '.frame').getBoundingClientRect(); return [f.bottom - c.bottom, c.top - f.top].map(n => n >= 15); };
    await expect(room).toEqual([true, true]);
    for (let n = 0; n < 9; n++) await user.press('ArrowUp');
    await expect(room).toEqual([true, true]);
  });


  test('pages: sorted across all of them, back to the first after a search; only the page is in the page', async ({ mount, user, expect }) => {
    const h = await code(mount, 'sortable searchable page-size="25"'), [back, at, next] = $(h, '.pages').children;
    await expect(() => [names(h).length, foot(h), at.textContent, back.getAttribute('aria-disabled')]).toEqual([25, '1–25 of 60 rows', 'Page 1 of 3', 'true']);
    let told = 0;
    h.addEventListener('page-change', e => { told = e.detail.page; });
    await user.click(next);
    await user.click(next);
    await expect(() => [names(h).length, foot(h), next.getAttribute('aria-disabled'), told, h.page]).toEqual([10, '51–60 of 60 rows', 'true', 3, 3]);
    await user.click(button(h, 2));
    await expect(() => [h.page, col(h, 2)[0], foot(h)]).toEqual([1, '20', '1–25 of 60 rows']);
    const own = await mount(T('page-size="2"'));
    await expect(() => names(own)).toEqual(['1042', '1043']);
    own.page = 2;
    await expect(() => names(own)).toEqual(['999']);
  });

  test('more as you scroll, and a button for it', async ({ mount, expect }) => {
    const h = await code(mount, 'page-size="10" paging="scroll" style="height:200px"');
    await expect(() => names(h).length >= 10 && names(h).length <= 20 && foot(h) === `${names(h).length} of 60 rows` && !$(h, '.more').hidden).toBe(true);      // one more if it was in sight while it opened
    $(h, '.more').click();
    await expect(() => names(h).length >= 20).toBe(true);
  });

  test('a source is asked for what shows; late answers are dropped; a failure can be tried again', async ({ mount, user, expect }) => {
    const asked = [];
    let fail = false;
    const source = async ({ page, pageSize, sort, query, signal }) => { asked.push([page, sort?.key ?? null, query]); await new Promise(r => setTimeout(r, query === 'a' ? 150 : 20)); if (fail) throw new Error('no'); const all = PEOPLE.filter(p => p.who.toLowerCase().includes(query)); return { rows: all.slice((page - 1) * pageSize, page * pageSize), total: all.length, signal }; };
    const h = await mount('<forgo-table sortable searchable page-size="5"></forgo-table>');
    h.columns = COLS;
    h.source = source;
    await expect(() => h.matches(':state(busy)') && h.table.querySelectorAll('.forgo-wait tr').length).toBe(5);
    await expect(() => [names(h).length, foot(h), h.matches(':state(busy)')]).toEqual([5, '1–5 of 60 rows', false]);
    await user.click($(h, '.pages').lastElementChild);
    await expect(() => names(h)[0]).toBe('Grace 6');
    await user.click(button(h, 2));
    await expect(() => asked.at(-1)).toEqual([1, 'age', '']);
    await user.click($(h, '[part=search]').firstElementChild);
    await user.type('ada');
    await expect(() => [foot(h), asked.at(-1)]).toEqual(['1–5 of 15 rows', [1, 'age', 'ada']]);
    fail = true;
    h.refresh();
    h.query = 'grace';
    await expect(() => $(h, '.nothing p').textContent).toBe('The rows didn’t arrive.');
    fail = false;
    await user.click($(h, '.nothing button'));
    await expect(() => names(h)[0]?.startsWith('Grace')).toBe(true);
  });

  test('choosing: one, a stretch with Shift, all of them; kept through sorting and pages; a bar with what to do', async ({ mount, user, expect }) => {
    const h = await code(mount, 'selectable sortable page-size="10"'), all = () => h.table.tHead.querySelector('.forgo-lead > input'), bar = $(h, '.chosen');
    h.insertAdjacentHTML('beforeend', '<button slot="selection" id="gone">Delete</button>');
    const told = [];
    h.addEventListener('selection-change', e => told.push(e.detail.selected.length));
    await expect(() => [box(h, 0).getAttribute('aria-label'), bar.hidden]).toEqual(['Choose Ada 1', true]);
    await user.click(box(h, 1));
    box(h, 4).dispatchEvent(new MouseEvent('click', { shiftKey: true, bubbles: true }));
    await expect(() => [h.selected.map(r => r.id), bar.hidden, bar.firstElementChild.textContent, all().indeterminate]).toEqual([[2, 3, 4, 5], false, '4 chosen', true]);
    await expect(h).toHaveNoA11yViolations();
    await user.click(button(h, 0));
    await expect(() => h.selected.length).toBe(4);
    await user.click(all());
    await expect(() => [h.selected.length, told.at(-1)]).toEqual([60, 60]);
    await user.click(bar.lastElementChild);
    await expect(() => [h.selected.length, bar.hidden, inner() === all()]).toEqual([0, true, true]);
    h.selected = [3, 7];
    await expect(() => h.selected.map(r => r.who)).toEqual(['Alan 3', 'Alan 7']);
    h.rows = PEOPLE.slice(0, 5);
    await expect(() => h.selected.map(r => r.id)).toEqual([3]);
  });

  test('choosing one of your own rows; without the attribute the boxes go', async ({ mount, user, expect }) => {
    const h = await mount(T('selectable="one" sortable'));
    await user.click(box(h, 0));
    await user.click(box(h, 2));
    await expect(() => [h.selected.length, h.selected[0] === seen(h)[2], box(h, 0).checked, h.table.tHead.querySelector('.forgo-lead > input')]).toEqual([1, true, false, null]);
    await user.click(button(h, 2));
    await expect(() => col(h, 3)).toEqual(['€3', '€21.00', '€1,204.50']);
    h.removeAttribute('selectable');
    await expect(() => h.querySelector('.forgo-lead')).toBe(null);
  });

  test('a row opens: yours, followed by its details; from code, made when it opens; it moves with its row', async ({ mount, user, expect }) => {
    const h = await mount('<forgo-table sortable><table><thead><tr><th>A</th><th>B</th></tr></thead><tbody><tr><td>2</td><td>x</td></tr><tr class="forgo-detail"><td colspan="2">More about two</td></tr><tr><td>1</td><td>y</td></tr></tbody></table></forgo-table>');
    const detail = h.querySelector('.forgo-detail'), open = h.querySelector('.forgo-open');
    await expect(() => [detail.hidden, h.querySelectorAll('.forgo-open').length, open.getAttribute('aria-label'), open.getAttribute('aria-expanded')]).toEqual([true, 1, 'More about 2', 'false']);
    let told = null;
    h.addEventListener('row-toggle', e => { told = e.detail.open; });
    await user.click(open);
    await expect(() => [detail.hidden, open.getAttribute('aria-expanded'), told, detail.cells[0].colSpan]).toEqual([false, 'true', true, 3]);
    await user.click(button(h, 0));
    await expect(() => [...h.table.tBodies[0].rows].map(r => r.textContent)).toEqual(['1y', '2x', 'More about two']);
    let made = 0;
    const c = await code(mount, '', { detail: r => { made++; return r.id === 2 ? null : `About ${r.who}`; } });
    await expect(() => seen(c).slice(0, 3).map(r => !!r.querySelector('.forgo-open'))).toEqual([true, false, true]);
    c.toggleRow(PEOPLE[0]);
    await expect(() => [c.table.querySelector('.forgo-detail').textContent, c.table.querySelector('.forgo-detail').cells[0].colSpan]).toEqual(['About Ada 1', 5]);
  });

  test('columns: hidden and moved from a menu, by keyboard too; kept under a name', async ({ mount, user, expect }) => {
    localStorage.removeItem('forgo-table:spec');
    try {
      const h = await code(mount, 'reorderable sortable remember="spec"'), panel = $(h, '.panel'), heads = () => [...h.table.tHead.rows[0].cells].filter(c => c.checkVisibility()).map(c => c.textContent);
      await user.click($(h, '.columns'));
      await user.click(panel.querySelectorAll('.grow')[1]);
      await expect(() => heads()).toEqual(['Name', 'Age', 'Born']);
      panel.querySelector('[data-column="0"] .down').focus();
      await user.press('Enter');
      await expect(() => [h._order.join(), inner().getAttribute('aria-label')]).toEqual(['1,0,2,3', 'Move Name later']);
      await user.press('Enter');
      await expect(() => [heads(), names(h)[0], inner().getAttribute('aria-label')]).toEqual([['Age', 'Name', 'Born'], 'Oslo', 'Move Name later']);
      await user.press('Escape');
      await user.click([...h.table.tHead.rows[0].cells].find(c => c.textContent === 'Age').querySelector('.forgo-sort'));
      await expect(() => [h.sort.key, seen(h)[0].cells[1].textContent]).toEqual(['age', '20']);
      const again = await code(mount, 'reorderable sortable remember="spec"');
      await expect(() => [[...again.table.tHead.rows[0].cells].filter(c => c.checkVisibility()).map(c => c.textContent), again.sort?.key]).toEqual([['Age', 'Name', 'Born'], 'age']);
    } finally { localStorage.removeItem('forgo-table:spec'); }
  });

  test('a heading dragged past another changes places; your own rows follow, new ones too; it is no press on it', async ({ mount, user, expect }) => {
    const h = await mount(`<div style="width:600px">${T('reorderable sortable')}</div>`).then(w => w.firstElementChild);
    await user.drag(button(h, 0), { x: 330, y: 0 });
    await expect(() => [[...h.table.tHead.rows[0].cells].map(c => c.textContent), [...h.table.tBodies[0].rows[0].cells].map(c => c.textContent), h.sort]).toEqual([['Customer', 'Order', 'Total'], ['Ada', '1042', '€21.00'], null]);
    h.table.tBodies[0].insertAdjacentHTML('beforeend', '<tr><td>7</td><td>Radia</td><td>€1</td></tr>');
    await expect(() => [...h.table.tBodies[0].rows[3].cells].map(c => c.textContent)).toEqual(['Radia', '7', '€1']);
    h.sort = { column: 0, direction: 'ascending' };
    await expect(() => h.table.tBodies[0].rows[0].cells[1].textContent).toBe('7');
  });

  test('widths: dragged, or Shift and an arrow on the heading; Enter on the line goes back to its own', async ({ mount, user, expect }) => {
    const h = await mount(`<div style="width:600px">${T('resizable sortable')}</div>`).then(w => w.firstElementChild), size = i => th(h, i).querySelector('.forgo-size'), wide = i => th(h, i).offsetWidth, was = wide(0), beside = wide(1);
    await user.drag(size(0), { x: 60, y: 0 });
    await expect(() => [Math.abs(wide(0) - was - 60) <= 2, Math.abs(wide(1) - beside) <= 1, h.matches(':state(sized)'), h.matches(':state(scrolls)'), h.table.offsetWidth]).toEqual([true, true, true, false, 600]);
    await user.drag(size(0), { x: -90, y: 0 });         // narrower too: the edge stays under the pointer, the others where they are
    await expect(() => [Math.abs(wide(0) - was + 30) <= 3, Math.abs(wide(1) - beside) <= 1, h.table.offsetWidth]).toEqual([true, true, 600]);
    await user.drag(size(0), { x: 400, y: 0 });
    await expect(() => h.matches(':state(scrolls)')).toBe(true);
    button(h, 1).focus();
    const now = wide(1);
    await user.press('Shift+ArrowRight');
    await expect(() => wide(1) - now).toBe(16);
    await expect(() => [size(1).getAttribute('role'), size(1).getAttribute('aria-label'), size(1).tabIndex]).toEqual(['separator', 'Width of Customer', -1]);
    await expect(h).toHaveNoA11yViolations();
  });

  each(['ltr', 'rtl'].map(dir => ({ dir })), r => `very narrow columns: text ends in "…" and has a tooltip, nothing leaves its cell (${r.dir})`, async ({ mount, user, expect }, { dir }) => {
    const h = await mount(`<div dir="${dir}" style="width:600px"><forgo-table resizable sortable filterable one-line lines="grid" variant="outline"></forgo-table></div>`).then(w => w.firstElementChild);
    h.columns = [{ key: 'name', label: 'A long heading' }, { key: 'much', label: 'Another long one', type: 'number' }, { key: 'day', label: 'And a day', type: 'date' }, { key: 'z' }];
    h.rows = [{ id: 1, name: 'Words that need some room', much: 123456789, day: '2026-01-01', z: 'z' }];
    await expect(() => !!th(h, 3)?.querySelector('.forgo-size')).toBe(true);
    for (const i of [0, 1, 2]) h._resize(i, h._narrowest(i));
    await settle();
    const out = [];
    for (const i of [0, 1, 2]) {
      const box = th(h, i).getBoundingClientRect();
      for (const n of th(h, i).querySelectorAll('.forgo-sort, .forgo-name, .forgo-filter')) { const r = n.getBoundingClientRect(); if (r.left < box.left - 0.5 || r.right > box.right + 0.5 || r.width < 8) out.push(`${i} ${n.className} ${r.left - box.left} ${box.right - r.right}`); }
      if (!isCut(th(h, i).querySelector('.forgo-name')) || !isCut(seen(h)[0].cells[i])) out.push(`${i} isn't cut`);
    }
    await expect(out).toEqual([]);
    await expect(seen(h)[0].offsetHeight < 50).toBe(true);
    await user.hover(seen(h)[0].cells[0]);
    await expect(() => [...document.body.children].some(n => n.shadowRoot?.querySelector('.tip')?.textContent === 'Words that need some room')).toBe(true);
  });

  test('headings keep your own words and elements, wrapped or not', async ({ mount, expect }) => {
    const h = await mount(T('')), words = () => th(h, 0).innerHTML, was = words();
    for (const a of ['sortable', 'resizable', 'filterable']) h.setAttribute(a, '');
    await expect(() => !!th(h, 0).querySelector('.forgo-sort > .forgo-name')).toBe(true);
    h.removeAttribute('sortable');
    await expect(() => !!th(h, 0).querySelector(':scope > .forgo-name')).toBe(true);
    for (const a of ['resizable', 'filterable']) h.removeAttribute(a);
    await expect(words).toBe(was);
  });

  test('everything at once still adds up', async ({ mount, expect }) => {
    const h = await code(mount, 'selectable sortable filterable resizable reorderable searchable page-size="10" sticky="both" striped narrow="hide"', { detail: r => r.who });
    await expect(h).toHaveNoA11yViolations();
    await expect(() => [names(h).length, h.table.tHead.rows[0].cells.length, seen(h)[0].cells.length]).toEqual([10, 5, 5]);
    h.toggleRow(PEOPLE[1], true);
    h.selected = [2];
    await expect(() => [h.table.querySelectorAll('.forgo-detail').length, box(h, 1).checked]).toEqual([1, true]);
  });

  /* ── thousands of rows, groups, cells ── */
  const MANY = n => Array.from({ length: n }, (_, i) => ({ id: i, who: `Person ${i}`, city: ['Oslo', 'Lima', 'Kraków'][i % 3], age: (i * 7919) % 97, born: new Date(2000, 0, 1 + (i % 365)) }));
  const texts = h => seen(h).filter(r => !r.classList.contains('forgo-space')).map(r => r.cells[0].textContent);

  test('a hundred thousand rows: only the ones in view are there, the scrollbar is right, headings stay', async ({ mount, expect }) => {
    const h = await mount('<forgo-table sortable sticky style="height:300px;width:600px"></forgo-table>'), rows = MANY(100000);
    h.columns = COLS;
    h.rows = rows;
    await expect(() => [texts(h)[0], h.table.querySelectorAll('tr').length < 60, h.table.getAttribute('aria-rowcount')]).toEqual(['Person 0', true, '100001']);
    const box = scroller(h), wide = () => [0, 1, 2].map(i => th(h, i).offsetWidth), was = wide();
    await expect(() => Math.abs(th(h, 3).getBoundingClientRect().right - box.getBoundingClientRect().left - box.clientWidth) <= 1).toBe(true);
    await expect(box.scrollHeight > 3000000).toBe(true);
    box.scrollTop = box.scrollHeight / 2;
    await expect(() => { const n = Number(texts(h)[0].slice(7)); return n > 49000 && n < 51000; }).toBe(true);
    await expect(() => { const v = box.getBoundingClientRect(), all = seen(h).filter(r => !r.classList.contains('forgo-space')).map(r => r.getBoundingClientRect()); return all[0].top <= v.top + 40 && all.at(-1).bottom >= v.bottom; }).toBe(true);
    await expect(wide()).toEqual(was);
    box.scrollTop = box.scrollHeight;
    await expect(() => texts(h).at(-1)).toBe('Person 99999');
    await expect(() => Math.abs(seen(h).at(-1).getBoundingClientRect().bottom - box.getBoundingClientRect().bottom) < 3).toBe(true);
    await expect(() => Math.abs(th(h, 0).getBoundingClientRect().top - box.getBoundingClientRect().top) <= 1).toBe(true);
    h.sort = { key: 'age', direction: 'descending' };
    h.query = 'person 9999';
    await expect(() => [texts(h).length, h.table.hasAttribute('aria-rowcount')]).toEqual([19, false]);
  });

  test('two million: past what a browser can make so high, the last is still at the end', async ({ mount, expect }) => {
    const h = await mount('<forgo-table style="height:300px;width:400px"></forgo-table>');
    h.columns = [{ key: 'n', label: 'N' }];
    h.rows = Array.from({ length: 2000000 }, (_, i) => ({ n: i }));
    await expect(() => texts(h)[0]).toBe('0');
    const box = scroller(h);
    box.scrollTop = box.scrollHeight;
    await expect(() => texts(h).at(-1)).toBe('1,999,999');
    await expect(() => { const v = box.getBoundingClientRect(), last = seen(h).at(-1).getBoundingClientRect(); return Math.abs(last.bottom - v.bottom) < 3; }).toBe(true);
  });

  test('many rows without a height of its own: the page scrolls, and every other row stays every other row', async ({ mount, expect }) => {
    const page = await mount('<div style="height:300px;overflow:auto"><forgo-table striped></forgo-table></div>'), h = page.firstElementChild;
    h.columns = COLS;
    h.rows = MANY(5000);
    const striped = () => seen(h).filter(r => !r.classList.contains('forgo-space')).every(r => (Number(r.cells[0].textContent.slice(7)) % 2 === 1) === getComputedStyle(r.cells[0]).backgroundImage.includes('gradient'));
    await expect(() => [h.table.querySelectorAll('tr').length < 80, striped()]).toEqual([true, true]);
    page.scrollTop = 60000;
    await expect(() => { const v = page.getBoundingClientRect(), all = seen(h).map(r => r.getBoundingClientRect()); return texts(h)[0] !== 'Person 0' && all.some(r => r.top <= v.top && r.bottom >= v.top) && all.some(r => r.top <= v.bottom && r.bottom >= v.bottom); }).toBe(true);
    await expect(striped).toBe(true);
  });

  test('groups: a heading for each value with its totals; folded by a press; sorted inside', async ({ mount, user, expect }) => {
    const h = await mount('<forgo-table group-by="city" sortable></forgo-table>');
    h.columns = [{ key: 'who', label: 'Name' }, { key: 'city', label: 'City' }, { key: 'age', label: 'Age', total: 'sum' }];
    h.rows = [{ id: 1, who: 'Ada', city: 'Oslo', age: 3 }, { id: 2, who: 'Grace', city: 'Lima', age: 5 }, { id: 3, who: 'Alan', city: 'Oslo', age: 4 }];
    const lines = () => seen(h).map(r => [...r.cells].map(c => c.textContent).join('|'));
    await expect(lines).toEqual(['Lima1||5', 'Grace|Lima|5', 'Oslo2||7', 'Ada|Oslo|3', 'Alan|Oslo|4']);
    await expect(h).toHaveNoA11yViolations();
    h.sort = { key: 'age', direction: 'descending' };
    await expect(lines).toEqual(['Lima1||5', 'Grace|Lima|5', 'Oslo2||7', 'Alan|Oslo|4', 'Ada|Oslo|3']);
    const fold = h.table.querySelectorAll('.forgo-fold')[1];
    await user.click(fold);
    await expect(() => [lines(), h.table.querySelectorAll('.forgo-fold')[1].getAttribute('aria-expanded')]).toEqual([['Lima1||5', 'Grace|Lima|5', 'Oslo2||7'], 'false']);
  });

  test('CSV: what shows, in its order, as it reads; nothing a spreadsheet would run', async ({ mount, expect }) => {
    const h = await code(mount, 'sortable', { rows: [{ id: 1, who: '=evil()', city: 'a,b', age: 1234.5, born: new Date(2026, 2, 10) }, { id: 2, who: 'B', city: 'x', age: -5, born: null }] });
    h.closest('[lang]') ?? h.setAttribute('lang', 'en-US');
    h.sort = { key: 'age', direction: 'ascending' };
    await settle();
    await expect(h.toCSV()).toBe('Name,City,Age,Born\r\nB,x,-5,\r\n\'=evil(),"a,b","1,234.5","Mar 10, 2026"');
    await expect(h.toCSV({ raw: true, separator: ';' })).toBe('Name;City;Age;Born\r\nB;x;-5;\r\n\'=evil();a,b;1234.5;2026-03-10');
  });

  const G = [{ key: 'who', label: 'Name', required: true }, { key: 'city', label: 'City', options: ['Oslo', 'Lima', 'Kraków'] }, { key: 'age', label: 'Age', min: 0, max: 120 }, { key: 'born', label: 'Born' }, { key: 'ok', label: 'Ok', type: 'boolean' }];
  const some = () => [{ id: 1, who: 'Ada', city: 'Oslo', age: 36, born: new Date(2000, 0, 2), ok: true }, { id: 2, who: 'Grace', city: 'Lima', age: 85, born: new Date(2000, 0, 3), ok: false }, { id: 3, who: 'Alan', city: 'Oslo', age: 41, born: null, ok: false }];
  const grid = async (mount, attrs, more = {}) => { const h = await mount(`<div lang="en-US" style="width:700px"><button id="first">x</button><forgo-table ${attrs}></forgo-table><button id="last">y</button></div>`).then(w => w.querySelector('forgo-table')); Object.assign(h, { columns: G, rows: some(), ...more }); for (let i = 0; i < 50 && !h._grid; i++) await new Promise(r => setTimeout(r, 20)); await settle(); return h; };
  const td = (h, r, c) => [...seen(h)[r].cells].filter(x => !x.classList.contains('forgo-lead'))[c], here = () => document.activeElement.closest('td, th')?.textContent;
  const clip = (type, text = '') => { const data = new DataTransfer(); if (text) data.setData('text/plain', text); const e = new ClipboardEvent(type, { clipboardData: data, bubbles: true, cancelable: true, composed: true }); if (text && e.clipboardData?.getData('text/plain') !== text) Object.defineProperty(e, 'clipboardData', { value: data }); document.activeElement.dispatchEvent(e); return (e.clipboardData ?? data).getData('text/plain'); };

  each(['ltr', 'rtl'].map(dir => ({ dir })), r => `cells: the heading and the cell are the stops for Tab, arrows from cell to cell (${r.dir})`, async ({ mount, user, expect }, { dir }) => {
    const h = await grid(mount, 'cells sortable selectable'), on = dir === 'rtl' ? 'ArrowLeft' : 'ArrowRight';
    h.parentElement.dir = dir;
    await expect(() => h.table.getAttribute('role')).toBe('grid');
    await expect(h).toHaveNoA11yViolations();
    await user.click('#first');
    await user.press('Tab');
    await expect(() => document.activeElement === button(h, 0)).toBe(true);      // its column's heading first
    await user.press('Tab');
    await expect(here).toBe('Ada');
    await user.press(on);
    await user.press('ArrowDown');
    await expect(here).toBe('Lima');
    await user.press('Home');
    await expect(() => document.activeElement.type).toBe('checkbox');           // the box is the cell
    await user.press('Space');
    await expect(() => h.selected.length).toBe(1);
    await user.press('Space');
    await user.press('Control+End');
    await expect(() => document.activeElement.closest('tr') === seen(h)[2]).toBe(true);
    await user.press('Control+Home');
    await user.press(on);
    await user.press('ArrowUp');
    await expect(() => document.activeElement === button(h, 0)).toBe(true);
    await user.press('Tab');
    await expect(here).toBe('Ada');
    await user.press('Tab');
    await expect(() => document.activeElement.id).toBe('last');
    await user.press('Shift+Tab');
    await expect(here).toBe('Ada');
    await user.press('Shift+Tab');
    await expect(() => document.activeElement === button(h, 0)).toBe(true);
  });

  test('several cells: with Shift, or dragged; what the numbers come to; they copy as a spreadsheet expects', async ({ mount, user, expect }) => {
    const h = await grid(mount, 'cells');
    await user.click(td(h, 0, 1));
    await user.press('Shift+ArrowRight');
    await user.press('Shift+ArrowDown');
    await expect(() => [h.querySelectorAll('.forgo-in').length, $(h, '.sums').textContent]).toEqual([4, 'Sum 121 · Average 60.5 · 2 numbers']);
    await expect(clip('copy')).toBe('Oslo\t36\nLima\t85');
    await user.drag(td(h, 0, 0), td(h, 2, 0));
    await expect(() => [...h.querySelectorAll('.forgo-in')].map(c => c.textContent)).toEqual(['Ada', 'Grace', 'Alan']);
    clip('paste', 'x');
    await expect(() => td(h, 0, 0).textContent).toBe('Ada');                    // only to look at
  });

  test('editing a cell: typing replaces, Enter goes on down, Escape leaves it, Tab to the side; told, and taken back', async ({ mount, user, expect }) => {
    const h = await grid(mount, 'edit="cell"'), told = [];
    h.addEventListener('cell-change', e => told.push([e.detail.key, e.detail.old, e.detail.value]));
    await user.click(td(h, 0, 2));
    await user.type('4');
    await user.type('2');
    const size = () => { const r = td(h, 0, 2).getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height)]; }, was = size();
    await user.press('Enter');
    await expect(() => [h.rows[0].age, td(h, 0, 2).textContent, here(), size()]).toEqual([42, '42', '85', was]);
    await user.press('F2');
    await user.type('0');
    await user.press('Escape');
    await expect(() => [h.rows[1].age, document.activeElement === td(h, 1, 2)]).toEqual([85, true]);
    await user.press('Enter');
    await user.press('Tab');
    await expect(here).toBe('Jan 3, 2000');
    await expect(told).toEqual([['age', 36, 42]]);
    await user.press('Control+z');
    await expect(() => [h.rows[0].age, td(h, 0, 2).textContent, here()]).toEqual([36, '36', '36']);
    await user.press('Control+Shift+z');
    await expect(() => h.rows[0].age).toBe(42);
  });

  test('what can\'t be: said beside the cell and not let go with Enter; elsewhere it stays as it was', async ({ mount, user, expect }) => {
    const h = await grid(mount, 'edit="cell"'), oops = $(h, '.oops');
    await user.click(td(h, 0, 2));
    await user.type('200');
    await user.press('Enter');
    await expect(() => [oops.textContent, oops.classList.contains('open'), document.activeElement.getAttribute('aria-invalid'), h.rows[0].age]).toEqual(['Value must be 120 or less.', true, 'true', 36]);
    await user.click('#last');
    await expect(() => [td(h, 0, 2).textContent, h.querySelector('.forgo-edit'), document.activeElement.id]).toEqual(['36', null, 'last']);
    await user.click(td(h, 0, 0));
    await user.press('Delete');
    await expect(() => [h.rows[0].who, oops.textContent]).toEqual(['Ada', 'One can’t be empty.']);
  });

  /* every type, all the way: shown, sorted, filtered, typed, pasted, cleared, refused; with our fields and with the browser's */
  const kinds = { native: async fn => { useFields(Object.fromEntries(Object.keys(FIELDS).map(k => [k, null]))); try { await fn(); } finally { useFields(FIELDS); } }, ours: fn => fn() };
  const LEVELS = ['Low', 'Middle', 'High'];
  const TYPES = [
    { type: 'text', rows: ['b', 'Á', 'c'], says: ['b', 'Á', 'c'], sorted: ['Á', 'b', 'c'], filter: [{ contains: 'a' }, ['Á']], typed: ['zz', 'zz', 'zz'], paste: ['x y', 'x y'], rules: { maxlength: 5, pattern: '\\D*' }, bad: '12' },
    { type: 'number', rows: [10, 9, 2.5], says: ['10', '9', '2.5'], sorted: ['2.5', '9', '10'], filter: [{ from: 9 }, ['10', '9']], typed: ['7', 7, '7'], paste: ['1,234.5', 1234.5], rules: { max: 2000, step: 0.5 }, bad: '9999' },
    { type: 'currency', more: { currency: 'EUR' }, rows: [10, 9, 1204.5], says: ['€10.00', '€9.00', '€1,204.50'], sorted: ['€9.00', '€10.00', '€1,204.50'], filter: [{ to: 10 }, ['€10.00', '€9.00']], typed: ['7.5', 7.5, '€7.50'], paste: ['€3.20', 3.2], rules: { min: 0 }, bad: '-1' },
    { type: 'percent', rows: [0.5, 0.125, 1], says: ['50%', '12.5%', '100%'], sorted: ['12.5%', '50%', '100%'], filter: [{ from: 0.5 }, ['50%', '100%']], typed: ['7', 0.07, '7%'], paste: ['12%', 0.12], rules: { max: 1 }, bad: '101' },
    { type: 'date', rows: ['2026-03-10', '2025-12-01', '2026-03-09'], says: ['Mar 10, 2026', 'Dec 1, 2025', 'Mar 9, 2026'], sorted: ['Dec 1, 2025', 'Mar 9, 2026', 'Mar 10, 2026'], filter: [{ from: '2026-03-09', to: '2026-03-09' }, ['Mar 9, 2026']], set: ['2026-05-06', '2026-05-06', 'May 6, 2026'], paste: ['2026-01-02', '2026-01-02'], rules: { min: '2020-01-01' }, bad: '2019-01-01' },
    { type: 'datetime', rows: ['2026-03-10T14:30', '2026-03-10T09:05', '2025-01-01T00:00'], says: ['Mar 10, 2026, 2:30 PM', 'Mar 10, 2026, 9:05 AM', 'Jan 1, 2025, 12:00 AM'], sorted: ['Jan 1, 2025, 12:00 AM', 'Mar 10, 2026, 9:05 AM', 'Mar 10, 2026, 2:30 PM'], filter: [{ to: '2026-03-10T09:05' }, ['Mar 10, 2026, 9:05 AM', 'Jan 1, 2025, 12:00 AM']], set: ['2026-05-06T10:00', '2026-05-06T10:00', 'May 6, 2026, 10:00 AM'], paste: ['2026-01-02T03:04', '2026-01-02T03:04'], rules: {}, bad: 'soon' },
    { type: 'time', rows: ['14:30', '9:05', '23:00'], says: ['2:30 PM', '9:05 AM', '11:00 PM'], sorted: ['9:05 AM', '2:30 PM', '11:00 PM'], filter: [{ from: '09:05', to: '14:30' }, ['2:30 PM', '9:05 AM']], set: ['10:15', '10:15', '10:15 AM'], paste: ['4 pm'.replace(' ', ':00 '), '16:00'], rules: { min: '05:00' }, bad: '03:00' },
    { type: 'choice', more: { options: LEVELS }, rows: ['High', 'Low', 'Middle'], says: ['High', 'Low', 'Middle'], sorted: LEVELS, filter: [{ values: ['Low'] }, ['Low']], set: ['Middle', 'Middle', 'Middle'], paste: ['low', 'Low'], rules: { required: true }, bad: 'Highest' },
    { type: 'choices', more: { options: LEVELS }, rows: [['High', 'Low'], ['Low'], ['Middle']], says: ['High, Low', 'Low', 'Middle'], sorted: ['Low', 'Middle', 'High, Low'], filter: [{ values: ['Low'] }, ['High, Low', 'Low']], set: [['Low', 'High'], ['Low', 'High'], 'Low, High'], paste: ['Middle, High', ['Middle', 'High']], rules: { required: true }, bad: 'Low, Never' },
    { type: 'boolean', rows: [true, false, true], says: ['✓', '', '✓'], sorted: ['', '✓', '✓'], filter: [{ values: ['No'] }, ['']], paste: ['no', false], rules: {}, bad: 'perhaps' },
  ];
  each(TYPES.flatMap(t => Object.keys(kinds).map(kind => ({ ...t, kind }))), r => `type ${r.type}, ${r.kind} fields: shown, sorted, filtered, changed, pasted, cleared and refused`, async ({ mount, user, expect }, t) => {
    await kinds[t.kind](async () => {
      const ask = async (h, v) => { h.columns = [{ key: 'v', label: 'V', type: t.type, ...t.more, ...v }, { key: 'n', label: 'N' }]; h.rows = structuredClone(t.rows).map((x, i) => ({ id: i, v: x, n: 'n' })); await settle(); };
      const h = await grid(mount, 'edit="cell" sortable filterable'), says = () => seen(h).map(r => r.cells[0].textContent);
      await ask(h);
      await expect(says).toEqual(t.says);
      h.sort = { key: 'v', direction: 'ascending' };
      await expect(says).toEqual(t.sorted);
      h.sort = null;
      h.filters = { v: t.filter[0] };
      await expect(says).toEqual(t.filter[1]);
      h.filters = null;
      await expect(says).toEqual(t.says);
      if (t.typed) {
        await user.click(td(h, 0, 0));
        await user.type(t.typed[0]);
        await user.press('Tab');
        await expect(() => [h.rows[0].v, says()[0]]).toEqual([t.typed[1], t.typed[2]]);
      }
      if (t.set) {
        h._grid.begin(0, 0);
        const { edit } = h._grid;
        edit.field.value = t.set[0];
        h._grid._end(true);
        await expect(() => [h.rows[0].v, says()[0]]).toEqual([t.set[1], t.set[2]]);
      }
      await user.click(td(h, 0, 0));
      clip('paste', t.paste[0]);
      await expect(() => h.rows[0].v).toEqual(t.paste[1]);
      if (t.type !== 'boolean') { await user.press('Delete'); await expect(() => says()[0]).toBe(''); }
      await ask(h, t.rules);
      await user.click(td(h, 0, 0));
      clip('paste', t.bad);
      await expect(() => [h.rows[0].v, $(h, '.oops').textContent.startsWith('One value left out.')]).toEqual([t.rows[0], true]);
      await expect(h).toHaveNoA11yViolations();
    });
  }, { timeout: 20000 });

  each([['choice', 'select'], ['date', 'date-picker']].map(([type, tag]) => ({ type, tag })), r => `edit="cell": what a ${r.type} opens hangs from the cell, edge to edge, and one line goes around both`, async ({ mount, user, expect }, { type, tag }) => {
    const h = await grid(mount, 'edit="cell" lines="grid" style="--forgo-popup-gap:0px;--forgo-focus-width:3px"', { columns: [{ key: 'n' }, { key: 'v', type, values: 'North, South' }], rows: [{ id: 1, n: 'a', v: type === 'date' ? '2027-03-05' : 'North' }] });
    const cell = td(h, 0, 1);
    await user.click(cell);
    await user.press('Enter');
    await expect(() => cell.querySelector('.forgo-edit')?.firstElementChild.localName).toBe(`forgo-${tag}`);
    const box = cell.querySelector('.forgo-edit'), field = box.firstElementChild;
    if (!field.open) field.show();
    const popup = () => [...field.shadowRoot.querySelectorAll('[popover]')].find(p => p.matches(':popover-open'));
    await expect(() => box.hasAttribute('data-joined')).toBe(true);
    const a = box.getBoundingClientRect(), b = popup().getBoundingClientRect();
    await expect([Math.abs(a.left - b.left) <= 1, Math.abs(a.bottom - b.top - 1) <= 1, getComputedStyle(box).outlineWidth === getComputedStyle(popup()).borderTopWidth]).toEqual([true, true, true]);
    field.hide();
    await expect(() => [box.hasAttribute('data-joined'), getComputedStyle(box).outlineWidth]).toEqual([false, '3px']);
  });

  test('edit="cell": a date can be changed with the keyboard alone: Tab to its button, its calendar, and Enter keeps it', async ({ mount, user, expect }) => {
    const h = await grid(mount, 'edit="cell"', { columns: [{ key: 'n' }, { key: 'v', type: 'date' }, { key: 'm' }], rows: [{ id: 1, n: 'a', v: '2027-03-05', m: 'x' }, { id: 2, n: 'b', v: '2027-04-05', m: 'y' }] });
    const field = () => h.querySelector('.forgo-edit > *'), inner = () => field()?.shadowRoot.activeElement;
    await user.click(td(h, 0, 1));
    await user.press('Enter');
    await expect(() => inner()?.localName).toBe('input');
    await user.press('Tab');
    await expect(() => [inner()?.localName, inner()?.getAttribute('aria-haspopup')]).toEqual(['button', 'dialog']);
    await user.press('Shift+Tab');
    await expect(() => inner()?.localName).toBe('input');
    await user.press('Tab');
    await user.press('Enter');
    await expect(() => field()?.open).toBe(true);
    await expect(() => !!inner()?.closest('[role=dialog]')).toBe(true);
    await user.press('Tab');                                   // goes round in the calendar, not on to the next cell
    await expect(() => [field()?.open, !!inner()?.closest('[role=dialog]')]).toEqual([true, true]);
    await user.press('Shift+Tab');
    await user.press('ArrowRight');
    await user.press('Enter');
    await expect(() => [field()?.open, inner()?.localName]).toEqual([false, 'input']);
    await user.press('Enter');
    await expect(() => [h.rows[0].v, field(), document.activeElement === td(h, 1, 1)]).toEqual(['2027-03-06', null, true]);
    await user.press('Enter');
    await user.press('Tab');
    await user.press('Tab');
    await expect(() => [field(), document.activeElement === td(h, 1, 2)]).toEqual([null, true]);
    await user.click(td(h, 0, 1));
    await user.press('Enter');
    await user.press('Tab');
    await user.press('Escape');
    await expect(() => [field(), document.activeElement === td(h, 0, 1)]).toEqual([null, true]);
  });

  test('edit="cell": numbers stay lined up at the decimal point, whatever is typed, and nothing is left when no decimals are', async ({ mount, user, expect }) => {
    const h = await grid(mount, 'edit="cell"', { columns: [{ key: 'n' }, { key: 'g', type: 'number' }], rows: [400, 473, 546].map((g, i) => ({ id: i + 1, n: 'a', g })) });
    /* where the ones end, from the cell's edge */
    const ones = () => [0, 1, 2].map(r => { const c = td(h, r, 1), t = c.firstChild, dot = t.data.indexOf('.'), at = document.createRange(); at.setStart(t, 0); at.setEnd(t, dot < 0 ? t.length : dot); return Math.round(c.getBoundingClientRect().right - at.getBoundingClientRect().right); });
    const plain = ones()[0], write = async text => { await user.click(td(h, 1, 1)); await user.type(text); await user.press('Enter'); await expect(() => h.querySelector('.forgo-edit')).toBe(null); };
    for (const [text, shows, wider] of [['4.', '4', false], ['4.0', '4', false], ['4.5', '4.5', true], ['4.', '4', false], ['4.25', '4.25', true], ['5', '5', false]]) {
      await write(text);
      await expect(() => td(h, 1, 1).textContent).toBe(shows);
      await expect(() => { const at = ones(); return [Math.max(...at) - Math.min(...at) <= 1, wider ? at[0] > plain + 5 : at[0] === plain]; }).toEqual([true, true]);
    }
    await user.press('Control+z');
    await expect(() => { const at = ones(); return [td(h, 1, 1).textContent, Math.max(...at) - Math.min(...at) <= 1, at[0] > plain + 5]; }).toEqual(['4.25', true, true]);
  });

  test('a choice opens at once, a letter searches it, and picking is all it takes', async ({ mount, user, expect }) => {
    const h = await grid(mount, 'edit="cell"');
    await user.click(td(h, 0, 1));
    await user.type('k');
    const field = () => h.querySelector('.forgo-edit > *');
    await expect(() => [field()?.localName, field()?.open]).toEqual(['forgo-select', true]);
    await user.press('Escape');
    await expect(() => [field()?.open, h.rows[0].city]).toEqual([false, 'Oslo']);          // the list closed, the cell is still being changed
    await user.press('Escape');
    await expect(() => [field(), document.activeElement === td(h, 0, 1)]).toEqual([null, true]);
    await user.press('Enter');
    await expect(() => field()?.open).toBe(true);
    const row = () => [...field().shadowRoot.querySelectorAll('[role=option]')].find(o => o.textContent.includes('Kraków'));
    await user.click(row);
    await expect(() => [h.rows[0].city, field(), td(h, 0, 1).textContent, document.activeElement === td(h, 0, 1)]).toEqual(['Kraków', null, 'Kraków', true]);
    await user.click(td(h, 0, 4));
    await user.press('Space');
    await expect(() => [h.rows[0].ok, td(h, 0, 4).textContent]).toEqual([false, '']);
  });

  /* the promise of tenet 3, seen from a page */
  each([{ with: [], date: 'input', loads: [] }, { with: ['/src/fields.js'], date: 'forgo-date-picker', loads: ['date-picker', 'input'] }], r => (r.with.length ? 'with fields.js our fields come, and only when a table that edits needs them' : 'only the table: it edits and filters with the browser\'s fields, and asks for no other component'), async ({ mount, expect }, r) => {
    const frame = await mount('<iframe title="page" style="width:700px;height:400px"></iframe>'), files = ['/src/components/table/table.js', ...r.with];
    await new Promise(done => { frame.addEventListener('load', done, { once: true }); frame.srcdoc = `<!doctype html><body>${files.map(f => `<script type="module" src="${f}"></${'script'}>`).join('')}<forgo-table id="read"></forgo-table>`; });
    const { contentWindow: win, contentDocument: doc } = frame, others = () => [...new Set(win.performance.getEntriesByType('resource').map(e => /components\/([\w-]+)\//.exec(e.name)?.[1]).filter(n => n && n !== 'table' && n !== 'icon'))].sort();
    const table = doc.getElementById('read');
    table.columns = [{ key: 'what' }, { key: 'when', type: 'date' }];
    table.rows = [{ id: 1, what: 'Bread', when: '2026-03-10' }];
    await new Promise(done => setTimeout(done, 300));
    await expect(others()).toEqual([]);                                       // for reading, nothing either way
    table.setAttribute('edit', 'cell');
    table.setAttribute('filterable', '');
    await expect(() => !!table._grid).toBe(true);
    await expect(() => r.loads.filter(n => !others().includes(n))).toEqual([]);
    await new Promise(done => setTimeout(done, 300));
    table._grid.begin(0, 1);
    await expect(() => table.querySelector('.forgo-edit > *')?.localName).toBe(r.date);
    table._grid._end(false);
    table.querySelectorAll('.forgo-filter')[1].click();
    await expect(() => table.shadowRoot.querySelectorAll(`.panel ${r.date}`).length).toBe(2);
    if (!r.with.length) await expect(others()).toEqual([]);
    await expect(others().filter(n => /select|number|textarea/.test(n))).toEqual([]);            // no more than its columns hold
  });

  test('the same column as an element, from code, and over your own table', async ({ mount, expect }) => {
    const E = '<forgo-column key="name" label="Name"></forgo-column><forgo-column key="price" label="Price" type="currency" currency="EUR" total="sum" filter="range"></forgo-column>', rows = [{ id: 1, name: 'Rye', price: 5.75 }, { id: 2, name: 'Brioche', price: 12 }];
    const facts = h => [[...h.table.tHead.rows[0].cells].map(c => c.textContent), [...h.table.tBodies[0].rows].map(r => [...r.cells].map(c => c.textContent)), h._cols.map(c => [c.key, c.is.name, c.align, c.filterKind])];
    const wrap = await mount(`<div lang="en-US"><forgo-table>${E}</forgo-table><forgo-table></forgo-table><forgo-table>${E}<table><thead><tr><th>Name</th><th>Price</th></tr></thead><tbody><tr><td>Rye</td><td>€5.75</td></tr><tr><td>Brioche</td><td>€12.00</td></tr></tbody></table></forgo-table></div>`), [a, b, c] = wrap.querySelectorAll('forgo-table');
    a.rows = structuredClone(rows);
    b.columns = [{ key: 'name', label: 'Name' }, { key: 'price', label: 'Price', type: 'currency', currency: 'EUR', total: 'sum', filter: 'range' }];
    b.rows = structuredClone(rows);
    await settle();
    await expect(facts(a)).toEqual(facts(b));
    await expect(facts(c)).toEqual(facts(a));
    await expect(a.table.tFoot.textContent).toBe('Total€17.75');
    a.querySelector('[key=price]').setAttribute('currency', 'USD');
    await expect(() => a.table.tBodies[0].rows[0].cells[1].textContent).toBe('$5.75');
    a.insertAdjacentHTML('beforeend', '<forgo-column key="id"></forgo-column>');
    await expect(() => a.table.tHead.textContent).toBe('NamePriceId');
  });

  test('rows alone are enough: their fields are the columns', async ({ mount, expect }) => {
    const h = await mount('<forgo-table lang="en-US"></forgo-table>');
    h.rows = [{ firstName: 'Ada', age: 36 }];
    await expect(() => [...h.table.rows].map(r => [...r.cells].map(c => c.textContent))).toEqual([['First name', 'Age'], ['Ada', '36']]);
  });

  test('a field of your own, and a type of your own', async ({ mount, user, expect }) => {
    if (!ForgoTable.types.some(t => t.name === 'stars')) ForgoTable.defineType('stars', { extends: 'number', about: 'One to five.', say: v => '★'.repeat(v), rules: { min: 1, max: 5 } });
    const h = await grid(mount, 'edit="cell"', { columns: null, rows: null });
    h.innerHTML = '<forgo-column key="n"></forgo-column><forgo-column key="s" type="stars"><input type="range" class="mine"></forgo-column>';
    h.rows = [{ id: 1, n: 'a', s: 3 }];
    await settle();
    await expect(() => td(h, 0, 1).textContent).toBe('★★★');
    await user.click(td(h, 0, 1));
    await user.press('Enter');
    await expect(() => { const f = h.querySelector('td .mine'); return [f?.value, f?.min, f?.max, document.activeElement === f]; }).toEqual(['3', '1', '5', true]);
    await user.press('ArrowRight');
    await user.press('Enter');
    await expect(() => [h.rows[0].s, td(h, 0, 1).textContent]).toEqual([4, '★★★★']);
    clip('paste', '9');
    await expect(() => h.rows[0].s).toBe(4);
  });

  test('its own message, and a check of yours, whichever way a value comes', async ({ mount, user, expect }) => {
    const h = await grid(mount, 'edit="cell"');
    h.columns = [{ key: 'who', label: 'Name', required: true, invalidMessage: 'Everyone has a name.' }, { key: 'age', label: 'Age', validate: (v, row) => (v === 13 ? `Unlucky for ${row.who}.` : '') }];
    await settle();
    await user.click(td(h, 0, 0));
    await user.press('Enter');
    for (let i = 0; i < 3; i++) await user.press('Backspace');
    await user.press('Enter');
    await expect(() => $(h, '.oops').textContent).toBe('Everyone has a name.');
    await user.press('Escape');
    await user.click(td(h, 0, 1));
    clip('paste', '13');
    await expect(() => [$(h, '.oops').textContent, h.rows[0].age]).toEqual(['One value left out. Unlucky for Ada.', 36]);
  });

  test('pasting a block, one value into many, and the first row down; what doesn\'t fit is left out and said', async ({ mount, user, expect }) => {
    const h = await grid(mount, 'edit="cell"');
    await user.click(td(h, 0, 1));
    clip('paste', 'Lima\t50\nParis\t51\nOslo\tten');
    await expect(() => [h.rows.map(r => r.city), h.rows.map(r => r.age), $(h, '.oops').textContent.startsWith('2 values left out.')]).toEqual([['Lima', 'Lima', 'Oslo'], [50, 51, 41], true]);
    await user.click(td(h, 0, 2));
    await user.press('Shift+ArrowDown');
    await user.press('Shift+ArrowDown');
    clip('paste', '7');
    await expect(() => h.rows.map(r => r.age)).toEqual([7, 7, 7]);
    await user.press('Control+z');
    await expect(() => h.rows.map(r => r.age)).toEqual([50, 51, 41]);
    await user.click(td(h, 0, 0));
    await user.press('Shift+ArrowDown');
    await user.press('Control+d');
    await expect(() => h.rows.map(r => r.who)).toEqual(['Ada', 'Ada', 'Alan']);
  });

  test('save: told what changed; when it fails the old value comes back', async ({ mount, user, expect }) => {
    const h = await grid(mount, 'edit="cell"'), sent = [];
    h.save = async x => { sent.push([x.row.id, x.changes, x.old]); await new Promise(r => setTimeout(r, 30)); if (x.changes.age === 13) throw new Error('unlucky'); };
    await user.click(td(h, 0, 2));
    await user.type('12');
    await user.press('Enter');
    await user.type('13');
    await user.press('Enter');
    await expect(() => [sent, h.rows.map(r => r.age), $(h, '.oops').textContent]).toEqual([[[1, { age: 12 }, { age: 36 }], [2, { age: 13 }, { age: 85 }]], [12, 85, 41], 'Not saved: unlucky']);
  });

  test('a whole row: opened by its pencil, saved or cancelled together, checked first', async ({ mount, user, expect }) => {
    const h = await grid(mount, 'edit="row"'), pencil = i => seen(h)[i].querySelector('.forgo-pencil'), fields = () => [...h.querySelectorAll('.forgo-field > *')], doing = () => h.querySelector('.forgo-doing');
    let told = null;
    h.addEventListener('row-change', e => { told = e.detail.changes; });
    await expect(() => pencil(0).getAttribute('aria-label')).toBe('Change Ada');
    await user.click(pencil(0));
    await expect(() => [fields().length, document.activeElement === fields()[0], fields()[0].value, doing().closest('td').colSpan]).toEqual([5, true, 'Ada', 6]);
    await expect(h).toHaveNoA11yViolations();
    await user.press('Control+a');
    await user.press('Delete');
    await user.press('Enter');
    await expect(() => [doing().querySelector('span[role=alert]').textContent, h.rows[0].who]).toEqual(['Please fill out this field.', 'Ada']);
    await user.type('Zoe');
    await user.press('Tab');
    await user.press('Tab');
    await user.press('Control+a');
    await user.type('30');
    await user.click(doing().querySelector('.forgo-save'));
    await expect(() => [told, td(h, 0, 0).textContent, h.rows[0].age, doing(), document.activeElement === pencil(0)]).toEqual([{ who: 'Zoe', age: 30 }, 'Zoe', 30, null, true]);
    await user.click(pencil(1));
    await user.type('x');
    await user.press('Escape');
    await expect(() => [td(h, 1, 0).textContent, h.rows[1].who]).toEqual(['Grace', 'Grace']);
  });

  test('a new row: filled in first, then one of the others; cancelled, it was never there', async ({ mount, user, expect }) => {
    const h = await grid(mount, 'edit="cell"');
    let made = null;
    h.addEventListener('row-add', e => { made = e.detail.row.who; });
    h.add({ city: 'Lima' });
    await expect(() => [seen(h).length, document.activeElement.localName]).toEqual([4, 'forgo-input']);
    await user.press('Escape');
    await expect(() => [seen(h).length, h.rows.length]).toEqual([3, 3]);
    h.add({ city: 'Lima' });
    await user.type('Mary');
    await user.press('Enter');
    await expect(() => [made, h.rows.length, h.rows[0].who, h.rows[0].city, names(h)[0]]).toEqual(['Mary', 4, 'Mary', 'Lima', 'Mary']);
  });

  test('your own table can be edited too, by cell and by row; values in <data> follow', async ({ mount, user, expect }) => {
    const h = await mount(T('edit="cell"', { rows: [['1', 'Ada', '€21.00'], ['2', 'Grace', '€3.00']] }));
    await expect(() => !!h._grid).toBe(true);
    await user.click(td(h, 0, 1));
    await user.type('Zoe');
    await user.press('Enter');
    await expect(() => [td(h, 0, 1).textContent, here()]).toEqual(['Zoe', 'Grace']);
    h.setAttribute('edit', 'row');
    await expect(() => !!seen(h)[1].querySelector('.forgo-pencil')).toBe(true);
    await user.click(seen(h)[1].querySelector('.forgo-pencil'));
    await user.press('Tab');
    await user.press('Control+a');
    await user.type('Mary');
    await user.press('Enter');
    await expect(() => [td(h, 1, 1).textContent, td(h, 1, 2).textContent, h.querySelector('.forgo-doing')]).toEqual(['Mary', '€3.00', null]);
  });

  test('cells in thousands of rows: the ends are a key away, and scrolled out of sight the keys still work', async ({ mount, user, expect }) => {
    const h = await grid(mount, 'cells sticky style="height:240px"', { columns: COLS, rows: MANY(20000) });
    await user.click(td(h, 1, 0));
    await user.press('Control+ArrowDown');
    await expect(here).toBe('Person 19999');
    await user.press('PageUp');
    await expect(() => Number(here()?.slice(7)) < 19999).toBe(true);
    await user.press('Control+Home');
    await expect(here).toBe('Person 0');
    scroller(h).scrollTop = 200000;
    await expect(() => h.shadowRoot.activeElement === scroller(h)).toBe(true);
    await user.press('ArrowDown');
    await expect(here).toBe('Person 1');
  });

  test('without cells or edit, none of that is loaded or changes the table', async ({ mount, expect }) => {
    const h = await grid(mount, 'cells');
    h.removeAttribute('cells');
    await expect(() => [h._grid, h.table.hasAttribute('role'), h.querySelector('.forgo-at'), h.table.querySelector('td[tabindex]')]).toEqual([null, false, null, null]);
  });

  /* a look may have see-through panels: what stays in place still hides what passes under it, and has the color of the rest */
  each(Object.keys(READY).flatMap(look => ['light', 'dark'].map(mode => ({ look, mode }))), r => `${r.look}, ${r.mode}: nothing shows through what stays in place`, async ({ mount, expect }, { look, mode }) => {
    const box = await mount(`<div data-theme="${mode}" style="background:var(--forgo-bg);width:300px">${['outline', 'soft', 'ghost'].map(v => T(`variant="${v}" sticky="both" striped hover selectable style="height:120px"`, { foot: '<tfoot><tr><td>T</td><td></td><td>3</td></tr></tfoot>' })).join('')}</div>`), wrong = [];
    putOn(box, themeVars(mix(READY[look])));
    await settle();
    const bottom = el => css(el, 'background-color'), whole = c => !/[,/] ?(0|0?\.\d+)\)$/.test(c) && c !== 'transparent';
    for (const h of box.children) {
      const rows = [h.table.tHead.rows[0], ...h.table.tBodies[0].rows, h.table.tFoot.rows[0]];
      rows.forEach((tr, i) => [...tr.cells].forEach((c, k) => { const stays = i === 0 || i === rows.length - 1 || k < 2; if (whole(bottom(c)) !== stays) wrong.push(`${h.getAttribute('variant')} ${i},${k}: ${bottom(c)}`); }));
    }
    await expect(wrong).toEqual([]);
  });

  each(['ltr', 'rtl'].map(dir => ({ dir })), r => `the cells in a rounded frame's corners are round too, whichever are there now (${r.dir})`, async ({ mount, expect }, { dir }) => {
    const h = await mount(`<div dir="${dir}" style="width:600px;--forgo-table-radius:20px;--forgo-panel-border-width:2px">${T('variant="outline" cells column-menu', { caption: '' })}</div>`).then(w => w.firstElementChild);
    const round = () => [...h.table.rows].map(r => [...r.cells].filter(c => c.checkVisibility()).map(c => ['start-start', 'start-end', 'end-start', 'end-end'].filter(k => css(c, `border-${k}-radius`) === '18px').join('+')).join('|'));
    await expect(round).toEqual(['start-start||start-end', '||', '||', 'end-start||end-end']);
    h._off.add(2);
    h._fit(true);
    await expect(round).toEqual(['start-start|start-end', '|', '|', 'end-start|end-end']);
    h.setAttribute('selectable', '');
    h.table.tBodies[0].rows[2].hidden = true;
    h._sync();
    await expect(() => round().slice(0, 3)).toEqual(['start-start||start-end', '||', 'end-start||end-end']);
    await expect(() => ['focus' in h, css(td(h, 1, 0), 'border-end-start-radius')]).toEqual([true, '0px']);
  });

  test('a type that draws its value: a picture with its words for screen readers, text everywhere else; made anew when it changes', async ({ mount, user, expect }) => {
    if (!ForgoTable.types.some(t => t.name === 'drawn')) ForgoTable.defineType('drawn', { extends: 'number', say: v => `${v} of 3`, word: String, rules: { min: 0, max: 3 }, show: v => { const s = document.createElement('span'); s.innerHTML = '<forgo-icon name="star" filled></forgo-icon>'.repeat(v); return s; } });
    const h = await grid(mount, 'edit="cell" sortable', { columns: [{ key: 'n' }, { key: 's', type: 'drawn' }], rows: [{ id: 1, n: 'a', s: 1 }, { id: 2, n: 'b', s: 3 }] }), icons = r => td(h, r, 1).querySelectorAll('forgo-icon').length;
    await expect(() => [icons(0), icons(1), td(h, 0, 1).firstElementChild.getAttribute('aria-label'), h.toCSV()]).toEqual([1, 3, '1 of 3', 'N,S\r\na,1\r\nb,3']);
    await expect(h).toHaveNoA11yViolations();
    await user.click(td(h, 0, 1));
    await expect(() => document.activeElement === td(h, 0, 1)).toBe(true);        // one icon in it is no control
    await expect(clip('copy')).toBe('1');
    await user.type('2');
    await user.press('Enter');
    await expect(() => [icons(0), h.rows[0].s]).toEqual([2, 2]);
    h.query = '3';
    await expect(() => names(h)).toEqual(['b']);
  });
});
