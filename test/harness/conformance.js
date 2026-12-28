/**
 * Conformance suites — the CLAUDE.md contracts as reusable, parameterized
 * tests. A component spec opts in with a few lines of config:
 *
 *   disabledContract(api, {
 *     markup: attrs => `<forgo-checkbox ${attrs}>Accept</forgo-checkbox>`,
 *     part: host => host.shadowRoot.querySelector('.control'),   // the interactive part
 *     state: host => host.checked,                               // must not change when disabled
 *     form: { name: 'agree' },                                   // form control? (optional)
 *     open: async (ctx, host) => {…}, isOpen: host => boolean,   // popup? (optional)
 *   });
 *
 * `api` is the object a suite body receives ({ test, each }). `fixme` lists
 * contract test names that are known-broken for this component today.
 */
import { deepElementFromPoint, centerOf } from './dom.js';
import { tick } from './core.js';

const noop = () => {};

function register(api, fixme, name, fn) {
  (fixme?.includes(name) ? api.test.fixme : api.test)(name, fn);
}

/* ── disabled ────────────────────────────────────────────────────────── */

export function disabledContract(api, cfg) {
  const { markup, part = h => h, state = noop, form, fixme } = cfg;
  const t = (n, fn) => register(api, fixme, n, fn);

  t('disabled: shows the not-allowed cursor', async ({ mount, expect }) => {
    const host = await mount(markup('disabled'));
    await expect(() => cursorAt(part(host))).toBe('not-allowed');
  });

  t('disabled: clicks do nothing', async ({ mount, user, expect, note }) => {
    const host = await mount(markup('disabled'));
    const before = state(host);
    let clicks = 0;
    host.addEventListener('click', () => clicks++);
    await note('listening for click on the host');
    await user.click(part(host), { force: true });
    await expect(() => clicks).toBe(0);
    await expect(() => state(host)).toEqual(before);
  });

  t('disabled: skipped by Tab', async ({ mount, user, expect }) => {
    await mount(`<button id=before>before</button>${markup('disabled')}<button id=after>after</button>`);
    await user.click('#before');
    await user.press('Tab');
    await expect(() => document.activeElement?.id).toBe('after');
  });

  t('disabled: exposed to assistive tech', async ({ mount, expect }) => {
    const host = await mount(markup('disabled'));
    await expect(part(host)).toBeDisabled();
  });

  t('disabled: removing the attribute restores interaction', async ({ mount, user, expect }) => {
    const host = await mount(markup('disabled'));
    host.removeAttribute('disabled');
    let clicks = 0;
    host.addEventListener('click', () => clicks++);
    await user.click(part(host));
    await expect(() => clicks > 0).toBe(true);
    await expect(part(host)).not.toBeDisabled();
  });

  if (cfg.open) {
    /* Disabling the focused control sends focus to <body> (the browser's focus
       fixup, as for native controls); what must never happen is focus left
       on something hidden inside the closed popup. */
    t('disabled: disabling while open closes the popup; focus not stranded in it', async ctx => {
      const host = await ctx.mount(markup(''));
      await cfg.open(ctx, host);
      await ctx.note('set disabled while open');
      host.setAttribute('disabled', '');
      await ctx.expect(() => cfg.isOpen(host)).toBe(false);
      await ctx.expect(() => {
        let a = document.activeElement;
        while (a?.shadowRoot?.activeElement) a = a.shadowRoot.activeElement;
        return a === document.body || a.checkVisibility();
      }).toBe(true);
      host.removeAttribute('disabled');
      await cfg.open(ctx, host);
      await ctx.expect(() => cfg.isOpen(host)).toBe(true);
    });
  }

  if (form) {
    t('disabled: submits nothing', async ({ mount, fixture, expect }) => {
      await mount(markup(`disabled name="${form.name}" ${form.valueAttrs || ''}`), { form: true });
      await expect(fixture.form).toHaveFormValue(form.name, null);
    });

    t('disabled: <fieldset disabled> disables it', async ({ mount, user, fixture, expect }) => {
      await mount(`<fieldset disabled>${markup(`name="${form.name}" ${form.valueAttrs || ''}`)}</fieldset><button id=after>after</button>`, { form: true });
      const host = fixture.form.querySelector('fieldset > *');
      await expect(fixture.form).toHaveFormValue(form.name, null);
      await expect(() => cursorAt(part(host))).toBe('not-allowed');
      await expect(part(host)).toBeDisabled();
      await user.click(part(host), { force: true });
      await expect(part(host)).not.toBeFocused();
    });
  }
}

