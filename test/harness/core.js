/**
 * Harness core — suite/test registry + the step-gated runner.
 *
 * Everything observable a test does (user actions, assertions, notes) flows
 * through `runner.step()`. That single choke point is what makes the visual
 * runner possible: it can pause, single-step, slow down, and *rewind* (by
 * deterministically re-running a test up to step N at instant speed).
 *
 * The runner is an EventTarget. Events (detail in parens):
 *   run-start ({ tests })            test-start ({ test })
 *   step-begin ({ test, step })      step-end ({ test, step })
 *   test-end ({ test, result })      run-end ({ results, passed, failed, ms })
 *   paused / resumed ({ test, step })
 */
import { createFixture } from './fixture.js';
import { createExpect } from './expect.js';
import { createUser } from './user.js';

/* ── registry ────────────────────────────────────────────────────────── */

export const suites = [];

/**
 * Declare a suite. `body` receives { test, each } and registers tests
 * synchronously; test.only / test.skip / test.fixme mark individual tests.
 *   suite('forgo-checkbox', ({ test, each }) => { test('toggles', async t => {…}) })
 */
export function suite(name, body, opts = {}) {
  const s = { name, tests: [], opts };
  const add = (tname, fn, flags = {}) => {
    const t = { id: `${name} › ${tname}`, name: tname, suite: s, fn, ...flags };
    s.tests.push(t);
    return t;
  };
  /* opts.timeout: this test's budget in ms (whole-page sweeps), else the runner's */
  const test = (tname, fn, opts = {}) => add(tname, fn, opts.timeout ? { timeout: opts.timeout } : {});
  test.only = (tname, fn) => add(tname, fn, { only: true });
  test.skip = (tname, fn) => add(tname, fn, { skip: true });
  /* Known bug: must fail today. Passing turns the run red ("remove .fixme"), locking in the fix. */
  test.fixme = (tname, fn) => add(tname, fn, { fixme: true });
  /* each(rows, 'name with {key} placeholders' | row => name, (t, row) => …, { timeout }) */
  const each = (rows, title, fn, opts) => rows.forEach(row =>
    test(typeof title === 'function' ? title(row) : fmt(title, row), t => fn(t, row), opts));
  body({ test, each });
  suites.push(s);
  return s;
}

/** Cartesian product: matrix({ a:[1,2], b:['x'] }) → [{a:1,b:'x'},{a:2,b:'x'}] */
export function matrix(dims) {
  return Object.entries(dims).reduce(
    (rows, [k, vals]) => rows.flatMap(r => vals.map(v => ({ ...r, [k]: v }))),
    [{}]);
}

function fmt(title, row) {
  return title.replace(/\{(\w+)\}/g, (_, k) => JSON.stringify(row[k]));
}

/* ── runner ──────────────────────────────────────────────────────────── */

export class Runner extends EventTarget {
  /**
   * @param {{ driver: object, speed?: number, timeout?: number,
   *           beforeAction?: (step) => Promise<void> }} opts
   *   speed   — ms of pacing per action (0 = instant)
   *   timeout — per-test timeout in ms (not applied when `interactive`)
   *   interactive — visual runner: pauses may last forever, so no timeout
   *   beforeAction — visual hook awaited before each action step (cursor animation)
   */
  constructor(opts) {
    super();
    this.driver = opts.driver;
    this.speed = opts.speed ?? 0;
    this.timeout = opts.timeout ?? 5000;
    this.interactive = !!opts.interactive;
    this.beforeAction = opts.beforeAction || null;
    this.paused = false;
    this._stepOnce = false;
    this._resume = null;
    this._stopAt = null;       // { testId, index } — rewind target
    this._aborted = false;
    this.current = null;       // { test, steps }
  }

  /* ── controls ── */
  pause() { this.paused = true; }
  resume() { this.paused = false; this._release(); }
  step() { this._stepOnce = true; this._release(); }
  abort() { this._aborted = true; this.resume(); }
  _release() { const r = this._resume; this._resume = null; r?.(); }

  /** Select tests: every test, honouring .only/.skip and an optional filter. */
  static select(filter) {
    const all = suites.flatMap(s => s.tests);
    const only = all.some(t => t.only) ? all.filter(t => t.only) : all;
    return only.filter(t => !t.skip && (!filter || filter(t)));
  }

