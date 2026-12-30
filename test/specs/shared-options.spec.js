import { readOptions, observeOptions, splitList } from '../../src/shared/options.js';
import { suite } from '../harness/core.js';

suite('shared/options', ({ test }) => {
  test('readOptions: value, label rule, disabled, authored selected, description', async ({ mount, expect }) => {
    const host = await mount(`<div>
      <option value="a">  Apple   pie </option>
      <option value="b" label="Banana" selected>ignored text</option>
      <option disabled description="Out of season">Cherry</option>
      <optgroup><option value="d"></option></optgroup>
    </div>`);
    await expect(() => readOptions(host).map(({ el, ...o }) => o)).toEqual([
      { value: 'a', label: 'Apple pie', disabled: false, selected: false, description: '', keywords: '', intent: '', color: '', icon: '', group: '' },
      { value: 'b', label: 'Banana', disabled: false, selected: true, description: '', keywords: '', intent: '', color: '', icon: '', group: '' },
      { value: 'Cherry', label: 'Cherry', disabled: true, selected: false, description: 'Out of season', keywords: '', intent: '', color: '', icon: '', group: '' },
      { value: 'd', label: 'd', disabled: false, selected: false, description: '', keywords: '', intent: '', color: '', icon: '', group: '' },
    ]);
    await expect(() => readOptions(host, { direct: true }).length).toBe(3);
  });

  test('observeOptions: one batched call per burst of option changes; stop()', async ({ mount, expect }) => {
    const host = await mount('<div><option value="a">A</option></div>');
    let calls = 0;
    const stop = observeOptions(host, () => calls++);
    host.insertAdjacentHTML('beforeend', '<option value="b">B</option><option value="c">C</option>');
    host.querySelector('option').textContent = 'Aa';
    await expect(() => calls).toBe(1);
    host.querySelector('option').setAttribute('disabled', '');
    await expect(() => calls).toBe(2);
    stop();
    host.querySelector('option').remove();
    await new Promise(r => setTimeout(r, 20));
    await expect(() => calls).toBe(2);
  });

  test('splitList keeps commas inside parentheses', async ({ expect }) => {
    await expect(() => [splitList('a, b ,, c'), splitList('#f00, rgb(0, 0, 0 / 50%), teal'), splitList(null)])
      .toEqual([['a', 'b', 'c'], ['#f00', 'rgb(0, 0, 0 / 50%)', 'teal'], []]);
  });
});
