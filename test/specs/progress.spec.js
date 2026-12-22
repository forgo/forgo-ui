import '../../src/components/progress/progress.js';
import { suite } from '../harness/core.js';
import { a11yContract } from '../harness/conformance.js';

const bar = h => h.shadowRoot.querySelector('.track');
const fillW = h => h.shadowRoot.querySelector('.fill').getBoundingClientRect().width / bar(h).getBoundingClientRect().width;

suite('forgo-progress', api => {
  const { test } = api;
  a11yContract(api, {
    variants: { progress: '<forgo-progress aria-label="Upload" value="40"></forgo-progress>', indeterminate: '<forgo-progress aria-label="Loading"></forgo-progress>', meter: '<forgo-meter aria-label="Disk" value="0.6"></forgo-meter>' },
    part: h => h.shadowRoot.querySelector('[role]'), role: 'progressbar', name: 'Upload', focusVisible: false,
  });
  test('progressbar: now / min / max / text, named by aria-label', async ({ mount, expect }) => {
    const host = await mount('<forgo-progress aria-label="Uploading" value="40"></forgo-progress>');
    await expect(bar(host)).toHaveRole('progressbar');
    await expect(bar(host)).toHaveAccessibleName('Uploading');
    await expect(bar(host)).toHaveAttribute('aria-valuenow', '40');
    await expect(bar(host)).toHaveAttribute('aria-valuetext', '40%');
    await expect(() => Math.round(fillW(host) * 100)).toBe(40);
    await expect(host).toHaveNoA11yViolations();
  });

  test('value-text template with {value} / {max} / {percent}', async ({ mount, expect }) => {
    const host = await mount('<forgo-progress aria-label="Copying" value="3" max="12" value-text="{value} of {max} files ({percent}%)" show-value></forgo-progress>');
    await expect(bar(host)).toHaveAttribute('aria-valuetext', '3 of 12 files (25%)');
    await expect(() => host.shadowRoot.querySelector('.value').textContent).toBe('3 of 12 files (25%)');
  });

  test('indeterminate (attribute or no value): no valuenow', async ({ mount, expect }) => {
    const host = await mount('<forgo-progress aria-label="Loading"></forgo-progress>');
    await expect(() => bar(host).hasAttribute('aria-valuenow')).toBe(false);
    await expect(() => host.matches(':state(indeterminate)')).toBe(true);
  });

  test('clamps out-of-range values', async ({ mount, note, expect }) => {
    const host = await mount('<forgo-progress aria-label="P" value="140"></forgo-progress>');
    await expect(bar(host)).toHaveAttribute('aria-valuenow', '100');
    await note('value = -5');
    host.value = -5;
    await expect(bar(host)).toHaveAttribute('aria-valuenow', '0');
  });
});

