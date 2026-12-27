import '../../src/components/command/command.js';
import '../../src/components/button/button.js';
import '../../src/components/drawer/drawer.js';
import { suite } from '../harness/core.js';
import { a11yContract, lifecycleContract } from '../harness/conformance.js';

const OPTIONS = `<optgroup label="Pages"><option value="orders">Orders</option><option value="cafe">Café menu</option></optgroup>
  <optgroup label="Actions"><option value="new" description="Opens the form">New order</option><option value="off" disabled>Old orders</option></optgroup>`;
const markup = (attrs = '', options = OPTIONS) => `<button id="opener">Open</button><forgo-command shortcut="ctrl+k" ${attrs}>${options}</forgo-command>`;
const it = () => document.querySelector('forgo-command');
const q = s => it().shadowRoot.querySelector(s), all = s => [...it().shadowRoot.querySelectorAll(s)];
const rows = () => all('[role=option]').map(r => r.querySelector('.match-text').textContent);
const active = () => q('[aria-selected=true] .match-text')?.textContent;

async function open({ mount, user, expect }, attrs, options) {
  await mount(markup(attrs, options));
  document.getElementById('opener').focus();
  await user.press('Control+k');
  await expect(() => it().open).toBe(true);
}

suite('forgo-command', api => {
  const { test } = api;
  a11yContract(api, { variants: { closed: markup() } });
  lifecycleContract(api, {
    markup: `<forgo-command shortcut="ctrl+k">${OPTIONS}</forgo-command>`,
    open: async ({ expect }, host) => { host.show(); await expect(() => host.open).toBe(true); },
    isOpen: host => host.open,
  });

  test('the shortcut opens it on the field, and closes it; focus returns; audits clean', async ctx => {
    const { user, expect } = ctx;
    await open(ctx);
    await expect(() => q('.field') === it().shadowRoot.activeElement).toBe(true);
    await expect(() => q('dialog')).toHaveNoA11yViolations();
    await expect(() => q('.field')).toHaveRole('combobox');
    await user.press('Control+k');
    await expect(() => it().open).toBe(false);
    await expect(() => document.activeElement.id).toBe('opener');
  });

  test('type, arrows, Enter: the best first, groups together, disabled skipped, one pick event', async ctx => {
    const { user, expect } = ctx;
    await open(ctx);
    const picked = [];
    it().addEventListener('pick', e => picked.push([e.detail.value, e.detail.newTab]));
    await expect(rows).toEqual(['Orders', 'Café menu', 'New order', 'Old orders']);
    await expect(active).toBe('Orders');
    await user.type('order');
    await expect(rows).toEqual(['Orders', 'New order', 'Old orders']);
    await user.press('ArrowDown');
    await expect(active).toBe('New order');
    await user.press('ArrowDown');
    await expect(active).toBe('Orders');                        // past the disabled one, round again
    await user.press('ArrowUp');
    await user.press('Enter');
    await expect(picked).toEqual([['new', false]]);
    await expect(() => it().open).toBe(false);
    await user.press('Control+k');
    await expect(() => q('.field').value).toBe('');             // a fresh start
    await user.type('CAFE');
    await expect(rows).toEqual(['Café menu']);
    await user.type('zzz');
    await expect(() => q('.message').textContent).toBe('Nothing found.');
    await user.press('Enter');
    await expect(picked.length).toBe(1);
    await user.press('Escape');
    await expect(() => it().open).toBe(false);
  });

  test('shortcut: another key, or none; a letter by itself not while typing', async ({ mount, user, expect }) => {
    await mount(`<input id="field"><button id="b">b</button><forgo-command shortcut="/">${OPTIONS}</forgo-command>`);
    await expect(it().shortcutLabel).toBe('/');
    document.getElementById('field').focus();
    await user.press('/');
    await expect(() => [it().open, document.getElementById('field').value]).toEqual([false, '/']);
    document.getElementById('b').focus();
    await user.press('/');
    await expect(() => it().open).toBe(true);
    await expect(() => q('.field').value).toBe('');
    await user.press('Escape');
    it().setAttribute('shortcut', 'none');
    await user.press('/');
    await expect(() => it().open).toBe(false);
    it().removeAttribute('shortcut');
    await expect(/^(⌘K|Ctrl\+K)$/.test(it().shortcutLabel)).toBe(true);
  });

  test('a page that handled the key first keeps it', async ({ mount, user, expect }) => {
    await mount(markup());
    const b = document.getElementById('opener');
    b.addEventListener('keydown', e => e.preventDefault());
    b.focus();
    await user.press('Control+k');
    await expect(() => it().open).toBe(false);
  });

  test('a source: asked after a pause, the late answer dropped, errors shown', async ctx => {
    const { user, expect } = ctx;
    await open(ctx, 'debounce="10"', '');
    const asked = [];
    it().source = async query => { asked.push(query); await new Promise(r => setTimeout(r, query === 'a' ? 200 : 10)); if (query === 'abx') throw new Error('no'); return [{ value: query, label: `Found ${query}` }]; };
    await user.type('a');
    await new Promise(r => setTimeout(r, 40));
    await user.type('b');
    await expect(rows).toEqual(['Found ab']);
    await new Promise(r => setTimeout(r, 250));
    await expect(rows).toEqual(['Found ab']);
    await user.type('x');
    await expect(() => q('.message').textContent).toMatch(/went wrong/);
  });

  test('an option can send a command, and pick can stop it; a click outside closes', async ({ mount, user, expect }) => {
    await mount(`<forgo-button id="go" commandfor="cmd" command="--show">Search</forgo-button><forgo-drawer id="d" modal="false" label="D">x</forgo-drawer>
      <forgo-command id="cmd" shortcut="none"><option commandfor="d" command="--show">Settings</option></forgo-command>`);
    const drawer = document.getElementById('d');
    const stop = e => e.preventDefault();
    it().addEventListener('pick', stop);
    await user.click('#go');
    await expect(() => it().open).toBe(true);
    await user.click(() => q('[role=option]'));
    await expect(() => [it().open, drawer.open]).toEqual([false, false]);
    it().removeEventListener('pick', stop);
    it().show();
    await user.press('Enter');
    await expect(() => drawer.open).toBe(true);
    drawer.hide();
    it().show();
    const r = q('dialog').getBoundingClientRect();
    await user.click(() => q('dialog'), { force: true, position: { x: r.width / 2, y: r.height + 40 } });
    await expect(() => it().open).toBe(false);
  });

  test('options in the page stay live; setOptions wins; a limit', async ctx => {
    const { expect } = ctx;
    await open(ctx, 'limit="2"');
    await expect(rows).toEqual(['Orders', 'Café menu']);
    it().querySelector('option').textContent = 'All orders';
    await expect(rows).toEqual(['All orders', 'Café menu']);
    it().setOptions(['One', { value: '2', label: 'Two', group: 'More' }]);
    await expect(rows).toEqual(['One', 'Two']);
  });

  test('found by first letters, other words, and words in any order; the name itself wins', async ctx => {
    const { user, expect } = ctx;
    await open(ctx, '', '<option>Ship orders</option><option>Soap</option><option keywords="dark light, colors">Theme</option><option>Print the packing slips</option>');
    const find = async text => { q('.field').value = ''; await user.type(text); };
    await find('so');
    await expect(rows).toEqual(['Soap', 'Ship orders']);
    await find('dark');
    await expect(rows).toEqual(['Theme']);
    await find('slips print');
    await expect(rows).toEqual(['Print the packing slips']);
  });

  test('a list inside a list: in, back with Backspace or Escape, and pick says the way', async ctx => {
    const { user, expect } = ctx;
    await ctx.mount('<datalist id="themes"><option>Midnight</option><option>Porcelain</option></datalist>');
    document.body.append(...document.querySelectorAll('#themes'));
    try {
      await open(ctx, '', '<option>Orders</option><option value="theme" list="themes">Change theme…</option>');
      const picks = [];
      it().addEventListener('pick', e => picks.push([e.detail.value, e.detail.path.map(o => o.value)]));
      await user.type('cha');
      await user.press('Enter');
      await expect(() => [rows(), q('.level').textContent, q('.field').getAttribute('aria-label'), q('.field').value]).toEqual([['Midnight', 'Porcelain'], 'Change theme', 'Change theme', '']);
      await expect(q('dialog')).toHaveNoA11yViolations();
      await user.press('Backspace');
      await expect(() => [rows(), q('.field').value, q('.level').hidden, active()]).toEqual([['Change theme…'], 'cha', true, 'Change theme…']);
      await user.press('Enter');
      await user.press('Escape');
      await expect(() => [it().open, rows()]).toEqual([true, ['Change theme…']]);
      await user.press('Enter');
      await user.click(() => q('.level'));
      await expect(() => [rows(), it().shadowRoot.activeElement === q('.field')]).toEqual([['Change theme…'], true]);
      await user.press('Enter');
      await user.type('por');
      await user.press('Enter');
      await expect(() => [picks, it().open]).toEqual([[['Porcelain', ['theme']]], false]);
      await user.press('Control+k');
      await expect(() => [rows().length, q('.level').hidden]).toEqual([2, true]);          // a fresh start
    } finally { document.getElementById('themes').remove(); }
  });

  test('from code a list is options or a function that finds them', async ctx => {
    const { user, expect } = ctx;
    await open(ctx, 'debounce="0"', '');
    it().setOptions([{ value: 'a', label: 'People…', list: ['Ada', 'Grace'] }, { value: 'b', label: 'Cities…', list: async query => ['Oslo', 'Lima'].filter(c => c.toLowerCase().includes(query)) }]);
    await user.press('Enter');
    await expect(rows).toEqual(['Ada', 'Grace']);
    await user.press('Escape');
    await user.press('ArrowDown');
    await user.press('Enter');
    await expect(rows).toEqual(['Oslo', 'Lima']);
    await user.type('li');
    await expect(rows).toEqual(['Lima']);
  });

  test('icons in one column; a shortcut shows, and works while it is closed, but not while typing', async ({ mount, user, expect }) => {
    await mount(`<input id="field"><button id="b">b</button><forgo-command shortcut="none"><option value="new" icon="plus" shortcut="n">New</option><option value="save" shortcut="ctrl+e">Save</option></forgo-command>`);
    const picks = [];
    it().addEventListener('pick', e => picks.push(e.detail.value));
    document.getElementById('field').focus();
    await user.press('n');
    await expect(() => [picks, document.getElementById('field').value]).toEqual([[], 'n']);
    await user.press('Control+e');
    document.getElementById('b').focus();
    await user.press('n');
    await expect(() => [picks, it().open]).toEqual([['save', 'new'], false]);
    it().querySelector('option').setAttribute('shortcut', 'm');
    await new Promise(r => setTimeout(r));
    await user.press('m');
    await expect(() => picks.length).toBe(3);
    it().show();
    await expect(() => all('[role=option]').map(r => [r.getAttribute('aria-keyshortcuts'), !!r.querySelector('.icon svg'), r.querySelector('kbd:last-child').textContent])).toEqual([['M', true, 'M'], ['Control+E', false, 'E']]);
    await expect(() => { const [a, b] = all('.match-text').map(n => n.getBoundingClientRect().left); return Math.abs(a - b) < 0.5; }).toBe(true);
  });

  test('recent: what was picked last comes first, also in a new page', async ctx => {
    const { user, expect } = ctx;
    localStorage.removeItem('forgo-command:spec');
    try {
      await open(ctx, 'recent="spec"');
      await expect(() => all('.group').map(g => g.textContent)).toEqual(['Pages', 'Actions']);
      await user.type('new');
      await user.press('Enter');
      it().show();
      await expect(() => [all('.group').map(g => g.textContent), rows()]).toEqual([['Recent', 'Pages', 'Actions'], ['New order', 'Orders', 'Café menu', 'Old orders']]);
      await user.press('Escape');
      const again = await ctx.mount(markup('recent="spec"')).then(() => [...document.querySelectorAll('forgo-command')].at(-1));
      again.show();
      await expect(() => again.shadowRoot.querySelector('[role=option] .match-text').textContent).toBe('New order');
      again.hide();
    } finally { localStorage.removeItem('forgo-command:spec'); }
  });

  test('source-mode=add: the page\'s options at once, the server\'s after them, and the chosen row stays', async ctx => {
    const { user, expect } = ctx;
    await open(ctx, 'source-mode="add" debounce="10"');
    let answer;
    it().source = () => new Promise(done => { answer = done; });
    await user.type('or');
    await expect(rows).toEqual(['Orders', 'New order', 'Old orders']);
    await user.press('ArrowDown');
    await expect(() => [active(), q('dialog').getAttribute('aria-busy'), !!answer]).toEqual(['New order', 'true', true]);
    await expect(() => q('.busy').checkVisibility()).toBe(true);
    answer([{ value: 'x', label: 'Order 1042', group: 'Found' }, { value: 'orders', label: 'Twice' }]);
    await expect(() => [rows(), active(), q('dialog').getAttribute('aria-busy')]).toEqual([['Orders', 'New order', 'Old orders', 'Order 1042'], 'New order', 'false']);
    await expect(() => q('.busy').checkVisibility()).toBe(false);
  });
});
