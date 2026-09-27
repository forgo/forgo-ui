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

  /* HTML <meter> region rules: optimum low → low values good, high values bad */
  each([
    { value: 0.1, want: 'good' }, { value: 0.7, want: 'ok' }, { value: 0.95, want: 'bad' },
  ], r => `optimum low: value ${r.value} → ${r.want}`, async ({ mount, expect }, { value, want }) => {
    const host = await mount(`<forgo-meter aria-label="Disk" value="${value}" low="0.6" high="0.8" optimum="0.2"></forgo-meter>`);
    await expect(() => host.matches(`:state(${want})`)).toBe(true);
  });

  test('optimum in the middle: middle is good, either side ok', async ({ mount, expect }) => {
    const host = await mount('<forgo-meter aria-label="Temp" value="0.9" low="0.3" high="0.7" optimum="0.5"></forgo-meter>');
    await expect(() => host.matches(':state(ok)')).toBe(true);
  });
});
