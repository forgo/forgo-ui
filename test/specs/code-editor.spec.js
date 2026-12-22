import { ForgoCodeEditor } from '../../src/components/code-editor/code-editor.js';
import { PlainEngine } from '../../src/components/code-editor/plain-engine.js';
import { keymap } from '../../src/components/code-editor/keymap.js';
import { suite } from '../harness/core.js';
import { a11yContract, disabledContract, formControlContract, lifecycleContract, upgradeContract } from '../harness/conformance.js';

const input = h => h.shadowRoot.querySelector('textarea');
const all = (h, sel) => [...h.shadowRoot.querySelectorAll(sel)];
const lines = h => all(h, '.lines > .line').map(l => l.textContent);
const heads = h => h.selections.map(s => `${s.head.line}:${s.head.column}`).join(' ');
const at = (line, column) => ({ anchor: { line, column }, head: { line, column } });
const markup = (attrs = '') => `<forgo-code-editor ${attrs}></forgo-code-editor>`;
const named = (attrs = '') => markup(`aria-label="Source" ${attrs}`);
const Mod = navigator.platform.startsWith('Mac') ? 'Meta' : 'Control';
const point = (h, line, column) => {
  const row = all(h, '.lines > .line')[line];
  const range = document.createRange();
  const node = document.createTreeWalker(row, NodeFilter.SHOW_TEXT).nextNode();
  range.setStart(node, column);
  range.collapse(true);
  const box = row.getBoundingClientRect();
  return { clientX: range.getBoundingClientRect().left, clientY: box.top + box.height / 2 };
};
const mouse = (h, type, line, column, extra = {}) => {
  const target = type === 'mousedown' ? h.shadowRoot.querySelector('.content') : window;
  target.dispatchEvent(new MouseEvent(type, { bubbles: true, cancelable: true, composed: true, button: 0, detail: 1, ...point(h, line, column), ...extra }));
};

/** An engine that highlights and folds, as one from outside would. */
class Shouting extends PlainEngine {
  lineTokens(i) { return this.line(i).split(/(\b[A-Z]+\b)/).filter(Boolean).map(v => ({ t: /^[A-Z]+$/.test(v) ? 'keyword' : 'text', v })); }
  foldingRanges() {
    const out = [];
    for (let i = 0; i < this.lineCount; i++) {
      let end = i;
      while (end + 1 < this.lineCount && this.line(end + 1).startsWith(`${this.line(i).match(/^ */)[0]} `)) end++;
      if (end > i) out.push({ start: i, end });
    }
    return out;
  }
  matchingBracket({ line }) {
    const [a, b] = [this.line(line).indexOf('('), this.line(line).indexOf(')')];
    return a >= 0 && b >= 0 ? [{ line, column: a, length: 1 }, { line, column: b, length: 1 }] : null;
  }
}

