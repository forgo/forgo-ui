/**
 * user — what a person does, as logged steps. Delegates to the active driver.
 *
 *   await user.click(el)                     // actionability-checked, center of el
 *   await user.click([host, '.control'])     // path into a shadow root
 *   await user.hover(el) / user.unhover()
 *   await user.press('Tab') / press('Shift+Tab') / press('Space')   (fails if focus drops to <body>)
 *   await user.type('hello')                 // into the focused element
 *   await user.fill(el, 'hello')             // click el, select all, type
 *   await user.tab() / user.tab({ shift: true })
 *
 * Click actionability (like a real pointer): the element must be connected,
 * visible, stable (not mid-animation), and actually *hit* at its center point. `{ force: true }` skips the
 * hit check — used to prove disabled elements ignore clicks.
 */
import { resolve, centerOf, deepElementFromPoint, describe, deepActiveElement, composedParent, isVisible } from './dom.js';
import { parseCombo } from './keys.js';
import { tick } from './core.js';

export function createUser(ctx, driver) {
  /* let handlers, microtasks and one frame (bounded; see core.tick) run */
  const settle = () => tick();

  function pointFor(target, opts, verb) {
    const el = resolve(target);
    if (!el) throw new Error(`${verb}: target not found (${describe(target)})`);
    if (!el.isConnected) throw new Error(`${verb}: ${describe(el)} is detached`);
    el.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
    if (!isVisible(el) && !opts.force) throw new Error(`${verb}: ${describe(el)} is not visible`);
    const { x, y } = opts.position
      ? { x: el.getBoundingClientRect().left + opts.position.x, y: el.getBoundingClientRect().top + opts.position.y }
      : centerOf(el);
    if (!opts.force) {
      const hit = deepElementFromPoint(x, y);
      if (!hit || !containsComposed(el, hit))
        throw new Error(`${verb}: ${describe(el)} does not receive pointer events at (${x},${y}) — ${describe(hit)} would get them`);
    }
    return { el, x, y };
  }

  const action = (label, meta, fn) =>
    ctx.step('action', label, async () => { await fn(); await settle(); }, meta);

  /* Actionability "stable": wait until the element stops moving (animations,
     slide-ins) — clicking mid-transition hits the wrong place. */
  async function stable(target) {
    const el = resolve(target);
    if (!el?.getBoundingClientRect) return;
    let last = null;
    for (let i = 0; i < 60; i++) {
      const r = el.getBoundingClientRect();
      const key = `${Math.round(r.left)},${Math.round(r.top)},${Math.round(r.width)},${Math.round(r.height)}`;
      if (key === last) return;
      last = key;
      await tick();
    }
  }

  /* Pointer gesture: resolve + actionability inside a logged step so failures show in the log. */
  async function pointer(verb, target, opts, run) {
    await stable(target);
    let p;
    try { p = pointFor(target, opts, verb); }
    catch (e) { return ctx.step('action', `${verb} ${describe(resolve(target))}`, () => { throw e; }); }
    return action(`${verb} ${describe(p.el)}`, { point: p, target: p.el, gesture: verb === 'click' ? 'click' : 'move' }, () => run(p));
  }

  async function pressCombo(combo) {
    const { mods, key } = parseCombo(combo);
    for (const m of mods) await driver.keyDown(m);
    await driver.keyDown(key.key);
    await driver.keyUp(key.key);
    for (const m of mods.reverse()) await driver.keyUp(m);
  }

  const user = {
    click(target, opts = {}) {
      return pointer('click', target, opts, p => driver.click(p.x, p.y));
    },

    hover(target, opts = {}) {
      return pointer('hover', target, opts, p => driver.move(p.x, p.y));
    },

    /** Move the pointer to the top-left corner (off any component). */
    unhover() {
      return action('move pointer away', { point: { x: 1, y: 1 }, gesture: 'move' }, () => driver.move(1, 1));
    },

    /**
     * Invariant: a key press never drops focus from an element to <body> — that's
     * how focus "escapes" to the browser UI. Opt out with { allowFocusLoss: true }.
     */
    press(combo, { allowFocusLoss = false } = {}) {
      const t = deepActiveElement();
      return action(`press ${combo}${t && t !== document.body ? ` on ${describe(t)}` : ''}`, { key: combo, target: t }, async () => {
        const before = deepActiveElement();
        await pressCombo(combo);
        await settle();
        const after = deepActiveElement();
        if (!allowFocusLoss && before && before !== document.body && (!after || after === document.body))
          throw new Error(`focus lost: pressing ${combo} on ${describe(before)} left focus on <body>`);
      });
    },

    tab({ shift = false, ...opts } = {}) {
      return user.press(shift ? 'Shift+Tab' : 'Tab', opts);
    },

    type(text) {
      const t = deepActiveElement();
      return action(`type ${JSON.stringify(text)} into ${describe(t)}`, { key: text, target: t }, () => driver.type(text));
    },

    async fill(target, text, opts = {}) {
      await user.click(target, opts);
      await user.press(navigator.platform.startsWith('Mac') ? 'Meta+a' : 'Control+a');
      if (!driver.trusted) {
        /* synthetic select-all: the driver doesn't emulate editing shortcuts */
        const a = deepActiveElement();
        a?.select?.();
      }
      await user.type(text);
    },

    /** Programmatic focus (not a user gesture, but logged). */
    focus(target) {
      const el = resolve(target);
      return action(`focus ${describe(el)}`, { target: el }, () => el.focus());
    },
  };
  return user;
}

function containsComposed(ancestor, node) {
  for (let n = node; n; n = composedParent(n)) if (n === ancestor) return true;
  return false;
}
