import '../../src/index.js';
import { ForgoToast } from '../../src/components/toast/toast.js';
import { suite } from '../harness/core.js';
import { lifecycleContract } from '../harness/conformance.js';

const regions = () => [...document.querySelectorAll('forgo-toast')];
const $$ = (h, s) => [...h.shadowRoot.querySelectorAll(s)];
const toasts = () => regions().flatMap(r => $$(r, '.toast:not(.leaving)'));
const said = () => toasts().map(t => t.querySelector('.text').textContent);
const region = role => () => regions()[0]?.shadowRoot.querySelector(`[role=${role}]`);
const inner = n => { let a = document.activeElement; while (a?.shadowRoot?.activeElement) a = a.shadowRoot.activeElement; return n ? a === n : a; };
const wait = ms => new Promise(r => setTimeout(r, ms));

suite('forgo-toast', api => {
  const t = (name, fn) => api.test(name, async ctx => { try { await fn(ctx); } finally { ForgoToast.clear(); for (const r of regions()) r.remove(); } });
  lifecycleContract(api, {
    markup: '<forgo-toast></forgo-toast>',
    open: async ({ expect }, h) => { h.show('Hello', { duration: 0 }); await expect(() => $$(h, '.toast').length).toBe(1); }, isOpen: h => $$(h, '.toast').length > 0,
    works: async ({ expect }, h) => { h.show('Again', { duration: 0 }); await expect(() => $$(h, '.text').map(x => x.textContent)).toEqual(['Again']); },
  });

  t('they stack in the order they came, whatever they mean', async ({ expect }) => {
    for (const [text, intent] of [['one', 'danger'], ['two', 'success'], ['three', 'warn']]) ForgoToast.show(text, { intent, duration: 0 });
    await expect(() => toasts().sort((a, b) => a.getBoundingClientRect().top - b.getBoundingClientRect().top).map(x => x.textContent)).toEqual(['one', 'two', 'three']);
  });

  t('danger and warn are read out at once, the rest when there is a pause', async ({ expect }) => {
    ForgoToast.ok('Saved');
    ForgoToast.err('Failed');
    await expect(() => [region('status')()?.textContent, region('alert')()?.textContent]).toEqual(['Saved', 'Failed']);
    await expect(() => regions()[0].shadowRoot.querySelector('.stack').getAttribute('role')).toBe('region');
    await expect(() => regions()[0]).toHaveNoA11yViolations();
  });

  t('the live region is there before what it says', async ({ expect }) => {
    ForgoToast.show('Hi');
    await expect([!!region('status')(), region('status')().childElementCount]).toEqual([true, 0]);
    await expect(() => region('status')().textContent).toBe('Hi');
  });

  t('text is never markup', async ({ expect }) => {
    ForgoToast.err('<img src=x onerror="window.__pwned=1">', { heading: '<b>x</b>', action: '<i>y</i>' });
    await expect(() => said()).toEqual(['<img src=x onerror="window.__pwned=1">']);
    await expect(() => [$$(regions()[0], 'img, b, i').length, window.__pwned]).toEqual([0, undefined]);
  });

  t('goes when its time is up; the pointer on it stops the clock', async ({ user, expect }) => {
    await user.unhover();
    const brief = ForgoToast.show('Brief', { duration: 200 });
    await expect(() => said()).toEqual(['Brief']);
    await expect(() => said().length, { timeout: 2000 }).toBe(0);
    await expect(await brief.closed).toBe('time');
    await expect(() => brief.element.isConnected).toBe(false);
    const held = ForgoToast.show('Hold', { duration: 400 });
    await expect(() => held.element.isConnected).toBe(true);
    await user.hover(held.element);
    await wait(700);
    await expect(() => said()).toEqual(['Hold']);
    await user.unhover();
    await expect(() => said().length, { timeout: 2000 }).toBe(0);
  });

  t('a press closes it; 0 stays; clear() and --clear close all', async ({ mount, user, expect }) => {
    const a = ForgoToast.show('A', { duration: 0 });
    ForgoToast.show('B', { duration: 0 });
    await expect(() => said()).toEqual(['A', 'B']);
    await user.click(a.element.querySelector('.text'));
    await expect(() => said()).toEqual(['B']);
    ForgoToast.clear();
    await expect(() => said().length).toBe(0);
    regions()[0].id = 'here';
    ForgoToast.show('C', { duration: 0 });
    const button = await mount('<forgo-button commandfor="here" command="--clear">Clear</forgo-button>');
    await expect(() => said()).toEqual(['C']);
    await user.click(button);
    await expect(() => said().length).toBe(0);
  });

  t('an action: runs, closes, and is told apart from closing', async ({ user, expect }) => {
    let undone = 0;
    const m = ForgoToast.show('Album deleted', { action: 'Undo', onAction: () => undone++ });
    await expect(() => m.element.isConnected).toBe(true);
    await user.click(m.element.querySelector('.text'));          // with something to choose, only its buttons count
    await expect(() => said()).toEqual(['Album deleted']);
    await user.click(m.element.querySelector('.action'));
    await expect(() => [undone, said().length]).toEqual([1, 0]);
    await expect(await m.closed).toBe('action');
  });

  t('one that is showing can say something else', async ({ user, expect }) => {
    await user.unhover();
    const m = ForgoToast.show('Saving…', { loading: true });
    await expect(() => !!m.element.querySelector('.ring') && m.element.isConnected).toBe(true);
    m.update('No connection', { intent: 'danger', duration: 0 });
    await expect(() => [said(), !!m.element.querySelector('.ring'), !!m.element.querySelector('.icon svg'), region('alert')().contains(m.element)]).toEqual([['No connection'], false, true, true]);
    m.update('Saved', { intent: 'success', duration: 200 });
    await expect(() => said().length, { timeout: 2000 }).toBe(0);
  });

  t('by keyboard: F8 goes there, Escape closes and goes on, then back to where you were', async ({ mount, user, expect }) => {
    const at = await mount('<button>Here</button>');
    const [a, b] = [ForgoToast.show('A', { duration: 0 }), ForgoToast.show('B', { duration: 300, action: 'Undo' })];
    await expect(() => said()).toEqual(['A', 'B']);
    await user.click(at);
    await user.press('F8');
    await expect(() => inner(b.element)).toBe(true);
    await wait(500);
    await expect(() => said()).toEqual(['A', 'B']);                // the focus stops the clock
    await user.press('Tab');
    await expect(() => inner(b.element.querySelector('.action'))).toBe(true);
    await user.press('Escape');
    await expect(() => [said(), inner(a.element)]).toEqual([['A'], true]);
    await user.press('Escape');
    await expect(() => [said().length, document.activeElement === at]).toEqual([0, true]);
  });

  t('at most `max`: the oldest leaves, but never one that stays until closed', async ({ mount, expect }) => {
    await mount('<forgo-toast max="2"></forgo-toast>');
    ForgoToast.show('stays', { duration: 0 });
    for (const x of ['a', 'b', 'c']) ForgoToast.show(x, { duration: 9000 });
    await expect(() => said()).toEqual(['stays', 'c']);
  });

  api.each(['top-start', 'top', 'top-end', 'bottom-start', 'bottom', 'bottom-end'].flatMap(place => ['ltr', 'rtl'].map(dir => ({ place, dir }))), r => `shows at the ${r.place} (${r.dir}), using the page's own element`, async ({ mount, expect }, { place, dir }) => {
    const h = await mount(`<div dir="${dir}"><forgo-toast placement="${place}"></forgo-toast></div>`).then(w => w.firstElementChild);
    ForgoToast.show('Here', { duration: 0 });
    await expect(() => {
      const r = $$(h, '.toast')[0]?.getBoundingClientRect();
      if (!r) return null;
      const left = r.left, right = document.documentElement.clientWidth - r.right, side = Math.abs(left - right) < 20 ? '' : (left < right) === (dir === 'ltr') ? '-start' : '-end';
      return (r.top < innerHeight - r.bottom ? 'top' : 'bottom') + side;
    }).toBe(place);
  });

  t('over an open modal it can be seen and pressed, and stays when the modal closes', async ({ mount, user, expect }) => {
    const box = await mount('<div><forgo-toast placement="bottom"></forgo-toast><dialog style="padding:40px"><button>In</button> words</dialog></div>'), dialog = box.querySelector('dialog');
    dialog.showModal();
    let undone = 0;
    const m = ForgoToast.show('In front', { duration: 0, action: 'Undo', onAction: () => undone++ }), n = ForgoToast.show('Stays', { duration: 0 });
    await expect(() => dialog.querySelector('forgo-toast')?.getAttribute('placement')).toBe('bottom');
    await expect(() => m.element.isConnected && getComputedStyle(m.element).opacity).toBe('1');
    await user.click(m.element.querySelector('.action'));
    await expect(() => undone).toBe(1);
    dialog.close();
    await expect(() => [dialog.querySelector('forgo-toast'), said(), regions()[0].shadowRoot.contains(n.element)]).toEqual([null, ['Stays'], true]);
  });

  t('from one of our own modals too', async ({ expect }) => {
    const { ForgoConfirm } = await import('../../src/components/modal/modal.js');
    const answer = ForgoConfirm.show('Sure?');
    ForgoToast.show('Hello', { duration: 0 });
    const host = [...document.body.children].find(n => n.shadowRoot?.querySelector('dialog'));
    await expect(() => host.shadowRoot.querySelector('forgo-toast')?.shadowRoot.querySelector('.text')?.textContent).toBe('Hello');
    [...host.shadowRoot.querySelectorAll('.actions button')][0].click();
    await answer;
    await expect(() => said()).toEqual(['Hello']);
  });
});
