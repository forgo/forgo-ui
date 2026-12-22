import { suite } from '../harness/core.js';
import { cssLength } from '../../src/shared/css-length.js';

suite('shared/css-length', ({ each }) => {
  each([
    ['200', '200px'], ['12.5', '12.5px'], [' 300 ', '300px'], ['40%', '40%'], ['12rem', '12rem'],
    ['min(420px, 90%)', 'min(420px, 90%)'], ['calc(100% - 2rem)', 'calc(100% - 2rem)'], ['50vw', '50vw'],
    ['', null], [null, null], ['wide', null], ['-', null], ['auto', null], ['200 px', null],
  ].map(([input, want]) => ({ input, want })), r => `cssLength(${JSON.stringify(r.input)}) → ${r.want}`, async ({ expect }, r) => {
    await expect(() => cssLength(r.input)).toBe(r.want);
  });
});