  async run(tests) {
    this._aborted = false;
    const t0 = performance.now();
    const results = [];
    this.emit('run-start', { tests });
    for (const test of tests) {
      if (this._aborted) break;
      results.push(await this.runTest(test));
    }
    const count = st => results.filter(r => r.status === st).length;
    const summary = { results, passed: count('pass'), failed: count('fail'), fixme: count('fixme'), ms: Math.round(performance.now() - t0) };
    this.emit('run-end', summary);
    return summary;
  }

  /**
   * Re-run `test` at instant speed up to (not including) step `index`, then
   * pause *before* it. Tests are deterministic, so this is a rewind.
   */
  async rewind(test, index) {
    this._stopAt = { testId: test.id, index };
    this.paused = false;
    return this.runTest(test);
  }

  async runTest(test) {
    const steps = [];
    this.current = { test, steps };
    const fixture = createFixture();
    const ctx = {
      runner: this,
      fixture,
      mount: (markup, o) => fixture.mount(markup, o),
      step: (kind, label, fn, meta) => this._step(test, steps, { kind, label, ...meta }, fn),
      note: label => this._step(test, steps, { kind: 'note', label }, () => {}),
    };
    ctx.user = createUser(ctx, this.driver);
    ctx.expect = createExpect(ctx, this.driver);

    this.emit('test-start', { test });
    const t0 = performance.now();
    let status = 'pass', error = null;
    let timer;
    try {
      await Promise.race([
        test.fn(ctx),
        new Promise((_, rej) => {
          const ms = test.timeout ?? this.timeout;
          if (!this.interactive) timer = setTimeout(() => rej(new Error(`timed out after ${ms}ms`)), ms);
        }),
      ]);
    } catch (e) {
      status = 'fail';
      error = serializeError(e);
    } finally {
      clearTimeout(timer);
      await fixture.cleanup();
      await this.driver.reset?.();
    }
    if (test.fixme) {
      if (status === 'fail') status = 'fixme';
      else { status = 'fail'; error = { message: 'marked .fixme but now passes — remove .fixme to lock in the fix' }; }
    }
    if (this._stopAt?.testId === test.id) this._stopAt = null;
    const result = { test: test.id, suite: test.suite.name, name: test.name, status, error, steps, ms: Math.round(performance.now() - t0) };
    this.emit('test-end', { test, result });
    this.current = null;
    return result;
  }

  async _step(test, steps, entry, fn) {
    entry.index = steps.length;
    entry.status = 'running';
    entry.t = Math.round(performance.now());
    steps.push(entry);

    const ff = this._stopAt && this._stopAt.testId === test.id && entry.index < this._stopAt.index;
    if (this._stopAt && this._stopAt.testId === test.id && entry.index === this._stopAt.index) {
      this._stopAt = null;
      this.paused = true;
    }
    this.emit('step-begin', { test, step: entry });   // before the gate: UIs show what's next
    if (!ff) await this._gate(test, entry);

    try {
      if (!ff && entry.kind === 'action' && this.beforeAction) await this.beforeAction(entry, this.speed);
      const out = await fn(entry);
      entry.status = entry.kind === 'assert' ? 'pass' : 'done';
      return out;
    } catch (e) {
      entry.status = 'fail';
      entry.error = serializeError(e);
      throw e;
    } finally {
      this.emit('step-end', { test, step: entry });
    }
  }

  async _gate(test, entry) {
    if (this._stepOnce) { this._stepOnce = false; this.paused = true; }
    else if (this.speed) await sleep(this.speed);
    if (this.paused && !this._aborted) {
      this.emit('paused', { test, step: entry });
      await new Promise(r => { this._resume = r; });
      this.emit('resumed', { test, step: entry });
      if (this._stepOnce) { this._stepOnce = false; this.paused = true; }
    }
  }

  emit(type, detail) { this.dispatchEvent(new CustomEvent(type, { detail })); }
}

export function serializeError(e) {
  if (!e) return null;
  return {
    message: e.message || String(e),
    expected: e.expected, actual: e.actual,
    stack: (e.stack || '').split('\n').slice(0, 6).join('\n'),
  };
}

export const sleep = ms => new Promise(r => setTimeout(r, ms));
/* One settle beat: the next animation frame *or* `ms`, whichever comes first.
   Frames matter — Chrome updates layout and the accessibility tree in the frame
   lifecycle, so pure timers can read a stale AX tree — but rAF alone can stall
   (throttled in hidden iframes / background tabs, deferred in headless Chrome
   after some synthesized input), so a timer always bounds the wait. */
export const tick = (ms = 50) => new Promise(r => {
  let done = false;
  const go = () => { if (!done) { done = true; r(); } };
  requestAnimationFrame(go);
  setTimeout(go, ms);
});
