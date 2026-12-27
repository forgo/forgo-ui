/**
 * Test frame bootstrap — the realm where specs and components run.
 *
 * Loaded directly by the CLI (headless) or inside the visual runner's
 * <iframe>. Query params:
 *   driver=trusted|synthetic   input driver (trusted needs the CDP bridge; falls back to synthetic)
 *   mode=ci                    run everything immediately and report to the CLI
 *   grep=<pattern>             only tests whose "suite › name" matches (regex, or substring if invalid)
 *   theme=none                 run without the default theme stylesheet
 *   bridge=queue               the CLI can't be called (Firefox, Safari): queue what we want until it asks
 *
 * Exposes window.__harness = { runner, suites, Runner, driverName } for the runner UI.
 */
import { installInternalsProbe } from './harness/a11y.js';

installInternalsProbe();   // before any component constructs

const params = new URLSearchParams(location.search);
if (params.get('bridge') === 'queue') {
  const queue = [];
  let asked = null;
  const push = kind => json => { queue.push({ kind, ...JSON.parse(json) }); asked?.(); };
  window.__forgoCdp = push('input');
  window.__forgoReport = push('report');
  window.__forgoBridge = {
    noTree: true,                 // and it can't read the accessibility tree
    noCommand: params.has('nocommand'),   // never press Command for real
    /** everything queued, as soon as there is something */
    async next() {
      if (!queue.length) await new Promise(r => { asked = r; setTimeout(r, 5000); });
      asked = null;
      return queue.splice(0);
    },
  };
}
if (params.get('theme') === 'none') document.getElementById('forgo-theme')?.remove();

const { Runner, suites } = await import('./harness/core.js');
const { syntheticDriver } = await import('./harness/drivers/synthetic.js');
const { cdpDriver, cdpAvailable } = await import('./harness/drivers/cdp.js');
await import('./specs/index.js');

const wantTrusted = params.get('driver') === 'trusted';
const driver = wantTrusted && cdpAvailable() ? cdpDriver() : syntheticDriver();
/* input over WebDriver takes longer to arrive */
const runner = new Runner({ driver, interactive: params.get('mode') !== 'ci', ...(params.get('bridge') && { timeout: 20_000 }) });

window.__harness = { runner, suites, Runner, driverName: driver.name, trustedAvailable: cdpAvailable() };
window.dispatchEvent(new CustomEvent('forgo-harness-ready'));

if (params.get('mode') === 'ci') {
  const grep = params.get('grep');
  const report = msg => window.top.__forgoReport?.(JSON.stringify(msg));
  const slim = r => ({ ...r, steps: r.steps.map(s => ({ index: s.index, kind: s.kind, label: s.label, status: s.status, error: s.error, t: s.t })) });
  runner.addEventListener('test-start', e => report({ type: 'test-start', id: e.detail.test.id }));
  runner.addEventListener('test-end', e => report({ type: 'test-end', result: slim(e.detail.result) }));
  /* grep: a regex when it parses as one (e.g. "Tab stays|Escape"), else a substring */
  let match = null;
  if (grep) { try { const re = new RegExp(grep); match = t => re.test(t.id); } catch { match = t => t.id.includes(grep); } }
  const tests = Runner.select(match);
  report({ type: 'run-start', driver: driver.name, total: tests.length });
  const summary = await runner.run(tests);
  report({ type: 'run-end', passed: summary.passed, failed: summary.failed, fixme: summary.fixme, ms: summary.ms });
}
