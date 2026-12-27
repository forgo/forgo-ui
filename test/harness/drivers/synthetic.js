/**
 * Synthetic driver — dispatches realistic, composed event sequences in-page.
 *
 * Events are untrusted (isTrusted=false), so the driver also performs the
 * browser's default actions itself: focus on mousedown, click after
 * mouseup, sequential Tab navigation over the flattened tree, Space/Enter
 * activation, text insertion (beforeinput → value → input), implicit form
 * submission, and `change` on blur. The trusted CDP driver needs none of this;
 * running specs under both drivers keeps this emulation honest.
 */
import { deepActiveElement, deepElementFromPoint, composedParent, isFocusable, tabOrder } from '../dom.js';
import { keyDef, MODIFIERS } from '../keys.js';

const TEXT_INPUT = /^(text|search|email|url|tel|password|number)$/;

export function syntheticDriver(win = window) {
  const doc = win.document;
  const mods = new Set();
  let hovered = null;
  let pressed = null;           // element that received mousedown
  let suppressCompat = false;   // pointerdown was cancelled → no mousedown/mouseup
  const dirty = new WeakMap();  // text control → value at focus time

  const modProps = () => Object.fromEntries(Object.values(MODIFIERS).map(m => [m.prop, mods.has(m.key)]));
  const mouseInit = (x, y, extra = {}) => ({
    bubbles: true, cancelable: true, composed: true, view: win,
    clientX: x, clientY: y, screenX: x, screenY: y, button: 0, buttons: 0, ...modProps(), ...extra,
  });
  const fire = (el, Type, type, init) => el.dispatchEvent(new Type(type, init));
  const ancestors = el => { const out = []; for (let n = el; n && n !== doc; n = composedParent(n)) if (n instanceof Element) out.push(n); return out; };

  function setHover(target, x, y) {
    if (target === hovered) return;
    const from = hovered, fromChain = ancestors(from), toChain = ancestors(target);
    if (from) {
      fire(from, PointerEvent, 'pointerout', mouseInit(x, y, { relatedTarget: target, pointerType: 'mouse' }));
      fire(from, MouseEvent, 'mouseout', mouseInit(x, y, { relatedTarget: target }));
      for (const n of fromChain.filter(n => !toChain.includes(n))) {
        fire(n, PointerEvent, 'pointerleave', { ...mouseInit(x, y, { relatedTarget: target, pointerType: 'mouse' }), bubbles: false });
        fire(n, MouseEvent, 'mouseleave', { ...mouseInit(x, y, { relatedTarget: target }), bubbles: false });
      }
    }
    if (target) {
      fire(target, PointerEvent, 'pointerover', mouseInit(x, y, { relatedTarget: from, pointerType: 'mouse' }));
      fire(target, MouseEvent, 'mouseover', mouseInit(x, y, { relatedTarget: from }));
      for (const n of toChain.filter(n => !fromChain.includes(n)).reverse()) {
        fire(n, PointerEvent, 'pointerenter', { ...mouseInit(x, y, { relatedTarget: from, pointerType: 'mouse' }), bubbles: false });
        fire(n, MouseEvent, 'mouseenter', { ...mouseInit(x, y, { relatedTarget: from }), bubbles: false });
      }
    }
    hovered = target;
  }

  /** Move focus like the browser: fires change on the control being left. */
  function focusEl(el, { keyboard = false } = {}) {
    const prev = deepActiveElement(doc);
    if (prev === el) return;
    if (prev && dirty.has(prev) && dirty.get(prev) !== prev.value)
      fire(prev, Event, 'change', { bubbles: true, composed: false });
    /* focusVisible mirrors the browser's heuristic: keyboard-initiated focus shows the ring */
    if (el) el.focus({ focusVisible: keyboard });
    else prev?.blur();
    const now = deepActiveElement(doc);
    if (now && 'value' in now && (now.localName === 'textarea' || TEXT_INPUT.test(now.type))) dirty.set(now, now.value);
  }

  /* Mouse focus: nearest focusable composed ancestor (tabindex -1 counts), or a delegatesFocus host. */
  function mouseFocusTarget(el) {
    for (let n = el; n && n !== doc; n = composedParent(n)) {
      if (!(n instanceof Element)) continue;
      if (n.shadowRoot?.delegatesFocus) return n;
      if (isFocusable(n)) return n;
    }
    return null;
  }

  function activate(el) {
    fire(el, MouseEvent, 'click', mouseInit(0, 0, { detail: 0 }));
  }

  function isTextControl(el) {
    return el && ((el.localName === 'input' && TEXT_INPUT.test(el.type)) || el.localName === 'textarea');
  }

  /* a number has no caret a script can use: the first letter after it got the focus replaces it, the next go to the end */
  let typing = null;
  function splice(el, text, s, e) {
    if (el.selectionStart !== null) { el.setRangeText(text, s, e, 'end'); return; }
    const kept = typing === el ? el.dataset.typed ?? el.value : '';
    el.dataset.typed = text === '' ? kept.slice(0, -1) : kept + text;           // "7." isn't a number yet, but is on its way to be
    el.value = el.dataset.typed;
    typing = el;
  }

  function editText(el, inputType, data) {
    if (!dirty.has(el)) dirty.set(el, el.value);                 // a script gave it the focus
    if (!fire(el, InputEvent, 'beforeinput', { bubbles: true, cancelable: true, composed: true, inputType, data })) return;
    const s = el.selectionStart ?? (typing === el ? el.value.length : 0), e = el.selectionEnd ?? el.value.length;
    if (inputType === 'insertText' || inputType === 'insertLineBreak') {
      /* like the browser: user input can't exceed maxlength */
      const max = el.maxLength > -1 ? el.maxLength : Infinity;
      const room = max - (el.value.length - (e - s));
      if (room <= 0) return;
      splice(el, data.slice(0, room), s, e);
    }
    else if (inputType === 'deleteContentBackward') {
      if (s !== e) splice(el, '', s, e);
      else if (s > 0) splice(el, '', s - 1, s);
      else return;
    } else if (inputType === 'deleteContentForward') {
      if (s !== e) splice(el, '', s, e);
      else if (s < el.value.length) splice(el, '', s, s + 1);
      else return;
    }
    fire(el, InputEvent, 'input', { bubbles: true, composed: true, inputType, data });
  }

  function defaultKeyAction(k, t) {
    const key = k.key;
    /* a letter goes to whatever has the focus once the keydown handlers have run */
    if (k.text && key !== 'Enter' && key !== ' ') t = deepActiveElement(doc) || t;
    if (t.localName === 'input' && t.type === 'range' && /^Arrow/.test(key)) { if (/Right|Up/.test(key)) t.stepUp(); else t.stepDown(); fire(t, InputEvent, 'input', { bubbles: true, composed: true }); return; }
    if (key === 'Escape') {
      /* browser close request: the topmost modal <dialog> gets a cancelable `cancel` */
      const modal = ancestors(t).find(n => n.localName === 'dialog' && n.matches(':modal'));
      if (modal && fire(modal, Event, 'cancel', { cancelable: true })) modal.close();
      return;
    }
    if (key === 'Tab') {
      /* like the browser: navigation starts from wherever focus is *after* the
         keydown handlers ran (a handler may have moved it) */
      t = deepActiveElement(doc) || t;
      const order = tabOrder(doc.body);
      let i = order.indexOf(t);
      if (i < 0) i = order.findIndex(e => e.contains(t) || e.shadowRoot?.contains(t));
      const dir = mods.has('Shift') ? -1 : 1;
      const next = order.length ? order[(i < 0 ? (dir > 0 ? 0 : order.length) : i + dir + order.length) % order.length] : null;
      focusEl(next, { keyboard: true });
      return;
    }
    if (key.toLowerCase() === 'a' && (mods.has('Meta') || mods.has('Control')) && isTextControl(t)) return t.select();
    if (isTextControl(t) && !t.readOnly && !t.disabled) {
      if (key === 'Enter' && t.localName === 'textarea') return editText(t, 'insertLineBreak', '\n');
      if (k.text && key !== 'Enter' && !mods.has('Control') && !mods.has('Meta')) return editText(t, 'insertText', k.text);
      if (key === 'Backspace') return editText(t, 'deleteContentBackward', null);
      if (key === 'Delete') return editText(t, 'deleteContentForward', null);
      const p = t.selectionStart ?? 0;
      if (key === 'ArrowLeft') return t.setSelectionRange(Math.max(0, p - 1), Math.max(0, p - 1));
      if (key === 'ArrowRight') return t.setSelectionRange(p + 1, p + 1);
      if (key === 'Home') return t.setSelectionRange(0, 0);
      if (key === 'End') return t.setSelectionRange(t.value.length, t.value.length);
      if (key === 'Enter' && t.localName === 'input' && t.form) {
        if (dirty.has(t) && dirty.get(t) !== t.value) { fire(t, Event, 'change', { bubbles: true }); dirty.set(t, t.value); }
        return t.form.requestSubmit();
      }
      return;
    }
    if (key === 'Enter' && (t.localName === 'button' || t.localName === 'summary' || (t.localName === 'a' && t.href) ||
        (t.localName === 'input' && /^(submit|reset|button|image)$/.test(t.type)))) activate(t);
    if (SCROLL_KEYS.has(key) && !(key === ' ' && SPACE_ACTIVATES(t))) scrollByKey(t, key);
  }

  /* browser default: scroll keys scroll the nearest scrollable ancestor */
  const SCROLL_KEYS = new Set(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'PageUp', 'PageDown', 'Home', 'End', ' ']);
  function scrollByKey(t, key) {
    const x = key === 'ArrowLeft' || key === 'ArrowRight';
    const can = el => {
      const cs = getComputedStyle(el);
      return x ? /auto|scroll/.test(cs.overflowX) && el.scrollWidth > el.clientWidth
        : /auto|scroll/.test(cs.overflowY) && el.scrollHeight > el.clientHeight;
    };
    const el = ancestors(t).find(can) || doc.scrollingElement;
    const page = (x ? el.clientWidth : el.clientHeight) * 0.875;
    const d = { ArrowUp: -40, ArrowDown: 40, ArrowLeft: -40, ArrowRight: 40, PageUp: -page, PageDown: page, ' ': mods.has('Shift') ? -page : page }[key];
    if (key === 'Home') el.scrollTop = 0;
    else if (key === 'End') el.scrollTop = el.scrollHeight;
    else if (x) el.scrollLeft += d; else el.scrollTop += d;
  }

  const SPACE_ACTIVATES = t => t && (t.localName === 'button' || t.localName === 'summary' ||
    (t.localName === 'input' && /^(submit|reset|button|checkbox|radio|image)$/.test(t.type)));

  let spaceArmed = null;

  return {
    name: 'synthetic',
    trusted: false,

    async move(x, y) {
      /* while a button is held the page keeps getting moves, even off its edges */
      const t = deepElementFromPoint(x, y, doc) || (pressed ? doc.documentElement : null);
      setHover(t, x, y);
      if (t) {
        fire(t, PointerEvent, 'pointermove', mouseInit(x, y, { pointerType: 'mouse', buttons: pressed ? 1 : 0 }));
        fire(t, MouseEvent, 'mousemove', mouseInit(x, y, { buttons: pressed ? 1 : 0 }));
      }
    },

    async down(x, y) {
      const t = deepElementFromPoint(x, y, doc);
      if (!t) return;
      pressed = t;
      /* like browsers: a cancelled pointerdown suppresses the compatibility
         mouse events (mousedown/mouseup) and their default focus change */
      suppressCompat = !fire(t, PointerEvent, 'pointerdown', mouseInit(x, y, { pointerType: 'mouse', buttons: 1, isPrimary: true }));
      if (suppressCompat) return;
      if (fire(t, MouseEvent, 'mousedown', mouseInit(x, y, { buttons: 1, detail: 1 })))
        focusEl(mouseFocusTarget(t));
    },

    async up(x, y) {
      const t = deepElementFromPoint(x, y, doc) || (pressed ? doc.documentElement : null);
      if (!t) { pressed = null; return; }
      fire(t, PointerEvent, 'pointerup', mouseInit(x, y, { pointerType: 'mouse', isPrimary: true }));
      if (!suppressCompat) fire(t, MouseEvent, 'mouseup', mouseInit(x, y, { detail: 1 }));
      suppressCompat = false;
      /* click goes to the nearest common composed ancestor of down/up targets */
      const downChain = ancestors(pressed);
      const common = ancestors(t).find(n => downChain.includes(n));
      pressed = null;
      /* browsers never dispatch click to (or through) a disabled form control */
      const disabledCtl = ancestors(common).find(n => n.matches?.('button:disabled, input:disabled, select:disabled, textarea:disabled'));
      if (common && !disabledCtl) fire(common, PointerEvent, 'click', mouseInit(x, y, { detail: 1, pointerType: 'mouse' }));
    },

    async click(x, y) {
      await this.move(x, y);
      await this.down(x, y);
      await this.up(x, y);
    },

    /* secondary button: down/up with button 2, then `contextmenu` (no click) */
    async contextClick(x, y) {
      await this.move(x, y);
      const t = deepElementFromPoint(x, y, doc);
      if (!t) return;
      const init = extra => mouseInit(x, y, { button: 2, ...extra });
      fire(t, PointerEvent, 'pointerdown', init({ pointerType: 'mouse', buttons: 2 }));
      if (fire(t, MouseEvent, 'mousedown', init({ buttons: 2 }))) focusEl(mouseFocusTarget(t));
      fire(t, PointerEvent, 'pointerup', init({ pointerType: 'mouse' }));
      fire(t, MouseEvent, 'mouseup', init({}));
      fire(t, MouseEvent, 'contextmenu', init({}));
    },

    async keyDown(name) {
      const k = keyDef(name);
      if (MODIFIERS[k.key]) mods.add(k.key);
      const t = deepActiveElement(doc) || doc.body;
      const ok = fire(t, KeyboardEvent, 'keydown', {
        key: k.key, code: k.code, keyCode: k.keyCode, which: k.keyCode,
        bubbles: true, cancelable: true, composed: true, ...modProps(),
      });
      if (!ok || MODIFIERS[k.key]) { spaceArmed = null; return; }
      if (k.key === ' ' && SPACE_ACTIVATES(t)) { spaceArmed = t; return; }
      defaultKeyAction(k, t);
    },

    async keyUp(name) {
      const k = keyDef(name);
      const t = deepActiveElement(doc) || doc.body;
      fire(t, KeyboardEvent, 'keyup', {
        key: k.key, code: k.code, keyCode: k.keyCode, which: k.keyCode,
        bubbles: true, cancelable: true, composed: true, ...modProps(),
      });
      if (MODIFIERS[k.key]) mods.delete(k.key);
      if (k.key === ' ' && spaceArmed && spaceArmed === t) activate(t);
      spaceArmed = null;
    },

    async type(text) {
      for (const ch of text) { await this.keyDown(ch); await this.keyUp(ch); }
    },

    async reset() {
      mods.clear();
      hovered = null; pressed = null; spaceArmed = null;
    },
  };
}
