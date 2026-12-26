/**
 * browsers — Firefox and Safari for the test CLI, with real (trusted) input.
 * Zero dependencies: each browser's own standard remote control.
 *
 *   firefox   WebDriver BiDi over a WebSocket            $FIREFOX_PATH, else the usual places
 *   safari    WebDriver over HTTP, from /usr/bin/safaridriver
 *             (once per Mac: `safaridriver --enable`; Safari has no headless mode, so a window opens)
 *
 *   const browser = await openBrowser('firefox', { width, height });
 *   browser.name                       'Firefox 162.0'
 *   await browser.go(url)
 *   await browser.call(js)             the value `js` (a function body, may await) returns
 *   await browser.act(actions)         WebDriver input sources, see inputActions()
 *   await browser.release()            let go of every key and button
 *   browser.close()
 *
 * The page can't call out to either, so it queues what it wants (test/frame.js)
 * and the CLI waits for it: `call('return __forgoBridge.next()')`.
 */
import fs from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { keyDef } from './harness/keys.js';

const wait = ms => new Promise(r => setTimeout(r, ms));

/* ── input: this harness's words → WebDriver actions ─────────────────── */

/* https://w3c.github.io/webdriver/#keyboard-actions */
const KEYS = {
  Enter: '\uE006', Tab: '\uE004', Escape: '\uE00C', Backspace: '\uE003', Delete: '\uE017', ' ': ' ',
  ArrowLeft: '\uE012', ArrowUp: '\uE013', ArrowRight: '\uE014', ArrowDown: '\uE015',
  Home: '\uE011', End: '\uE010', PageUp: '\uE00E', PageDown: '\uE00F',
  Shift: '\uE008', Control: '\uE009', Alt: '\uE00A', Meta: '\uE03D',
};
for (let n = 1; n <= 12; n++) KEYS[`F${n}`] = String.fromCharCode(0xE030 + n);

const keyValue = name => {
  const { key } = keyDef(name);
  const value = KEYS[key] ?? (key.length === 1 ? key : null);
  if (value === null) throw new Error(`no WebDriver key for "${name}"`);
  return value;
};
const pointer = actions => [{ type: 'pointer', id: 'mouse', parameters: { pointerType: 'mouse' }, actions }];
const keyboard = actions => [{ type: 'key', id: 'keys', actions }];

/** { op, args } from harness/drivers/cdp.js → WebDriver actions */
export function inputActions(op, args) {
  if (op === 'mouse') {
    const button = args.button === 'right' ? 2 : 0;
    if (args.type === 'mousePressed') return pointer([{ type: 'pointerDown', button }]);
    if (args.type === 'mouseReleased') return pointer([{ type: 'pointerUp', button }]);
    return pointer([{ type: 'pointerMove', x: Math.round(args.x), y: Math.round(args.y), duration: 0 }]);
  }
  if (op === 'key') return keyboard([{ type: args.type, value: keyValue(args.key) }]);
  if (op === 'type') return keyboard([...args.text].flatMap(ch => ['keyDown', 'keyUp'].map(type => ({ type, value: keyValue(ch) }))));
  throw new Error(`this browser can't do "${op}"`);
}

/* ── Firefox ─────────────────────────────────────────────────────────── */

function findFirefox() {
  if (process.env.FIREFOX_PATH) return process.env.FIREFOX_PATH;
  const places = {
    darwin: ['/Applications/Firefox.app/Contents/MacOS/firefox'],
    win32: [`${process.env.PROGRAMFILES}\\Mozilla Firefox\\firefox.exe`],
  }[process.platform] || [];
  const found = places.find(p => fs.existsSync(p)) || spawnSync('which', ['firefox'], { encoding: 'utf8' }).stdout?.trim();
  if (!found) throw new Error('Firefox not found — set FIREFOX_PATH');
  return found;
}

