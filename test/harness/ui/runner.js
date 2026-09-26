/**
 * Visual test runner (parent page). Specs run inside the <iframe> (test/frame.html),
 * isolated from this UI; this page drives frame.__harness.runner and renders:
 *   - the suite/test tree with live status
 *   - a fake cursor, click ripples, key HUD and a target box over the iframe
 *   - the step log; clicking a step (or scrubbing) rewinds the test to it
 *
 * Rewind = deterministic replay: the runner re-executes the test at instant
 * speed up to step N, then pauses. No DOM snapshots needed.
 *
 * URL params: driver=trusted|synthetic (passed to the frame), grep|suite=<filter>
 * Shortcuts: P pause/resume · N step · R run all · Esc stop
 */
import '../../../src/components/button/button.js';
import '../../../src/components/segmented/segmented.js';

const $ = sel => document.querySelector(sel);
const params = new URLSearchParams(location.search);
const ui = {
  frame: $('#frame'), tree: $('#tree'), steps: $('#steps'), title: $('#log-title'), summary: $('#summary'),
  run: $('#run'), pause: $('#pause'), step: $('#step'), stop: $('#stop'), speed: $('#speed'), filter: $('#filter'),
  badge: $('#driver-badge'), cursor: $('#cursor'), box: $('#target-box'), keys: $('#keys'),
  scrubber: $('#scrubber'), scrubLabel: $('#scrub-label'), replay: $('#replay'),
};

const results = new Map();     // test.id → last result
const rows = new Map();        // test.id → tree button
let H = null;                  // frame harness { runner, suites, Runner, driverName }
let running = false;
let viewing = null;            // { test, steps, ghost } — what the log shows
const sleep = ms => new Promise(r => setTimeout(r, ms));

/* ── boot ───────────────────────────────────────────────────────────── */

const frameParams = new URLSearchParams();
if (params.get('driver')) frameParams.set('driver', params.get('driver'));
ui.frame.src = `./frame.html?${frameParams}`;
ui.filter.value = params.get('grep') || params.get('suite') || '';

ui.frame.addEventListener('load', () => {
  const w = ui.frame.contentWindow;
  if (w.__harness) init(w.__harness);
  else w.addEventListener('forgo-harness-ready', () => init(w.__harness), { once: true });
});

function init(harness) {
  H = harness;
  ui.badge.textContent = `${H.driverName} input`;
  ui.badge.toggleAttribute('data-trusted', H.driverName === 'trusted');
  ui.badge.title = H.driverName === 'trusted'
    ? 'Trusted: real browser input via Chrome DevTools Protocol (launched by npm run test:headed)'
    : 'Synthetic: in-page events. For trusted input run `npm run test:headed`.';
  buildTree();
  wire(H.runner);
  applyFilter();
  if (params.has('autorun')) autorun();
}

/* `node test/cli.mjs --runner`: run everything through this UI and report to the CLI. */
function autorun() {
  const report = msg => window.__forgoReport?.(JSON.stringify(msg));
  const slim = r => ({ ...r, steps: r.steps.map(s => ({ index: s.index, kind: s.kind, label: s.label, status: s.status, error: s.error })) });
  H.runner.addEventListener('test-end', e => report({ type: 'test-end', result: slim(e.detail.result) }));
  H.runner.addEventListener('run-end', e => {
    const { passed, failed, fixme, ms } = e.detail;
    report({ type: 'run-end', passed, failed, fixme, ms });
  });
  ui.speed.value = params.get('speed') || '0';
  const q = ui.filter.value.trim().toLowerCase();
  const tests = H.Runner.select(q ? t => t.id.toLowerCase().includes(q) : null);
  report({ type: 'run-start', driver: `${H.driverName} (visual runner)`, total: tests.length });
  runTests(tests);
}

/* ── tree ───────────────────────────────────────────────────────────── */

function buildTree() {
  ui.tree.textContent = '';
  for (const s of H.suites) {
    const det = document.createElement('details');
    det.className = 'suite'; det.open = true;
    const sum = document.createElement('summary');
    sum.innerHTML = '<span class="suite-name"></span><span class="count"></span>';
    sum.querySelector('.suite-name').textContent = s.name;
    sum.querySelector('.count').textContent = s.tests.length;
    det.appendChild(sum);
    for (const t of s.tests) {
      const b = document.createElement('button');
      b.className = 'test'; b.type = 'button'; b.dataset.id = t.id;
      b.innerHTML = '<span class="status"></span><span class="name"></span>';
      b.querySelector('.name').textContent = t.name + (t.fixme ? ' (fixme)' : '') + (t.skip ? ' (skip)' : '');
      b.addEventListener('click', () => { if (!running) runTests([t]); });
      det.appendChild(b);
      rows.set(t.id, b);
    }
    ui.tree.appendChild(det);
  }
}

