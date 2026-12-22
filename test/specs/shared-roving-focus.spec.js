import { RovingFocus } from '../../src/shared/roving-focus.js';
import { suite } from '../harness/core.js';

const key = (k, extra = {}) => ({ key: k, preventDefault() { this.prevented = true; }, ...extra });

function setup(items, opts = {}) {
  const log = [];
  const r = new RovingFocus({
    getItems: () => items,
    isDisabled: it => it.disabled,
    onHighlight: (i) => log.push(['hi', i]),
    onActivate: (it, i) => log.push(['act', i]),
    onEscape: () => log.push(['esc']),
    onTab: () => log.push(['tab']),
    ...opts,
  });
  return { r, log };
}

suite('shared/roving-focus', ({ test }) => {
  test('arrows move and wrap, skipping disabled; Home/End', async ({ expect }) => {
    const { r } = setup([{}, { disabled: true }, {}]);
    const seq = [];
    for (const k of ['ArrowDown', 'ArrowDown', 'ArrowUp', 'End', 'Home']) { r.handleKey(key(k)); seq.push(r.index); }
    await expect(() => seq).toEqual([0, 2, 0, 2, 0]);
  });

  test('wrap:false stops at the ends', async ({ expect }) => {
    const { r } = setup([{}, {}], { wrap: false });
    r.setIndex(1);
    r.handleKey(key('ArrowDown'));
    await expect(() => r.index).toBe(1);
  });

  test('Enter/Space activate enabled items; activateOnSpace:false leaves Space', async ({ expect }) => {
    const { r, log } = setup([{}, { disabled: true }]);
    r.setIndex(0); r.handleKey(key('Enter')); r.handleKey(key(' '));
    r.setIndex(1); r.handleKey(key('Enter'));
    await expect(() => log.filter(l => l[0] === 'act')).toEqual([['act', 0], ['act', 0]]);
    const s2 = setup([{}], { activateOnSpace: false });
    s2.r.setIndex(0);
    await expect(() => s2.r.handleKey(key(' '))).toBe(false);
  });

  test('Escape and Tab call back; unknown keys are not handled', async ({ expect }) => {
    const { r, log } = setup([{}]);
    const e = key('Escape');
    const handled = [r.handleKey(e), r.handleKey(key('Tab')), r.handleKey(key('x'))];
    await expect(() => [handled, e.prevented, log.filter(l => l[0] !== 'hi')]).toEqual([[true, true, false], true, [['esc'], ['tab']]]);
  });

  test('empty lists are safe; setIndex out of range highlights nothing', async ({ expect }) => {
    const { r, log } = setup([]);
    r.handleKey(key('ArrowDown')); r.handleKey(key('End'));
    r.setIndex(5);
    await expect(() => log).toEqual([['hi', -1]]);
  });
});
