/**
 * The editor's own engine: plain text, many cursors and undo, no highlighting.
 * <forgo-code-editor> uses it until it's given another. Pure; no DOM.
 *
 * It answers the calls the view makes of any engine (the ones marked * are
 * optional there):
 *
 *   lineCount, line(i), text          the text
 *   lineTokens(i)*                    a line as [{ t: role, v: text }], or with a theme [{ v, s: CSS declarations }]
 *   theme* (get / set), themeColors*  a VS Code theme by name, or null; its editor colors by VS Code's names
 *   selections (get / set)            [{ anchor, head }], the primary first
 *   command(id, args)                 by VS Code's command IDs → whether the text changed
 *   takeEdits()                       edits since last asked: [{ from, to, text }]
 *   replace(from, to, text)           an edit from outside the commands
 *   copy()                            { text, pasteOnNewLine, multicursorText }
 *   setOptions({ tabSize, … })        VS Code's settings, by name
 *   changed()*, highlight(lines)*     highlighting that moved on; more of it, between frames
 *   matchingBracket(place)*, foldingRanges(tabSize)*, symbols(tabSize)*, setHiddenLines(ranges)*
 *
 * Places are { line, column }, from 0, columns in UTF-16 code units. A command
 * it doesn't know does nothing.
 */
const compare = (a, b) => a.line - b.line || a.column - b.column;
const caret = p => ({ anchor: p, head: p });
const ends = s => (compare(s.anchor, s.head) <= 0 ? [s.anchor, s.head] : [s.head, s.anchor]);
const isCaret = s => compare(s.anchor, s.head) === 0;
const WORD = /[\p{L}\p{N}_]/u;
const kindOf = c => (/\s/.test(c) ? 0 : WORD.test(c) ? 1 : 2);

/** Where `text` put in at `p` ends. */
function advance(p, text) {
  const lines = text.split('\n');
  const last = lines[lines.length - 1].length;
  return lines.length === 1 ? { line: p.line, column: p.column + last } : { line: p.line + lines.length - 1, column: last };
}

/** `p`, not before `to`, after the text from `from` to `to` became `text`. */
function carry(p, { from, to, text }) {
  const end = advance(from, text);
  return p.line === to.line ? { line: end.line, column: end.column + p.column - to.column } : { line: p.line + end.line - to.line, column: p.column };
}

export class PlainEngine {
  #lines;
  #cursors = [{ ...caret({ line: 0, column: 0 }), goal: null }];
  #options = { tabSize: 4, indentSize: 4, insertSpaces: true, pageSize: 20, readOnly: false };
  #edits = [];
  #done = [];
  #undone = [];
  #joins = false;       // whether typing on goes in the last step
  #hidden = [];

