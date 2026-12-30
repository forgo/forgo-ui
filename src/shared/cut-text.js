/**
 * Cut text — text that ends in "…" can still be read: a tooltip with all of it,
 * only while it really is cut off.
 *
 *   cutTextTooltips(el) → stop()   everything inside `el`, now and later (a table: each of its
 *                                  cells); components that cut their own text call it on themselves
 *   isCut(el)                      is its text cut off right now? (text-overflow or line-clamp)
 *   nameTooltip(el, () => text)    a tooltip that says what a picture is, on something without words
 *                                  of its own (an avatar): always, not only when text is cut off
 *   fullText(el)                   the text a reader sees in it, slotted content included
 *
 * Opens after a short rest of the pointer, or when the keyboard gets there (focus, or a
 * list's highlighted row); from one to the next there's no wait. Above a row in a list or a
 * table, below anything else, or wherever there's room. In a row the pointer goes through
 * the tip, so it never blocks the next one. Escape and a press close it; both still do their own job.
 *
 * `no-tooltip` on an element turns it off for everything inside. An element with a `title`
 * keeps the browser's own tooltip instead.
 *
 * It looks like forgo-tooltip (the same --forgo-tooltip-* variables, read where the text is).
 * Screen readers already get the whole text, so the tip is hidden from them. One tip and one
 * set of listeners serve the whole page.
 */
import { FloatingController } from './floating-controller.js';
import { flatParent } from './flat-tree.js';
import { popupStyles } from './popup.js';
import { tipStyles } from './tip.js';

const WAIT = 400, LINGER = 120, WARM = 300;          // ms: before the first; before closing; no wait again within
const GAP = 'var(--forgo-tooltip-popup-gap, var(--forgo-popup-gap, 6px))';
const NAV = /^(Tab|Arrow.+|Home|End|PageUp|PageDown)$/;
const ITEM = 'button, [role="button"], [role="option"], [role="tab"], [role="menuitem"], [role="radio"]';
const ROW = 'tr, li, [role="row"], [role="option"], [role="menuitem"], [role="treeitem"]';

const enrolled = new WeakSet();

export function cutTextTooltips(el) {
  enrolled.add(el);
  return () => enrolled.delete(el);
}

const names = new WeakMap();
export function nameTooltip(el, text) { names.set(el, text); }

let ruler;
function textWidth(text, cs) {
  ruler ??= document.createElement('canvas').getContext('2d');
  ruler.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
  return ruler.measureText(text).width + (parseFloat(cs.letterSpacing) || 0) * text.length;
}

export function isCut(el) {
  const cs = getComputedStyle(el);
  if (cs.webkitLineClamp > 0) return cs.overflowY !== 'visible' && el.scrollHeight > el.clientHeight + 1;
  /* a field always clips its text, though Safari calls its overflow visible */
  if (cs.textOverflow !== 'ellipsis' || !el.clientWidth || (cs.overflowX === 'visible' && el.localName !== 'input')) return false;
  const edges = ['paddingLeft', 'paddingRight', 'borderLeftWidth', 'borderRightWidth'].reduce((sum, side) => sum + parseFloat(cs[side]), 0);
  const room = el.getBoundingClientRect().width - edges;
  if (el.localName === 'input') {
    if (el.type === 'password' || el.matches(':focus')) return false;
    return el.scrollWidth > el.clientWidth || textWidth(el.value, cs) > room + 1;       // Safari's scrollWidth leaves out a field's text
  }
  if (el.scrollWidth > el.clientWidth) return true;
  if (cs.whiteSpace !== 'nowrap') return false;
  /* scrollWidth and clientWidth are whole pixels, and half a pixel too much already shows "…": measure exactly */
  const range = document.createRange();
  range.selectNodeContents(el);
  return range.getBoundingClientRect().width > room + 0.1;
}

const UNREAD = 'button, svg, style, script, template, .sr, [aria-hidden="true"], [hidden]';
export function fullText(el) {
  if (el.localName === 'input') return el.value;
  const read = n => {
    if (n.nodeType === Node.TEXT_NODE) return n.data;
    if (n.nodeType !== Node.ELEMENT_NODE || n.matches(UNREAD)) return '';
    return n.localName === 'slot' ? (n.assignedNodes().length ? n.assignedNodes() : [...n.childNodes]).map(read).join('') : [...n.childNodes].map(read).join('');
  };
  return [...el.childNodes].map(read).join('').replace(/\s+/g, ' ').trim();
}

/* the cut texts an item shows; a component's own, not those of components inside it */
const cutsIn = item => (item.shadowRoot ? [...item.shadowRoot.querySelectorAll('*')] : [item, ...item.querySelectorAll('*')]).filter(isCut);

