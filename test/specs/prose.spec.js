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

  test('in a forgo-table, what is in a cell is prose, and the cell is the table\'s', async ({ mount, expect }) => {
    const T = '<forgo-table><table><tbody><tr><td><a href="#x">a</a></td><td>b</td></tr></tbody></table></forgo-table>';
    const box = await mount(`<div><forgo-prose style="--forgo-prose-link-fg: rgb(1, 2, 3)">${T}</forgo-prose>${T}</div>`), [a, b] = box.querySelectorAll('td:first-child');
    await expect(() => css(a.firstChild, 'color')).toBe('rgb(1, 2, 3)');
    await expect(() => ['padding-top', 'padding-right', 'border-bottom-width', 'vertical-align', 'background-color'].map(p => css(a, p))).toEqual(['padding-top', 'padding-right', 'border-bottom-width', 'vertical-align', 'background-color'].map(p => css(b, p)));
  });

  test('knows every component of ours that holds your HTML', async ({ expect }) => {
    const manifest = await (await fetch('../custom-elements.json')).json();
    const holding = manifest.modules.flatMap(m => m.declarations ?? []).filter(d => d.tagName && (d.slots ?? []).length && !['forgo-prose', 'forgo-table'].includes(d.tagName)).map(d => d.tagName);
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

  const sample = async name => (await fetch(new URL(`../fixtures/prose/${name}.html`, import.meta.url))).text();
  const top = el => parseFloat(css(el, 'margin-top'));
  each(['github', 'wordpress', 'pandoc'].flatMap(name => ['ltr', 'rtl'].map(dir => ({ name, dir }))), r => `what ${r.name} gives: evenly spaced, more above a heading, nothing sticks out (${r.dir})`, async ({ mount, expect }, { name, dir }) => {
    const h = await mount(`<div dir="${dir}" style="width:360px"><forgo-prose>${await sample(name)}</forgo-prose></div>`).then(w => w.firstElementChild);
    await expect(() => h.scrollWidth <= 361).toBe(true);
    const holders = [h, ...h.querySelectorAll('article, section, .entry-content')].filter(n => !n.matches('.footnotes'));
    const bad = [];
    for (const n of holders) for (const [i, k] of [...n.children].entries()) if (i ? top(k) < 6 : top(k) > 0) bad.push(`${n.localName} > ${k.localName} ${top(k)}`);
    await expect(bad).toEqual([]);
    const p = h.querySelector('p + p, ul, li + li') ?? h.querySelector('p'), late = [...h.querySelectorAll('h2:not(.sr-only)')].at(-1), lead = late.previousElementSibling ? late : late.parentElement;
    await expect(top(lead) > top(p) * 1.5).toBe(true);
    await expect(h).toHaveNoA11yViolations();
  });

  test('a table wider than its column scrolls in it and is still a table; with room it goes back', async ({ mount, expect }) => {
    const wrap = await mount(`<div style="width:300px"><forgo-prose>${await sample('github')}</forgo-prose></div>`), t = wrap.querySelector('table');
    await expect(() => [t.offsetWidth <= 300, t.scrollWidth > t.clientWidth, t.getAttribute('role'), css(t, 'overflow-x')]).toEqual([true, true, 'table', 'auto']);
    wrap.style.width = '900px';
    await expect(() => [css(t, 'display'), t.hasAttribute('role'), t.getAttribute('style') || '']).toEqual(['table', false, '']);
  });

  test('a task list has boxes for bullets; a layout of yours keeps its own spacing', async ({ mount, expect }) => {
    const h = await mount(`<forgo-prose>${await sample('github')}<div id="mine" style="display:flex"><span>a</span><span>b</span></div></forgo-prose>`), li = h.querySelector('.task-list-item');
    await expect(() => [css(li, 'list-style-type'), li.querySelector('input').getBoundingClientRect().left < li.getBoundingClientRect().left]).toEqual(['none', true]);
    await expect(top(h.querySelector('#mine').lastElementChild)).toBe(0);
  });

  test('a component in a wrapper stands off from the text too', async ({ mount, expect }) => {
    const h = await mount('<forgo-prose><article><p>One</p><forgo-alert heading="H">x</forgo-alert><section><p>Two</p><forgo-card heading="C">x</forgo-card></section></article></forgo-prose>');
    await expect(() => ['forgo-alert', 'forgo-card'].map(s => top(h.querySelector(s)) > 8)).toEqual([true, true]);
  });
});
