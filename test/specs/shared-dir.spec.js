import { isRtl } from '../../src/shared/dir.js';
import { suite } from '../harness/core.js';

suite('shared/dir', ({ test }) => {
  test('isRtl follows inherited dir and CSS direction, through shadow roots', async ({ mount, expect }) => {
    const wrap = await mount('<div dir="rtl"><span id=a></span><div id=host></div></div><span id=b></span><p id=c style="direction:rtl"></p>');
    const host = wrap.querySelector('#host');
    const inner = host.attachShadow({ mode: 'open' }).appendChild(document.createElement('i'));
    await expect(() => [isRtl(wrap.querySelector('#a')), isRtl(inner), isRtl(document.getElementById('b')), isRtl(document.getElementById('c')), isRtl(null)])
      .toEqual([true, true, false, true, false]);
  });
});
