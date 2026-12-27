import '../../src/components/code/code.js';
import { suite } from '../harness/core.js';
import { tokenizeHTML } from '../../src/components/code/highlight-html.js';
import { tokenizeCSS } from '../../src/components/code/highlight-css.js';
import { tokenizeJS } from '../../src/components/code/highlight-js.js';
import { a11yContract } from '../harness/conformance.js';
import { withClipboard, recordingClipboard } from '../harness/stubs.js';

const codeEl = h => h.shadowRoot.querySelector('code');

suite('forgo-code', api => {
  const { test } = api;
  a11yContract(api, {
    variants: { default: '<forgo-code language="js" code="const a = 1;"></forgo-code>', plain: '<forgo-code code="x" no-copy></forgo-code>' },
  });
  test('markup in a <template> is shown as source; plain text is never escaped', async ({ mount, expect }) => {
    const host = await mount(`<div>
      <forgo-code language="html"><template>
        <forgo-button disabled>Save</forgo-button>
      </template></forgo-code>
      <forgo-code language="js"><template>if (a &lt; b) go();</template></forgo-code></div>`);
    const [html, js] = host.querySelectorAll('forgo-code');
    await expect(() => html.code).toBe('<forgo-button disabled>Save</forgo-button>');
    await expect(() => js.code).toBe('if (a < b) go();');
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

  test('a highlighter’s colors are the block’s; without them, the page’s', async ({ mount, expect }) => {
    const host = await mount('<forgo-code language="js" code="let a"></forgo-code>');
    const bg = () => getComputedStyle(host.shadowRoot.querySelector('.frame')).backgroundColor;
    const fg = () => getComputedStyle(host.shadowRoot.querySelector('pre')).color;
    const [bg0, fg0] = [bg(), fg()];
    const themed = text => [document.createTextNode(text)];
    themed.colors = { background: '#102030', foreground: '#ffeedd' };
    host.highlighter = themed;
    await expect(() => [bg(), fg()]).toEqual(['rgb(16, 32, 48)', 'rgb(255, 238, 221)']);
    host.highlighter = null;
    await expect(() => [bg() === bg0, fg() === fg0]).toEqual([true, true]);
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

  /* tokenizers: the text must round-trip exactly (highlighting never changes what's copied) */
  const HTML = `<!-- note --><forgo-select aria-label="a > b" data-x='{"k":"v"}' hidden>
  <option value=1>One &amp; two</option>
</forgo-select><p style="color: red; --x: calc(1px + 2px)">x</p><script>const a = \`t \${1 + 2}\`;</script><style>a:hover{color:#fff}</style>`;
  const CSS = `/* c */ :root, a[href^="x"] { --forgo-accent: #6d9cff; margin: 0 auto !important; }
@media (min-width: 40em) { .x { background: url("a b.png"); } }`;
  const JS = `// hi
import { a } from './a.js';
const re = /a\/b[/]+/g, s = 'it\\'s', t = \`\${x.y(1)} and \${ {a: 1}.a }\`;
if (a.b?.c !== 0x1F && d ?? true) fn(n => n * 2e-3);`;

  test('tokenizers round-trip their input exactly', async ({ expect }) => {
    const join = toks => toks.map(t => t.v).join('');
    await expect(() => [join(tokenizeHTML(HTML)) === HTML, join(tokenizeCSS(CSS)) === CSS, join(tokenizeJS(JS)) === JS]).toEqual([true, true, true]);
  });

  test('tokenizers classify the essentials', async ({ expect }) => {
    const find = (toks, t) => toks.filter(x => x.t === t).map(x => x.v);
    const h = tokenizeHTML(HTML), c = tokenizeCSS(CSS), j = tokenizeJS(JS);
    await expect(() => [
      find(h, 'tag').slice(0, 2), find(h, 'attr').slice(0, 3), find(h, 'comment'), find(h, 'entity'),
      find(h, 'property').includes('color') && find(h, 'property').includes('--x'),
      find(c, 'property').includes('--forgo-accent'), find(c, 'keyword'), find(c, 'number').includes('#6d9cff'),
      find(j, 'keyword').slice(0, 3), find(j, 'comment'), find(j, 'fn'), find(j, 'string').some(s => s.startsWith('/a')),
    ]).toEqual([
      ['forgo-select', 'option'], ['aria-label', 'data-x', 'hidden'], ['<!-- note -->'], ['&amp;'], true,
      true, ['!important', '@media'], true,
      ['import', 'from', 'const'], ['// hi'], ['y', 'fn'], true,
    ]);
  });

  test('highlight: built-in tokens render as spans; the text is unchanged', async ({ mount, expect }) => {
    const host = await mount('<forgo-code language="html" highlight></forgo-code>');
    host.setAttribute('code', '<forgo-badge intent="accent">New</forgo-badge>');
    const code = () => host.shadowRoot.querySelector('code');
    await expect(() => code().querySelectorAll('.tok-tag').length).toBe(2);
    await expect(() => code().textContent).toBe('<forgo-badge intent="accent">New</forgo-badge>');
    await expect(() => getComputedStyle(code().querySelector('.tok-attr')).color !== getComputedStyle(code()).color).toBe(true);
  });

  test('highlight: a highlighter of your own wins; unknown languages stay plain', async ({ mount, expect }) => {
    const host = await mount('<forgo-code language="sh" highlight code="npm i"></forgo-code>');
    await new Promise(r => setTimeout(r, 50));
    await expect(() => host.shadowRoot.querySelectorAll('.tok').length).toBe(0);
    host.setAttribute('language', 'js');
    host.highlighter = text => { const b = document.createElement('b'); b.textContent = text; return b; };
    await expect(() => host.shadowRoot.querySelector('code b')?.textContent).toBe('npm i');
  });
});
