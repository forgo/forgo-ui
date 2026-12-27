import '../../src/index.js';
import { suite } from '../harness/core.js';
import { commandTarget, sendCommand } from '../../src/shared/commands.js';

const POPUPS = {
  'forgo-popover': '<forgo-popover id="it" label="P"><button>Open</button><p>Hi</p></forgo-popover>',
  'forgo-menu': '<forgo-menu id="it"><button>Open</button><forgo-menu-item>Edit</forgo-menu-item></forgo-menu>',
  'forgo-tooltip': '<forgo-tooltip id="it" text="Hint"></forgo-tooltip>',
  'forgo-select': '<forgo-select id="it" aria-label="S"><option>A</option></forgo-select>',
  'forgo-multiselect': '<forgo-multiselect id="it" aria-label="M"><option>A</option></forgo-multiselect>',
  'forgo-tags': '<forgo-tags id="it" aria-label="T"><option>A</option></forgo-tags>',
  'forgo-creatable': '<forgo-creatable id="it" aria-label="C"></forgo-creatable>',
  'forgo-combobox': '<forgo-combobox id="it" aria-label="C"><option>A</option></forgo-combobox>',
  'forgo-date-picker': '<forgo-date-picker id="it" aria-label="D"></forgo-date-picker>',
  'forgo-time-picker': '<forgo-time-picker id="it" aria-label="T"></forgo-time-picker>',
  'forgo-datetime-picker': '<forgo-datetime-picker id="it" aria-label="M"></forgo-datetime-picker>',
  'forgo-color-swatch': '<forgo-color-swatch id="it" label="Color"></forgo-color-swatch>',
  'forgo-drawer': '<forgo-drawer id="it" modal="false" size="200" label="D"><p>Hi</p></forgo-drawer>',
  'forgo-accordion-item': '<forgo-accordion-item id="it" heading="H">Hi</forgo-accordion-item>',
};
const BUTTONS = {
  'a native button': c => `<button class="${c}" commandfor="it" command="--${c}">${c}</button>`,
  'forgo-button': c => `<forgo-button class="${c}" commandfor="it" command="--${c}">${c}</forgo-button>`,
  'forgo-icon-button': c => `<forgo-icon-button class="${c}" icon="menu" label="${c}" commandfor="it" command="--${c}"></forgo-icon-button>`,
};
const rows = Object.entries(POPUPS).flatMap(([tag, html]) => Object.entries(BUTTONS).map(([button, make]) => ({ tag, html, button, make })));
const settle = () => new Promise(r => setTimeout(r, 80));