/* ── form control ────────────────────────────────────────────────────── */

/**
 * formControlContract(api, {
 *   markup: attrs => `<forgo-input ${attrs}>`,
 *   name: 'q',
 *   initial: { attrs: 'value="a"', value: 'a' },        // markup attrs → expected FormData value(s)
 *   change: async ({ user }, host) => { … },            // user steps that change the value
 *   changed: 'ab',                                      // expected value(s) after change
 *   label: host => host.shadowRoot.querySelector('input'), // part that should carry <label for>'s name
 *   required: { attrs: 'required', emptyInvalid: true },   // optional
 * })
 */
export function formControlContract(api, cfg) {
  const { markup, name, initial, change, changed, label, fixme } = cfg;
  const t = (n, fn) => register(api, fixme, n, fn);

  t('form: participates in FormData', async ({ mount, fixture, expect }) => {
    await mount(markup(`name="${name}" ${initial.attrs}`), { form: true });
    await expect(fixture.form).toHaveFormValue(name, initial.value);
  });

  t('form: without a name it sends nothing', async ({ mount, fixture, expect }) => {
    await mount(markup(initial.attrs), { form: true });
    await expect(() => [...new FormData(fixture.form).keys()]).toEqual([]);
  });

  t('form: user changes update FormData', async (ctx) => {
    const host = await ctx.mount(markup(`name="${name}" ${initial.attrs}`), { form: true });
    await change(ctx, host);
    await ctx.expect(ctx.fixture.form).toHaveFormValue(name, changed);
  });

  t('form: form.reset() restores the initial value', async (ctx) => {
    const host = await ctx.mount(markup(`name="${name}" ${initial.attrs}`), { form: true });
    await change(ctx, host);
    await ctx.note('form.reset()');
    ctx.fixture.form.reset();
    await ctx.expect(ctx.fixture.form).toHaveFormValue(name, initial.value);
  });

  if (cfg.restore) {
    /* the browser hands back the state from setFormValue(value, state) on
       history navigation / autofill; the control must come back to it */
    t('form: formStateRestoreCallback brings the saved state back', async ({ mount, fixture, expect }) => {
      const host = await mount(markup(`name="${name}" ${initial.attrs}`), { form: true });
      host.formStateRestoreCallback(cfg.restore.state, 'restore');
      await expect(fixture.form).toHaveFormValue(name, cfg.restore.value);
    });
  }

  if (label) {
    t('form: <label for> names the control', async ({ mount, expect }) => {
      await mount(`<div><label for="fc-under-test">Field label</label>${markup(`id="fc-under-test" name="${name}" ${initial.attrs}`)}</div>`);
      const host = document.getElementById('fc-under-test');
      await expect(label(host)).toHaveAccessibleName('Field label');
    });

    t('form: aria-label on the host names the control', async ({ mount, expect }) => {
      const host = await mount(markup(`aria-label="Host label" name="${name}" ${initial.attrs}`));
      await expect(label(host)).toHaveAccessibleName('Host label');
    });
  }

  if (cfg.required) {
    t('form: required + empty is invalid, blocks submit', async ({ mount, fixture, expect }) => {
      const host = await mount(markup(`name="${name}" ${cfg.required.attrs || 'required'}`), { form: true });
      await expect(host).not.toBeValid();
      await expect(() => fixture.form.checkValidity()).toBe(false);
    });
  }
}

/* ── accessibility ───────────────────────────────────────────────────── */

/**
 * a11yContract(api, {
 *   variants: { default: '<forgo-x>…</forgo-x>', … },   // each must audit clean
 *   part, role, name,                                      // role/name of the interactive part
 * })
 */
