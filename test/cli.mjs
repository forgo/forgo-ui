#!/usr/bin/env node
/**
 * forgo-ui test CLI — zero dependencies (Node ≥ 22 built-ins + a local Chrome).
 *
 *   node test/cli.mjs                     headless Chrome, trusted (CDP) input
 *   node test/cli.mjs --driver=synthetic  headless, in-page synthetic input
 *   node test/cli.mjs --grep="forgo-button › disabled"
 *   node test/cli.mjs --headed            open the visual runner in a real window (trusted input)
 *   node test/cli.mjs --runner            run headless *through* the visual runner UI (self-test of the UI + iframe input)
 *   node test/cli.mjs --debug             log every trusted-input bridge call
 *   --stuck-after=<ms>                    per-test watchdog (default 30000): names a test that never finishes
 *
 * Pieces:
 *   1. scripts/serve.mjs static server over the repo root (random port, no-store)
 *   2. Chrome with --remote-debugging-port=0; we speak CDP over the global WebSocket
 *   3. Bindings: __forgoReport (results → here), __forgoCdp (page asks us for trusted
 *      input / AX-tree reads; we answer via Runtime.evaluate(__forgoCdpResolve…))
 *
 * Chrome: $CHROME_PATH, else the usual install locations. Exit code 1 on any failure.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { keyDef, MODIFIERS } from './harness/keys.js';
import { startServer } from '../scripts/serve.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = Object.fromEntries(process.argv.slice(2).map(a => {
  const [k, ...v] = a.replace(/^--/, '').split('=');
  return [k, v.length ? v.join('=') : true];
}));
const DRIVER = args.driver || 'trusted';
const HEADED = !!args.headed;
const TIMEOUT = Number(args.timeout || 300_000);

/* ── output ─────────────────────────────────────────────────────────── */
const tty = process.stdout.isTTY;
const c = (code, s) => (tty ? `\x1b[${code}m${s}\x1b[0m` : s);
const green = s => c(32, s), red = s => c(31, s), dim = s => c(2, s), yellow = s => c(33, s), bold = s => c(1, s);

/* ── 1. static server: scripts/serve.mjs (no-store) ─────────────────── */

/* ── 2. chrome ──────────────────────────────────────────────────────── */
function findChrome() {
  if (process.env.CHROME_PATH) return process.env.CHROME_PATH;
  const candidates = {
    darwin: ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
      '/Applications/Chromium.app/Contents/MacOS/Chromium',
      '/Applications/Google Chrome Canary.app/Contents/MacOS/Google Chrome Canary'],
    win32: [`${process.env.PROGRAMFILES}\\Google\\Chrome\\Application\\chrome.exe`,
      `${process.env['PROGRAMFILES(X86)']}\\Google\\Chrome\\Application\\chrome.exe`],
  }[process.platform] || [];
  for (const p of candidates) if (p && fs.existsSync(p)) return p;
  for (const bin of ['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser']) {
    const r = spawnSync('which', [bin], { encoding: 'utf8' });
    if (r.status === 0) return r.stdout.trim();
  }
  throw new Error('Chrome not found — set CHROME_PATH');
}

function launchChrome() {
  const userDir = fs.mkdtempSync(path.join(os.tmpdir(), 'forgo-chrome-'));
  const flags = [
    '--remote-debugging-port=0', `--user-data-dir=${userDir}`, '--no-first-run', '--no-default-browser-check',
    '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows',
    '--window-size=1400,950', ...(HEADED ? [] : ['--headless=new', '--hide-scrollbars']), 'about:blank',
  ];
  const proc = spawn(findChrome(), flags, { stdio: ['ignore', 'ignore', 'pipe'] });
  const wsUrl = new Promise((resolve, reject) => {
    let buf = '';
    proc.stderr.on('data', d => {
      buf += d;
      const m = buf.match(/DevTools listening on (ws:\/\/\S+)/);
      if (m) resolve(m[1]);
    });
    proc.on('exit', code => reject(new Error(`Chrome exited (${code}) before DevTools was ready`)));
  });
  const cleanup = () => { try { proc.kill(); } catch {} try { fs.rmSync(userDir, { recursive: true, force: true }); } catch {} };
  return { proc, wsUrl, cleanup };
}

