import '../../src/components/code/code.js';
import { suite } from '../harness/core.js';
import { a11yContract } from '../harness/conformance.js';
import { withClipboard, recordingClipboard } from '../harness/stubs.js';

const codeEl = h => h.shadowRoot.querySelector('code');

suite('forgo-code', api => {
  const { test } = api;
  a11yContract(api, {
    variants: { default: '<forgo-code language="js" code="const a = 1;"></forgo-code>', plain: '<forgo-code code="x" no-copy></forgo-code>' },
  });
  test('source from a <template>, dedented; language label; focusable, named region', async ({ mount, expect }) => {
    const host = await mount(`<forgo-code language="js"><template>
        const x = 1;
          console.log(x);
      </template></forgo-code>`);
    await expect(() => codeEl(host).textContent).toBe('const x = 1;\n  console.log(x);');
    await expect(() => host.shadowRoot.querySelector('.lang').textContent).toBe('js');
    await expect(() => host.shadowRoot.querySelector('pre').tabIndex).toBe(0);
    await expect(() => host.shadowRoot.querySelector('pre')).toHaveAccessibleName('js code');
  });

  test('markup in the source is shown as text, never parsed', async ({ mount, expect }) => {
    const host = await mount('<forgo-code code="<img src=x onerror=window.__pwned=1>"></forgo-code>');
    await expect(() => codeEl(host).textContent).toBe('<img src=x onerror=window.__pwned=1>');
    await expect(() => host.shadowRoot.querySelector('img')).toBe(null);
  });

  test('highlighter returns nodes, appended as-is', async ({ mount, note, expect }) => {
    const host = await mount('<forgo-code language="js" code="let a = 1"></forgo-code>');
    await note('highlighter wraps keywords in <b>');
    host.highlighter = text => text.split(/(\blet\b)/).map(part => {
      if (part !== 'let') return document.createTextNode(part);
      const b = document.createElement('b'); b.textContent = part; return b;
    });
    await expect(() => codeEl(host).querySelector('b')?.textContent).toBe('let');
    await expect(() => codeEl(host).textContent).toBe('let a = 1');
  });

  test('line numbers', async ({ mount, expect }) => {
    const host = await mount('<forgo-code line-numbers code="a\nb\nc"></forgo-code>');
    await expect(() => host.shadowRoot.querySelector('.gutter').textContent).toBe('1\n2\n3');
  });

  test('copy button copies the source and confirms', async ({ mount, user, expect }) => {
    const host = await mount('<forgo-code language="sh" code="npm i forgo-ui"></forgo-code>');
    const copy = () => host.shadowRoot.querySelector('.copy');
    await expect(copy).toHaveAccessibleName('Copy code');
    const clip = recordingClipboard();
    await withClipboard({ writeText: clip.writeText }, async () => {
      await user.click(copy);
      await expect(() => clip.texts).toEqual(['npm i forgo-ui']);
    });
    await expect(() => host.shadowRoot.querySelector('[role=status]').textContent).toBe('Copied');
  });

  test('updates when its content changes', async ({ mount, note, expect }) => {
    const host = await mount('<forgo-code>one</forgo-code>');
    await note('textContent = "two"');
    host.textContent = 'two';
    await expect(() => codeEl(host).textContent).toBe('two');
  });
});
