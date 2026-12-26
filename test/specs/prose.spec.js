import '../../src/index.js';
import { STOPS } from '../../src/components/prose/prose.js';
import { suite } from '../harness/core.js';
import { a11yContract } from '../harness/conformance.js';

const css = (el, name) => getComputedStyle(el).getPropertyValue(name);
suite('forgo-prose', api => {
  const { test, each } = api;
  a11yContract(api, { variants: { article: '<forgo-prose><h2>Bread</h2><p>Flour and <a href="#x">water</a>.</p><ul><li>Salt</li></ul></forgo-prose>' }, focusVisible: false });

  test('sets what is in it, and nothing outside it', async ({ mount, expect }) => {
    const box = await mount('<div><h2 id=out>Out</h2><p id=outp>Out</p><forgo-prose><h2 id=in>In</h2><p>P</p></forgo-prose></div>');
    const out = box.querySelector('#out'), size = css(out, 'font-size'), margin = css(box.querySelector('#outp'), 'margin-top');
    const bare = document.createElement('h2');
    box.querySelector('forgo-prose').remove();
    box.append(bare);
    await expect(() => [css(out, 'font-size'), css(box.querySelector('#outp'), 'margin-top')]).toEqual([size, margin]);
    box.insertAdjacentHTML('beforeend', '<forgo-prose><h2 id=in>In</h2></forgo-prose>');
    await expect(() => css(box.querySelector('#in'), 'font-size') !== css(out, 'font-size') || css(box.querySelector('#in'), 'margin-top') !== css(out, 'margin-top')).toBe(true);
  });

  test('stops at a component inside it, and at .not-prose', async ({ mount, expect }) => {
    const box = await mount('<div><p id=plain>x</p><forgo-prose style="--forgo-prose-link-fg: rgb(1, 2, 3)"><p><a id=a href="#x">in</a></p><forgo-alert heading="H"><a id=b href="#x">in an alert</a></forgo-alert><div class="not-prose"><a id=c href="#x">not</a></div></forgo-prose></div>');
    await expect(() => ['a', 'b', 'c'].map(id => css(box.querySelector(`#${id}`), 'color') === 'rgb(1, 2, 3)')).toEqual([true, false, false]);
    /* yet it stands off from the text around it, on a page that resets margins too */
    const reset = document.head.appendChild(Object.assign(document.createElement('style'), { textContent: '* { margin: 0 }' }));
    await expect(() => parseFloat(css(box.querySelector('forgo-alert'), 'margin-top')) > 8).toBe(true);
    reset.remove();
  });

  test('knows every component of ours that holds your HTML', async ({ expect }) => {
    const manifest = await (await fetch('../custom-elements.json')).json();
    const holding = manifest.modules.flatMap(m => m.declarations ?? []).filter(d => d.tagName && (d.slots ?? []).length && d.tagName !== 'forgo-prose').map(d => d.tagName);
    await expect(holding.filter(t => !STOPS.includes(t))).toEqual([]);
  });

  test('works in someone\'s shadow DOM, and takes its sheet away with it', async ({ mount, expect }) => {
    const host = await mount('<div></div>'), root = host.attachShadow({ mode: 'open' });
    root.innerHTML = '<forgo-prose><p>One <a href="#x" style="">link</a></p></forgo-prose>';
    await expect(() => [css(root.querySelector('a'), 'text-decoration-line'), root.adoptedStyleSheets.length]).toEqual(['underline', 1]);
    root.innerHTML = '';
    await expect(() => root.adoptedStyleSheets.length).toBe(0);
  });

  test('measure and size, live; a class of yours wins', async ({ mount, expect }) => {
    const h = await mount('<forgo-prose measure="20" style="width:900px"><p>Words and words and words and words and words and words.</p></forgo-prose>'), p = h.firstElementChild;
    const narrow = p.getBoundingClientRect().width;
    h.setAttribute('measure', '300px');
    await expect(() => p.getBoundingClientRect().width).toBe(300);
    await expect(narrow < 300).toBe(true);
    h.setAttribute('measure', 'none');
    await expect(() => p.getBoundingClientRect().width).toBe(900);
    const before = parseFloat(css(p, 'font-size'));
    h.setAttribute('size', 'sm');
    await expect(() => parseFloat(css(p, 'font-size')) < before).toBe(true);
    const s = await mount('<style>.mine { margin-top: 77px }</style>');
    p.after(Object.assign(document.createElement('p'), { className: 'mine', textContent: 'x' }));
    document.body.append(s);
    await expect(() => css(p.nextSibling, 'margin-top')).toBe('77px');
    s.remove();
  });

  each(['h1', 'h2', 'h3', 'p', 'ul', 'blockquote', 'pre', 'table'].map(tag => ({ tag })), r => `the first ${r.tag} starts at the top, the last ends at the bottom`, async ({ mount, expect }, { tag }) => {
    const inner = { ul: '<li>x</li>', table: '<tr><td>x</td></tr>', pre: '<code>x</code>' }[tag] ?? 'x';
    const h = await mount(`<forgo-prose><${tag}>${inner}</${tag}></forgo-prose>`), r = h.getBoundingClientRect(), i = h.firstElementChild.getBoundingClientRect();
    await expect([Math.round(i.top - r.top), Math.round(r.bottom - i.bottom)]).toEqual([0, 0]);
  });
});
