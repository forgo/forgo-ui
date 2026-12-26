/**
 * fonts.js — the open-license fonts in theme/fonts, and the CSS that brings one to a page (docs only; no DOM).
 *
 *   FONTS                       name → { family, kind, weights, italic?, adjust, ascent, descent }
 *   fontStack(name)             'Figtree', then a stand-in of the same size, then what the computer has
 *   fontFaces(names, base)      the @font-face rules: the font, and its stand-in
 *
 * The stand-in is a font the computer has, stretched to this one's width and given its height, so lines
 * break in the same places and nothing moves when the real one arrives. The numbers are measured: the width
 * of a long sentence against the stand-in's, and the font's own ascent and descent, in % of its size.
 */
const f = (family, kind, weights, adjust, ascent, descent, more = {}) => ({ family, kind, weights, adjust, ascent, descent, ...more });
export const FONTS = {
  figtree:               f('Figtree', 'sans', '300 900', 1.0076, 95, 25),
  nunito:                f('Nunito', 'sans', '200 1000', 1.0224, 101, 35),
  'source-sans-3':       f('Source Sans 3', 'sans', '200 900', 0.929, 102, 40),
  'bricolage-grotesque': f('Bricolage Grotesque', 'sans', '200 800', 1.0563, 93, 27),
  literata:              f('Literata', 'serif', '200 900', 1.1455, 118, 31, { italic: true }),
  fraunces:              f('Fraunces', 'serif', '100 900', 1.1424, 98, 26),
  bitter:                f('Bitter', 'serif', '100 900', 1.123, 93, 26),
  'jetbrains-mono':      f('JetBrains Mono', 'mono', '100 800', 0.9998, 102, 30),
};
/* what stands in, and what's left if there's no such font */
const STAND_IN = {
  sans: ['Arial', 'Liberation Sans', 'Arimo', 'Roboto'], serif: ['Times New Roman', 'Liberation Serif', 'Tinos'], mono: ['Courier New', 'Liberation Mono', 'Cousine'],
};
const GENERIC = { sans: 'system-ui, sans-serif', serif: 'Georgia, serif', mono: 'ui-monospace, monospace' };

/* the letters in each file, as Google Fonts divides them: a page fetches the second only when it needs one */
const RANGES = {
  latin: 'U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD',
  'latin-ext': 'U+0100-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, U+1D00-1DBF, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20C4, U+2113, U+2C60-2C7F, U+A720-A7FF',
};

export const fontStack = name => `"${FONTS[name].family}", "${FONTS[name].family} stand-in", ${GENERIC[FONTS[name].kind]}`;

const percent = v => `${Math.round(v * 100) / 100}%`;
export function fontFaces(names, base = '../fonts') {
  return [...new Set(names)].map(name => {
    const { family, kind, weights, italic, adjust, ascent, descent } = FONTS[name];
    const files = ['normal', ...(italic ? ['italic'] : [])].flatMap(style => Object.entries(RANGES).map(([subset, range]) =>
      `@font-face { font-family: "${family}"; font-style: ${style}; font-weight: ${weights}; font-display: swap; src: url("${base}/${name}/${name}-${subset}-wght-${style}.woff2") format("woff2"); unicode-range: ${range}; }`));
    return [...files, `@font-face { font-family: "${family} stand-in"; src: ${STAND_IN[kind].map(n => `local("${n}")`).join(', ')}; size-adjust: ${percent(adjust * 100)}; ascent-override: ${percent(ascent / adjust)}; descent-override: ${percent(descent / adjust)}; line-gap-override: 0%; }`].join('\n');
  }).join('\n');
}