/* ── CDP client (flattened sessions over one socket) ────────────────── */
class Cdp {
  constructor(ws) {
    this.ws = ws; this.seq = 0; this.pending = new Map(); this.handlers = new Map();
    ws.addEventListener('message', e => {
      const msg = JSON.parse(e.data);
      if (msg.id) {
        const p = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        msg.error ? p?.reject(new Error(`${p.method}: ${msg.error.message}`)) : p?.resolve(msg.result);
      } else {
        for (const h of this.handlers.get(msg.method) || []) h(msg.params, msg.sessionId);
      }
    });
  }
  static connect(url) {
    return new Promise((resolve, reject) => {
      const ws = new WebSocket(url);
      ws.addEventListener('open', () => resolve(new Cdp(ws)));
      ws.addEventListener('error', reject);
    });
  }
  send(method, params = {}, sessionId) {
    const id = ++this.seq;
    this.ws.send(JSON.stringify({ id, method, params, sessionId }));
    return new Promise((resolve, reject) => this.pending.set(id, { resolve, reject, method }));
  }
  on(method, fn) { (this.handlers.get(method) || this.handlers.set(method, []).get(method)).push(fn); }
  close() { this.ws.close(); }
}

/* ── 3. trusted input bridge ────────────────────────────────────────── */
function inputBridge(cdp, session) {
  let modifiers = 0;
  let buttons = 0;
  const send = (m, p) => cdp.send(m, p, session);

  async function key(type, name) {
    const k = keyDef(name);
    const mod = MODIFIERS[k.key];
    /* `modifiers` is the state *after* this event (a Shift keyUp reports Shift released) */
    if (mod) modifiers = type === 'keyDown' ? modifiers | mod.bit : modifiers & ~mod.bit;
    const editing = (modifiers & (MODIFIERS.Control.bit | MODIFIERS.Meta.bit));
    const text = type === 'keyDown' && k.text && !editing ? k.text : undefined;
    /* Editing shortcuts aren't handled natively when input is synthesized; name the command. */
    const commands = type === 'keyDown' && editing && k.key.toLowerCase() === 'a' ? ['selectAll'] : undefined;
    /* Never send nativeVirtualKeyCode: it's the *platform* key code, and passing a
       Windows VK on macOS (Esc 27, Shift 16 → unrelated Mac keys) leaves Chrome
       in a state where the next mouse move is acked seconds late or never. */
    await send('Input.dispatchKeyEvent', {
      type: type === 'keyDown' ? (text ? 'keyDown' : 'rawKeyDown') : 'keyUp',
      key: k.key, code: k.code, windowsVirtualKeyCode: k.keyCode,
      text, unmodifiedText: text, modifiers, commands, isSystemKey: false,
    });
  }

  return {
    async mouse({ type, x, y, button = 'none', clickCount = 0 }) {
      /* `buttons` is the state *after* this event: a release must report 0, or
         Chrome thinks the button is still held and the next move starts a drag
         (headless then waits forever on drag-and-drop). */
      if (type === 'mousePressed') buttons = button === 'right' ? 2 : 1;
      if (type === 'mouseReleased') buttons = 0;
      await send('Input.dispatchMouseEvent', { type, x, y, button: type === 'mouseMoved' ? 'none' : button, buttons, clickCount, modifiers });
    },
    key: ({ type, key: name }) => key(type, name),
    async type({ text }) { for (const ch of text) { await key('keyDown', ch); await key('keyUp', ch); } },
    async ax(_, contextId) {
      const { result } = await send('Runtime.evaluate', { expression: 'window.__forgoAxTarget', contextId });
      if (!result.objectId) return null;
      const { nodes } = await send('Accessibility.getPartialAXTree', { objectId: result.objectId, fetchRelatives: false });
      await send('Runtime.releaseObject', { objectId: result.objectId });
      return nodes[0] || null;
    },
    async reset() {
      for (const m of Object.values(MODIFIERS)) if (modifiers & m.bit) await key('keyUp', m.key);
      if (buttons) await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: 0, y: 0, button: 'left', buttons: 0, clickCount: 1 });
      modifiers = 0; buttons = 0;
    },
  };
}

