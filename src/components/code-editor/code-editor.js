/**
 * A code editor: many cursors, VS Code's keys and mouse, folding, sticky
 * scroll, and only the lines on screen in the page, however long the text.
 *
 *   <forgo-code-editor aria-label="Query" name="query" value="select 1"></forgo-code-editor>
 *   <forgo-code-editor aria-label="Source"><template>const x = 1;</template></forgo-code-editor>
 *
 * It only draws, and passes on what the keys, the mouse and the clipboard ask
 * for. The text, the cursors, undo and highlighting are an *engine*'s, handed
 * over as a property and never imported. Without one it uses its own: plain
 * text, with many cursors and undo. For highlighting, a language's own rules and
 * VS Code's other commands, give it forgo_lib_code_wasm's (forgo-rust):
 *
 *   import { load, loadLanguage, Engine } from './forgo-code/index.js';
 *   await load(); await loadLanguage('typescript');
 *   editor.engine = new Engine(source, 'typescript');
 *
 * What an engine has to answer is listed in `plain-engine.js`. An engine
 * brings its text; an empty one takes the editor's. The editor doesn't free
 * it: that's its owner's to do.
 *
 * Source: the `value` attribute, else a child <template>'s content, else the
 * element's text (these two dedented). It's also what a form's reset restores.
 *
 * Colors: the page's own theme, by each piece's role; or `theme` names one of
 * the engine's VS Code themes (`one-dark-pro`, …), shown exactly.
 *
 * Tab indents. Escape then Tab leaves the editor, and Ctrl+M (macOS:
 * Ctrl+Shift+M) turns Tab indenting off and on.
 *
 * Its height is the stylesheet's: --forgo-code-editor-h, or `height` on the
 * element.
 *
 * @tag forgo-code-editor
 * @wraps textarea
 * @attr {string} value - The text; also the reset default.
 * @attr {number} [tab-size=4] - Columns between tab stops, and in an indent.
 * @attr {boolean} indent-tabs - Indent with tabs instead of spaces.
 * @attr {boolean} no-line-numbers - Hide the line numbers.
 * @attr {boolean} no-sticky - Don't pin the first lines of the blocks you've scrolled into at the top.
 * @attr {string} theme - One of the engine's VS Code themes, instead of the page's colors. Needs an engine that has themes (forgo-rust's); the built-in one has none.
 * @attr {boolean} readonly - Native: Read-only.
 * @attr {string} name - Native: Form field name.
 * @attr {boolean} required - Native: Must have a value to submit.
 * @attr {boolean} disabled - Native: Disabled (also via <fieldset disabled>).
 * @attr {string} error - What's wrong with it, when only you can know ("That name is taken"): shown under it, and it's invalid until you take it away.
 * @prop {string} error - The message on show, from the attribute or setError().
 * @method setError(message) - The same from a script, until clearError().
 * @prop {string} value - The text.
 * @prop {object} engine - What holds the text and runs the commands; null for the editor's own.
 * @prop {object[]} selections - `[{ anchor, head }]`, the primary first; places are `{ line, column }`, from 0, columns in UTF-16 code units.
 * @prop {object} options - VS Code's settings for the engine, by name (`autoClosingBrackets`, …).
 * @prop {string} selectedText - Each selection's text, a line break between. Read-only.
 * @prop {HTMLFormElement|null} form - The owning form.
 * @method command(id, args) - Runs a command by VS Code's ID (the engine's, `editor.fold`, `scrollLineUp`, …) → whether the text changed.
 * @method fold(line) - Folds the range starting at a line, or the innermost around it (also unfold(line), foldAll(), unfoldAll()).
 * @method scrollToLine(line) - Scrolls so that a line is the first on screen.
 * @method checkValidity() - Validity, like native controls (also reportValidity()).
 * @event input - The text changed (detail { edits: [{ from, to, text }] }, each in the text as it was just before).
 * @event change - Committed: focus left after the text changed.
 * @event selectionchange - The cursors moved (detail { selections }).
 * @event error-change - What `error` says changed (bubbles; detail { message }).
 * @csspart error - The message.
 * @csspart frame - The outer box.
 * @csspart gutter - The line numbers and fold marks.
 * @csspart sticky - The pinned lines.
 * @csspart input - The <textarea> that takes the keys (not visible).
 */
import { css, isDisabled, syncLabel } from '../base.js';
import { FormControl } from '../form-control.js';
import { dedent } from '../../shared/text.js';
import { keymap } from './keymap.js';
import { PlainEngine } from './plain-engine.js';
import { hoverBg, rest, shadow, soft, syntaxStyles } from '../../shared/look.js';
import { space } from '../../shared/shape.js';
import { edge, field } from '../../shared/kinds.js';

/** Lines rendered beyond the screen, above and below. */
const OVERSCAN = 8;
/** Milliseconds of highlighting in a slice of idle time. */
const SLICE = 6;
/** Lines pinned at most. */
const PINNED = 5;
/** The type VS Code puts what its `paste` takes on the clipboard as, beside the text. */
const CLIPBOARD = 'vscode-editor-data';
/** Commands that leave the view where it is (as VS Code's do). */
const STILL = new Set(['editor.action.selectAll', 'editor.action.selectHighlights', 'editor.action.insertCursorAtEndOfEachLineSelected']);
/** What the browser asks of a text field, as commands. */
const INPUTS = {
  insertLineBreak: ['type', { text: '\n' }],
  insertParagraph: ['type', { text: '\n' }],
  deleteContentBackward: ['deleteLeft'],
  deleteContentForward: ['deleteRight'],
  deleteWordBackward: ['deleteWordLeft'],
  deleteWordForward: ['deleteWordRight'],
  deleteSoftLineBackward: ['deleteAllLeft'],
  deleteHardLineBackward: ['deleteAllLeft'],
  deleteSoftLineForward: ['deleteAllRight'],
  deleteHardLineForward: ['deleteAllRight'],
  historyUndo: ['undo'],
  historyRedo: ['redo'],
};

