/**
 * Range queries — conditions on a number written like CSS media-query ranges,
 * so inclusivity is always explicit:
 *
 *   value < 60            60 <= value < 85          percent >= 90
 *   value = 100           0 < ratio <= 0.5          value > -10
 *
 *   parseRange(text) → { test(vars), names } | null
 *     vars: { value, percent, ratio, … } — any identifier on the variable side
 *     null for anything that isn't a comparison (the caller decides how to report it)
 *
 * One variable per condition, compared with <, <=, >, >= or =, on either side
 * of a number or between two numbers (a chain must read the same direction:
 * 0 < value < 1, 1 > value > 0).
 */
const NUM = String.raw`[-+]?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?`;
const OP = '<=|>=|<|>|=';
const ID = '[a-z][a-z0-9_-]*';
const CHAIN = new RegExp(`^\\s*(${NUM})\\s*(${OP})\\s*(${ID})\\s*(${OP})\\s*(${NUM})\\s*$`, 'i');
const LEFT = new RegExp(`^\\s*(${ID})\\s*(${OP})\\s*(${NUM})\\s*$`, 'i');
const RIGHT = new RegExp(`^\\s*(${NUM})\\s*(${OP})\\s*(${ID})\\s*$`, 'i');

const cmp = { '<': (a, b) => a < b, '<=': (a, b) => a <= b, '>': (a, b) => a > b, '>=': (a, b) => a >= b, '=': (a, b) => a === b };
const flip = { '<': '>', '<=': '>=', '>': '<', '>=': '<=', '=': '=' };

export function parseRange(text) {
  const s = String(text ?? '');
  let m;
  if ((m = CHAIN.exec(s))) {
    const [, a, op1, name, op2, b] = m;
    const dir = o => (o === '=' ? 0 : o[0] === '<' ? 1 : -1);
    if (op1 === '=' || op2 === '=' || dir(op1) !== dir(op2)) return null;   // 1 < v > 2 is not a range
    const lo = Number(a), hi = Number(b), key = name.toLowerCase();
    return { names: [key], test: vars => { const v = vars[key]; return Number.isFinite(v) && cmp[op1](lo, v) && cmp[op2](v, hi); } };
  }
  if ((m = LEFT.exec(s))) {
    const [, name, op, n] = m;
    const key = name.toLowerCase(), x = Number(n);
    return { names: [key], test: vars => { const v = vars[key]; return Number.isFinite(v) && cmp[op](v, x); } };
  }
  if ((m = RIGHT.exec(s))) {
    const [, n, op, name] = m;
    const key = name.toLowerCase(), x = Number(n);
    return { names: [key], test: vars => { const v = vars[key]; return Number.isFinite(v) && cmp[flip[op]](v, x); } };
  }
  return null;
}
