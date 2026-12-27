import { suite } from '../harness/core.js';
import { readDelimited, writeDelimited } from '../../src/shared/delimited.js';

suite('shared/delimited', ({ test }) => {
  test('writes quotes only where they are needed; reads back what it wrote', async ({ expect }) => {
    const rows = [['a', 'b "c"', 'd,e'], ['1', '', 'two\nlines']];
    await expect(writeDelimited(rows)).toBe('a,"b ""c""","d,e"\r\n1,,"two\nlines"');
    await expect(readDelimited(writeDelimited(rows), ',')).toEqual(rows);
    await expect(readDelimited(writeDelimited(rows, { separator: '\t' }), '\t')).toEqual(rows);
  });
  test('reads what spreadsheets put on the clipboard', async ({ expect }) => {
    await expect(readDelimited('a\tb\r\n1\t2\r\n')).toEqual([['a', 'b'], ['1', '2']]);
    await expect([readDelimited('x'), readDelimited(''), readDelimited('a\t'), readDelimited('5" pan\tb')]).toEqual([[['x']], [['']], [['a', '']], [['5" pan', 'b']]]);
  });
  test('safe: nothing a spreadsheet would run', async ({ expect }) => {
    await expect(writeDelimited([['=1+1', '-5', '+1.5%', '-cmd', '@x']], { safe: true })).toBe("'=1+1,-5,+1.5%,'-cmd,'@x");
  });
});
