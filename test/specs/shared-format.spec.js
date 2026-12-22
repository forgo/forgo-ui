import { suite } from '../harness/core.js';
import { valueText, si, units } from '../../src/shared/format.js';

suite('shared/format', ({ test }) => {
  test('valueText fills {value} and extra vars, leaves unknown keys', async ({ expect }) => {
    await expect(() => [valueText('{value}%', 42), valueText('{value} of {max}', 3, { max: 10 }), valueText('{nope}', 1)]).toEqual(['42%', '3 of 10', '{nope}']);
  });

  test('si prefixes', async ({ expect }) => {
    await expect(() => [si(1500, 'Hz'), si(4.7e6, 'Ω'), si(0.0047, 'F'), si(1, 'V'), si(0, 'A')]).toEqual(['1.5 kHz', '4.7 MΩ', '4.7 mF', '1 V', '0 A']);
  });

  test('unit helpers', async ({ expect }) => {
    await expect(() => [units.hz(2.4e9), units.db(0.5), units.db(1), units.percent(42.6), units.gain(2)]).toEqual(['2.4 GHz', '-6.0 dB', '0.0 dB', '43%', '2×']);
    await expect(() => [units.bytes(0), units.bytes(999), units.bytes(1536), units.bytes(2.5e6)]).toEqual(['0 B', '999 B', '1.54 kB', '2.5 MB']);
  });
});