/* from the element pointed at or focused, outwards → { anchor, text, row } | null */
function find(start, item) {
  let cuts = item ? cutsIn(item) : [], from = cuts.length ? item : null, on = false, row = false, named = null;
  for (let n = start; n; n = flatParent(n)) {
    if (!(n instanceof Element)) continue;
    if (n.hasAttribute('no-tooltip')) return null;
    if (!named && names.get(n)?.()) named = n;
    if (!cuts.length && !item && !on) {
      if (isCut(n)) cuts = [from = n];
      else if (n.matches(ITEM)) { cuts = cutsIn(n); from = n; }
    }
    if (!on && n.hasAttribute('title')) return null;
    on ||= enrolled.has(n);
    row ||= n.matches(ROW);
  }
  if (named && !cuts.length) return { anchor: named, text: names.get(named)(), row: false, always: true };
  if (!on || !cuts.length) return null;
  const text = cuts.map(fullText).filter(Boolean).join(', ');
  return text ? { anchor: cuts.length === 1 ? cuts[0] : from, text, row } : null;
}

/* ── the one tip ─────────────────────────────────────────────────────── */
let tip = null, shown = null, next = null, pressed = null, timer = 0, warmUntil = 0;

function build() {
  const holder = document.createElement('div');
  holder.style.cssText = 'position:fixed;width:0;height:0';       // no room of its own, whatever <body> is
  holder.setAttribute('aria-hidden', 'true');
  const root = holder.attachShadow({ mode: 'open' });
  root.adoptedStyleSheets = [popupStyles, tipStyles];
  const panel = root.appendChild(document.createElement('div'));
  panel.className = 'tip';
  panel.setAttribute('part', 'tip');
  const floating = new FloatingController(null, panel, {
    topLayer: true, join: false, over: true, gap: GAP, restoreFocus: false, onHide: close,
    onReposition: () => { if (shown && !(shown.anchor.isConnected && shown.stillCut())) queueMicrotask(close); },
  });
  /* what the look reads, taken from where the text is: a dark island's tip is a dark island's */
  const css = tipStyles.cssRules, names = new Set(`${[...css].map(r => r.cssText).join('')}${GAP}`.match(/--forgo-[a-z0-9-]+/g));
  return { holder, panel, floating, names };
}

function show(what) {
  close();
  next = null;
  if (!what.anchor.isConnected) return;
  tip ??= build();
  const from = getComputedStyle(what.anchor), { style } = tip.holder;
  for (const name of tip.names) {
    const value = from.getPropertyValue(name);
    if (value) style.setProperty(name, value); else style.removeProperty(name);
  }
  style.colorScheme = from.colorScheme;
  style.direction = from.direction;
  tip.panel.style.pointerEvents = what.row ? 'none' : '';
  tip.panel.textContent = what.text;
  document.body.append(tip.holder);
  const inside = what.anchor;
  shown = { ...what, stillCut: () => what.always || isCut(inside) || cutsIn(inside).length > 0 };
  tip.floating.anchor = what.anchor;
  tip.floating.opts.placement = what.row ? 'top-start' : 'bottom-start';
  tip.floating.open();
}

function close() {
  clearTimeout(timer);
  next = null;
  if (!shown) return;
  shown = null;
  warmUntil = performance.now() + WARM;
  tip.floating.close();
  tip.holder.remove();
}

function want(what) {
  if (what && (what.anchor === shown?.anchor || what.anchor === next?.anchor)) {
    if (what.anchor === shown?.anchor) { clearTimeout(timer); next = null; if (what.text !== shown.text) show(what); }
    return;
  }
  clearTimeout(timer);
  next = what;
  if (!what) { if (shown) timer = setTimeout(close, LINGER); return; }
  if (shown || performance.now() < warmUntil) show(what);
  else timer = setTimeout(show, WAIT, what);
}

/* ── what the page does ──────────────────────────────────────────────── */
let over = null;          // what the pointer was last on, however deep
function onOver(e) {
  if (e.pointerType === 'touch' || e.buttons) return;
  const path = e.composedPath();
  if (e.type === 'pointermove' && path[0] === over) return;
  over = path[0];
  if (tip && path.includes(tip.holder)) { clearTimeout(timer); return; }
  const what = path[0] instanceof Element ? find(path[0]) : null;
  if (pressed && what?.anchor === pressed) return;       // it was pressed: enough, until the pointer goes elsewhere
  pressed = null;
  want(what);
}

/* where the keyboard is: the focused element, or the row its aria-activedescendant names */
function atKeyboard() {
  let el = document.activeElement;
  while (el?.shadowRoot?.activeElement) el = el.shadowRoot.activeElement;
  const id = el?.getAttribute('aria-activedescendant'), row = id && el.getRootNode().getElementById(id);
  return row || (el?.matches(':focus-visible') ? el : null);
}

function onKey(e) {
  if (!NAV.test(e.key)) { if (!/^(Shift|Control|Alt|Meta)$/.test(e.key)) close(); return; }
  /* two frames: a list may open, scroll or draw its rows first */
  requestAnimationFrame(() => requestAnimationFrame(() => { const el = atKeyboard(); want(el && find(el, el)); }));
}

if (typeof document !== 'undefined') {
  const on = (type, fn) => document.addEventListener(type, fn, { capture: true, passive: true });
  on('pointerover', onOver);
  /* from one option to the next inside one component, the page hears of no pointerover: only of moves */
  on('pointermove', onOver);
  on('pointerout', e => { if (!e.relatedTarget && e.pointerType !== 'touch') want(null); });   // out of the window
  on('pointerdown', () => { pressed = shown?.anchor ?? next?.anchor ?? null; close(); });
  on('keydown', onKey);
}
