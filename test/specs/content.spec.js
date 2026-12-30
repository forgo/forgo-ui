import '../../src/index.js';
import { suite } from '../harness/core.js';

/* Content edge cases for every component that shows author text: a very long,
   unbreakable label must stay inside a narrow container (ellipsis or wrap —
   never overflowing the layout) and still be the full accessible name. */
const LONG = 'Supercalifragilisticexpialidocious'.repeat(3);

const CASES = {
  'forgo-button': { html: `<forgo-button>${LONG}</forgo-button>`, named: h => h.shadowRoot.querySelector('button') },
  'forgo-checkbox': { html: `<forgo-checkbox>${LONG}</forgo-checkbox>`, named: h => h.shadowRoot.querySelector('[role=checkbox]') },
  'forgo-switch': { html: `<forgo-switch>${LONG}</forgo-switch>`, named: h => h.shadowRoot.querySelector('[role=switch]') },
  'forgo-select': { html: `<forgo-select aria-label="${LONG}" value="a"><option value="a">${LONG}</option></forgo-select>` },
  'forgo-segmented': { html: `<forgo-segmented aria-label="Pick" values="${LONG},B"></forgo-segmented>` },
  'forgo-badge': { html: `<forgo-badge>${LONG}</forgo-badge>` },
  'forgo-alert': { html: `<forgo-alert heading="${LONG}">${LONG}</forgo-alert>` },
  'forgo-accordion': { html: `<forgo-accordion><forgo-accordion-item heading="${LONG}">x</forgo-accordion-item></forgo-accordion>` },
  'forgo-tree': { html: `<forgo-tree aria-label="T"><forgo-tree-item>${LONG}</forgo-tree-item></forgo-tree>`, named: h => h.querySelector('forgo-tree-item') },
  'forgo-tabs-line': { html: `<forgo-tabs-line value="a"><forgo-tab value="a">${LONG}</forgo-tab><forgo-tab value="b">B</forgo-tab></forgo-tabs-line>`, named: h => h.querySelector('forgo-tab') },
  'forgo-file-drop': { html: `<forgo-file-drop aria-label="${LONG}"></forgo-file-drop>`, named: h => h.shadowRoot.querySelector('.zone') },
  'forgo-toolbar': { html: `<forgo-toolbar aria-label="T"><button>${LONG}</button></forgo-toolbar>` },
};

suite('content', ({ each }) => {
  each(Object.entries(CASES).map(([tag, c]) => ({ tag, ...c })), r => `${r.tag}: a long unbreakable label stays inside a narrow container`, async ({ mount, expect }, { tag, html, named }) => {
    const box = await mount(`<div style="width:160px; overflow:visible">${html}</div>`);
    const host = box.querySelector(tag);
    const edge = box.getBoundingClientRect().right;
    /* a scrolling strip of tabs is 3px larger than what's seen, for focus rings; tabs.spec.js checks what's in it */
    const overflowing = () => [host, ...host.shadowRoot.querySelectorAll(':not(.strip)')]
      .filter(el => el.getClientRects().length && el.getBoundingClientRect().right > edge + 1 && getComputedStyle(el).position !== 'fixed' && !el.matches(':popover-open'))
      .map(el => el === host ? tag : `${tag} ${el.localName}.${[...el.classList].join('.')}`);
    await expect(overflowing).toEqual([]);
    if (named) await expect(() => named(host)).toHaveAccessibleName(new RegExp(LONG.slice(0, 20)));
  });

  each([
    { tag: 'forgo-button', html: '<forgo-button aria-label="Close"></forgo-button>' },
    { tag: 'forgo-badge', html: '<forgo-badge></forgo-badge>' },
    { tag: 'forgo-alert', html: '<forgo-alert></forgo-alert>' },
    { tag: 'forgo-tree', html: '<forgo-tree aria-label="Empty"></forgo-tree>' },
    { tag: 'forgo-toolbar', html: '<forgo-toolbar aria-label="Empty"></forgo-toolbar>' },
    { tag: 'forgo-select', html: '<forgo-select aria-label="Nothing"></forgo-select>' },
  ], r => `${r.tag}: empty content renders without errors and audits clean`, async ({ mount, expect }, { tag, html }) => {
    const host = await mount(html);
    await expect(host).toHaveNoA11yViolations();
    await expect(() => host.isConnected && !!host.shadowRoot).toBe(true);
  });
});
