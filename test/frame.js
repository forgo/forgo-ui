/**
 * Test frame bootstrap — the realm where specs and components run.
 *
 * Loaded directly by the CLI (headless) or inside the visual runner's
 * <iframe>. Query params:
 *   driver=trusted|synthetic   input driver (trusted needs the CDP bridge; falls back to synthetic)
 *   mode=ci                    run everything immediately and report to the CLI
 *   grep=<text>                only tests whose "suite › name" contains <text>
 *   theme=none                 run without the default theme stylesheet
 *
 * Exposes window.__harness = { runner, suites, Runner, driverName } for the runner UI.
 */
import { installInternalsProbe } from './harness/a11y.js';

installInternalsProbe();   // before any component constructs

const params = new URLSearchParams(location.search);
if (params.get('theme') === 'none') document.getElementById('forgo-theme')?.remove();

const { Runner, suites } = await import('./harness/core.js');
const { syntheticDriver } = await import('./harness/drivers/synthetic.js');
const { cdpDriver, cdpAvailable } = await import('./harness/drivers/cdp.js');
await import('./specs/index.js');

const wantTrusted = params.get('driver') === 'trusted';
const driver = wantTrusted && cdpAvailable() ? cdpDriver() : syntheticDriver();
const runner = new Runner({ driver, interactive: params.get('mode') !== 'ci' });

window.__harness = { runner, suites, Runner, driverName: driver.name, trustedAvailable: cdpAvailable() };
window.dispatchEvent(new CustomEvent('forgo-harness-ready'));

if (params.get('mode') === 'ci') {
  const grep = params.get('grep');
  const report = msg => window.top.__forgoReport?.(JSON.stringify(msg));
  const slim = r => ({ ...r, steps: r.steps.map(s => ({ index: s.index, kind: s.kind, label: s.label, status: s.status, error: s.error })) });
  runner.addEventListener('test-end', e => report({ type: 'test-end', result: slim(e.detail.result) }));
  const tests = Runner.select(grep ? t => t.id.includes(grep) : null);
  report({ type: 'run-start', driver: driver.name, total: tests.length });
  const summary = await runner.run(tests);
  report({ type: 'run-end', passed: summary.passed, failed: summary.failed, fixme: summary.fixme, ms: summary.ms });
}
