/**
 * Type — the named steps text is set in, the same in components, in forgo-prose and in the page.
 *
 *   type('title')     CSS declarations: family, size, weight, line height, letter spacing, case
 *   type('title', s, l)  the same, at the size s and line height l when the theme sets none
 *   STEPS             display title heading subheading lede body small label
 *
 * A theme can set any of them: --forgo-type-title-size | -weight | -leading | -tracking | -case.
 * Sizes come from the theme's own font sizes, so they follow --forgo-text-scale, and none goes
 * below 12px. The first four and nothing else take the heading font.
 */
import { headingFont } from './shape.js';

const SANS = 'var(--forgo-font-sans, "Inter", system-ui, -apple-system, sans-serif)';
const XL = 'var(--forgo-font-size-xl, 1.75rem)', LG = 'var(--forgo-font-size-lg, 1.25rem)', BASE = 'var(--forgo-font-size-base, 1rem)';
const MD = 'var(--forgo-text-md, var(--forgo-font-size-sm, 0.875rem))';
const XS = 'var(--forgo-font-size-xs, 0.8125rem)', XXS = 'var(--forgo-font-size-2xs, 0.75rem)';

/* size, weight, line height, letter spacing, case */
const TYPE = {
  display:    [`round(${XL} * 1.75, 1px)`, 700, 1.08, '-0.025em'],
  title:      [`round(${XL} * 1.28, 1px)`, 700, 1.15, '-0.018em'],
  heading:    [`round(${LG} * 1.1, 1px)`, 650, 1.3, '-0.01em'],
  subheading: [BASE, 600, 1.4, 'normal'],
  lede:       [`round(${BASE} * 1.08, 1px)`, 400, 1.6, 'var(--forgo-tracking, normal)'],
  body:       [MD, 400, 1.65, 'var(--forgo-tracking, normal)'],
  small:      [XS, 400, 1.6, 'var(--forgo-tracking, normal)'],
  label:      [XXS, 600, 1.4, '0.06em', 'uppercase'],
};
export const STEPS = Object.keys(TYPE);
const HEADINGS = new Set(['display', 'title', 'heading', 'subheading']);

export function type(step, usual, line) {
  if (!TYPE[step]) throw new Error(`type: no step "${step}"`);
  const [size, weight, leading, tracking, casing = 'none'] = TYPE[step], v = (name, usual) => `var(--forgo-type-${step}-${name}, ${usual})`;
  return `font-family: ${HEADINGS.has(step) ? headingFont : SANS}; font-size: ${v('size', usual ?? size)}; font-weight: ${v('weight', weight)}; ` +
    `line-height: ${v('leading', line ?? leading)}; letter-spacing: ${v('tracking', tracking)}; text-transform: ${v('case', casing)};`;
}