export function a11yContract(api, cfg) {
  const { variants, part = h => h, role, fixme } = cfg;
  const t = (n, fn) => register(api, fixme, n, fn);

  for (const [label, markup] of Object.entries(variants)) {
    t(`a11y: ${label} has no structural violations`, async ({ mount, expect }) => {
      const host = await mount(markup);
      await expect(host).toHaveNoA11yViolations();
    });
  }
  if (role) {
    const [label, markup] = Object.entries(variants)[0];
    t(`a11y: exposes role=${role}${cfg.name ? ` and its name` : ''}`, async ({ mount, expect }) => {
      const host = await mount(markup);
      await expect(part(host)).toHaveRole(role);
      if (cfg.name) await expect(part(host)).toHaveAccessibleName(cfg.name);
    });
  }
  if (cfg.focusVisible !== false) {
    t('a11y: keyboard focus shows a focus ring', async ({ mount, user, expect }) => {
      const [, markup] = Object.entries(variants)[0];
      await mount(`<button id=before>before</button>${markup}`);
      await user.click('#before');
      await user.press('Tab');
      await expect(() => focusRingVisible()).toBe(true);
    });
  }
}

/* ── helpers ─────────────────────────────────────────────────────────── */

/** The cursor a pointer would show at the element's center (the hit element's computed cursor). */
export function cursorAt(el) {
  const { x, y } = centerOf(el);
  const hit = deepElementFromPoint(x, y);
  return hit ? getComputedStyle(hit).cursor : 'none';
}

/** Does keyboard focus paint a ring (outline or box-shadow)? */
function focusRingVisible() {
  let a = document.activeElement;
  while (a?.shadowRoot?.activeElement) a = a.shadowRoot.activeElement;
  if (!a || a === document.body) return false;
  /* the ring may be drawn by the focused element, any ancestor within its
     shadow root (e.g. a wrapper using :has(:focus-visible)), the host, or —
     for a focused host whose box also holds other content (a tree item and
     its children) — the element inside it marked [data-focus-ring] */
  const chain = [];
  const root = a.getRootNode();
  for (let n = a; n && n !== root; n = n.parentNode) if (n instanceof Element) chain.push(n);
  if (root instanceof ShadowRoot) chain.push(root.host);
  const own = (a.shadowRoot ?? a).querySelector('[data-focus-ring]');
  if (own) chain.push(own);
  return chain.some(n => {
    const cs = getComputedStyle(n);
    return (cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) > 0) || (cs.boxShadow && cs.boxShadow !== 'none');
  });
}

/* ── focus flow ──────────────────────────────────────────────────────── */

/**
 * focusFlowContract(api, {
 *   markup: '<forgo-select …>',
 *   open: async (ctx, host) => { … },      // user steps that open the popup (focus ends inside it)
 *   isOpen: () => boolean,                  // optional: the popup must be closed once focus leaves
 * })
 * Popups live at the end of <body>; Tab / Shift+Tab from inside must still
 * reach the component's real neighbours — never the page's end or the browser UI.
 */
export function focusFlowContract(api, cfg) {
  const { markup, open, fixme } = cfg;
  const t = (n, fn) => register(api, fixme, n, fn);
  const page = `<button id=before>before</button>${markup}<button id=after>after</button>`;
  const host = () => document.getElementById('before').nextElementSibling;

  t('focus: Tab from the open popup moves to the next element', async ctx => {
    await ctx.mount(page);
    await open(ctx, host());
    await ctx.user.press('Tab');
    await ctx.expect(() => document.activeElement?.id).toBe('after');
    if (cfg.isOpen) await ctx.expect(cfg.isOpen).toBe(false);
  });

  t('focus: Shift+Tab from the open popup moves to the previous element', async ctx => {
    await ctx.mount(page);
    await open(ctx, host());
    await ctx.user.press('Shift+Tab');
    await ctx.expect(() => document.activeElement?.id).toBe('before');
    if (cfg.isOpen) await ctx.expect(cfg.isOpen).toBe(false);
  });
}

/* ── upgrade order ───────────────────────────────────────────────────── */

let upgradeSeq = 0;