/* ── main ───────────────────────────────────────────────────────────── */
async function main() {
  const server = await startServer();
  const base = `http://127.0.0.1:${server.address().port}`;
  const chrome = launchChrome();
  let exitCode = 1;
  const done = () => { chrome.cleanup(); server.closeAllConnections?.(); server.close(); };
  process.on('SIGINT', () => { done(); process.exit(130); });

  try {
    const cdp = await Cdp.connect(await chrome.wsUrl);
    const { targetInfos } = await cdp.send('Target.getTargets');
    const page = targetInfos.find(t => t.type === 'page');
    const { sessionId: session } = await cdp.send('Target.attachToTarget', { targetId: page.targetId, flatten: true });
    const send = (m, p) => cdp.send(m, p, session);

    await send('Runtime.enable');
    await send('Page.enable');
    await send('Accessibility.enable');   // keeps the AX tree live; without it reads can be stale
    await send('Runtime.addBinding', { name: '__forgoCdp' });
    await send('Runtime.addBinding', { name: '__forgoReport' });
    await send('Emulation.setFocusEmulationEnabled', { enabled: true });   // page stays focused even if the headed window isn't
    if (!HEADED) await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });

    const bridge = inputBridge(cdp, session);
    const consoleErrors = [];
    let started = false, finishEarly = () => {};
    cdp.on('Runtime.exceptionThrown', p => {
      const desc = p.exceptionDetails.exception?.description || p.exceptionDetails.text;
      consoleErrors.push(desc);
      /* a spec module that throws while loading never starts the run: fail now */
      if (!started) finishEarly({ loadError: desc });
    });
    cdp.on('Runtime.consoleAPICalled', p => {
      if (p.type === 'error') consoleErrors.push(p.args.map(a => a.value ?? a.description).join(' '));
    });

    let finish, watchdog, current = null;
    const STUCK_MS = Number(args['stuck-after'] || 30_000);
    const finished = new Promise(r => { finish = r; });
    finishEarly = r => finish(r);
    const failures = [];

    cdp.on('Runtime.bindingCalled', async ({ name, payload, executionContextId }) => {
      if (name === '__forgoCdp') {
        const { id, op, args: a } = JSON.parse(payload);
        let result = null, error = null;
        const t0 = performance.now();
        if (args.debug) console.log(dim(`  [cdp] → ${op} ${JSON.stringify(a)}`));
        try { result = await bridge[op](a, executionContextId); } catch (e) { error = e.message; }
        if (args.debug) console.log(dim(`  [cdp] ← ${op} ${error ? 'ERROR ' + error : 'ok'} ${Math.round(performance.now() - t0)}ms`));
        const t1 = performance.now();
        await send('Runtime.evaluate', {
          contextId: executionContextId,
          expression: `window.__forgoCdpResolve(${id}, ${JSON.stringify(result)}, ${JSON.stringify(error)})`,
        }).catch(() => {});
        if (args.debug) console.log(dim(`  [cdp] ⇠ resolve ${op} ${Math.round(performance.now() - t1)}ms`));
        return;
      }
      if (name !== '__forgoReport') return;
      const msg = JSON.parse(payload);
      /* watchdog: a single test that never finishes (e.g. a runaway sync loop
         freezing the page) is named and the run aborted, instead of a silent
         whole-run timeout */
      clearTimeout(watchdog);
      if (msg.type === 'test-start') {
        current = msg.id;
        watchdog = setTimeout(() => finish({ stuck: current }), STUCK_MS);
      }
      if (msg.type === 'run-start') { started = true; clearTimeout(startTimer); console.log(dim(`forgo-ui tests — ${msg.total} tests, ${msg.driver} driver\n`)); }
      if (msg.type === 'test-end') printResult(msg.result, failures);
      if (msg.type === 'run-end') finish(msg);
    });

    if (HEADED) {
      await send('Page.navigate', { url: `${base}/test/?driver=trusted${args.grep ? `&grep=${encodeURIComponent(args.grep)}` : ''}` });
      console.log(`visual runner open (trusted input) — ${base}/test/\nclose the window or Ctrl-C to exit`);
      await new Promise(r => chrome.proc.on('exit', r));
      exitCode = 0;
      return;
    }

    const grep = args.grep ? { grep: args.grep } : {};
    const target = args.runner
      ? `${base}/test/?${new URLSearchParams({ driver: DRIVER, autorun: '1', ...grep })}`
      : `${base}/test/frame.html?${new URLSearchParams({ mode: 'ci', driver: DRIVER, ...grep })}`;
    await send('Page.navigate', { url: target });
    var startTimer = setTimeout(() => finish({ noStart: true }), 20_000);

    const timer = setTimeout(() => finish({ timeout: true }), TIMEOUT);
    const summary = await finished;
    clearTimeout(timer);

    clearTimeout(watchdog);
    clearTimeout(startTimer);
    if (summary.loadError || summary.noStart) {
      console.log(red(`\n✗ the run never started${summary.loadError ? ' — a module threw while loading' : ' (no run-start in 20s)'}`));
      exitCode = 1;
    } else if (summary.stuck) {
      console.log(red(`\n✗ stuck: "${summary.stuck}" did not finish within ${STUCK_MS}ms — the page may be frozen (e.g. an infinite loop)`));
    } else if (summary.timeout) {
      console.log(red(`\n✗ run timed out after ${TIMEOUT}ms`));
      exitCode = 1;
    } else {
      console.log(`\n${bold('Summary')}  ${green(`${summary.passed} passed`)}  ${summary.failed ? red(`${summary.failed} failed`) : dim('0 failed')}  ${summary.fixme ? yellow(`${summary.fixme} fixme`) : ''}  ${dim(`${summary.ms}ms`)}`);
      exitCode = summary.failed ? 1 : 0;
    }
    if (failures.length) {
      console.log(red(`\nFailures:`));
      for (const f of failures) console.log(`  ${red('✗')} ${f}`);
    }
    if (consoleErrors.length) {
      console.log(yellow(`\nPage errors (${consoleErrors.length}):`));
      consoleErrors.slice(0, 20).forEach(e => console.log('  ' + dim(e.split('\n').slice(0, 3).join('\n    '))));
    }
    cdp.close();
  } catch (e) {
    console.error(red(`test runner error: ${e.message}`));
  } finally {
    done();
    /* exit explicitly: a wedged socket or child must never keep CI waiting */
    process.exit(exitCode);
  }
}

function printResult(r, failures) {
  const icon = r.status === 'pass' ? green('✓') : r.status === 'fixme' ? yellow('◌') : red('✗');
  const name = `${dim(r.suite + ' ›')} ${r.name}`;
  console.log(`  ${icon} ${name} ${dim(`${r.ms}ms`)}`);
  if (args.debug) {
    const t0 = r.steps[0]?.t ?? 0;
    for (const s of r.steps) console.log(dim(`      +${String(s.t - t0).padStart(5)}ms  ${s.index} ${s.label}`));
  }
  if (r.status === 'fail') {
    failures.push(`${r.suite} › ${r.name}`);
    const step = r.steps.find(s => s.status === 'fail');
    if (step) console.log(`      ${dim(`step ${step.index}:`)} ${step.label}`);
    const err = r.error || {};
    console.log(`      ${red(err.message)}`);
    if (err.expected !== undefined) console.log(`      ${dim('expected')} ${green(err.expected)}\n      ${dim('actual  ')} ${red(err.actual)}`);
  }
}

main();
