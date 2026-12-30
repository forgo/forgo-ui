import { heldByKey, setState, hasState } from '../../src/shared/states.js';
import { suite } from '../harness/core.js';

suite('shared/states', ({ test }) => {
  test('adds and removes a custom state; never throws', async ({ expect }) => {
    const internals = { states: new Set() };
    setState(internals, 'open', true);
    await expect(() => hasState(internals, 'open')).toBe(true);
    setState(internals, 'open', false);
    await expect(() => hasState(internals, 'open')).toBe(false);
    const broken = { get states() { throw new Error('unsupported'); } };
    await expect(() => { setState(broken, 'x', true); return hasState(broken, 'x'); }).toBe(false);
  });

  test('heldByKey: while Space is down on the button, and never after', async ({ mount, expect }) => {
    const button = await mount('<button>b</button>'), internals = { states: new Set() }, key = (type, k = ' ') => button.dispatchEvent(new KeyboardEvent(type, { key: k }));
    heldByKey(internals, button);
    const seen = [];
    for (const step of [() => key('keydown'), () => key('keyup'), () => key('keydown', 'Enter'), () => key('keydown'), () => button.dispatchEvent(new Event('blur')), () => { button.disabled = true; key('keydown'); }]) { step(); seen.push(hasState(internals, 'held')); }
    await expect(seen).toEqual([true, false, false, true, false, false]);
  });

  test('drives :state() on a real element', async ({ mount, expect }) => {
    if (!customElements.get('x-state-probe')) customElements.define('x-state-probe', class extends HTMLElement {
      constructor() { super(); this.i = this.attachInternals(); }
    });
    const el = await mount('<x-state-probe></x-state-probe>');
    setState(el.i, 'lit', true);
    await expect(() => el.matches(':state(lit)')).toBe(true);
  });
});