/** A theme's colors, by VS Code's names, and the variables the styles read. */
const THEMED = {
  '--_bg': 'background',
  '--_fg': 'foreground',
  '--_num': 'editorLineNumber.foreground',
  '--_num-on': 'editorLineNumber.activeForeground',
  '--_line': 'editor.lineHighlightBackground',
  '--_sel': 'editor.selectionBackground',
  '--_match': 'editorBracketMatch.background',
  '--_match-line': 'editorBracketMatch.border',
  '--_caret': 'editorCursor.foreground',
};

const later = globalThis.requestIdleCallback ?? (f => setTimeout(f, 1));
const normal = text => String(text ?? '').replace(/\r\n?/g, '\n');
const compare = (a, b) => a.line - b.line || a.column - b.column;
const isCaret = s => compare(s.anchor, s.head) === 0;
const ends = s => (compare(s.anchor, s.head) <= 0 ? [s.anchor, s.head] : [s.head, s.anchor]);

function div(className, parent) {
  const e = document.createElement('div');
  if (className) e.className = className;
  parent?.appendChild(e);
  return e;
}

const styles = css`
  :host { display: block; min-width: 0; box-sizing: border-box; height: var(--forgo-code-editor-h, 240px); }
  .frame {
    position: relative; height: 100%; box-sizing: border-box; overflow: hidden; direction: ltr; cursor: text;
    border: 0 solid var(--forgo-code-editor-border, ${field.border}); ${edge(field)}
    border-radius: var(--forgo-code-editor-radius, ${field.boxRadius});
    background: var(--_bg, var(--forgo-code-editor-bg, ${field.bg}));
    box-shadow: ${field.shadow};
    color: var(--_fg, var(--forgo-code-editor-fg, var(--forgo-fg, light-dark(#18181b, #fafafa))));
    font-family: var(--forgo-code-editor-font, var(--forgo-font-mono, "SF Mono", "Cascadia Code", "Fira Code", ui-monospace, monospace));
    font-size: var(--forgo-code-editor-font-size, var(--forgo-font-size-sm, max(0.875rem, 14px)));
    line-height: var(--forgo-code-editor-line-height, 1.5);
  }
  /* a width of its own where the parent has none to give (as a textarea has its columns) */
  .frame::before { content: ''; display: block; width: 240px; max-width: 100%; }
  .frame:has(.input:focus-visible) {
    border-color: var(--forgo-code-editor-border-focus, ${field.borderFocus});
    box-shadow: var(--forgo-code-editor-focus-ring, ${field.ring});
  }
  /* its height is the editor's: a message has room under it */
  :host(:state(error)) { height: auto; }
  :host(:state(error)) .frame { height: var(--forgo-code-editor-h, 240px); }
  :host([disabled]) .frame, :host(:disabled) .frame { cursor: inherit; }
  .scroller { position: absolute; inset: 0; overflow: auto; background: inherit; }
  .sizer { position: relative; display: flex; min-width: 100%; min-height: 100%; background: inherit; }
  .gutter { position: sticky; left: 0; z-index: 2; flex: none; background: inherit; user-select: none; cursor: default; }
  /* without numbers: room for the fold arrows, when there's something to fold */
  :host([no-line-numbers]) .number > span:first-child { display: none; }
  .numbers { position: absolute; left: 0; right: 0; }
  .number {
    position: relative; height: var(--_lh); padding: 0 ${space(14)} 0 ${space(8)}; text-align: right; white-space: pre;
    color: var(--_num, var(--forgo-code-editor-gutter-fg, var(--forgo-fg-muted, light-dark(#66666f, #8a8a94))));
  }
  .number.current { color: var(--_num-on, var(--forgo-code-editor-gutter-fg-active, var(--forgo-fg-2, light-dark(#52525b, #a1a1aa)))); }
  .chevron { position: absolute; right: 1px; width: 12px; text-align: center; cursor: pointer; opacity: 0; transition: opacity var(--forgo-transition, 150ms ease); }
  .gutter:hover .chevron, .chevron.folded { opacity: 1; }
  .content { position: relative; flex: auto; }
  .lines { position: absolute; left: 0; top: 0; min-width: 100%; }
  .line { height: var(--_lh); padding: 0 ${space(16)} 0 4px; white-space: pre; }
  .marks, .carets { position: absolute; left: 0; top: 0; pointer-events: none; }
  .marks { right: 0; }
  .carets { z-index: 1; }
  .marks > div, .carets > div { position: absolute; height: var(--_lh); box-sizing: border-box; }
  .current-line { left: 0; right: 0; background: var(--_line, var(--forgo-code-editor-line-bg, var(--forgo-surface-sunken, light-dark(#f9f9fb, #111113)))); }
  .selected { background: var(--_sel, var(--forgo-code-editor-selection-bg, ${soft('accent')})); }
  .bracket { background: var(--_match, transparent); border: var(--forgo-border-width, 1px) solid var(--_match-line, var(--forgo-code-editor-bracket-border, var(--forgo-fg-muted, light-dark(#66666f, #8a8a94)))); border-radius: 2px; }
  .caret { width: 2px; background: var(--_caret, var(--forgo-code-editor-caret, ${rest('accent')})); visibility: hidden; animation: blink 1.1s steps(1) infinite; }
  .frame:has(.input:focus) .caret { visibility: visible; }
  @keyframes blink { 50% { opacity: 0; } }
  .more { margin-left: ${space(6)}; padding: 0 ${space(4)}; border-radius: 3px; cursor: pointer; background: var(--_edge, var(--forgo-code-editor-more-bg, var(--forgo-surface-raised, light-dark(#e7e7ea, #232329)))); color: inherit; }
  .sticky { position: absolute; top: 0; left: 0; z-index: 3; overflow: hidden; background: inherit; box-shadow: var(--forgo-code-editor-sticky-shadow, ${shadow.sm}); }
  .sticky:empty { display: none; }
  .sticky > div { display: flex; cursor: pointer; background: inherit; }
  .sticky > div:hover { background: var(--_hover, var(--forgo-code-editor-sticky-bg-hover, ${hoverBg})); }
  .sticky .number, .sticky .line { flex: none; box-sizing: border-box; }
  .input {
    position: absolute; z-index: 1; width: 2px; height: var(--_lh); padding: 0; border: 0; margin: 0; opacity: 0;
    resize: none; overflow: hidden; white-space: pre; outline: none; font: inherit; line-height: inherit;
  }
  .composing {
    position: absolute; z-index: 2; height: var(--_lh); white-space: pre; pointer-events: none; text-decoration: underline;
    background: var(--_bg, var(--forgo-code-editor-bg, var(--forgo-bg, light-dark(#ffffff, #09090b))));
  }
  .composing:empty { display: none; }

  /* the roles an engine gives a line's pieces: --forgo-syntax-<role> (shared/look.js) */
  ${syntaxStyles}
`;

