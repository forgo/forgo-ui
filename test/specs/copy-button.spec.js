import '../../src/components/copy-button/copy-button.js';
import { suite } from '../harness/core.js';
import { disabledContract, a11yContract } from '../harness/conformance.js';
import { withClipboard, recordingClipboard } from '../harness/stubs.js';

const btn = h => h.shadowRoot.querySelector('button');

suite('forgo-copy-button', api => {
  const { test } = api;
  a11yContract(api, {
    variants: { default: '<forgo-copy-button value="x"></forgo-copy-button>', labelled: '<forgo-copy-button value="x" label="Copy token"></forgo-copy-button>' },
    part: h => h.shadowRoot.querySelector('button'), role: 'button', name: 'Copy',
  });

  disabledContract(api, { markup: a => `<forgo-copy-button value="x" ${a}></forgo-copy-button>`, part: btn });

  test('named "Copy" (or label); copies `value`; announces and fires copy', async ({ mount, user, expect }) => {
    const host = await mount('<forgo-copy-button value="npm i forgo-ui"></forgo-copy-button>');
    await expect(btn(host)).toHaveAccessibleName('Copy');
    const clip = recordingClipboard();
    let detail;
    host.addEventListener('copy', e => { detail = e.detail; });
    await withClipboard({ writeText: clip.writeText }, async () => {
      await user.click(host);
      await expect(() => clip.texts).toEqual(['npm i forgo-ui']);
    });
    await expect(() => detail).toEqual({ text: 'npm i forgo-ui' });
    await expect(() => host.shadowRoot.querySelector('[role=status]').textContent).toBe('Copied');
    await expect(() => btn(host).classList.contains('done')).toBe(true);
  });

  test('for="id" copies an input value or element text', async ({ mount, user, expect }) => {
    await mount('<input id=key value="sk-123" aria-label="key"><forgo-copy-button for="key" label="Copy API key"></forgo-copy-button><code id=snippet>let x</code><forgo-copy-button id=c2 for="snippet"></forgo-copy-button>');
    const [a, b] = document.querySelectorAll('forgo-copy-button');
    await expect(btn(a)).toHaveAccessibleName('Copy API key');
    const clip = recordingClipboard();
    await withClipboard({ writeText: clip.writeText }, async () => {
      await user.click(a);
      await user.click(b);
      await expect(() => clip.texts).toEqual(['sk-123', 'let x']);
    });
  });

  test('failure fires copy-error and shows no success', async ({ mount, user, expect }) => {
    const host = await mount('<forgo-copy-button value="x"></forgo-copy-button>');
    let errors = 0;
    host.addEventListener('copy-error', () => errors++);
    await withClipboard({ writeText: null, exec: () => false }, async () => {
      await user.click(host);
      await expect(() => errors).toBe(1);
    });
    await expect(() => btn(host).classList.contains('done')).toBe(false);
  });

  test('repeat clicks restart the "copied" timer; it clears once', async ({ mount, user, expect }) => {
    const host = await mount('<forgo-copy-button value="x"></forgo-copy-button>');
    const btn = () => host.shadowRoot.querySelector('button');
    await withClipboard({ writeText: async () => {} }, async () => {
      await user.click(btn);
      await new Promise(r => setTimeout(r, 900));
      await user.click(btn);
      await new Promise(r => setTimeout(r, 900));
      await expect(() => btn().classList.contains('done')).toBe(true);    // 1.8s after the first click, 0.9s after the second
    });
    await expect(() => btn().classList.contains('done')).toBe(false);
  });
});