/**
 * upgradeContract(api, {
 *   cls: ForgoInput,                    // the element class (subclassed under a fresh tag)
 *   props: { value: 'hello' },          // set before the definition exists
 *   read: el => el.value,               // → must equal props' value(s) after upgrade
 *   expect: 'hello',                    // what read() returns (default: first prop value)
 *   html: '<option value="a">A</option>',  // optional children, set before upgrade
 *   attrs: { 'aria-label': 'X' },       // optional attributes, set before upgrade
 * })
 * `createElement` before `customElements.define` gives a plain element; the
 * properties set on it must survive the upgrade (not shadow the accessors).
 */
export function upgradeContract(api, cfg) {
  const { cls, props, read, fixme } = cfg;
  const want = 'expect' in cfg ? cfg.expect : Object.values(props)[0];
  const t = (n, fn) => register(api, fixme, n, fn);
  const fresh = () => `x-upgrade-${Date.now().toString(36)}-${++upgradeSeq}`;
  const prepare = el => {
    for (const [k, v] of Object.entries(cfg.attrs || {})) el.setAttribute(k, v);
    if (cfg.html) el.innerHTML = cfg.html; // tenet-ok: test-authored markup
    return el;
  };

  t('upgrade: properties set before the definition survive (connected first)', async ({ mount, expect }) => {
    const tag = fresh();
    const wrap = await mount('<div></div>');
    const el = prepare(document.createElement(tag));
    Object.assign(el, props);
    wrap.appendChild(el);
    customElements.define(tag, class extends cls {});
    await expect(() => read(el)).toEqual(want);
    await expect(() => Object.keys(props).filter(k => Object.prototype.hasOwnProperty.call(el, k))).toEqual([]);
  });

  t('upgrade: properties set before the definition survive (defined, then connected)', async ({ mount, expect }) => {
    const tag = fresh();
    const el = prepare(document.createElement(tag));
    Object.assign(el, props);
    customElements.define(tag, class extends cls {});   // not in the document: upgrades on insertion
    (await mount('<div></div>')).appendChild(el);
    await expect(() => read(el)).toEqual(want);
  });

  t('upgrade: properties set on a defined element before it connects survive connecting', async ({ mount, expect }) => {
    const tag = fresh();
    customElements.define(tag, class extends cls {});
    const el = prepare(document.createElement(tag));
    Object.assign(el, props);
    (await mount('<div></div>')).appendChild(el);
    await expect(() => read(el)).toEqual(want);
  });
}

/* ── lifecycle ───────────────────────────────────────────────────────── */

/** Count live listeners on document + window while `fn` runs (add/remove wrapped). */
function trackGlobalListeners() {
  const live = new Map();
  const key = (target, type, fn, opts) => `${target === window ? 'w' : 'd'}:${type}:${typeof opts === 'boolean' ? opts : !!opts?.capture}`;
  const originals = [];
  for (const target of [document, window]) {
    const add = target.addEventListener, remove = target.removeEventListener;
    originals.push([target, add, remove]);
    target.addEventListener = function (type, fn, opts) {
      const k = key(target, type, fn, opts);
      const set = live.get(k) || new Set();
      set.add(fn); live.set(k, set);
      opts?.signal?.addEventListener('abort', () => set.delete(fn));
      return add.call(this, type, fn, opts);
    };
    target.removeEventListener = function (type, fn, opts) {
      live.get(key(target, type, fn, opts))?.delete(fn);
      return remove.call(this, type, fn, opts);
    };
  }
  return {
    active: () => [...live].filter(([, s]) => s.size).map(([k, s]) => `${k}×${s.size}`),
    restore: () => { for (const [t, add, remove] of originals) { t.addEventListener = add; t.removeEventListener = remove; } },
  };
}

/**
 * lifecycleContract(api, {
 *   markup: '<forgo-select …>',
 *   open: async (ctx, host) => {…},     // optional: put it in its "open"/active state
 *   isOpen: host => boolean,            // optional
 *   works: async (ctx, host) => {…},    // optional: proves it still works after re-insertion
 * })
 * Removing a component — idle or open — must leave nothing behind: no body
 * nodes, no document/window listeners, no scroll lock, nothing inert. And a
 * removed element must work again when re-inserted or moved.
 */