  constructor(text = '') { this.#lines = String(text).split('\n'); }

  get lineCount() { return this.#lines.length; }
  get text() { return this.#lines.join('\n'); }
  line(i) { return this.#lines[i]; }

  get selections() { return this.#cursors.map(({ anchor, head }) => ({ anchor: { ...anchor }, head: { ...head } })); }
  set selections(all) {
    if (all.length) this.#place(all.map(s => ({ anchor: this.#valid(s.anchor), head: this.#valid(s.head) })));
    this.#joins = false;
  }

  setOptions(options) { this.#options = { ...this.#options, ...options }; }
  setHiddenLines(ranges) { this.#hidden = ranges; }
  takeEdits() { const edits = this.#edits; this.#edits = []; return edits; }

  copy() {
    const all = [...this.#cursors].sort((a, b) => compare(ends(a)[0], ends(b)[0]));
    const picked = all.filter(s => !isCaret(s));
    if (!picked.length) {
      const lines = [...new Set(all.map(s => s.head.line))].map(l => `${this.#lines[l]}\n`);
      return { text: lines.join(''), pasteOnNewLine: all.length === 1, multicursorText: lines.length > 1 ? lines : null };
    }
    const pieces = picked.map(s => this.#between(...ends(s)));
    return { text: pieces.join('\n'), pasteOnNewLine: false, multicursorText: pieces.length > 1 ? pieces : null };
  }

  replace(from, to, text) {
    [from, to] = [this.#valid(from), this.#valid(to)];
    this.#apply([{ from, to, text }], 'replace', this.#cursors.map(s => {
      const moved = p => (compare(p, to) >= 0 ? carry(p, { from, to, text }) : compare(p, from) > 0 ? from : p);
      return { anchor: moved(s.anchor), head: moved(s.head) };
    }));
  }

  command(id, args = {}) {
    const move = /^cursor(Left|Right|Up|Down|PageUp|PageDown|Home|End|Top|Bottom|WordLeft|WordEndRight|WordRight)(Select)?$/.exec(id);
    if (move) return this.#move(move[1], !!move[2]);
    const run = this.#commands[id];
    if (!run) return false;
    const before = this.#edits.length;
    run(args);
    return this.#edits.length > before;
  }

  /* ── commands ── */

  #commands = {
    type: ({ text }) => (text === '\n' ? this.#enter() : this.#insert(text, 'type')),
    paste: ({ text, pasteOnNewLine, multicursorText }) => this.#paste(text, pasteOnNewLine, multicursorText),
    tab: () => this.#tab(),
    outdent: () => this.#shiftLines(-1),
    'editor.action.indentLines': () => this.#shiftLines(1),
    'editor.action.outdentLines': () => this.#shiftLines(-1),
    deleteLeft: () => this.#delete(p => this.#step(p, -1), 'delete'),
    deleteRight: () => this.#delete(p => this.#step(p, 1), 'delete'),
    deleteWordLeft: () => this.#delete(p => this.#word(p, -1)),
    deleteWordRight: () => this.#delete(p => this.#word(p, 1)),
    deleteAllLeft: () => this.#delete(p => (p.column ? { line: p.line, column: 0 } : this.#step(p, -1))),
    deleteAllRight: () => this.#delete(p => (p.column < this.#lines[p.line].length ? this.#lineEnd(p.line) : this.#step(p, 1))),
    'editor.action.clipboardCutAction': () => this.#cut(),
    'editor.action.selectAll': () => this.#select([{ anchor: { line: 0, column: 0 }, head: this.#end() }]),
    cancelSelection: () => this.#select([caret(this.#cursors[0].head)]),
    removeSecondaryCursors: () => this.#select([this.#cursors[0]]),
    cursorMove: ({ to, select }) => {
      const at = { wrappedLineStart: 'LineStart', wrappedLineEnd: 'End' }[to];
      if (at) this.#move(at, select);
    },
    _moveTo: ({ position }) => this.#select([caret(this.#valid(position))]),
    _moveToSelect: ({ position }) => this.#select([{ anchor: this.#cursors[0].anchor, head: this.#valid(position) }]),
    createCursor: ({ position }) => {
      const p = this.#valid(position);
      const at = this.#cursors.findIndex(s => compare(ends(s)[0], p) <= 0 && compare(p, ends(s)[1]) <= 0);
      if (at >= 0 && this.#cursors.length > 1) this.#select(this.#cursors.filter((_, i) => i !== at));
      else this.#select([...this.#cursors, caret(p)]);
    },
    _lastCursorMoveToSelect: ({ position }) =>
      this.#select(this.#cursors.map((s, i, all) => (i === all.length - 1 ? { anchor: s.anchor, head: this.#valid(position) } : s))),
    _wordSelect: ({ position }) => {
      const { line, column } = this.#valid(position);
      const text = this.#lines[line];
      if (!text) return this.#select([caret({ line, column })]);
      const at = column > 0 && (column === text.length || (kindOf(text[column]) !== 1 && kindOf(text[column - 1]) === 1)) ? column - 1 : column;
      let [a, b] = [at, at];
      while (a > 0 && kindOf(text[a - 1]) === kindOf(text[at])) a--;
      while (b < text.length && kindOf(text[b]) === kindOf(text[at])) b++;
      this.#select([{ anchor: { line, column: a }, head: { line, column: b } }]);
    },
    _wordSelectDrag: ({ position }) => this.#commands._moveToSelect({ position }),
    _lineSelect: ({ position }) => {
      const { line } = this.#valid(position);
      this.#select([{ anchor: { line, column: 0 }, head: this.#nextLine(line) }]);
    },
    _lineSelectDrag: ({ position }) => {
      const { anchor } = this.#cursors[0];
      const { line } = this.#valid(position);
      this.#select([{ anchor, head: line < anchor.line ? { line, column: 0 } : this.#nextLine(line) }]);
    },
    undo: () => this.#undo(this.#done, this.#undone),
    redo: () => this.#undo(this.#undone, this.#done),
  };

  /* ── places ── */

  #end() { return this.#lineEnd(this.#lines.length - 1); }
  #lineEnd(line) { return { line, column: this.#lines[line].length }; }
  #nextLine(line) { return line + 1 < this.#lines.length ? { line: line + 1, column: 0 } : this.#end(); }

  #valid(p) {
    if (p.line >= this.#lines.length) return this.#end();
    const text = this.#lines[p.line];
    const column = Math.max(0, Math.min(text.length, p.column));
    const inside = column > 0 && /[\uDC00-\uDFFF]/.test(text[column] ?? '') && /[\uD800-\uDBFF]/.test(text[column - 1]);
    return { line: p.line, column: inside ? column - 1 : column };
  }

  /** The place a character before (-1) or after (1). */
  #step(p, by) {
    const text = this.#lines[p.line];
    if (by < 0) {
      if (p.column === 0) return p.line ? this.#lineEnd(p.line - 1) : p;
      return this.#valid({ line: p.line, column: p.column - 1 });
    }
    if (p.column === text.length) return p.line + 1 < this.#lines.length ? { line: p.line + 1, column: 0 } : p;
    return { line: p.line, column: p.column + String.fromCodePoint(text.codePointAt(p.column)).length };
  }

  #word(p, by) {
    const text = this.#lines[p.line];
    let c = p.column;
    if (by < 0) {
      if (c === 0) return this.#step(p, -1);
      while (c > 0 && kindOf(text[c - 1]) === 0) c--;
      const kind = c > 0 ? kindOf(text[c - 1]) : 0;
      while (c > 0 && kindOf(text[c - 1]) === kind) c--;
    } else {
      if (c === text.length) return this.#step(p, 1);
      while (c < text.length && kindOf(text[c]) === 0) c++;
      const kind = c < text.length ? kindOf(text[c]) : 0;
      while (c < text.length && kindOf(text[c]) === kind) c++;
    }
    return { line: p.line, column: c };
  }

  #isHidden(line) { return this.#hidden.some(r => r.start <= line && line <= r.end); }

  #vertical(p, count, goal) {
    let line = p.line;
    for (let left = Math.abs(count); left > 0; left--) {
      let next = line + Math.sign(count);
      while (this.#isHidden(next)) next += Math.sign(count);
      if (next < 0) return { line: 0, column: 0 };
      if (next >= this.#lines.length) return this.#lineEnd(line);
      line = next;
    }
    return this.#valid({ line, column: goal });
  }

  #move(to, select) {
    const page = this.#options.pageSize;
    const rows = { Up: -1, Down: 1, PageUp: -page, PageDown: page }[to];
    this.#place(this.#cursors.map(s => {
      const [from, end] = ends(s);
      let p = s.head;
      let goal = null;
      if (rows) {
        if (!select && !isCaret(s)) p = rows < 0 ? from : end;
        goal = s.goal ?? p.column;
        p = this.#vertical(p, rows, goal);
      } else if (!select && !isCaret(s) && (to === 'Left' || to === 'Right')) p = to === 'Left' ? from : end;
      else if (to === 'Left' || to === 'Right') p = this.#step(p, to === 'Left' ? -1 : 1);
      else if (to === 'WordLeft') p = this.#word(p, -1);
      else if (to === 'WordRight' || to === 'WordEndRight') p = this.#word(p, 1);
      else if (to === 'Top') p = { line: 0, column: 0 };
      else if (to === 'Bottom') p = this.#end();
      else if (to === 'End') p = this.#lineEnd(p.line);
      else if (to === 'LineStart') p = { line: p.line, column: 0 };
      else {
        const first = this.#lines[p.line].search(/\S|$/);
        p = { line: p.line, column: p.column === first ? 0 : first };
      }
      return { anchor: select ? s.anchor : p, head: p, goal };
    }));
    this.#joins = false;
    return false;
  }

  #select(all) { this.#place(all); this.#joins = false; }

  /** The cursors, those that meet made one, the primary first. */
  #place(all) {
    const order = all.map((s, i) => ({ anchor: s.anchor, head: s.head, goal: s.goal ?? null, i }))
      .sort((a, b) => compare(ends(a)[0], ends(b)[0]) || compare(ends(a)[1], ends(b)[1]));
    const out = [];
    for (const s of order) {
      const last = out[out.length - 1];
      const meets = last && compare(ends(s)[0], ends(last)[1]) - (isCaret(s) || isCaret(last) ? 1e-9 : 0) < 0;
      if (!meets) { out.push(s); continue; }
      const from = ends(last)[0];
      const to = compare(ends(s)[1], ends(last)[1]) > 0 ? ends(s)[1] : ends(last)[1];
      const back = compare(last.head, last.anchor) < 0;
      Object.assign(last, back ? { anchor: to, head: from } : { anchor: from, head: to }, { i: Math.min(last.i, s.i) });
    }
    this.#cursors = out.sort((a, b) => a.i - b.i).map(({ anchor, head, goal }) => ({ anchor, head, goal }));
  }

  /* ── edits ── */

  #between(from, to) {
    if (from.line === to.line) return this.#lines[from.line].slice(from.column, to.column);
    return [this.#lines[from.line].slice(from.column), ...this.#lines.slice(from.line + 1, to.line), this.#lines[to.line].slice(0, to.column)].join('\n');
  }

  /** One edit made, and kept for takeEdits: what undoes it. */
  #put({ from, to, text }) {
    const removed = this.#between(from, to);
    const put = (this.#lines[from.line].slice(0, from.column) + text + this.#lines[to.line].slice(to.column)).split('\n');
    if (put.length === 1 && from.line === to.line) this.#lines[from.line] = put[0];
    else this.#lines = this.#lines.slice(0, from.line).concat(put, this.#lines.slice(to.line + 1));
    this.#edits.push({ from, to, text });
    return { from, to: advance(from, text), text: removed };
  }

  /**
   * One edit for each cursor, all at once: `edits` in the cursors' order.
   * Each cursor ends after its text, or as `after` says.
   */
  #apply(edits, kind, after) {
    if (this.#options.readOnly && kind !== 'replace') return;
    const before = this.selections;
    const order = edits.map((e, i) => ({ ...e, i })).sort((a, b) => compare(a.from, b.from) || compare(a.to, b.to));
    const undo = [];
    const heads = [];
    for (let k = order.length - 1; k >= 0; k--) {
      const e = order[k];
      if (compare(e.from, e.to) || e.text) undo.push(this.#put(e));
      for (const h of heads) h.at = carry(h.at, e);
      heads.push({ i: e.i, at: advance(e.from, e.text) });
    }
    this.#place(after ?? heads.sort((a, b) => a.i - b.i).map(h => caret(h.at)));
    if (!undo.length) return;
    const last = this.#done[this.#done.length - 1];
    if (this.#joins && last?.kind === kind && (kind === 'type' || kind === 'delete')) {
      last.undo.push(...undo);
      last.after = this.selections;
    } else this.#done.push({ kind, undo, before, after: this.selections });
    this.#undone = [];
    this.#joins = true;
  }

  #undo(from, to) {
    if (this.#options.readOnly) return;
    const step = from.pop();
    if (!step) return;
    const undo = [...step.undo].reverse().map(e => this.#put(e));
    to.push({ kind: step.kind, undo, before: step.after, after: step.before });
    this.#place(step.before);
    this.#joins = false;
  }

  #insert(text, kind) {
    this.#apply(this.#cursors.map(s => { const [from, to] = ends(s); return { from, to, text }; }), kind);
  }

  #enter() {
    this.#joins = false;
    this.#apply(this.#cursors.map(s => {
      const [from, to] = ends(s);
      const lead = this.#lines[from.line].slice(0, from.column).match(/^[ \t]*/)[0];
      return { from, to, text: `\n${lead}` };
    }), 'type');
  }

