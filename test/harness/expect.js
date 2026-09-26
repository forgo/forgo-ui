/**
 * expect — async, auto-retrying assertions. Every assertion is a logged step.
 *
 *   await expect(el).toHaveAttribute('checked');
 *   await expect(el).not.toBeFocused();
 *   await expect(() => el.value).toBe('x');          // functions are re-polled
 *   await expect(form).toHaveFormValue('agree', 'on');
 *   await expect(inner).toHaveAccessibleName('Accept terms');
 *   await expect(host).toHaveNoA11yViolations();
 *
 * Matchers retry every frame until they pass or `timeout` (default 1000ms)
 * elapses — components settle over microtasks/rAF, and this keeps specs free
 * of manual waits. Subjects may be an element, a function, or any value.
 */
import { describe, deepActiveElement, isVisible } from './dom.js';
import { ax, audit, getInternals } from './a11y.js';

export class AssertionError extends Error {
  constructor(message, expected, actual) {
    super(message);
    this.name = 'AssertionError';
    this.expected = fmt(expected);
    this.actual = fmt(actual);
  }
}

export function createExpect(ctx, driver) {
  const expect = (subject, opts = {}) => build(subject, opts, false);
  return expect;

  function build(subject, opts, negate) {
    const timeout = opts.timeout ?? 1000;
    const current = () => (typeof subject === 'function' ? subject() : subject);
    const who = () => {
      const v = current();
      return v instanceof Element ? describe(v) : typeof subject === 'function' ? `(${String(subject).replace(/^\(\)\s*=>\s*/, '').slice(0, 40)})` : fmt(v);
    };

    /* Define a matcher: check(value, …args) → { pass, expected, actual } (may be async). */
    const matcher = (name, check) => (...args) => {
      const label = `expect ${who()} ${negate ? 'not.' : ''}${name}(${args.map(fmt).join(', ')})`;
      return ctx.step('assert', label, async () => {
        const deadline = performance.now() + timeout;
        let last;
        for (;;) {
          last = await check(current(), ...args);
          if (last.pass !== negate) return;
          if (performance.now() >= deadline) break;
          await new Promise(r => requestAnimationFrame(r));
        }
        throw new AssertionError(`${label} failed${last.message ? ': ' + last.message : ''}`,
          negate ? `not ${fmt(last.expected)}` : last.expected, last.actual);
      }, { target: current() instanceof Element ? current() : null });
    };

    const m = {
      /* generic values */
      toBe: matcher('toBe', (v, want) => ({ pass: Object.is(v, want), expected: want, actual: v })),
      toEqual: matcher('toEqual', (v, want) => ({ pass: deepEqual(v, want), expected: want, actual: v })),
      toBeTruthy: matcher('toBeTruthy', v => ({ pass: !!v, expected: 'truthy', actual: v })),
      toContain: matcher('toContain', (v, item) => ({ pass: v?.includes?.(item), expected: `contains ${fmt(item)}`, actual: v })),
      toMatch: matcher('toMatch', (v, re) => ({ pass: re.test(String(v)), expected: String(re), actual: v })),

      /* DOM */
      toHaveAttribute: matcher('toHaveAttribute', (el, name, value) => {
        const has = el.hasAttribute(name), got = el.getAttribute(name);
        return { pass: value === undefined ? has : has && got === String(value), expected: value === undefined ? `[${name}]` : `${name}="${value}"`, actual: has ? `${name}="${got}"` : `no ${name}` };
      }),
      toHaveProperty: matcher('toHaveProperty', (el, prop, value) =>
        ({ pass: value === undefined ? el[prop] !== undefined : deepEqual(el[prop], value), expected: value, actual: el[prop] })),
      toHaveText: matcher('toHaveText', (el, want) => {
        const t = (el.textContent || '').replace(/\s+/g, ' ').trim();
        return { pass: want instanceof RegExp ? want.test(t) : t === want, expected: want, actual: t };
      }),
      toBeVisible: matcher('toBeVisible', el => ({ pass: isVisible(el), expected: 'visible', actual: isVisible(el) ? 'visible' : 'hidden' })),
      toBeFocused: matcher('toBeFocused', el => {
        const a = deepActiveElement();
        const pass = !!a && (a === el || el.shadowRoot?.contains(a) || el.contains(a));
        return { pass, expected: `focus in ${describe(el)}`, actual: describe(a) };
      }),
      toMatchCss: matcher('toMatchCss', (el, props) => {
        const cs = getComputedStyle(el);
        const actual = Object.fromEntries(Object.keys(props).map(k => [k, cs.getPropertyValue(k).trim()]));
        return { pass: Object.entries(props).every(([k, v]) => v instanceof RegExp ? v.test(actual[k]) : actual[k] === v), expected: props, actual };
      }),

      /* forms */
      toHaveFormValue: matcher('toHaveFormValue', (form, name, want) => {
        const got = new FormData(form).getAll(name).map(v => (v instanceof File ? v.name : v));
        const exp = want === null ? [] : Array.isArray(want) ? want : [want];
        return { pass: deepEqual(got, exp), expected: exp, actual: got };
      }),
      toBeValid: matcher('toBeValid', el => {
        const v = (getInternals(el) || el).validity;
        return { pass: !!v?.valid, expected: 'valid', actual: validityFlags(v) };
      }),

      /* accessibility (trusted driver: Chrome's AX tree; otherwise the computed model) */
      toHaveRole: matcher('toHaveRole', async (el, role) => { const a = await ax(el, driver); return { pass: a.role === role, expected: role, actual: a.role }; }),
      toHaveAccessibleName: matcher('toHaveAccessibleName', async (el, want) => {
        const a = await ax(el, driver);
        return { pass: want instanceof RegExp ? want.test(a.name) : a.name === want, expected: want, actual: a.name };
      }),
      toHaveAxState: matcher('toHaveAxState', async (el, states) => {
        const a = await ax(el, driver);
        const actual = Object.fromEntries(Object.keys(states).map(k => [k, a[k]]));
        return { pass: Object.entries(states).every(([k, v]) => a[k] === v), expected: states, actual };
      }),
      toBeDisabled: matcher('toBeDisabled', async el => { const a = await ax(el, driver); return { pass: a.disabled, expected: 'disabled', actual: a.disabled ? 'disabled' : 'enabled' }; }),
      toHaveNoA11yViolations: matcher('toHaveNoA11yViolations', el => {
        const p = audit(el);
        return { pass: p.length === 0, expected: [], actual: p.map(x => `${x.rule}: ${describe(x.el)} — ${x.message}`) };
      }),
    };
    if (!negate) Object.defineProperty(m, 'not', { get: () => build(subject, opts, true) });
    return m;
  }
}

function validityFlags(v) {
  if (!v) return 'no validity';
  const flags = [];
  for (const k in v) if (k !== 'valid' && v[k] === true) flags.push(k);
  return flags.length ? flags.join(',') : 'valid';
}

export function deepEqual(a, b) {
  if (Object.is(a, b)) return true;
  if (typeof a !== 'object' || typeof b !== 'object' || !a || !b) return false;
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  const ka = Object.keys(a), kb = Object.keys(b);
  return ka.length === kb.length && ka.every(k => deepEqual(a[k], b[k]));
}

export function fmt(v) {
  if (v instanceof Element) return describe(v);
  if (v instanceof RegExp) return String(v);
  if (typeof v === 'string') return JSON.stringify(v);
  if (v === undefined) return 'undefined';
  try { return JSON.stringify(v); } catch { return String(v); }
}