export class ForgoCodeEditor extends FormControl {
  static observedAttributes = ['value', 'tab-size', 'indent-tabs', 'no-line-numbers', 'no-sticky', 'theme', 'readonly', 'required', 'disabled', 'aria-label'];

  constructor() {
    super();
    const root = this.createShadow(styles);
    this._frame = div('frame', root);
    this._frame.setAttribute('part', 'frame');
    this._scroller = div('scroller', this._frame);
    this._scroller.tabIndex = -1;   // the browser makes a scroll area a Tab stop: the textarea is the one
    this._sticky = div('sticky', this._frame);
    this._sticky.setAttribute('part', 'sticky');
    this._sticky.setAttribute('aria-hidden', 'true');
    this._sizer = div('sizer', this._scroller);
    this._gutter = div('gutter', this._sizer);
    this._gutter.setAttribute('part', 'gutter');
    this._gutter.setAttribute('aria-hidden', 'true');
    this._numbers = div('numbers', this._gutter);
    this._content = div('content', this._sizer);
    /* what's drawn is for the eye: the textarea has the line for AT */
    this._marks = div('marks', this._content);
    this._linesEl = div('lines', this._content);
    this._linesEl.setAttribute('aria-hidden', 'true');
    this._carets = div('carets', this._content);
    this._composed = div('composing', this._content);
    this._composed.setAttribute('aria-hidden', 'true');
    const input = this._input = document.createElement('textarea');
    input.className = 'input';
    input.setAttribute('part', 'input');
    input.setAttribute('autocomplete', 'off');
    input.setAttribute('autocapitalize', 'off');
    input.setAttribute('aria-describedby', 'leaving');
    input.spellcheck = false;
    root.append(Object.assign(document.createElement('span'), { id: 'leaving', hidden: true, textContent: 'Press Escape, then Tab, to leave the editor.' }));
    this._content.appendChild(input);

    this._bound = keymap();
    this._own = new PlainEngine('');
    this._engine = this._own;
    this._opts = {};
    this._sel = this._engine.selections;
    this._elements = new Map();   // line → its element, as last made
    this._folded = new Set();     // the first lines of the ranges folded
    this._ranges = null;          // the ranges that fold, or null to find again
    this._symbols = null;         // the outline, or null to find again
    this._rows = null;            // the lines shown, in order, when some are folded
    this._rowOf = null;           // each line's row (-1: folded away), then
    this._first = this._last = 0;
    this._lh = 20;
    this._cw = 8;
    this._width = 0;

    this._scroller.addEventListener('scroll', () => { this._scrolled(); this._schedule(); });
    input.addEventListener('keydown', e => this._key(e));
    input.addEventListener('beforeinput', e => this._beforeInput(e));
    input.addEventListener('input', e => e.stopPropagation());
    input.addEventListener('change', e => e.stopPropagation());
    input.addEventListener('copy', e => this._clipboard(e, false));
    input.addEventListener('cut', e => this._clipboard(e, true));
    input.addEventListener('paste', e => this._paste(e));
    input.addEventListener('compositionstart', () => { this._composing = true; });
    input.addEventListener('compositionupdate', e => { this._composed.textContent = e.data; });
    input.addEventListener('compositionend', e => this._composedText(e.data));
    input.addEventListener('blur', () => {
      this._leaving = false;
      if (this._dirty) { this._dirty = false; this.dispatchEvent(new Event('change', { bubbles: true })); }
    });
    this._content.addEventListener('mousedown', e => this._mouseDown(e, false));
    this._numbers.addEventListener('mousedown', e => { if (!e.target.closest('.chevron')) this._mouseDown(e, true); });
    this._frame.addEventListener('mousedown', e => {
      /* the scroller's own bars keep working; elsewhere the textarea keeps focus */
      if (e.target !== this._scroller) e.preventDefault();
      input.focus({ preventScroll: true });
    });
    this._resize = new ResizeObserver(() => { this._measure(); this._schedule(); });
  }

  connectedCallback() {
    if (!this._built) {
      this._built = true;
      this._set(this._default());
      this._replayEarly();
      this._dirty = false;
    }
    this._syncTheme();
    this._syncOptions();
    this._syncDisabled();
    syncLabel(this, this._internals, this._input);
    this._syncRequired(this._input);
    this._measure();
    this._resize.observe(this._frame);
    this._render();
    this._highlight();
    this._validate();
  }

  disconnectedCallback() {
    cancelAnimationFrame(this._raf);
    this._raf = 0;
    this._resize.disconnect();
    this._endDrag();
  }

