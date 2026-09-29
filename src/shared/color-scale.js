/**
 * Colors for data — the library's color names as theme tokens, and
 * continuous scales mixed by the browser (CSS color-mix), so no color math
 * ships in JS.
 *
 *   themeColor('danger') → 'var(--forgo-danger, #ef4444)'   (a library color name)
 *   themeColor('#0af')   → '#0af'                           (any valid CSS color)
 *   themeColor('nope')   → null
 *
 *   const scale = colorScale('success, warn 60%, danger');   // or an array of the same
 *   scale(0.3) → 'color-mix(in oklch, var(--forgo-success, #22c55e) 50%, var(--forgo-warn, #f59e0b))'
 *     stops: color [position%]; positions default to evenly spaced; t is 0..1 (clamped)
 *     space: 'oklch' (perceptually even) — colorScale(stops, { space: 'srgb' }) for another
 */
export const THEME_COLORS = {
  accent: 'var(--forgo-accent, #6d9cff)',
  success: 'var(--forgo-success, #22c55e)',
  warn: 'var(--forgo-warn, #f59e0b)',
  danger: 'var(--forgo-danger, #ef4444)',
  confidential: 'var(--forgo-confidential, #a78bfa)',
  neutral: 'var(--forgo-text-2, #a1a1aa)',
};

export function themeColor(name) {
  const n = String(name ?? '').trim();
  if (!n) return null;
  if (THEME_COLORS[n.toLowerCase()]) return THEME_COLORS[n.toLowerCase()];
  return typeof CSS !== 'undefined' && CSS.supports('color', n) ? n : null;
}

/* split on commas outside parentheses (rgb(…), color-mix(…)) */
function splitTop(text) {
  const out = [];
  let depth = 0, cur = '';
  for (const ch of text) {
    if (ch === '(') depth++;
    if (ch === ')') depth--;
    if (ch === ',' && depth === 0) { out.push(cur); cur = ''; } else cur += ch;
  }
  out.push(cur);
  return out.map(x => x.trim()).filter(Boolean);
}

export function colorScale(stops, { space = 'oklch' } = {}) {
  const list = (Array.isArray(stops) ? stops : splitTop(String(stops ?? ''))).map(s => {
    const m = /^(.*?)\s+(-?\d+(?:\.\d+)?)%$/.exec(String(s).trim());
    return { color: themeColor(m ? m[1] : s), at: m ? Number(m[2]) / 100 : null };
  }).filter(s => s.color);
  if (!list.length) return () => null;
  /* unspecified positions: evenly between their neighbours */
  if (list[0].at == null) list[0].at = 0;
  if (list.at(-1).at == null) list.at(-1).at = list.length > 1 ? 1 : 0;
  for (let i = 1; i < list.length - 1; i++) {
    if (list[i].at != null) continue;
    let j = i; while (list[j].at == null) j++;
    const from = list[i - 1].at, span = (list[j].at - from) / (j - i + 1);
    for (let k = i; k < j; k++) list[k].at = from + span * (k - i + 1);
  }
  return t => {
    const x = Math.min(1, Math.max(0, Number(t) || 0));
    if (x <= list[0].at) return list[0].color;
    for (let i = 1; i < list.length; i++) {
      const a = list[i - 1], b = list[i];
      if (x <= b.at) {
        const f = b.at === a.at ? 1 : (x - a.at) / (b.at - a.at);
        const pa = Math.round((1 - f) * 1000) / 10;
        if (pa >= 100) return a.color;
        if (pa <= 0) return b.color;
        return `color-mix(in ${space}, ${a.color} ${pa}%, ${b.color})`;
      }
    }
    return list.at(-1).color;
  };
}