suite('forgo-code-editor', api => {
  const { test } = api;

  upgradeContract(api, { cls: ForgoCodeEditor, props: { value: 'a\nb' }, read: el => el.value, attrs: { 'aria-label': 'S' } });
  disabledContract(api, { markup: named, part: input, state: h => h.value, form: { name: 'src', valueAttrs: 'value="x"' } });
  formControlContract(api, {
    markup, name: 'src',
    restore: { state: 'restored', value: 'restored' },
    initial: { attrs: 'value="hello"', value: 'hello' },
    change: ({ user }, h) => user.fill(h, 'rewritten'),
    changed: 'rewritten',
    label: input,
    required: { attrs: 'required' },
  });
  a11yContract(api, {
    variants: { default: named('value="a"'), 'read-only': named('value="a" readonly'), 'no line numbers': named('no-line-numbers value="a"') },
    part: input, role: 'textbox', name: 'Source',
  });
  lifecycleContract(api, {
    markup: named('value="one"'),
    works: async ({ user, expect }, h) => {
      await user.click(h);
      await user.type('x');
      await expect(() => h.value).toMatch(/x/);
    },
  });

  test('its text: attribute, <template> (dedented), or content; line numbers', async ({ mount, expect }) => {
    const wrap = await mount(`<div>${named('value="a&#10;b"')}
      <forgo-code-editor aria-label="T"><template>
        if x:
          y
      </template></forgo-code-editor><forgo-code-editor aria-label="C">plain</forgo-code-editor></div>`);
    const [a, t, c] = wrap.children;
    await expect(() => [a.value, t.value, c.value]).toEqual(['a\nb', 'if x:\n  y', 'plain']);
    await expect(() => all(a, '.number').map(n => n.textContent)).toEqual(['1', '2']);
    await expect(() => lines(t)).toEqual(['if x:', '  y']);
  });

  test('fills its container; has a width of its own in one that shrinks to fit', async ({ mount, expect }) => {
    const wrap = await mount(`<div style="width:500px">${named()}<div style="display:inline-block">${named()}</div></div>`);
    const [a, b] = wrap.querySelectorAll('forgo-code-editor');
    await expect(() => [a.offsetWidth, b.offsetWidth >= 240]).toEqual([500, true]);
  });

  test('markup in the text is shown as text, never parsed', async ({ mount, expect }) => {
    const h = await mount(named());
    h.value = '<img src=x onerror="window.__pwned=1">';
    await expect(() => lines(h)[0]).toBe('<img src=x onerror="window.__pwned=1">');
    await expect(() => h.shadowRoot.querySelector('img')).toBe(null);
  });

  test('typing, Enter with the indentation, Backspace, undo and redo', async ({ mount, user, expect }) => {
    const h = await mount(named('value="  a"'));
    await user.click(h);
    await user.press('End');
    await user.press('Enter');
    await user.type('bc');
    await expect(() => h.value).toBe('  a\n  bc');
    await user.press('Backspace');
    await expect(() => h.value).toBe('  a\n  b');
    await user.press(`${Mod}+z`);
    await user.press(`${Mod}+z`);
    await expect(() => h.value).toBe('  a');
    await user.press(`${Mod}+Shift+z`);
    await expect(() => h.value).toBe('  a\n  bc');
  });

  test('input for each edit, change when focus leaves, neither from script', async ({ mount, user, expect }) => {
    const wrap = await mount(`<div>${named()}<button>next</button></div>`);
    const h = wrap.firstElementChild;
    const log = [];
    h.addEventListener('input', e => log.push(`input ${JSON.stringify(e.detail.edits)}`));
    h.addEventListener('change', () => log.push('change'));
    h.value = 'x';
    await user.click(h);
    await user.press('End');
    await user.type('y');
    await user.click(wrap.lastElementChild);
    await expect(() => log).toEqual(['input [{"from":{"line":0,"column":1},"to":{"line":0,"column":1},"text":"y"}]', 'change']);
  });

  test('Tab indents; Escape then Tab leaves; read-only never traps', async ({ mount, user, expect }) => {
    const wrap = await mount(`<div>${named('tab-size="2"')}<button id="next">next</button></div>`);
    const h = wrap.firstElementChild;
    await user.click(h);
    await user.press('Tab');
    await expect(() => h.value).toBe('  ');
    await user.press('Shift+Tab');
    await expect(() => h.value).toBe('');
    await user.press('Escape');
    await user.press('Tab');
    await expect(() => document.activeElement?.id).toBe('next');
    await user.press('Shift+Tab');
    await expect(() => document.activeElement === h).toBe(true);
    h.setAttribute('readonly', '');
    await user.type('no');
    await expect(() => h.value).toBe('');
    await user.press('Tab');
    await expect(() => document.activeElement?.id).toBe('next');
  });

  test('many cursors: typed at, drawn, copied and pasted a piece each; Escape leaves one', async ({ mount, user, expect }) => {
    const h = await mount(named('value="aa&#10;bb&#10;cc"'));
    await user.click(h);
    h.selections = [0, 1, 2].map(l => ({ anchor: { line: l, column: 0 }, head: { line: l, column: 2 } }));
    await expect(() => [all(h, '.caret').length, all(h, '.selected').length]).toEqual([3, 3]);
    const clip = type => {
      const e = new ClipboardEvent(type, { clipboardData: new DataTransfer(), bubbles: true, cancelable: true });
      return { e, data: e.clipboardData, send: () => input(h).dispatchEvent(e) };
    };
    const copy = clip('copy');
    copy.send();
    await expect(() => copy.data.getData('text/plain')).toBe('aa\nbb\ncc');
    await user.press('End');
    const paste = clip('paste');
    for (const t of ['text/plain', 'vscode-editor-data']) paste.data.setData(t, copy.data.getData(t));
    paste.send();
    await expect(() => h.value).toBe('aaaa\nbbbb\ncccc');
    await user.type('!');
    await expect(() => h.value).toBe('aaaa!\nbbbb!\ncccc!');
    await user.press('Escape');
    await expect(() => heads(h)).toBe('0:5');
  });

  test('the mouse: a place, a drag, Alt+click for another cursor, double and triple clicks, line numbers', async ({ mount, expect }) => {
    const h = await mount(named('value="one two&#10;three&#10;four"'));
    mouse(h, 'mousedown', 0, 2); mouse(h, 'mousemove', 1, 3); mouse(h, 'mouseup', 1, 3);
    await expect(() => h.selectedText).toBe('e two\nthr');
    mouse(h, 'mousedown', 0, 1); mouse(h, 'mouseup', 0, 1);
    mouse(h, 'mousedown', 2, 2, { altKey: true }); mouse(h, 'mouseup', 2, 2);
    await expect(() => heads(h)).toBe('0:1 2:2');
    mouse(h, 'mousedown', 0, 5, { detail: 2 }); mouse(h, 'mouseup', 0, 5);
    await expect(() => h.selectedText).toBe('two');
    mouse(h, 'mousedown', 1, 1, { detail: 3 }); mouse(h, 'mouseup', 1, 1);
    await expect(() => h.selectedText).toBe('three\n');
    all(h, '.number')[0].dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true, detail: 1, ...point(h, 0, 0) }));
    mouse(h, 'mouseup', 0, 0);
    await expect(() => h.selectedText).toBe('one two\n');
  });

  test('only the lines on screen are in the page; the caret is scrolled to', async ({ mount, user, expect }) => {
    const h = await mount(named());
    h.value = Array.from({ length: 5000 }, (_, i) => `line ${i}`).join('\n');
    await expect(() => all(h, '.lines > .line').length < 60).toBe(true);
    await user.click(h);
    h.command('cursorBottom');
    await expect(() => lines(h).at(-1)).toBe('line 4999');
    const inView = () => {
      const c = h.shadowRoot.querySelector('.caret').getBoundingClientRect(), box = h.getBoundingClientRect();
      return c.top >= box.top && c.bottom <= box.bottom + 1;
    };
    await expect(inView).toBe(true);
    h.scrollToLine(100);
    await expect(() => lines(h).includes('line 100')).toBe(true);
  });

  test('the textarea has the caret’s line, and the selection in it, for screen readers', async ({ mount, user, expect }) => {
    const h = await mount(named('value="one&#10;two three"'));
    await user.click(h);
    h.selections = [{ anchor: { line: 1, column: 4 }, head: { line: 1, column: 9 } }];
    await expect(() => [input(h).value, input(h).selectionStart, input(h).selectionEnd]).toEqual(['two three', 4, 9]);
  });

  test('an input method: what it composes is shown, then typed at every cursor', async ({ mount, user, expect }) => {
    const h = await mount(named('value="a&#10;b"'));
    await user.click(h);
    h.selections = [at(0, 1), at(1, 1)];
    const fire = (type, data) => input(h).dispatchEvent(new CompositionEvent(type, { data, bubbles: true }));
    fire('compositionstart', '');
    fire('compositionupdate', 'に');
    await expect(() => h.shadowRoot.querySelector('.composing').textContent).toBe('に');
    fire('compositionend', '日');
    await expect(() => h.value).toBe('a日\nb日');
    await expect(() => h.shadowRoot.querySelector('.composing').textContent).toBe('');
  });

  test('an engine: its text, its colors, its brackets; null goes back to plain text', async ({ mount, user, expect }) => {
    const h = await mount(named('value="mine"'));
    const engine = new Shouting('LET x (y)');
    h.engine = engine;
    await expect(() => [h.engine === engine, h.value]).toEqual([true, 'LET x (y)']);
    await expect(() => all(h, '.lines .tok-keyword').map(s => s.textContent)).toEqual(['LET']);
    await expect(() => getComputedStyle(all(h, '.tok-keyword')[0]).color !== getComputedStyle(h.shadowRoot.querySelector('.frame')).color).toBe(true);
    await expect(() => all(h, '.bracket').length).toBe(2);
    await user.click(h);
    h.command('cursorTop');
    await user.type('A');
    await expect(() => [engine.text, all(h, '.lines .tok-keyword')[0].textContent]).toEqual(['ALET x (y)', 'ALET']);
    h.engine = null;
    await expect(() => [h.engine, h.value, all(h, '.tok-keyword').length]).toEqual([null, 'ALET x (y)', 0]);
    h.engine = new Shouting('');
    await expect(() => h.value).toBe('ALET x (y)');
  });

  test('theme: the engine’s, shown exactly; without it, or with an engine that has none, the page’s colors', async ({ mount, expect }) => {
    class Themed extends Shouting {
      #theme = null;
      get theme() { return this.#theme; }
      set theme(name) { this.#theme = null; if (name === 'nope') throw new Error('no theme nope'); this.#theme = name; }
      get themeColors() { return this.#theme && { background: '#102030', foreground: '#ffeedd', 'editorCursor.foreground': '#00ff00' }; }
      lineTokens(i) { return this.#theme ? [{ t: 'text', v: this.line(i), s: 'color:#ff0000;font-weight:bold' }] : super.lineTokens(i); }
    }
    const h = await mount(named('theme="night"'));
    const frame = () => getComputedStyle(h.shadowRoot.querySelector('.frame'));
    const page = frame().backgroundColor;
    h.engine = new Themed('LET x');
    const piece = () => getComputedStyle(all(h, '.lines span')[0]);
    await expect(() => [frame().backgroundColor, frame().color, piece().color, piece().fontWeight]).toEqual(['rgb(16, 32, 48)', 'rgb(255, 238, 221)', 'rgb(255, 0, 0)', '700']);
    h.removeAttribute('theme');
    await expect(() => [frame().backgroundColor === page, all(h, '.lines .tok-keyword').length]).toEqual([true, 1]);
    h.theme = 'nope';
    await expect(() => frame().backgroundColor === page).toBe(true);
    h.theme = 'night';
    h.engine = null;
    await expect(() => [frame().backgroundColor === page, h.value]).toEqual([true, 'LET x']);
  });

  test('folding: chevrons, lines hidden, moves over them, the caret kept out; sticky lines', async ({ mount, user, expect }) => {
    const h = await mount(named('style="height:90px"'));
    h.engine = new Shouting(`a\n b\n  c\nd\n${Array.from({ length: 40 }, (_, i) => ` e${i}`).join('\n')}`);
    await expect(() => all(h, '.chevron').length > 1).toBe(true);
    await user.click(h);
    h.selections = [at(2, 1)];
    h.fold(0);
    await expect(() => [lines(h).slice(0, 2), heads(h)]).toEqual([['a⋯', 'd'], '0:1']);
    await user.press('ArrowDown');
    await expect(() => heads(h)).toBe('3:1');
    await user.press('ArrowUp');
    await user.type('!');
    await expect(() => lines(h)[0]).toBe('a!⋯');
    h.selections = [at(1, 0)];
    await expect(() => lines(h).slice(0, 3)).toEqual(['a!', ' b', '  c']);
    h.scrollToLine(20);
    await expect(() => all(h, '.sticky .line').map(l => l.textContent)).toEqual(['d']);
    h.setAttribute('no-sticky', '');
    await expect(() => all(h, '.sticky .line').length).toBe(0);
  });

  test('in RTL pages code still reads left to right', async ({ mount, user, expect }) => {
    const wrap = await mount(`<div dir="rtl">${named('value="ab"')}</div>`);
    const h = wrap.firstElementChild;
    await user.click(h);
    h.selections = [at(0, 0)];
    await user.press('ArrowRight');
    await expect(() => heads(h)).toBe('0:1');
  });

  test('keys are VS Code’s on each system', async ({ expect }) => {
    const id = (system, key, extra = {}) => { const b = keymap(system)(new KeyboardEvent('keydown', { key, ...extra })); return b?.id ?? b; };
    await expect(() => [
      id('mac', 'd', { metaKey: true }), id('win', 'd', { ctrlKey: true }), id('mac', 'a', { ctrlKey: true }),
      id('linux', 'ArrowUp', { shiftKey: true, altKey: true }), id('win', 'ArrowUp', { shiftKey: true, altKey: true }),
      id('mac', 'k', { metaKey: true }), id('mac', 'd'),
    ]).toEqual(['editor.action.addSelectionToNextFindMatch', 'editor.action.addSelectionToNextFindMatch', 'cursorMove',
      'editor.action.insertCursorAbove', 'editor.action.copyLinesUpAction', 'chord', null]);
  });

  /* random edits at random cursors: the edits told give the text, and undo gives it back */
  test('plain engine: the edits it tells make its text; undo takes them all back', async ({ expect }) => {
    let seed = 7;
    const rnd = n => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) % n;
    const start = 'one two\n  three\n\nfour 😀 five\n\tsix';
    const e = new PlainEngine(start);
    let shown = start.split('\n');
    const bad = [];
    const follow = what => {
      for (const { from, to, text } of e.takeEdits()) {
        const put = shown[from.line].slice(0, from.column) + text + shown[to.line].slice(to.column);
        shown = shown.slice(0, from.line).concat(put.split('\n'), shown.slice(to.line + 1));
      }
      if (shown.join('\n') !== e.text) bad.push(what);
    };
    const place = () => { const line = rnd(e.lineCount); return { line, column: rnd(e.line(line).length + 1) }; };
    const ids = [['type', { text: 'x' }], ['type', { text: '\n' }], ['paste', { text: 'p\nq' }], ['deleteLeft'], ['deleteRight'], ['deleteWordLeft'],
      ['deleteWordRight'], ['deleteAllLeft'], ['deleteAllRight'], ['tab'], ['outdent'], ['editor.action.clipboardCutAction'], ['editor.action.indentLines']];
    for (let i = 0; i < 600; i++) {
      e.selections = Array.from({ length: 1 + rnd(4) }, () => ({ anchor: place(), head: place() }));
      const [id, args] = ids[rnd(ids.length)];
      e.command(id, args);
      follow(id);
    }
    const end = e.text;
    let undone = 0;
    while (e.command('undo')) { undone++; follow('undo'); }
    await expect(() => [bad, e.text === start, undone > 100]).toEqual([[], true, true]);
    while (e.command('redo')) follow('redo');
    await expect(() => [bad, e.text === end]).toEqual([[], true]);
  });
});