  attributeChangedCallback(name) {
    if (!this._built) return;
    if (name === 'value') this.value = this.getAttribute('value') || '';
    else if (name === 'disabled') this._syncDisabled();
    else if (name === 'aria-label') syncLabel(this, this._internals, this._input);
    else if (name === 'required') { this._syncRequired(this._input); this._validate(); }
    else if (name === 'theme') { this._syncTheme(); if (this.isConnected) this._render(); }
    else if (name === 'no-sticky' || name === 'no-line-numbers') { if (this.isConnected) this._render(); }
    else this._syncOptions();
  }

  /* ── form-associated lifecycle ── */
  formAssociatedCallback() { if (this._built) this._validate(); }
  formDisabledCallback() { this._syncDisabled(); }
  formResetCallback() { this.clearError(); this.value = this._default(); this._dirty = false; }
  formStateRestoreCallback(state) { if (typeof state === 'string') this.value = state; }

  _default() {
    if (this.hasAttribute('value')) return this.getAttribute('value');
    const tpl = this.querySelector(':scope > template');
    return dedent(tpl ? tpl.content.textContent : this.textContent);
  }

  _syncDisabled() { this._input.disabled = isDisabled(this); }

  /* the whole text is read for a form only: it costs its length each edit */
  _validate() {
    const e = this._engine;
    const empty = e.lineCount === 1 && e.line(0) === '';
    if (this.form) { const text = e.text; this._internals.setFormValue(text, text); }
    this._applyValidity({ valueMissing: true }, this.required && empty ? 'Please fill out this field.' : '', this._input);
  }

  get theme() { return this.getAttribute('theme'); }
  set theme(v) { if (v) this.setAttribute('theme', v); else this.removeAttribute('theme'); }

  /* the engine has the themes; without one, or that one, the page's colors */
  _syncTheme() {
    const engine = this._engine;
    if ('theme' in engine) {
      try { engine.theme = this.theme || null; } catch (e) { console.warn('<forgo-code-editor> theme', e); }
    }
    const colors = engine.themeColors ?? {};
    for (const [variable, name] of Object.entries(THEMED)) {
      if (colors[name]) this._frame.style.setProperty(variable, colors[name]);
      else this._frame.style.removeProperty(variable);
    }
    /* marks over the theme's own colors: the page's may not show on them */
    const { foreground: fg, background: bg } = colors;
    for (const [variable, over] of [['--_edge', 'transparent'], ['--_hover', bg]]) {
      if (fg) this._frame.style.setProperty(variable, `color-mix(in srgb, ${fg} 18%, ${over})`);
      else this._frame.style.removeProperty(variable);
    }
    this._elements.clear();
  }

  get readOnly() { return this.hasAttribute('readonly'); }
  set readOnly(v) { this.toggleAttribute('readonly', !!v); }
  get _tabSize() { return Math.max(1, parseInt(this.getAttribute('tab-size'), 10) || 4); }

  _syncOptions() {
    const size = this._tabSize;
    this._engine.setOptions({ tabSize: size, indentSize: size, insertSpaces: !this.hasAttribute('indent-tabs'), readOnly: this.readOnly, ...this._opts });
    this._input.readOnly = this.readOnly;
    this._frame.style.tabSize = String(size);
    this._ranges = this._symbols = null;
    if (this.isConnected) this._render();
  }

  get options() { return { ...this._opts }; }
  set options(v) { this._opts = { ...v }; if (this._built) this._syncOptions(); }

  /* ── the text ── */

  get value() { return this._built ? this._engine.text : this._earlyProps?.get('value') ?? this._default(); }
  set value(v) { if (this._early('value', v)) return; this._set(v); }

  _set(v) {
    const e = this._engine;
    const text = normal(v);
    if (e.text === text) return;
    const line = e.lineCount - 1;
    e.replace({ line: 0, column: 0 }, { line, column: e.line(line).length }, text);
    e.selections = [{ anchor: { line: 0, column: 0 }, head: { line: 0, column: 0 } }];
    this._sync({ said: false });
  }

  get engine() { return this._engine === this._own ? null : this._engine; }
  set engine(engine) {
    if (this._early('engine', engine)) return;
    const text = this._engine.text;
    this._own = engine ? null : new PlainEngine(text);
    this._engine = engine || this._own;
    if (engine && !engine.text && text) engine.replace({ line: 0, column: 0 }, { line: 0, column: 0 }, text);
    this._engine.takeEdits();
    this._elements.clear();
    this._folded.clear();
    this._rows = this._rowOf = null;
    this._width = 0;
    this._sel = this._engine.selections;
    this._syncTheme();
    this._syncOptions();
    this._validate();
    this._selected(false);
    this._highlight();
  }

  get selections() { return this._sel.map(({ anchor, head }) => ({ anchor: { ...anchor }, head: { ...head } })); }
  set selections(all) { if (this._early('selections', all)) return; this._engine.selections = all; this._sync(); }

  get selectedText() { return this._sel.every(isCaret) ? '' : this._engine.copy().text; }

  focus(opts) { this._input.focus({ preventScroll: true, ...opts }); }

  command(id, args) {
    const own = {
      'editor.fold': () => this.fold(),
      'editor.unfold': () => this.unfold(),
      'editor.toggleFold': () => this.unfold() || this.fold(),
      'editor.foldAll': () => this.foldAll(),
      'editor.unfoldAll': () => this.unfoldAll(),
      scrollLineUp: () => this._scrollBy(-1),
      scrollLineDown: () => this._scrollBy(1),
      scrollPageUp: () => this._scrollBy(-this._page),
      scrollPageDown: () => this._scrollBy(this._page),
      'editor.action.toggleTabFocusMode': () => { this._tabMoves = !this._tabMoves; },
    };
    if (Object.hasOwn(own, id)) { own[id](); return false; }
    const paged = /Page(Up|Down)(Select)?$/.exec(id);
    if (paged) {
      this._engine.setOptions({ pageSize: this._page });
      this._scrollBy(paged[1] === 'Up' ? -this._page : this._page);
    }
    const changed = this._engine.command(id, args);
    this._sync({ reveal: !STILL.has(id) });
    return changed;
  }