function setStatus(id, s) {
  const st = rows.get(id)?.querySelector('.status');
  if (!st) return;
  st.dataset.s = s;
  st.textContent = { pass: '✓', fail: '✗', fixme: '◌', running: '●' }[s] || '';
}

function selectRow(id) {
  for (const [k, b] of rows) b.setAttribute('aria-current', String(k === id));
  rows.get(id)?.scrollIntoView({ block: 'nearest' });
}

function applyFilter() {
  const q = ui.filter.value.trim().toLowerCase();
  for (const [id, b] of rows) b.hidden = !!q && !id.toLowerCase().includes(q);
  for (const det of ui.tree.querySelectorAll('.suite'))
    det.hidden = [...det.querySelectorAll('.test')].every(b => b.hidden);
}
ui.filter.addEventListener('input', applyFilter);

/* ── running ────────────────────────────────────────────────────────── */

function currentSpeed() { return Number(ui.speed.value || 0); }
ui.speed.addEventListener('change', () => { if (H) H.runner.speed = currentSpeed(); });

async function runTests(tests) {
  if (running || !tests.length) return;
  running = true; syncButtons();
  H.runner.speed = currentSpeed();
  H.runner.paused = false;
  try { await H.runner.run(tests); } finally { running = false; syncButtons(); hideOverlay(); }
}

async function rewindTo(test, index) {
  if (running) return;
  const prior = results.get(test.id);
  running = true; syncButtons();
  H.runner.speed = currentSpeed();
  viewing = { test, steps: [], ghost: prior?.steps || [] };
  try { await H.runner.rewind(test, index); } finally { running = false; syncButtons(); }
}

ui.run.addEventListener('click', () => {
  const q = ui.filter.value.trim().toLowerCase();
  runTests(H.Runner.select(q ? t => t.id.toLowerCase().includes(q) : null));
});
ui.pause.addEventListener('click', togglePause);
ui.step.addEventListener('click', () => H.runner.step());
ui.stop.addEventListener('click', stop);
ui.replay.addEventListener('click', () => viewing && runTests([viewing.test]));

function togglePause() {
  if (!running) return;
  H.runner.paused ? H.runner.resume() : H.runner.pause();
  syncButtons();
}
function stop() {
  if (!running) return;
  H.runner.speed = 0;
  H.runner.abort();
}

function syncButtons() {
  const paused = running && H?.runner.paused;
  ui.run.toggleAttribute('disabled', running);
  ui.pause.toggleAttribute('disabled', !running);
  ui.step.toggleAttribute('disabled', !running);
  ui.stop.toggleAttribute('disabled', !running);
  ui.pause.textContent = paused ? 'Resume' : 'Pause';
  ui.replay.toggleAttribute('disabled', running || !viewing);
  ui.scrubber.disabled = running || !viewing;
}

document.addEventListener('keydown', e => {
  if (e.target instanceof HTMLInputElement) return;
  if (e.key === 'p' || e.key === 'P') togglePause();
  else if (e.key === 'n' || e.key === 'N') running && H.runner.step();
  else if ((e.key === 'r' || e.key === 'R') && !running) ui.run.click();
  else if (e.key === 'Escape') stop();
});

/* ── runner events ──────────────────────────────────────────────────── */

function wire(runner) {
  runner.beforeAction = animateAction;

  runner.addEventListener('run-start', () => { ui.summary.textContent = 'running…'; });

  runner.addEventListener('test-start', e => {
    const { test } = e.detail;
    setStatus(test.id, 'running');
    selectRow(test.id);
    if (!viewing || viewing.test !== test) viewing = { test, steps: [], ghost: [] };
    viewing.steps = runner.current.steps;
    renderLog();
  });

  runner.addEventListener('step-begin', e => {
    renderStep(e.detail.step, true);
    const { step } = e.detail;
    if (step.kind === 'assert' && step.target) showBox(step.target, 'assert');
  });

  runner.addEventListener('step-end', e => {
    renderStep(e.detail.step, false);
    const { step } = e.detail;
    if (step.status === 'fail' && step.target) showBox(step.target, 'assert', true);
  });

  runner.addEventListener('paused', e => {
    syncButtons();
    const { step } = e.detail;
    renderStep(step, true);
    ui.scrubLabel.textContent = `paused @ ${step.index}`;
    if (step.target || step.point) showBox(step.target, step.kind);
  });
  runner.addEventListener('resumed', syncButtons);

  runner.addEventListener('test-end', e => {
    const { test, result } = e.detail;
    results.set(test.id, result);
    setStatus(test.id, result.status);
    viewing = { test, steps: result.steps, ghost: [], result };
    renderLog();
    ui.scrubber.max = String(result.steps.length);
    ui.scrubber.value = String(result.steps.length);
    ui.scrubLabel.textContent = `${result.steps.length} steps · ${result.ms}ms`;
    syncButtons();
  });

  runner.addEventListener('run-end', e => {
    const { passed, failed, fixme, ms } = e.detail;
    ui.summary.textContent = `${passed} passed · ${failed} failed · ${fixme} fixme · ${ms}ms`;
  });
}

