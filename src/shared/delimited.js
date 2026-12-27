/**
 * Delimited text — rows and columns as text: what spreadsheets copy and paste (tabs), and CSV files. Pure.
 *
 *   writeDelimited([['a', 'b "c"'], ['1', '2']], { separator: ',' })     quotes only what needs it
 *       safe: true    for files others open: text that a spreadsheet would run as a formula (=, +, -, @ first)
 *                     gets a ' before it. Numbers, negative ones too, are left alone
 *   readDelimited('a\tb\n1\t2', '\t') → [['a', 'b'], ['1', '2']]         quotes, line ends of any system, one last empty line
 */
const FORMULA = /^[=+\-@\t\r]/, NUMBER = /^[+-]?[\d.,\s]*\d[\d.,\s]*%?$/;
export function writeDelimited(rows, { separator = ',', newline = '\r\n', safe = false } = {}) {
  const cell = v => {
    let s = String(v ?? '');
    if (safe && FORMULA.test(s) && !NUMBER.test(s)) s = `'${s}`;
    return s.includes(separator) || /["\r\n]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s;
  };
  return rows.map(r => r.map(cell).join(separator)).join(newline);
}

export function readDelimited(text, separator = '\t') {
  const rows = [[]], s = String(text ?? '');
  let cell = '', quoted = false, begun = false;
  const end = () => { rows.at(-1).push(cell); cell = ''; begun = false; };
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (quoted) { if (c !== '"') cell += c; else if (s[i + 1] === '"') { cell += '"'; i++; } else quoted = false; }
    else if (c === '"' && !begun) { quoted = true; begun = true; }
    else if (c === separator) end();
    else if (c === '\n' || c === '\r') { if (c === '\r' && s[i + 1] === '\n') i++; end(); rows.push([]); }
    else { cell += c; begun = true; }
  }
  if (cell || begun || rows.at(-1).length) end(); else if (rows.length > 1) rows.pop(); else rows[0].push('');
  return rows;
}