suite('forgo-meter', ({ test, each }) => {
  test('meter role and values; audits clean', async ({ mount, expect }) => {
    const host = await mount('<forgo-meter aria-label="Disk" value="0.5"></forgo-meter>');
    await expect(bar(host)).toHaveRole('meter');
    await expect(bar(host)).toHaveAttribute('aria-valuenow', '0.5');
    await expect(bar(host)).toHaveAttribute('aria-valuetext', '50%');
    await expect(host).toHaveNoA11yViolations();
  });

  const fill = h => h.shadowRoot.querySelector('.fill');
  const levelColor = h => fill(h).style.getPropertyValue('--_level');
  const vtext = h => h.shadowRoot.querySelector('[role]').getAttribute('aria-valuetext');
  const LEVELS = 'value < 0.6: success; 0.6 <= value < 0.85: warn; value >= 0.85: danger';

  each([
    { value: 0.59, want: 'success' }, { value: 0.6, want: 'warn' }, { value: 0.849, want: 'warn' },
    { value: 0.85, want: 'danger' }, { value: 1, want: 'danger' },
  ], r => `levels="…": value ${r.value} → ${r.want} (inclusivity is explicit)`, async ({ mount, expect }, { value, want }) => {
    const host = await mount(`<forgo-meter aria-label="Disk" value="${value}" levels="${LEVELS}"></forgo-meter>`);
    await expect(() => [levelColor(host), host.level.name]).toEqual([`var(--forgo-${want}, ${{ success: '#22c55e', warn: '#f59e0b', danger: '#ef4444' }[want]})`, want]);
    await expect(() => host.matches(`:state(level-${want})`)).toBe(true);
  });

  test('<forgo-level> children: labels are announced, names become states, edits apply live', async ({ mount, expect }) => {
    const host = await mount(`<forgo-meter aria-label="CPU" value="92" max="100">
      <forgo-level when="value < 95" color="success" name="ok"></forgo-level>
      <forgo-level when="value >= 85" color="danger" label="Critical" name="critical"></forgo-level>
    </forgo-meter>`);
    await expect(() => vtext(host)).toBe('92% — Critical');
    await expect(() => host.matches(':state(level-critical)')).toBe(true);
    host.querySelector('[name=critical]').setAttribute('when', 'value >= 95');   // live edit
    await expect(() => [vtext(host), host.level.name]).toEqual(['92%', 'ok']);
    await expect(() => host.matches(':state(level-critical)')).toBe(false);
    host.querySelector('[name=ok]').remove();                                   // live removal
    await expect(() => host.level).toEqual({ color: null, label: null, name: null });
  });

  test('rules compose: every match applies in order, the later winning property by property', async ({ mount, expect }) => {
    const host = await mount(`<forgo-meter aria-label="Temp" value="0.9">
      <forgo-level color="accent" label="Normal" name="normal"></forgo-level>
      <forgo-level when="value > 0.8" color="#ff00aa"></forgo-level>
    </forgo-meter>`);
    await expect(() => host.level).toEqual({ color: '#ff00aa', label: 'Normal', name: 'normal' });   // color overridden, label / name kept
  });

  test('color-scale: a continuous color mixed by the browser; levels on top still win', async ({ mount, expect }) => {
    const host = await mount('<forgo-meter aria-label="Load" value="0.25" color-scale="success, warn, danger"></forgo-meter>');
    await expect(() => levelColor(host)).toBe('color-mix(in oklch, var(--forgo-success, #22c55e) 50%, var(--forgo-warn, #f59e0b))');
    await expect(() => CSS.supports('color', levelColor(host))).toBe(true);
    host.setAttribute('levels', 'value >= 0.2: #123456');
    await expect(() => levelColor(host)).toBe('#123456');
  });

  test('levels / levelFor from code: tests, a generator, applied last; levelchange only on a real change', async ({ mount, expect }) => {
    const host = await mount('<forgo-meter aria-label="Battery" value="0.5" levels="value <= 0.2: danger"></forgo-meter>');
    const changes = [];
    host.addEventListener('levelchange', e => changes.push([e.detail.name, e.detail.previous?.name ?? null]));
    host.levels = [{ test: ({ percent }) => percent < 30, color: 'warn', label: 'Low', name: 'low' }];
    await expect(() => host.level.name).toBe(null);
    host.value = 0.25;
    await expect(() => [host.level.name, vtext(host)]).toEqual(['low', '25% — Low']);
    host.value = 0.26;                                                          // same level: no event
    host.levelFor = ({ ratio }) => ({ color: `hsl(${Math.round(ratio * 120)} 70% 45%)`, name: ratio < 0.3 ? 'drain' : 'ok' });
    await expect(() => [host.level.color, host.level.name]).toEqual(['hsl(31 70% 45%)', 'drain']);
    await expect(() => changes).toEqual([['low', null], ['drain', 'low']]);
  });

  test('progress takes levels too: percent = 100 → success', async ({ mount, expect }) => {
    const host = await mount('<forgo-progress aria-label="Upload" value="80" levels="percent = 100: success"></forgo-progress>');
    await expect(() => levelColor(host)).toBe('');
    host.value = 100;
    await expect(() => [host.level.name, levelColor(host)]).toEqual(['success', 'var(--forgo-success, #22c55e)']);
    host.setAttribute('indeterminate', '');
    await expect(() => levelColor(host)).toBe('');
  });

  test('invalid rules and colors are ignored, never thrown', async ({ mount, expect }) => {
    const host = await mount(`<forgo-meter aria-label="X" value="0.5" levels="garbage; value >: warn; value > 0.1: not-a-color; value > 0.2: danger">
      <forgo-level when="nonsense" color="accent"></forgo-level></forgo-meter>`);
    await expect(() => host.level.color).toBe('var(--forgo-danger, #ef4444)');
  });

  test('readout placement: top / thumb-anchored at the fill end; value-width keeps the track still', async ({ mount, expect }) => {
    const host = await mount('<div style="width:300px;flex:none"><forgo-meter aria-label="L" value="0.5" show-value value-position="top" value-align="thumb"></forgo-meter></div>');
    const m = host.querySelector('forgo-meter');
    const r = el => el.getBoundingClientRect();
    const fill = () => m.shadowRoot.querySelector('.fill'), text = () => m.shadowRoot.querySelector('.value-text');
    await expect(() => Math.abs(r(fill()).right - (r(text()).left + r(text()).right) / 2) < 1).toBe(true);
    const m2 = await mount('<forgo-progress aria-label="P" value="5" show-value value-width="5ch"></forgo-progress>');
    const tw = () => Math.round(m2.shadowRoot.querySelector('.track').getBoundingClientRect().width);
    const before = tw();
    m2.value = 100;
    await expect(tw).toBe(before);
  });
});
