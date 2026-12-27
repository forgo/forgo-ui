import '../../src/index.js';
import { suite } from '../harness/core.js';
import { a11yContract, focusFlowContract, lifecycleContract } from '../harness/conformance.js';

const ROWS = [['1042', 'Ada', '€21.00'], ['1043', 'Grace', '€1,204.50'], ['999', 'Alan', '€3']];
const T = (a = '', { rows = ROWS, head = ['Order', 'Customer', 'Total'], foot = '', caption = '<caption>Orders</caption>' } = {}) =>
  `<forgo-table ${a}><table>${caption}<thead><tr>${head.map(h => `<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody>${foot}</table></forgo-table>`;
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
  const COLS = [{ key: 'who', label: 'Name' }, { key: 'city', label: 'City' }, { key: 'age', label: 'Age' }, { key: 'born', label: 'Born' }];
  const code = async (mount, attrs, more = {}) => { const h = await mount(`<forgo-table ${attrs}></forgo-table>`); Object.assign(h, { columns: COLS, rows: PEOPLE, ...more }); await settle(); return h; };
  const seen = h => [...h.table.tBodies[0].rows].filter(r => !r.hidden && !r.classList.contains('forgo-detail')), names = h => seen(h).map(r => [...r.cells].find(c => !c.classList.contains('forgo-lead')).textContent);
  const $ = (h, s) => h.shadowRoot.querySelector(s), box = (h, i) => seen(h)[i].querySelector('.forgo-lead > input'), foot = h => $(h, '.count').textContent;
  const inner = () => { let a = document.activeElement; while (a?.shadowRoot?.activeElement) a = a.shadowRoot.activeElement; return a; };

  lifecycleContract(api, { markup: T('sortable filterable resizable selectable'), open: async ({ user }, h) => user.click(th(h, 2).querySelector('.forgo-filter')), isOpen: h => $(h, '.panel').classList.contains('open') });

  test('search: words in any order, whatever the accents; it says how many; nothing found offers a way back', async ({ mount, user, expect }) => {
    const h = await code(mount, 'searchable');
    await user.click($(h, '.tools input'));
    await user.type('krakow ada');
    await expect(() => [names(h), foot(h)]).toEqual([['Ada 9', 'Ada 21', 'Ada 33', 'Ada 45', 'Ada 57'], '5 rows (60 in all)']);
    await user.type('zz');
    await expect(() => [names(h).length, $(h, '.nothing p').textContent, h.matches(':state(empty)')]).toEqual([0, 'Nothing found.', true]);
    await user.click($(h, '.nothing button'));
    await expect(() => [names(h).length, h.query, inner() === $(h, '.tools input')]).toEqual([60, '', true]);
    const own = await mount(T('searchable query="gra"'));
    await expect(() => names(own)).toEqual(['1043']);
    own.query = '';
    await expect(() => names(own)).toEqual(['1042', '1043', '999']);
  });

  each(['', 'variant="outline"', 'striped', 'selectable'].flatMap(a => ['ltr', 'rtl'].map(dir => ({ a, dir }))), r => `with a filter or without, a heading starts where its column does (${r.a || 'plain'}, ${r.dir})`, async ({ mount, expect }, { a, dir }) => {
    const start = n => { const r = document.createRange(); r.selectNodeContents(n); const b = r.getBoundingClientRect(); return dir === 'rtl' ? b.right : b.left; };
    for (const more of ['', 'sortable', 'sortable filterable', 'filterable']) {
      const h = await mount(`<div dir="${dir}" style="width:600px">${T(`${a} ${more}`)}</div>`).then(w => w.firstElementChild), word = i => [...(th(h, i).querySelector('.forgo-sort') ?? th(h, i)).childNodes].find(n => n.nodeType === 3 && n.data.trim());
      const cells = [...h.table.tBodies[0].rows[0].cells].filter(c => !c.classList.contains('forgo-lead'));
      await expect(() => [more, Math.abs(start(word(1)) - start(cells[1])) < 1]).toEqual([more, true]);
      h.setAttribute('column-types', 'text');
      await expect(() => [more, Math.abs(start(word(0)) - start(cells[0])) < 1]).toEqual([more, true]);
    }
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

  focusFlowContract(api, { markup: '<forgo-table filterable><table><thead><tr><th>A</th></tr></thead><tbody><tr><td>x</td></tr></tbody></table></forgo-table>', open: async ({ user, expect }, h) => { await user.click(th(h, 0).querySelector('.forgo-filter')); await expect(() => $(h, '.panel').classList.contains('open')).toBe(true); }, isOpen: () => $(document.querySelector('forgo-table'), '.panel').classList.contains('open') });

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
    await expect(() => [names(h).length, foot(h), $(h, '.more').hidden]).toEqual([10, '10 of 60 rows', false]);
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
    await user.click($(h, '.tools input'));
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
    await expect(() => c.table.querySelector('.forgo-detail').textContent).toBe('About Ada 1');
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
    const h = await mount(`<div style="width:600px">${T('resizable sortable')}</div>`).then(w => w.firstElementChild), size = i => th(h, i).querySelector('.forgo-size'), wide = i => th(h, i).offsetWidth, was = wide(0);
    await user.drag(size(0), { x: 60, y: 0 });
    await expect(() => [Math.abs(wide(0) - was - 60) <= 2, h.matches(':state(sized)'), h.matches(':state(scrolls)')]).toEqual([true, true, true]);
    button(h, 1).focus();
    const now = wide(1);
    await user.press('Shift+ArrowRight');
    await expect(() => wide(1) - now).toBe(16);
    await expect(() => [size(1).getAttribute('role'), size(1).getAttribute('aria-label'), size(1).tabIndex]).toEqual(['separator', 'Width of Customer', -1]);
    await expect(h).toHaveNoA11yViolations();
  });

  test('everything at once still adds up', async ({ mount, expect }) => {
    const h = await code(mount, 'selectable sortable filterable resizable reorderable searchable page-size="10" sticky="both" striped narrow="hide"', { detail: r => r.who });
    await expect(h).toHaveNoA11yViolations();
    await expect(() => [names(h).length, h.table.tHead.rows[0].cells.length, seen(h)[0].cells.length]).toEqual([10, 5, 5]);
    h.toggleRow(PEOPLE[1], true);
    h.selected = [2];
    await expect(() => [h.table.querySelectorAll('.forgo-detail').length, box(h, 1).checked]).toEqual([1, true]);
  });
});
