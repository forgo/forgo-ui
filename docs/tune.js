/**
 * tune.js — which of a component's variables may be changed by hand, and how. Pure (docs only).
 *
 *   settingsOf(meta)            a component's: [{ name, label, group, type, … }], from its API
 *     type   'color' | 'length' (min, max, step) | 'choice' (options: [[value, label], …])
 *   kindOf(meta)                'field' | 'panel' | 'popup' | 'row' | 'mark' | 'track' | 'button' | null
 *   settingsOfKind(kind, metas) what every one of that kind reads
 *   KINDS                       kind → { label, one } in words
 *   refusal(name)               why a variable is never offered, or null
 *   allowed(name, value)        may it come from an address? (a known kind of name, a harmless value)
 *
 * Never offered, because no value of them makes a good theme: a height for one component (a row of
 * controls would no longer line up), a text size (nothing may go under 12px), padding above and below
 * (letters would leave the middle), one color for what comes in several meanings, the focus line of one component (it must be seen, and the same
 * everywhere), and movement.
 */
export const KINDS = {
  field: { label: 'Fields', one: 'every field' }, panel: { label: 'Panels', one: 'every panel' }, popup: { label: 'Popups', one: 'every popup' },
  row: { label: 'Rows', one: 'every row in a list' }, mark: { label: 'Marks', one: 'every checkbox, radio and switch' },
  track: { label: 'Tracks', one: 'every slider and progress bar' }, button: { label: 'Buttons', one: 'every framed button' },
};

const REFUSED = [
  [/-(h|height|min-h|max-h|area-h|media-h|w|width|min-width|max-width|popup-width|media-width|label-width)$/, 'sizes come from one scale, so rows of controls line up'],
  [/-(font-size|text-scale|icon-size|note-font-size)$/, 'text sizes come from one scale, and never go under 12px'],
  [/-(pad|pad-y|content-pad|heading-pad|day-size|size|icon-align)$/, 'letters stay in the middle of what they’re in'],
  [/-(focus-ring|focus-ring-danger|ring|ring-invalid|focus-selected)$|^--forgo-focus-/, 'focus is one line, the same everywhere'],
  [/-(transition|duration|press|z|max-lines|hit|fade|overscroll|top|align)$/, 'it isn’t about how it looks'],
  [/-(font|backdrop|popup-gap|check|decoration)$/, 'the look decides it as a whole'],
];
export function refusal(name) { return REFUSED.find(([re]) => re.test(name))?.[1] ?? null; }

const HARD = 'color-mix(in srgb, var(--forgo-fg) 80%, transparent)';
const SHADOWS = [['none', 'None'], ['0 1px 3px rgb(0 0 0 / 0.25)', 'Small'], ['0 6px 18px rgb(0 0 0 / 0.28)', 'Large'], [`3px 3px 0 ${HARD}`, 'Hard']];
const FINISHES = [['none', 'Flat'], ['linear-gradient(rgb(255 255 255 / 0.16), transparent 55%)', 'Lit from above'], ['linear-gradient(transparent 45%, rgb(0 0 0 / 0.14))', 'Darker below']];
const TYPES = [
  [/-(bg|fg|border|placeholder|indicator|color|thumb|track|line|icon-fg)(-(hover|active|selected|checked|highlighted|current|done|focus|invalid|today|range|pressed|muted|over|selected-highlighted))*$/, () => ({ type: 'color', group: 'Colors' })],
  [/-(thumb-checked|indicator|fill-bg|checked)$/, () => ({ type: 'color', group: 'Colors' })],
  [/-radius$/, () => ({ type: 'length', min: 0, max: 24, step: 1, group: 'Shape' })],
  [/-(border-width|edge-width|line-width|indicator-size)$/, () => ({ type: 'length', min: 0, max: 4, step: 0.5, group: 'Shape' })],
  [/-(gap|pad-x|inset|column-gap|group-gap|link-pad)$/, () => ({ type: 'length', min: 0, max: 28, step: 1, group: 'Room' })],
  [/-weight(-selected)?$/, () => ({ type: 'choice', options: [['400', 'Regular'], ['500', 'Medium'], ['600', 'Strong'], ['700', 'Bold']], group: 'Words' })],
  [/-case$/, () => ({ type: 'choice', options: [['none', 'As written'], ['uppercase', 'CAPITALS']], group: 'Words' })],
  [/-tracking$/, () => ({ type: 'choice', options: [['0', 'Normal'], ['0.03em', 'Loose'], ['0.08em', 'Wide']], group: 'Words' })],
  [/-shadow(-(hover|active|selected|checked))?$/, () => ({ type: 'choice', options: SHADOWS, group: 'Light' })],
  [/-finish(-(active|selected))?$/, () => ({ type: 'choice', options: FINISHES, group: 'Light' })],
];
/* how a row of the panel is headed: the name less what they all share, in words */
const WORDS = { bg: 'background', fg: 'text', 'plain-bg': 'background', 'plain-border': 'border', pad: 'room' };
function labelOf(name, prefix) {
  const rest = name.replace(prefix, '').replace(/^-/, '');
  const words = (WORDS[rest] ?? rest.replace(/\bpad-x\b/, 'room at the sides').replace(/\bplain-/, '').replace(/\bbg\b/, 'background').replace(/\b(icon|separator|placeholder)-fg\b/, '$1').replace(/\bfg\b/, 'text').replace(/\bcase\b/, 'letters').replace(/\btracking\b/, 'letter spacing').replace(/-/g, ' ')) || 'color';
  return words[0].toUpperCase() + words.slice(1);
}
const ORDER = ['Colors', 'Shape', 'Light', 'Room', 'Words'];
function setting({ name, default: otherwise }, prefix) {
  if (refusal(name)) return null;
  const made = TYPES.find(([re]) => re.test(name))?.[1]();
  return made && { name, label: labelOf(name, prefix), otherwise: otherwise ?? null, ...made };
}
/* by group, and how it is at rest before how it is hovered or chosen */
const STATE = /-(hover|active|selected|checked|highlighted|current|done|focus|invalid|today|range|pressed|over)\b/;
const sorted = list => list.filter(Boolean).sort((a, b) => ORDER.indexOf(a.group) - ORDER.indexOf(b.group) || STATE.test(a.name) - STATE.test(b.name));