suite('shared/commands', ({ test, each }) => {
  each(rows, r => `${r.button} shows, hides and toggles ${r.tag}`, async ({ mount, user, expect }, { html, make }) => {
    const box = await mount(`<div><div style="display:flex;gap:8px;margin-bottom:12px">${['show', 'hide', 'toggle'].map(make).join('')}</div>
      <div style="width:200px;padding-inline-start:220px">${html}</div></div>`);
    const it = box.querySelector('#it'), press = async c => { await user.click(box.querySelector(`.${c}`)); await settle(); };
    await press('toggle');
    await expect(it.open).toBe(true);
    await press('toggle');
    await expect(it.open).toBe(false);
    await press('show');
    await press('show');
    await expect(it.open).toBe(true);
    await press('hide');
    await expect(it.open).toBe(false);
  });

  test('a button with a command does not submit its form; a disabled one does nothing; Enter works', async ({ mount, user, expect }) => {
    const box = await mount(`<form><forgo-button id="b" commandfor="d" command="--show">Open</forgo-button>
      <forgo-button id="off" disabled commandfor="d" command="--show">Open</forgo-button>
      <forgo-drawer id="d" modal="false" size="100" label="D">x</forgo-drawer></form>`);
    const form = box, $ = id => document.getElementById(id);
    let submits = 0;
    form.addEventListener('submit', e => { e.preventDefault(); submits++; });
    await user.click('#off', { force: true });
    await expect($('d').open).toBe(false);
    $('b').focus();
    await user.press('Enter');
    await expect(() => $('d').open).toBe(true);
    await expect(submits).toBe(0);
  });

  test('a toggle button says whether what it is for is open, even if that comes later in the page', async ({ mount, expect }) => {
    const box = await mount('<div></div>');
    box.innerHTML = '<forgo-button commandfor="late" command="--toggle">T</forgo-button>';
    const inner = box.querySelector('forgo-button').button;
    box.insertAdjacentHTML('beforeend', '<forgo-popover id="late" label="L"><button>o</button><p>x</p></forgo-popover>');
    await expect(() => inner.getAttribute('aria-expanded')).toBe('false');
    document.getElementById('late').show();
    await expect(() => inner.getAttribute('aria-expanded')).toBe('true');
    document.getElementById('late').hide();
    await expect(() => inner.getAttribute('aria-expanded')).toBe('false');
  });

  test('modal: opened by a menu item, answered by a close event; a button inside it can close it', async ({ mount, user, expect }) => {
    await mount(`<div><forgo-menu id="menu"><button id="more">More</button><forgo-menu-item commandfor="ask" command="--show">Delete…</forgo-menu-item></forgo-menu>
      <forgo-modal id="ask" heading="Delete?"><button id="inside" commandfor="ask" command="--hide">Never mind</button></forgo-modal></div>`);
    const ask = document.getElementById('ask'), answers = [];
    ask.addEventListener('close', e => answers.push(e.detail.returnValue));
    const dialog = () => [...document.body.children].map(n => n.shadowRoot?.querySelector('dialog[open]')).find(Boolean);
    const choose = async () => { await user.click('#more'); await user.press('Enter'); await expect(() => !!dialog()).toBe(true); };
    await choose();
    await expect(ask.open).toBe(true);
    await user.click([...dialog().querySelectorAll('button')].at(-1));
    await expect(() => answers).toEqual([true]);
    await expect(ask.open).toBe(false);
    await choose();
    await user.click(dialog().querySelector('#inside'));
    await expect(() => answers).toEqual([true, false]);
  });

  test('layout sides and alerts take commands of their own', async ({ mount, user, expect }) => {
    const box = await mount(`<div style="width:400px"><div style="height:120px"><forgo-layout id="lay" fill="container"><nav slot="left">Nav</nav>
      <main><forgo-button id="side" commandfor="lay" command="--toggle-left">Side</forgo-button></main></forgo-layout></div>
      <forgo-alert id="al">Hi</forgo-alert><button id="gone" commandfor="al" command="--dismiss">Dismiss</button></div>`);
    await user.click('#side');
    await expect(() => box.querySelector('#lay').hasAttribute('left-collapsed')).toBe(true);
    await user.click('#gone');
    await expect(() => { const a = box.querySelector('#al'); return !a || a.hidden || !a.offsetHeight; }).toBe(true);
  });

  test('a forgo button passes the browser’s own commands on to a native element', async ({ mount, user, expect }) => {
    await mount(`<div><forgo-button id="b" commandfor="native" command="show-modal">Open</forgo-button>
      <dialog id="native"><forgo-button id="x" commandfor="native" command="close">Close</forgo-button></dialog></div>`);
    const d = document.getElementById('native');
    await user.click('#b');
    await expect(() => d.open).toBe(true);
    await user.click('#x');
    await expect(() => d.open).toBe(false);
  });

  test('commandForElement wins over the id; sendCommand stands in for the browser', async ({ mount, expect }) => {
    const box = await mount('<div><forgo-button commandfor="one" command="--x">b</forgo-button><p id="one"></p><p id="two"></p><dialog id="dlg"></dialog></div>');
    const b = box.querySelector('forgo-button'), [one, two] = box.querySelectorAll('p'), got = [];
    for (const p of [one, two]) p.addEventListener('command', e => got.push([p.id, e.command, e.source === b]));
    await expect(commandTarget(b)).toBe(one);
    sendCommand(b);
    b.commandForElement = two;
    sendCommand(b);
    await expect(got).toEqual([['one', '--x', true], ['two', '--x', true]]);
    b.commandForElement = box.querySelector('#dlg');
    b.command = 'show-modal';
    sendCommand(b);
    await expect(box.querySelector('#dlg').open).toBe(true);
    box.querySelector('#dlg').close();
  });
});
