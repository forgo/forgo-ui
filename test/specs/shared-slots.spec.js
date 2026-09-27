import { slotHasText, slotText } from '../../src/shared/slots.js';
import { suite } from '../harness/core.js';

suite('shared/slots', ({ test }) => {
  test('slotHasText / slotText see assigned nodes, not fallback', async ({ mount, expect }) => {
    await mount('<div id=a>  Hello   <b>world</b> </div><div id=b>   </div>');
    const slotOf = id => {
      const host = document.getElementById(id);
      const root = host.attachShadow({ mode: 'open' });
      root.innerHTML = '<slot>fallback</slot>';
      return root.querySelector('slot');
    };
    const a = slotOf('a'), b = slotOf('b');
    await expect(() => [slotHasText(a), slotText(a), slotHasText(b), slotText(b)]).toEqual([true, 'Hello world', false, '']);
  });
});