async function firefox({ width, height, headed, onError }) {
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'forgo-firefox-'));
  /* every control is a Tab stop, as on Windows and Linux (macOS leaves it to a system setting) */
  fs.writeFileSync(path.join(profile, 'user.js'), 'user_pref("accessibility.tabfocus", 7);\nuser_pref("ui.prefersReducedMotion", 0);\n');
  const proc = spawn(findFirefox(), [...(headed ? [] : ['--headless']), '--no-remote', '--profile', profile, '--remote-debugging-port', '0', 'about:blank'],
    { stdio: ['ignore', 'ignore', 'pipe'] });
  const close = () => { try { proc.kill(); } catch {} setTimeout(() => { try { fs.rmSync(profile, { recursive: true, force: true }); } catch {} }, 500); };
  const url = await new Promise((resolve, reject) => {
    let said = '';
    proc.stderr.on('data', d => { said += d; const m = said.match(/WebDriver BiDi listening on (ws:\S+)/); if (m) resolve(m[1]); });
    proc.on('exit', code => reject(new Error(`Firefox exited (${code}) before it was ready`)));
  });
  const ws = new WebSocket(`${url}/session`);
  await new Promise((resolve, reject) => { ws.onopen = resolve; ws.onerror = () => reject(new Error('Firefox: no connection')); });
  let seq = 0;
  const pending = new Map();
  ws.onmessage = e => {
    const m = JSON.parse(e.data);
    if (m.id != null) { const p = pending.get(m.id); pending.delete(m.id); if (m.type === 'error') p.reject(new Error(`${p.method}: ${m.message}`)); else p.resolve(m.result); }
    else if (m.method === 'log.entryAdded' && m.params.level === 'error') onError?.(m.params.text);
  };
  const send = (method, params = {}) => new Promise((resolve, reject) => { pending.set(++seq, { resolve, reject, method }); ws.send(JSON.stringify({ id: seq, method, params })); });
  const { capabilities } = await send('session.new', { capabilities: {} });
  await send('session.subscribe', { events: ['log.entryAdded'] });
  /* the first headless window never becomes the active one, so nothing in it can be focused; a second one does */
  const { context } = await send('browsingContext.create', { type: 'window' });
  await send('browsingContext.activate', { context });
  await send('browsingContext.setViewport', { context, viewport: { width, height } });
  return {
    name: `Firefox ${capabilities.browserVersion}`, close,
    go: to => send('browsingContext.navigate', { context, url: to, wait: 'interactive' }),
    async call(js) {
      const r = await send('script.evaluate', { expression: `(async () => { ${js} })().then(v => JSON.stringify(v ?? null))`, awaitPromise: true, target: { context } });
      if (r.type === 'exception') throw new Error(r.exceptionDetails.text);
      return JSON.parse(r.result.value);
    },
    act: actions => send('input.performActions', { context, actions }),
    shot: () => send('browsingContext.captureScreenshot', { context }),
    async release() {
      await send('input.releaseActions', { context });
      /* tabbing past the last control goes to the browser's own bars: come back for the next test */
      if (!await this.call('return document.hasFocus()')) {
        await this.act(pointer([{ type: 'pointerMove', x: width - 2, y: height - 2, duration: 0 }, { type: 'pointerDown', button: 0 }, { type: 'pointerUp', button: 0 }]));
        await send('input.releaseActions', { context });
      }
    },
  };
}

/* ── Safari ──────────────────────────────────────────────────────────── */

async function safari({ width, height }) {
  if (process.platform !== 'darwin') throw new Error('Safari only runs on macOS');
  const port = await new Promise(r => { const s = net.createServer().listen(0, () => { const { port: p } = s.address(); s.close(() => r(p)); }); });
  const proc = spawn('/usr/bin/safaridriver', ['-p', String(port)], { stdio: 'ignore' });
  let session = '';
  const http = async (method, to, body) => {
    const res = await fetch(`http://localhost:${port}${session}${to}`, { method, ...(body && { body: JSON.stringify(body) }) });
    const { value } = await res.json();
    if (value?.error) throw new Error(`Safari: ${value.message || value.error}`);
    return value;
  };
  for (let i = 0; ; i++) {                                     // until the driver listens
    try { await fetch(`http://localhost:${port}/status`); break; } catch (e) { if (i > 50) throw e; await wait(100); }
  }
  let started;
  try { started = await http('POST', '/session', { capabilities: { alwaysMatch: { browserName: 'safari' } } }); }
  catch (e) { proc.kill(); throw new Error(`${e.message}\n  Safari has to allow automation once: run \`safaridriver --enable\``); }
  session = `/session/${started.sessionId}`;
  await http('POST', '/timeouts', { script: 120_000, pageLoad: 60_000 });
  const call = js => http('POST', '/execute/async', {
    script: `const done = arguments[arguments.length - 1]; (async () => { ${js} })().then(v => done({ v }), e => done({ e: String(e) }));`, args: [],
  }).then(r => { if (r?.e) throw new Error(r.e); return r?.v ?? null; });
  /* the window's own bars take room: grow it until the page is the size asked for */
  await http('POST', '/window/rect', { x: 0, y: 0, width, height });
  const inner = await call('return [innerWidth, innerHeight]');
  await http('POST', '/window/rect', { x: 0, y: 0, width: 2 * width - inner[0], height: 2 * height - inner[1] });
  return {
    name: `Safari ${started.capabilities.browserVersion}`, call,
    go: url => http('POST', '/url', { url }),
    /* on a Mac, Tab goes to text fields only and Option+Tab to every control, unless a system setting says
       otherwise (Tab everywhere is what Windows and Linux do): press what reaches the same things */
    act: actions => (JSON.stringify(actions).includes(KEYS.Meta) ? Promise.reject(new Error('Command is never pressed in Safari: it would run its own shortcuts')) : http('POST', '/actions', { actions: actions.map(source => (source.type !== 'key' ? source : {
      ...source, actions: source.actions.flatMap(a => (a.value !== KEYS.Tab ? [a] : a.type === 'keyDown' ? [{ type: 'keyDown', value: KEYS.Alt }, a] : [a, { type: 'keyUp', value: KEYS.Alt }])),
    })) })),
    release: () => http('DELETE', '/actions'),
    close() { http('DELETE', '').catch(() => {}).finally(() => proc.kill()); return wait(700); },
  };
}

export const openBrowser = (name, opts) => ({ firefox, safari })[name](opts);