/* parts of a family are tuned as one: they share their variables */
const FAMILY = { 'tabs-line': 'tab', 'tabs-box': 'tab', 'tabs-folder': 'tab', 'time-picker': 'date-picker', 'datetime-picker': 'date-picker', 'menu-item': 'menu', 'context-menu': 'menu', meter: 'progress', 'tree-item': 'tree', 'accordion-item': 'accordion', 'nav-group': 'nav', 'avatar-group': 'avatar', steps: 'step' };
export const base = tag => { const t = tag.replace(/^forgo-/, ''); return FAMILY[t] ?? t; };
export function settingsOf(meta) {
  const own = base(meta.tagName), prefix = `--forgo-${own}`, by = new Map((meta.cssProperties ?? []).map(p => [p.name, p.default]));
  /* nothing to start from: it follows the size, or the variant and intent, itself or through another */
  const follows = d => /variant and intent|^intent$|^size$/.test(d ?? '') || by.has(d) && follows(by.get(d));
  /* only what's its own: the menu in a tab strip is tuned as a popup */
  return sorted((meta.cssProperties ?? []).filter(p => !follows(p.default)).filter(p => p.name.startsWith(`${prefix}-`) || own === 'tab' && p.name.startsWith('--forgo-tabs-')).map(p => setting(p, /^--forgo-tabs-(line-)?/.exec(p.name)?.[0].slice(0, -1) ?? prefix)));
}

const KIND = /^--forgo-(field|panel|popup|row|mark|track)-/;
export function kindOf(meta) {
  if (/^forgo-(button|copy-button|icon-button)$/.test(meta.tagName)) return 'button';
  const own = `--forgo-${base(meta.tagName)}-`, count = {};
  for (const p of meta.cssProperties ?? []) { const k = p.name.startsWith(own) && KIND.exec(p.default ?? '')?.[1]; if (k) count[k] = (count[k] ?? 0) + 1; }
  const fallback = { 'forgo-slider': 'track', 'forgo-progress': 'track', 'forgo-meter': 'track', 'forgo-switch': 'mark', 'forgo-checkbox': 'mark', 'forgo-radio-group': 'mark', 'forgo-menu': 'popup', 'forgo-popover': 'popup', 'forgo-toolbar': 'panel', 'forgo-calendar': 'panel' };
  return Object.entries(count).sort((a, b) => b[1] - a[1])[0]?.[0] ?? fallback[meta.tagName] ?? null;
}

/* what the kinds are called in kinds.js: too few and too important to guess from the API */
const OF_KIND = {
  field: ['bg', 'border', 'border-focus', 'border-width', 'radius', 'shadow'], panel: ['bg', 'border', 'border-width', 'shadow', 'finish'], popup: ['bg', 'border', 'border-width'],
  row: ['bg-highlighted', 'fg-highlighted', 'bg-selected', 'fg-selected', 'radius', 'inset'], mark: ['bg', 'border', 'bg-checked', 'border-width', 'radius'], track: ['bg', 'radius'],
  button: ['plain-bg', 'plain-border', 'border-width', 'radius', 'shadow', 'finish', 'weight', 'case', 'tracking'],
};
export const settingsOfKind = kind => sorted((OF_KIND[kind] ?? []).map(n => setting({ name: `--forgo-${kind}-${n}` }, `--forgo-${kind}`)));

export function allowed(name, value) {
  return /^--forgo-[a-z0-9-]{3,48}$/.test(name) && !refusal(name) && TYPES.some(([re]) => re.test(name)) && typeof value === 'string' && value.length < 140 && /^[\w\s#%(),./+*-]+$/.test(value) && !/url|expression|\/\*/i.test(value);
}