  #paste(text, whole, pieces) {
    this.#joins = false;
    const n = this.#cursors.length;
    if (!pieces || pieces.length !== n) pieces = n > 1 && text.split('\n').length === n ? text.split('\n') : null;
    const rank = new Map([...this.#cursors.keys()].sort((a, b) => compare(ends(this.#cursors[a])[0], ends(this.#cursors[b])[0])).map((c, k) => [c, k]));
    if (whole && n === 1 && isCaret(this.#cursors[0])) {
      const { head } = this.#cursors[0];
      const at = { line: head.line, column: 0 };
      return this.#apply([{ from: at, to: at, text }], 'paste', [caret(carry(head, { from: at, to: at, text }))]);
    }
    this.#apply(this.#cursors.map((s, i) => { const [from, to] = ends(s); return { from, to, text: pieces ? pieces[rank.get(i)] : text }; }), 'paste');
  }

  #delete(to, kind = 'deleteMore') {
    const edits = this.#cursors.map(s => {
      const [a, b] = isCaret(s) ? ends({ anchor: s.head, head: to(s.head) }) : ends(s);
      return { from: a, to: b, text: '' };
    });
    /* carets side by side may reach over each other: each keeps what's left */
    const order = [...edits].sort((a, b) => compare(a.from, b.from));
    for (let i = 1; i < order.length; i++) if (compare(order[i].from, order[i - 1].to) < 0) order[i].from = order[i - 1].to;
    for (const e of order) if (compare(e.to, e.from) < 0) e.to = e.from;
    this.#apply(edits, kind);
  }

  #cut() {
    this.#joins = false;
    if (this.#cursors.some(s => !isCaret(s))) return this.#insert('', 'cut');
    const lines = [...new Set(this.#cursors.map(s => s.head.line))];
    this.#place(lines.map(line => caret({ line, column: 0 })));
    this.#apply(lines.map(line => ({ from: { line, column: 0 }, to: this.#nextLine(line), text: '' })), 'cut');
  }

  #unit() { return this.#options.insertSpaces ? ' '.repeat(this.#options.indentSize) : '\t'; }

  #tab() {
    if (this.#cursors.some(s => s.anchor.line !== s.head.line)) return this.#shiftLines(1);
    this.#joins = false;
    const { indentSize, insertSpaces } = this.#options;
    this.#apply(this.#cursors.map(s => {
      const [from, to] = ends(s);
      return { from, to, text: insertSpaces ? ' '.repeat(indentSize - (from.column % indentSize)) : '\t' };
    }), 'tab');
  }

  /** The selected lines an indent more (1) or less (-1). */
  #shiftLines(by) {
    this.#joins = false;
    const lines = new Set();
    for (const s of this.#cursors) {
      const [from, to] = ends(s);
      const last = to.line > from.line && to.column === 0 ? to.line - 1 : to.line;
      for (let l = from.line; l <= last; l++) lines.add(l);
    }
    const unit = this.#unit();
    const change = new Map();
    for (const line of lines) {
      const text = this.#lines[line];
      if (by > 0) { if (text) change.set(line, { take: 0, put: unit }); }
      else {
        const take = text[0] === '\t' ? 1 : Math.min(text.match(/^ */)[0].length, this.#options.indentSize);
        if (take) change.set(line, { take, put: '' });
      }
    }
    const moved = p => {
      const c = change.get(p.line);
      return c && (p.column > 0 || by < 0) ? { line: p.line, column: Math.max(0, p.column - c.take + c.put.length) } : p;
    };
    const after = this.#cursors.map(s => ({ anchor: moved(s.anchor), head: moved(s.head) }));
    if (change.size) this.#apply([...change].map(([line, c]) => ({ from: { line, column: 0 }, to: { line, column: c.take }, text: c.put })), 'indent', after);
  }
}