/* ── log ────────────────────────────────────────────────────────────── */

const KIND_ICON = { action: '▸', assert: '✓', note: '•' };

function renderLog() {
  if (!viewing) return;
  const { test, steps, ghost, result } = viewing;
  ui.title.textContent = test.id;
  ui.steps.textContent = '';
  const n = Math.max(steps.length, ghost.length);
  for (let i = 0; i < n; i++) renderStep(steps[i] || { ...ghost[i], future: true }, false);
  if (result?.status === 'fail' && result.error && !steps.some(s => s.status === 'fail')) {
    const li = document.createElement('li');
    li.className = 'test-error';
    li.textContent = result.error.message;
    ui.steps.appendChild(li);
  }
}

function renderStep(step, current) {
  if (!viewing || step.index == null) return;
  let li = ui.steps.children[step.index];
  if (!li || li.classList.contains('test-error')) {
    li = document.createElement('li');
    li.innerHTML = '<span class="idx"></span><span class="kind"></span><span class="label"></span>';
    li.addEventListener('click', () => rewindTo(viewing.test, Number(li.dataset.index)));
    ui.steps.insertBefore(li, ui.steps.children[step.index] || null);
  }
  li.dataset.index = step.index;
  li.dataset.s = step.status || '';
  li.toggleAttribute('data-future', !!step.future);
  li.title = 'Rewind to this step';
  li.querySelector('.idx').textContent = step.index;
  const kind = li.querySelector('.kind');
  kind.dataset.k = step.kind; kind.dataset.s = step.status || '';
  kind.textContent = step.status === 'fail' ? '✗' : KIND_ICON[step.kind] || '·';
  li.querySelector('.label').textContent = step.label;
  li.querySelector('.err')?.remove();
  if (step.status === 'fail' && step.error) {
    const err = document.createElement('div');
    err.className = 'err';
    err.textContent = step.error.message;
    if (step.error.expected !== undefined) {
      const exp = document.createElement('div'); exp.className = 'exp'; exp.textContent = `expected ${step.error.expected}`;
      const act = document.createElement('div'); act.className = 'act'; act.textContent = `actual   ${step.error.actual}`;
      err.append(exp, act);
    }
    li.appendChild(err);
  }
  if (current) {
    for (const el of ui.steps.querySelectorAll('[data-current]')) el.removeAttribute('data-current');
    li.setAttribute('data-current', '');
    li.scrollIntoView({ block: 'nearest' });
  }
}

let scrubTimer;
ui.scrubber.addEventListener('input', () => {
  ui.scrubLabel.textContent = `→ step ${ui.scrubber.value}`;
  clearTimeout(scrubTimer);
  scrubTimer = setTimeout(() => viewing && rewindTo(viewing.test, Number(ui.scrubber.value)), 250);
});

/* ── overlay: cursor, ripple, keys, target box ──────────────────────── */

let cursorShown = false;

async function animateAction(step, speed) {
  if (step.key) showKeys(step.key);
  if (step.target) showBox(step.target, 'action');
  if (!step.point) return;
  const { x, y } = step.point;
  const dur = speed ? Math.min(Math.max(speed * 0.7, 120), 650) : 0;
  ui.cursor.style.transition = cursorShown && dur ? `transform ${dur}ms cubic-bezier(.3,.7,.3,1)` : 'none';
  ui.cursor.classList.add('visible');
  cursorShown = true;
  ui.cursor.style.transform = `translate(${x}px, ${y}px)`;
  if (dur) await sleep(dur);
  if (step.gesture === 'click') {
    const r = document.createElement('span');
    r.className = 'ripple';
    ui.cursor.appendChild(r);
    setTimeout(() => r.remove(), 500);
    if (speed) await sleep(Math.min(speed * 0.3, 200));
  }
}

function showKeys(combo) {
  const k = document.createElement('kbd');
  k.textContent = combo.length > 1 && combo.length < 30 ? combo.replace('Shift+', '⇧ ').replace(' ', 'Space') : JSON.stringify(combo);
  ui.keys.textContent = '';
  ui.keys.appendChild(k);
}

function showBox(target, kind, fail = false) {
  if (!target?.isConnected) { ui.box.classList.remove('visible'); return; }
  const r = target.getBoundingClientRect();   // iframe viewport coords == overlay coords
  Object.assign(ui.box.style, { left: `${r.left - 3}px`, top: `${r.top - 3}px`, width: `${r.width + 6}px`, height: `${r.height + 6}px` });
  ui.box.dataset.kind = kind;
  ui.box.toggleAttribute('data-fail', fail);
  ui.box.classList.add('visible');
}

function hideOverlay() {
  ui.box.classList.remove('visible');
}