  /* ── after a command ── */

  /** What the engine did, shown: its edits, then the cursors; one scrolled into view if `reveal`. */
  _sync({ reveal = true, said = true } = {}) {
    const before = this._sel;
    const edits = this._engine.takeEdits();
    this._sel = this._engine.selections;
    if (edits.length) this._edited(edits, said);
    /* carets folded away: what hides them unfolds */
    for (const { head } of this._sel) if (this._rowOf?.[head.line] < 0) this.unfold(head.line);
    const all = this._sel;
    const same = all.length === before.length &&
      all.every((s, i) => compare(s.anchor, before[i].anchor) === 0 && compare(s.head, before[i].head) === 0);
    if (!same || edits.length) this._selected(said && !same);
    if (reveal && this.isConnected) this._reveal(all[all.length > before.length ? all.length - 1 : 0].head);
  }

  _edited(edits, said) {
    /* few lines are on screen: with many edits they're made again sooner than moved */
    if (edits.length > 16) this._elements.clear();
    for (const { from, to, text } of edits) {
      const added = text.split('\n').length - 1;
      const delta = added - (to.line - from.line);
      const moved = new Map();
      for (const [i, el] of this._elements) {
        if (i < from.line) moved.set(i, el);
        else if (i > to.line) moved.set(i + delta, el);
      }
      this._elements = moved;
      /* folds move with their lines, and stay when their first line is edited */
      if (this._folded.size) {
        this._folded = new Set([...this._folded].flatMap(f => {
          if (f < from.line || (f === from.line && to.line === from.line && !added)) return [f];
          return f > to.line ? [f + delta] : [];
        }));
      }
    }
    this._ranges = this._symbols = null;
    if (this._rows || this._folded.size) this._foldsChanged();
    else this._render();
    this._highlight();
    this._validate();
    if (!said) return;
    this._dirty = true;
    this.dispatchEvent(new CustomEvent('input', { bubbles: true, detail: { edits } }));
  }

  _selected(said = true) {
    this._draw();
    this._fillInput();
    const line = String(this._sel[0].head.line);
    for (const n of this._numbers.children) n.classList.toggle('current', n.dataset.line === line);
    if (said) this.dispatchEvent(new CustomEvent('selectionchange', { detail: { selections: this.selections } }));
  }

  /* The textarea has the caret's line, and the selection in it, for screen
     readers; or what's selected, when that's more than a line. */
  _fillInput() {
    if (this._composing) return;
    const [from, to] = ends(this._sel[0]);
    const inLine = this._sel.length === 1 && from.line === to.line;
    const text = inLine ? this._engine.line(from.line) : this.selectedText || this._engine.line(from.line);
    const input = this._input;
    if (input.value !== text) input.value = text;
    this._held = inLine ? [from.column, to.column] : [0, text.length];
    input.setSelectionRange(...this._held);
  }

  /* Everything in the textarea selected, but not by us: the browser's own Select All. */
  _adoptSelectAll() {
    const { selectionStart: a, selectionEnd: b, value } = this._input;
    if (value && a === 0 && b === value.length && (this._held[0] !== a || this._held[1] !== b)) this.command('editor.action.selectAll');
  }

  /* ── rendering ── */

  _measure() {
    const probe = div('line', this._linesEl);
    probe.style.height = 'auto';
    probe.style.width = 'max-content';
    probe.style.padding = '0';
    probe.textContent = 'x'.repeat(32);
    const { width, height } = probe.getBoundingClientRect();
    probe.remove();
    if (!height) return;   // not displayed
    if (height !== this._lh || width / 32 !== this._cw) this._width = 0;
    this._lh = height;
    this._cw = width / 32;
    this._frame.style.setProperty('--_lh', `${height}px`);
  }

  get _page() { return Math.max(1, Math.floor(this._scroller.clientHeight / this._lh) - 2); }
  _scrollBy(rows) { this._scroller.scrollTop += rows * this._lh; }

  _schedule() {
    if (this._raf || !this.isConnected) return;
    this._raf = requestAnimationFrame(() => { this._raf = 0; if (this.isConnected) this._render(); });
  }

  _line(i, body = true) {
    const el = div('line');
    const tokens = this._engine.lineTokens?.(i) ?? [{ t: 'text', v: this._engine.line(i) }];
    for (const { t, v, s } of tokens) {
      if (!s && (!t || t === 'text')) { el.append(v); continue; }
      const span = document.createElement('span');
      if (s) span.style.cssText = s;
      else span.className = `tok-${t}`;
      span.textContent = v;
      el.append(span);
    }
    if (body && this._folded.has(i)) {
      const more = document.createElement('span');
      more.className = 'more';
      more.textContent = '⋯';
      more.addEventListener('mousedown', e => { e.stopPropagation(); e.preventDefault(); this.unfold(i); this.focus(); });
      el.append(more);
    }
    return el;
  }