export function lifecycleContract(api, cfg) {
  const { markup, open, isOpen, fixme } = cfg;
  const works = cfg.works || (async ({ expect }, host) => { await expect(host).toHaveNoA11yViolations(); });
  const t = (n, fn) => register(api, fixme, n, fn);
  const bodyNodes = () => [...document.body.children].filter(n => !n.hasAttribute('data-forgo-fixture'));

  const removeAndCheck = async (ctx, doOpen) => {
    const before = new Set(bodyNodes());
    const overflow = document.documentElement.style.overflow + '|' + document.body.style.overflow;
    const tracker = trackGlobalListeners();
    let host;
    try {
      host = await ctx.mount(markup);
      if (doOpen) await open(ctx, host);
      await ctx.note('remove the component');
      host.remove();
      await tick();
      await ctx.expect(() => tracker.active()).toEqual([]);
    } finally {
      tracker.restore();
    }
    if (isOpen) await ctx.expect(() => isOpen(host)).toBe(false);
    await ctx.expect(() => bodyNodes().filter(n => !before.has(n)).map(n => n.localName)).toEqual([]);
    await ctx.expect(() => document.documentElement.style.overflow + '|' + document.body.style.overflow).toBe(overflow);
    await ctx.expect(() => [...document.querySelectorAll('[inert]')].length).toBe(0);
    return host;
  };

  t('lifecycle: removed while idle leaves nothing behind; works when re-inserted', async ctx => {
    const host = await removeAndCheck(ctx, false);
    ctx.fixture.root.appendChild(host);
    await tick();
    await works(ctx, host);
  });

  if (open) {
    t('lifecycle: removed while open closes and leaves nothing behind; works when re-inserted', async ctx => {
      const host = await removeAndCheck(ctx, true);
      ctx.fixture.root.appendChild(host);
      await tick();
      await works(ctx, host);
    });
  }

  t('lifecycle: moved to another parent keeps working', async ctx => {
    const host = await ctx.mount(markup);
    const other = document.createElement('section');
    ctx.fixture.root.appendChild(other);
    other.appendChild(host);
    await tick();
    await works(ctx, host);
  });
}

/* ── field ───────────────────────────────────────────────────────────── */

/**
 * fieldContract(api, { kind, make, good, bad, rules, options })     what shared/fields.js asks of a form field
 *   make()    → a Field (fieldFor), ours or the browser's
 *   good      [values it keeps, as Field gives them]     bad   [[value, rules it breaks]]
 */
export function fieldContract(api, cfg) {
  const { name, kind, make, good, bad = [] } = cfg;
  const shown = async (ctx, field, hidden) => { const box = await ctx.mount('<div></div>'); box.hidden = !!hidden; box.append(field.el, Object.assign(document.createElement('button'), { textContent: 'after' })); await tick(); return box; };
  api.test(`field ${name}: keeps what it's given, shown or not, and empties`, async ctx => {
    for (const hidden of [false, true]) {
      const field = make({});
      await shown(ctx, field, hidden);
      for (const v of good) { field.value = v; await ctx.expect([field.value, field.error]).toEqual([v, '']); }
      field.value = kind === 'boolean' ? false : null;
      await ctx.expect(field.value).toEqual(kind === 'boolean' ? false : kind === 'choice' ? null : kind === 'choices' ? [] : '');
    }
  });
  if (bad.length) api.test(`field ${name}: says in words what's wrong, at once, also out of sight`, async ctx => {
    for (const [v, rules] of bad) { const field = make(rules); await shown(ctx, field, true); field.value = v; await ctx.expect([v, field.error.length > 3]).toEqual([v, true]); }
  });
  api.test(`field ${name}: takes the focus and a name; tells of a change`, async ctx => {
    const field = make({});
    await shown(ctx, field);
    field.focus(true);
    await ctx.expect(() => document.activeElement === field.el).toBe(true);
    await ctx.expect(field.el.getAttribute('aria-label')).toBe('Name');
    await ctx.expect([typeof field.open, 'validity' in field.el, 'validationMessage' in field.el]).toEqual(['boolean', true, true]);
    if (cfg.change) { let n = 0; field.el.addEventListener('change', () => n++); await cfg.change(ctx, field); await ctx.expect(() => n > 0).toBe(true); }
  });
}
