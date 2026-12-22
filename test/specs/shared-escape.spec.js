import { esc } from '../../src/shared/escape.js';
import { suite } from '../harness/core.js';

suite('shared/escape', ({ test }) => {
  test('escapes markup and quotes; numbers and nullish', async ({ expect }) => {
    await expect(() => [esc('<b a="1">&\'x\'</b>'), esc(0), esc(42), esc(null), esc(undefined), esc('')])
      .toEqual(['&lt;b a=&quot;1&quot;&gt;&amp;&#39;x&#39;&lt;/b&gt;', '0', '42', '', '', '']);
  });

  test('an escaped string is inert as HTML text and as an attribute value', async ({ mount, expect }) => {
    const evil = '"><img src=x onerror=alert(1)>';
    const host = await mount(`<div title="${esc(evil)}">${esc(evil)}</div>`);
    await expect(() => [host.querySelector('img'), host.title, host.textContent]).toEqual([null, evil, evil]);
  });
});