  _render() {
    const engine = this._engine;
    const lh = this._lh;
    const n = engine.lineCount;
    const count = this._rows ? this._rows.length : n;
    this._sizer.style.height = `${count * lh}px`;
    const top = this._scroller.scrollTop;
    const height = this._scroller.clientHeight;
    const firstRow = Math.max(0, Math.min(count - 1, Math.floor(top / lh)) - OVERSCAN);
    const lastRow = Math.min(count, Math.ceil((top + height) / lh) + OVERSCAN);
    const last = lastRow >= count ? n : this._lineAt(lastRow);
    /* the lines on screen highlighted as their text now is, and those whose
       highlighting that changed made again */
    if (last > 0) engine.lineTokens?.(last - 1);
    this._forgetChanged();
    const elements = new Map();
    const numbers = [];
    const starts = this._ranges && new Set(this._ranges.map(r => r.start));
    const current = this._sel[0].head.line;
    for (let row = firstRow; row < lastRow; row++) {
      const i = this._lineAt(row);
      elements.set(i, this._elements.get(i) ?? this._line(i));
      const number = div(i === current ? 'number current' : 'number');
      number.dataset.line = String(i);
      number.appendChild(document.createElement('span')).textContent = String(i + 1);
      if (starts?.has(i)) {
        const folded = this._folded.has(i);
        const chevron = document.createElement('span');
        chevron.className = folded ? 'chevron folded' : 'chevron';
        chevron.textContent = folded ? '›' : '⌄';
        chevron.addEventListener('mousedown', () => (this._folded.has(i) ? this.unfold(i) : this.fold(i)));
        number.append(chevron);
      }
      numbers.push(number);
    }
    this._elements = elements;
    this._first = this._lineAt(firstRow);
    this._last = last;
    this._gutter.style.width = this.hasAttribute('no-line-numbers') ? (this._ranges?.length ? '16px' : '8px') : `calc(${String(n).length}ch + 24px)`;
    this._linesEl.replaceChildren(...elements.values());
    this._linesEl.style.top = this._numbers.style.top = `${firstRow * lh}px`;
    this._numbers.replaceChildren(...numbers);
    /* as wide as the widest line seen */
    for (const el of elements.values()) this._width = Math.max(this._width, el.scrollWidth);
    this._content.style.minWidth = `${this._width}px`;
    if (!this._ranges || !this._symbols) this._structure();
    this._renderSticky();
    engine.changed?.();   // made just now: nothing to do again
    this._draw();
  }

  /** Lines whose highlighting changed, to be made again. */
  _forgetChanged() {
    const changed = this._engine.changed?.();
    if (changed) for (const i of [...this._elements.keys()]) if (i >= changed.start && i < changed.end) this._elements.delete(i);
    return changed;
  }

  /** The rest of the text highlighted, in slices of idle time. */
  _highlight() {
    if (this._idle || !this._engine.highlight) return;
    this._idle = true;
    later(() => {
      this._idle = false;
      if (!this.isConnected) return;
      const start = performance.now();
      let done = false;
      while (!done && performance.now() - start < SLICE) done = this._engine.highlight(64);
      const changed = this._forgetChanged();
      if (changed && changed.start < this._last && changed.end > this._first) this._schedule();
      if (!done) this._highlight();
      else if (!this._symbols) this._structure();
    });
  }

  /** Folding ranges and the outline, found when there's time. */
  _structure() {
    if (this._finding) return;
    this._finding = true;
    later(() => {
      this._finding = false;
      if (!this.isConnected) return;
      const found = !this._ranges;
      this._foldingRanges();
      /* the outline needs every line highlighted */
      const outline = !this._symbols && (this._engine.highlight?.(0) ?? true);
      if (outline) this._symbols = this._engine.symbols?.(this._tabSize) ?? [];
      if (found || outline) this._schedule();
    });
  }

  /* ── folding ── */

  _foldingRanges() { return (this._ranges ??= this._engine.foldingRanges?.(this._tabSize) ?? []); }

  fold(line = this._sel[0].head.line) {
    const ranges = this._foldingRanges();
    const range = ranges.find(r => r.start === line) ??
      ranges.filter(r => r.start < line && line <= r.end && !this._folded.has(r.start)).at(-1);
    if (!range) return false;
    this._folded.add(range.start);
    this._foldsChanged();
    this._selectShown();
    return true;
  }

  unfold(line = this._sel[0].head.line) {
    let changed = this._folded.delete(line);
    for (const r of this._foldingRanges()) if (r.start < line && line <= r.end && this._folded.delete(r.start)) changed = true;
    if (changed) this._foldsChanged();
    return changed;
  }

  foldAll() {
    for (const r of this._foldingRanges()) this._folded.add(r.start);
    this._foldsChanged();
    this._selectShown();
  }

  unfoldAll() { this._folded.clear(); this._foldsChanged(); }

  _foldsChanged() {
    const n = this._engine.lineCount;
    const byStart = new Map(this._foldingRanges().map(r => [r.start, r.end]));
    for (const f of this._folded) if (!byStart.has(f)) this._folded.delete(f);
    const hidden = [];
    this._rows = this._rowOf = null;
    if (this._folded.size) {
      this._rows = [];
      this._rowOf = new Int32Array(n).fill(-1);
      for (let i = 0; i < n; i++) {
        this._rowOf[i] = this._rows.length;
        this._rows.push(i);
        if (this._folded.has(i)) { hidden.push({ start: i + 1, end: byStart.get(i) }); i = byStart.get(i); }
      }
    }
    this._engine.setHiddenLines?.(hidden);
    this._elements.clear();
    if (this.isConnected) this._render();
  }

  /** Carets out of the lines folded away, to the end of the line they're folded into. */
  _selectShown() {
    const rowOf = this._rowOf;
    if (!rowOf || this._sel.every(s => rowOf[s.head.line] >= 0)) return;
    this._engine.selections = this._sel.map(s => {
      let { line } = s.head;
      if (rowOf[line] >= 0) return s;
      while (rowOf[line] < 0) line--;
      const p = { line, column: this._engine.line(line).length };
      return { anchor: p, head: p };
    });
    this._sync({ reveal: false });
  }

  _row(line) { return this._rowOf ? this._rowOf[line] : line; }
  _lineAt(row) {
    const last = (this._rows ? this._rows.length : this._engine.lineCount) - 1;
    const r = Math.max(0, Math.min(last, row));
    return this._rows ? this._rows[r] : r;
  }

