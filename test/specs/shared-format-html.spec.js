import { formatHTML } from '../../src/shared/format-html.js';
import { suite } from '../harness/core.js';

suite('shared/format-html', ({ test }) => {
  test('block children one per line, indented; short text-only elements inline', async ({ expect }) => {
    await expect(() => formatHTML('<forgo-toolbar aria-label="T"><forgo-button>Save</forgo-button><hr><forgo-badge>New</forgo-badge></forgo-toolbar>'))
      .toBe('<forgo-toolbar aria-label="T">\n  <forgo-button>Save</forgo-button>\n  <hr>\n  <forgo-badge>New</forgo-badge>\n</forgo-toolbar>');
  });

  test('mixed text and elements: text lines and nested blocks', async ({ expect }) => {
    await expect(() => formatHTML('<forgo-tree-item value="src" expanded><forgo-icon slot="icon" name="folder"></forgo-icon>src<forgo-tree-item>a.js</forgo-tree-item></forgo-tree-item>'))
      .toBe('<forgo-tree-item value="src" expanded>\n  <forgo-icon slot="icon" name="folder"></forgo-icon>\n  src\n  <forgo-tree-item>a.js</forgo-tree-item>\n</forgo-tree-item>');
  });

  test('inline phrasing stays inline; long tags wrap one attribute per line', async ({ expect }) => {
    await expect(() => formatHTML('<p>Drop or <u>browse</u> files</p>')).toBe('<p>Drop or <u>browse</u> files</p>');
    const long = formatHTML('<forgo-slider aria-label="Fibonacci" min="1" max="89" value="13" snap="1,2,3,5,8,13,21,34,55,89" show-value></forgo-slider>', { width: 60 });
    await expect(() => long).toBe('<forgo-slider\n  aria-label="Fibonacci"\n  min="1"\n  max="89"\n  value="13"\n  snap="1,2,3,5,8,13,21,34,55,89"\n  show-value\n></forgo-slider>');
  });

  test('escaping, quoting, booleans and void elements', async ({ expect }) => {
    const src = `<div data-x='{"a":1}' title="a &amp; b" hidden>1 &lt; 2 &amp; 3<br><input value="x"></div>`;
    await expect(() => formatHTML(src, { width: 120 })).toBe(src);
  });

  test('omit drops attributes; <template> content is formatted; comments kept', async ({ expect }) => {
    const out = formatHTML('<forgo-tree tabindex="0"><template><b>x</b></template><!-- note --></forgo-tree>', { omit: (el, a) => a === 'tabindex' });
    await expect(() => out).toBe('<forgo-tree>\n  <template><b>x</b></template>\n  <!-- note -->\n</forgo-tree>');
  });

  test('idempotent, and the markup means the same after formatting', async ({ expect }) => {
    const src = `<forgo-select aria-label="Fruit" value="b">   <option value="a">Apple</option>
      <option value="b" selected>Banana split with extra toppings please</option></forgo-select><p>x</p>`;
    const once = formatHTML(src, { width: 50 });
    await expect(() => formatHTML(once, { width: 50 })).toBe(once);
    const norm = s => { const t = document.createElement('template'); t.innerHTML = s; return [...t.content.querySelectorAll('*')].map(e => e.outerHTML.replace(/\s+/g, ' ').replace(/>\s+/g, '>').replace(/\s+</g, '<')).join('|'); };
    await expect(() => norm(once)).toBe(norm(src));
  });

  test('accepts nodes and node lists; <pre> keeps its whitespace', async ({ expect }) => {
    const t = document.createElement('template');
    t.innerHTML = '<pre>a\n  b</pre><span>x</span>';
    await expect(() => formatHTML(t.content.childNodes)).toBe('<pre>\na\n  b\n</pre>\n<span>x</span>');
    /* a template's content (a DocumentFragment) is its children */
    await expect(() => formatHTML(t.content)).toBe('<pre>\na\n  b\n</pre>\n<span>x</span>');
  });

  test('a text-only <template> (a code sample) keeps its lines verbatim', async ({ expect }) => {
    const src = '<forgo-code language="js"><template>\nconst a = 1;\n  if (a) go();\n</template></forgo-code>';
    const out = formatHTML(src);
    await expect(() => out).toBe('<forgo-code language="js">\n  <template>\nconst a = 1;\n  if (a) go();\n</template>\n</forgo-code>');
    await expect(() => formatHTML(out)).toBe(out);
  });

  test('a one-rule <style> written on lines of its own stays there', async ({ expect }) => {
    await expect(formatHTML('<style>\n  .a { color: red }\n</style>')).toBe('<style>\n  .a { color: red }\n</style>');
  });

  test('<script> / <style> content is raw text: never entity-escaped', async ({ expect }) => {
    const out = formatHTML('<script>if (a < b && c) go(`?q=1&x=2`);</script><style>a > b { content: "&"; }</style><pre>a < b</pre>');
    await expect(() => out).toBe('<script>if (a < b && c) go(`?q=1&x=2`);</script>\n<style>a > b { content: "&"; }</style>\n<pre>a &lt; b</pre>');
  });

  test('attribute values keep < and > literal (only & and the quote are escaped)', async ({ expect }) => {
    await expect(() => formatHTML('<forgo-meter levels="60 <= value < 85: warn" title=\'say "hi" & go\'></forgo-meter>'))
      .toBe('<forgo-meter levels="60 <= value < 85: warn" title=\'say "hi" &amp; go\'></forgo-meter>');
  });

  test('a wrapped tag with children closes its start tag on its own line', async ({ expect }) => {
    const out = formatHTML('<forgo-select aria-label="Fruit" placeholder="Pick a fruit"><option value="a">Apple</option></forgo-select>', { width: 40 });
    await expect(() => out).toBe('<forgo-select\n  aria-label="Fruit"\n  placeholder="Pick a fruit"\n>\n  <option value="a">Apple</option>\n</forgo-select>');
    await expect(() => formatHTML(out, { width: 40 })).toBe(out);
  });
});