  scrollToLine(line) {
    this._scroller.scrollTop = Math.max(0, this._row(line)) * this._lh;
    this._render();
  }

  /* ── sticky scroll ── */

  /* The first lines of the blocks around the top line, outermost first, each
     while its block goes on below the lines pinned above it. */
  _renderSticky() {
    const lines = [];
    if (!this.hasAttribute('no-sticky') && this._ranges) {
      const topRow = Math.floor(this._scroller.scrollTop / this._lh);
      const blocks = this._symbols?.filter(s => s.end > s.line).map(s => ({ start: s.line, end: s.end }));
      let ranges = blocks?.length ? blocks : this._ranges;
      while (lines.length < PINNED) {
        const row = topRow + lines.length;
        const line = this._lineAt(row);
        const r = ranges.find(q => q.start < line && line < q.end && this._row(q.start) >= 0 && this._row(q.start) < row);
        if (!r) break;
        lines.push(r.start);
        ranges = ranges.filter(q => q.start > r.start && q.end <= r.end);
      }
    }
    const gutter = this._gutter.offsetWidth;
    this._sticky.replaceChildren(...lines.map(line => {
      const row = div('');
      row.dataset.line = String(line);
      const number = div('number', row);
      number.style.width = `${gutter}px`;
      number.appendChild(document.createElement('span')).textContent = String(line + 1);
      row.append(this._line(line, false));
      row.addEventListener('mousedown', () => {
        const p = { line, column: this._engine.line(line).length };
        this.selections = [{ anchor: p, head: p }];
        this.scrollToLine(line);
      });
      return row;
    }));
    this._sticky.style.right = `${this._scroller.offsetWidth - this._scroller.clientWidth}px`;
    this._scrolled();
  }

  /** The pinned lines' text follows the horizontal scroll; their numbers don't. */
  _scrolled() {
    for (const row of this._sticky.children) row.lastChild.style.transform = `translateX(${-this._scroller.scrollLeft}px)`;
  }

  /* ── places on screen ── */

  /** The text node and offset at a column of a line's element. */
  _nodeAt(el, column) {
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    let node = walker.nextNode();
    for (let next = node; next; next = walker.nextNode()) {
      if (next.parentNode.className === 'more') break;
      node = next;
      if (column <= node.data.length) break;
      column -= node.data.length;
    }
    return node && { node, offset: Math.min(column, node.data.length) };
  }

  /** The x of a column of a rendered line, from the content's left edge. */
  _x(line, column) {
    const el = this._elements.get(line);
    const at = this._nodeAt(el, column);
    if (!at || !this._engine.line(line)) return 4;
    const range = document.createRange();
    range.setStart(at.node, at.offset);
    range.collapse(true);
    const rect = range.getClientRects()[0] ?? range.getBoundingClientRect();
    return rect.left - this._content.getBoundingClientRect().left;
  }

  /** The place under a point (client coordinates): the nearest column. */
  _placeAt(x, y) {
    const box = this._content.getBoundingClientRect();
    const line = this._lineAt(Math.floor((y - box.top) / this._lh));
    if (!this._elements.has(line)) return { line, column: 0 };
    const at = x - box.left;
    let [a, b] = [0, this._engine.line(line).length];
    while (a < b) {
      const mid = (a + b) >> 1;
      if (this._x(line, mid + 1) > at) b = mid; else a = mid + 1;
    }
    const length = this._engine.line(line).length;
    const near = a < length && at - this._x(line, a) > this._x(line, a + 1) - at;
    return { line, column: near ? a + 1 : a };
  }

  /* ── the cursors ── */

  _draw() {
    if (!this.isConnected) return;
    const lh = this._lh;
    const marks = [];
    const carets = [];
    const shown = line => this._elements.has(line) && this._row(line) >= 0;
    const mark = (className, line, x1, x2) => {
      const el = div(className);
      el.style.top = `${this._row(line) * lh}px`;
      if (x1 !== undefined) { el.style.left = `${x1}px`; el.style.width = `${Math.max(0, x2 - x1)}px`; }
      return el;
    };
    const drawn = this._sel.filter(s => { const [from, to] = ends(s); return from.line < this._last && to.line >= this._first; });
    if (this._sel.every(isCaret))
      for (const line of new Set(drawn.map(s => s.head.line))) if (shown(line)) marks.push(mark('current-line', line));
    if (this._sel.length <= 100) {
      for (const { head } of drawn.filter(isCaret))
        for (const b of this._engine.matchingBracket?.(head) ?? [])
          if (shown(b.line)) marks.push(mark('bracket', b.line, this._x(b.line, b.column), this._x(b.line, b.column + b.length)));
    }
    for (const s of drawn) {
      const [from, to] = ends(s);
      if (!isCaret(s)) {
        for (let i = Math.max(from.line, this._first); i <= Math.min(to.line, this._last - 1); i++) {
          if (!shown(i)) continue;
          /* a line's break shows selected as a bit more width */
          const end = i === to.line ? this._x(i, to.column) : this._x(i, this._engine.line(i).length) + lh / 2;
          marks.push(mark('selected', i, this._x(i, i === from.line ? from.column : 0), end));
        }
      }
      if (!shown(s.head.line)) continue;
      const x = this._x(s.head.line, s.head.column);
      carets.push(mark('caret', s.head.line, x - 1, x + 1));
      if (s === this._sel[0]) {
        /* the textarea follows, for the input method's window */
        for (const el of [this._input, this._composed]) {
          el.style.top = `${this._row(s.head.line) * lh}px`;
          el.style.left = `${x}px`;
        }
      }
    }
    this._marks.replaceChildren(...marks);
    this._carets.replaceChildren(...carets);
  }

  _reveal(place) {
    const s = this._scroller;
    const lh = this._lh;
    const top = Math.max(0, this._row(place.line)) * lh;
    /* below the pinned lines, going up */
    const pinned = this._sticky.children.length * lh;
    const before = s.scrollTop;
    if (top < s.scrollTop + pinned) s.scrollTop = Math.max(0, top - pinned);
    else if (top + lh > s.scrollTop + s.clientHeight) s.scrollTop = top + lh - s.clientHeight;
    if (s.scrollTop !== before || !this._elements.has(place.line)) this._render();
    if (!this._elements.has(place.line)) return;
    const x = this._x(place.line, place.column);
    const visible = s.clientWidth - this._gutter.offsetWidth;
    if (x < s.scrollLeft) s.scrollLeft = Math.max(0, x - 20);
    else if (x > s.scrollLeft + visible - 20) s.scrollLeft = x - visible + 40;
  }

  /* ── input ── */

  _beforeInput(e) {
    if (this._composing || e.inputType === 'insertCompositionText') return;
    e.preventDefault();
    this._adoptSelectAll();
    if (e.inputType === 'insertText') { if (e.data) this.command('type', { text: e.data }); return; }
    if (/^insert(ReplacementText|FromPaste|FromDrop|FromYank)$/.test(e.inputType)) {
      /* where no paste event came first (a phone's paste, a drop) */
      const text = e.data ?? e.dataTransfer?.getData('text/plain');
      if (text) this.command('paste', { text: normal(text) });
      return;
    }
    const command = INPUTS[e.inputType];
    if (command) this.command(...command);
  }

  _composedText(data) {
    this._composing = false;
    this._composed.textContent = '';
    if (data) this.command('type', { text: data });
    this._fillInput();
  }

  _clipboard(e, cut) {
    if (!e.clipboardData) return;
    e.preventDefault();
    const { text, pasteOnNewLine, multicursorText } = this._engine.copy();
    e.clipboardData.setData('text/plain', text);
    e.clipboardData.setData(CLIPBOARD, JSON.stringify({ version: 1, isFromEmptySelection: pasteOnNewLine, multicursorText }));
    if (cut) this.command('editor.action.clipboardCutAction');
  }

  _paste(e) {
    e.preventDefault();
    const text = e.clipboardData?.getData('text/plain');
    if (!text) return;
    let data = null;
    try { data = JSON.parse(e.clipboardData.getData(CLIPBOARD)); } catch { /* copied elsewhere */ }
    const pieces = data?.multicursorText;
    this.command('paste', {
      text: normal(text),
      pasteOnNewLine: data?.isFromEmptySelection === true,
      multicursorText: Array.isArray(pieces) ? pieces.map(normal) : null,
    });
  }

  _key(e) {
    if (this._composing || e.isComposing || e.keyCode === 229) return;
    const leaving = this._leaving;
    if (!['Shift', 'Control', 'Alt', 'Meta'].includes(e.key)) this._leaving = e.key === 'Escape';
    const bound = this._bound(e);
    if (!bound) return;
    if (bound !== 'chord') {
      let { id } = bound;
      /* Tab goes on to the page after Escape, and where it can't indent */
      if ((id === 'tab' || id === 'outdent') && (leaving || this._tabMoves || this.readOnly)) return;
      if (id === 'cancelSelection') {
        /* the other cursors go, then the selection; then Escape is the page's */
        if (this._sel.length > 1) id = 'removeSecondaryCursors';
        else if (isCaret(this._sel[0])) return;
      }
      this.command(id, bound.args);
    }
    e.preventDefault();
    e.stopPropagation();
  }

  /* ── the mouse ── */

  _mouseDown(e, numbers) {
    if (e.button !== 0) return;
    const count = e.detail;
    this._point(e, count, numbers, e.shiftKey);
    this._endDrag();
    const move = m => this._point(m, count, numbers, true);
    const up = () => this._endDrag();
    window.addEventListener('mousemove', move);
    window.addEventListener('mouseup', up);
    this._dragging = { move, up };
  }

  _endDrag() {
    if (!this._dragging) return;
    window.removeEventListener('mousemove', this._dragging.move);
    window.removeEventListener('mouseup', this._dragging.up);
    this._dragging = null;
  }

  /** VS Code's mouse (`ViewController.dispatchMouse`); `selecting` when dragged or with Shift. */
  _point(e, count, numbers, selecting) {
    const position = this._placeAt(e.clientX, e.clientY);
    const alt = e.altKey;
    if (!numbers && count === 1 && alt) {
      if (e.ctrlKey || e.metaKey) return;
      if (e.shiftKey) {
        /* a column selection, to where the mouse is, past the line's end too */
        const x = e.clientX - this._content.getBoundingClientRect().left - 4;
        this.command('columnSelect', { line: position.line, column: Math.max(0, Math.round(x / this._cw)), extend: true });
        return;
      }
      this.command(selecting ? '_lastCursorMoveToSelect' : 'createCursor', { position });
      return;
    }
    let id;
    if (numbers) id = alt ? (selecting ? 'lastCursorLineSelect' : 'createCursor') : selecting ? '_lineSelectDrag' : '_lineSelect';
    else if (count >= 4) id = 'editor.action.selectAll';
    else if (count === 3) id = alt ? (selecting ? 'lastCursorLineSelectDrag' : 'lastCursorLineSelect') : selecting ? '_lineSelectDrag' : '_lineSelect';
    else if (count === 2) id = alt ? 'lastCursorWordSelect' : selecting ? '_wordSelectDrag' : '_wordSelect';
    else id = selecting ? '_moveToSelect' : '_moveTo';
    this.command(id, id === 'createCursor' ? { position, wholeLine: numbers } : { position });
  }
}

customElements.define('forgo-code-editor', ForgoCodeEditor);
