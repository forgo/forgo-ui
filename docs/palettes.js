/**
 * palettes.js — the parts a look is mixed from, chosen by hand (docs only; no DOM).
 *
 *   PALETTES   name → { mood, light: [page, text, accent], dark: [page, text, accent], types, shapes, contrasts }
 *              the steps between page and text are worked out in theme-make.js; light and dark are drawn separately
 *   TYPES      name → { sans, heading?, mono?, tracking?, text? }   a font of ours (fonts.js) or a CSS list; text: a size
 *              correction, tracking: letter spacing, so all of them read alike at one size
 *   SHAPES     corners, gap and shadow that belong together
 *   DENSITIES  heights, gaps and text together
 *   CONTRASTS  edges, quiet text and tints, from soft to bold
 *
 * types, shapes and contrasts are what a palette suits: “Surprise me” picks only from those.
 */
const SANS = ['System', 'Humanist', 'Geometric'], PRINT = ['Editorial', 'Book', 'Humanist'], WARM = ['Friendly', 'Humanist', 'Geometric'], TECH = ['System', 'Mono', 'Geometric'];
const CALM = ['soft', 'balanced'], ANY = ['soft', 'balanced', 'bold'], CLEAR = ['balanced', 'bold'];
const p = (mood, light, dark, types, shapes, contrasts = ANY) => ({ mood, light: light.split(' '), dark: dark.split(' '), types, shapes: shapes.split(' '), contrasts });

export const PALETTES = {
  /* quiet: the page is nearly white or nearly black */
  Ink:         p('quiet', '#ffffff #111111 #111111', '#0a0a0a #f5f5f5 #f5f5f5', ['System', 'Editorial', 'Geometric', 'Mono'], 'square soft pill', CLEAR),
  Graphite:    p('quiet', '#ffffff #18181b #3b5bdb', '#0c0c0e #f4f4f5 #7c9dff', TECH, 'square soft round'),
  Porcelain:   p('quiet', '#f8fafc #17212e #1f5fbf', '#0d131b #e8eef6 #74aef5', SANS, 'soft round'),
  Linen:       p('quiet', '#faf8f4 #2b2620 #a3502c', '#171411 #f1ebe2 #e89a6c', PRINT, 'square soft'),
  Sage:        p('quiet', '#f6f9f5 #20281f #3f7350', '#101511 #e9efe6 #8fc7a0', ['Humanist', 'Editorial', 'Friendly'], 'soft round'),
  Mist:        p('quiet', '#f6f8f9 #1d2a30 #1c7a8c', '#0e1518 #e5eef1 #6cc5d6', SANS, 'soft round pill'),
  Oat:         p('quiet', '#f9f6ef #2e2a22 #274b8f', '#16140f #efe9dc #8fb0f0', [...PRINT, 'Slab'], 'square soft'),
  Slate:       p('quiet', '#f5f6f8 #1e2430 #5646c9', '#11141b #e6e9f0 #a394ff', TECH, 'soft round'),
  Rosewood:    p('quiet', '#fbf7f6 #2e1f1f #9c2f4c', '#171011 #f3e6e6 #f08ba4', PRINT, 'soft round'),
  Concrete:    p('quiet', '#f1f1ef #252523 #b23c08', '#161615 #ececea #ff8a4c', ['System', 'Mono', 'Slab'], 'square soft', CLEAR),
  Library:     p('quiet', '#f8f5ef #22261f #1f5b45', '#121512 #ebe9df #7cc3a2', ['Editorial', 'Book'], 'square soft'),
  Moonstone:   p('quiet', '#f7f6fa #25222f #6d4fb3', '#131118 #ebe8f3 #b79cf2', ['Geometric', 'Editorial', 'Friendly'], 'soft round pill'),
  Harbor:      p('quiet', '#f6f8fb #142235 #bb3c27', '#0b1522 #e6edf7 #ff8f78', [...SANS, 'Slab'], 'square soft round'),
  Newsprint:   p('quiet', '#f9f8f5 #1b1b19 #a81c3c', '#131312 #f0efeb #f37a94', ['Book', 'Editorial', 'Slab'], 'square', CLEAR),

  /* tinted: the page has a color you notice after a while */
  Dusk:        p('tinted', '#f3f1fb #231d3f #5b3fd0', '#15122a #e9e5fb #a695ff', ['Geometric', 'System', 'Friendly'], 'soft round pill'),
  Fjord:       p('tinted', '#eef5f7 #10303c #0d6f86', '#0a1e27 #dcedf2 #63c8dd', SANS, 'soft round'),
  Apricot:     p('tinted', '#fdf3ea #3d2416 #a8440f', '#211510 #fae6d8 #ffa06b', WARM, 'round pill', CALM),
  Blush:       p('tinted', '#fdf1f3 #3c1a26 #b92c5c', '#21101a #fbe2ea #ff8fb3', WARM, 'round pill', CALM),
  Fern:        p('tinted', '#eef6ee #16301e #1f7440', '#0c1d13 #dcf0e1 #6fd090', [...WARM, 'Editorial'], 'soft round pill'),
  Orchard:     p('tinted', '#f8f3ea #33241a #23637a', '#1d1511 #f3e6d8 #7cc4dc', [...PRINT, 'Slab'], 'soft round', CALM),
  Glacier:     p('tinted', '#edf6fd #0f2a44 #0b66c3', '#0a1a2b #dcebfa #62b1ff', SANS, 'soft round pill'),
  Lilac:       p('tinted', '#f7f0fd #301a45 #8a35c7', '#1b1027 #f0e2fb #cd8cff', ['Friendly', 'Geometric', 'Editorial'], 'round pill', CALM),
  Terracotta:  p('tinted', '#fbefe9 #3a1d14 #136f6b', '#22130e #f7e0d6 #5cc9bf', [...PRINT, 'Slab'], 'square soft'),
  Lagoon:      p('tinted', '#eaf7f4 #0c322d #0b7a6a', '#07201d #d6f1ec #4fd6bf', WARM, 'soft round pill'),
  Midnight:    p('tinted', '#eff2fb #121c3c #2f49d1', '#0a1024 #e0e7fb #8aa2ff', TECH, 'square soft round'),
  Honey:       p('tinted', '#fdf6e6 #36290f #7a2e6b', '#1f1712 #f7ebd6 #f2a6d8', ['Humanist', 'Slab', 'Friendly'], 'soft round', CALM),
  Smoke:       p('tinted', '#f0f0f4 #23232d #b81f63', '#1b1b22 #ececf2 #ff79ae', TECH, 'square soft pill'),
  Pine:        p('tinted', '#eff4f1 #18261f #a4470f', '#101a16 #e1ece6 #f2a25f', [...PRINT, 'Slab'], 'square soft'),
  Terminal:    p('tinted', '#f1faf3 #0d2b16 #12743a', '#050a06 #b9ffcb #5dff8d', ['Mono'], 'square', CLEAR),

  /* vivid: the page is the color */
  Ultraviolet: p('vivid', '#ddd2ff #1c0a4a #5a1fe0', '#22104f #f1eaff #c6a6ff', ['Geometric', 'System'], 'round pill', CLEAR),
  Lemonade:    p('vivid', '#fff0a3 #2b2300 #0a4fd6', '#0d1f52 #fff6d6 #ffdc4a', ['Headline', 'Geometric', 'Slab', 'Friendly'], 'square round pill', CLEAR),
  Flamingo:    p('vivid', '#ffd0dc #4a0620 #a80440', '#4a0d2a #ffe7ee #ff9fbe', ['Headline', 'Friendly', 'Geometric'], 'round pill'),
  Mint:        p('vivid', '#bff3da #04301f #3c2fbf', '#05352a #dcfff0 #7ff0c0', ['Friendly', 'Geometric'], 'round pill'),
  Cobalt:      p('vivid', '#cddfff #06194a #1238c9', '#0b2a86 #eef4ff #ffd166', ['Headline', 'Geometric', 'System'], 'square soft round', CLEAR),
  Tangerine:   p('vivid', '#ffd6b0 #3d1500 #7b1560', '#40190b #ffeadb #ffa45c', ['Headline', 'Slab', 'Geometric', 'Friendly'], 'soft round pill'),
  Aqua:        p('vivid', '#b5ecf3 #04303a #075a85', '#04404c #e0fbff #6fe6f5', SANS, 'round pill'),
  Grape:       p('vivid', '#eacffc #2f0a4d #7a0fb5', '#3a0f5c #f8eaff #e9a0ff', ['Friendly', 'Geometric'], 'round pill'),
  Poppy:       p('vivid', '#ffe4dc #3a0a05 #b8230f', '#5a0e10 #ffecea #ffb39c', ['Headline', 'Geometric', 'Slab', 'Editorial'], 'square round', CLEAR),
  Peacock:     p('vivid', '#b2eae0 #052e33 #6a1fb0', '#063b44 #e0fbf7 #ff9ecb', ['Headline', 'Geometric', 'Editorial'], 'soft round'),
  Royal:       p('vivid', '#e0d9ff #1a1046 #960670', '#241a6b #f0edff #ff8fd8', ['Editorial', 'Geometric'], 'soft round pill'),
  Forest:      p('vivid', '#cdebd4 #0d2b18 #8a2c0d', '#0f3a24 #e6f7ea #ffb27a', ['Humanist', 'Editorial', 'Slab'], 'square soft round'),
};

const SOURCE = { text: 1.08, tracking: '0.01em' }, FIG = { text: 1.05, tracking: '0.012em' };
export const TYPES = {
  System:    { sans: 'system-ui, sans-serif' },
  Friendly:  { sans: 'nunito', text: 1.05, tracking: '0.01em' },
  Humanist:  { sans: 'source-sans-3', ...SOURCE },
  Geometric: { sans: 'figtree', ...FIG },
  Editorial: { sans: 'source-sans-3', heading: 'fraunces', ...SOURCE },
  Book:      { sans: 'literata', text: 1.03, tracking: '0.004em' },
  Slab:      { sans: 'source-sans-3', heading: 'bitter', ...SOURCE },
  Headline:  { sans: 'figtree', heading: 'bricolage-grotesque', ...FIG },
  Mono:      { sans: 'jetbrains-mono', mono: 'jetbrains-mono', text: 0.96 },
};

export const SHAPES = {
  square: { radius: 0, panel: 0, border: 1, shadow: 0.6, gap: 0 },
  soft:   { radius: 6, panel: 8, border: 1, shadow: 1, gap: 4 },
  round:  { radius: 12, panel: 18, border: 1, shadow: 1.2, gap: 6 },
  pill:   { radius: 99, panel: 24, border: 1, shadow: 1.2, gap: 8 },
};

export const DENSITIES = {
  compact: { density: 0.875, text: 0.95 },
  regular: { density: 1, text: 1 },
  roomy:   { density: 1.15, text: 1.06 },
};

/* edge: how far a border is from the page toward the text; quiet: how far quiet text is from the text toward the page;
   needs: the least contrast of text; soft: how strong tints are (%) */
export const CONTRASTS = {
  soft:     { edge: 0.1, quiet: 0.3, muted: 0.46, needs: 4.5, soft: 8 },
  balanced: { edge: 0.16, quiet: 0.24, muted: 0.4, needs: 4.6, soft: 11 },
  bold:     { edge: 0.5, quiet: 0.1, muted: 0.2, needs: 7, soft: 18 },
};

/* the best of them, ready to use: theme/looks/<name>.css (scripts/build-looks.mjs) */
const ready = (palette, type, shape, density = 'regular', contrast = 'balanced', character = 'Plain', own = {}) => ({ palette, type, shape, density, contrast, character, own: Object.fromEntries(Object.entries(own).map(([k, v]) => [`--forgo-${k}`, v])) });
const INK = 'var(--forgo-fg)', PAPER = 'var(--forgo-bg)', wash = (color, by) => `color-mix(in srgb, var(--forgo-${color}) ${by}%, transparent)`;
/* The last argument is each look's own handwriting: a few details of one component or one kind */
export const READY = {
  /* black on white and nothing else: what's on is solid, and nothing is round */
  ink: ready('Ink', 'System', 'square', 'regular', 'bold', 'Plain', {
    'button-weight': '600', 'button-tracking': '0.01em', 'row-bg-selected': INK, 'row-fg-selected': PAPER, 'row-focus-selected': PAPER, 'row-bg-selected-highlighted': wash('fg', 84),
    'mark-border': INK, 'switch-radius': '0px', 'switch-thumb-radius': '0px', 'track-radius': '0px', 'slider-thumb-radius': '0px', 'badge-radius': '0px', 'indicator-radius': '0px', 'avatar-radius': '0px', 'step-mark-radius': '0px',
    'segmented-bg-selected': INK, 'segmented-fg-selected': PAPER, 'tab-track-bg-selected': INK, 'tab-track-fg-selected': PAPER, 'tab-track-focus-selected': PAPER, 'tab-indicator-size': '3px',
  }),
  porcelain: ready('Porcelain', 'Humanist', 'soft', 'regular', 'balanced', 'Flat'),
  /* a good hotel's writing paper: light headings, cream fields, thin lines, a little air */
  linen: ready('Linen', 'Editorial', 'soft', 'regular', 'balanced', 'Plain', {
    'type-title-weight': '500', 'type-heading-weight': '500', 'type-subheading-weight': '600', 'button-weight': '600',
    'field-bg': 'light-dark(#fffdf9, color-mix(in oklab, black 22%, var(--forgo-bg)))', 'panel-bg': 'light-dark(#fffdf9, var(--forgo-surface-sunken))', 'panel-shadow': '0 1px 2px light-dark(rgb(80 50 20 / 0.08), rgb(0 0 0 / 0.3))',
    'badge-radius': '4px', 'indicator-radius': '4px', 'badge-soft-border': 'transparent', 'row-radius': '4px', 'row-inset': '4px', 'alert-soft-border': 'transparent',
  }),
  newsprint: ready('Newsprint', 'Book', 'square', 'regular', 'balanced', 'Print'),
  /* the last light through a window */
  dusk: ready('Dusk', 'Geometric', 'round', 'regular', 'balanced', 'Glass'),
  midnight: ready('Midnight', 'System', 'soft', 'regular', 'balanced', 'Tactile'),
  /* leaves: everything rounded and soft, chosen rows are pills, no hard line anywhere */
  fern: ready('Fern', 'Friendly', 'pill', 'regular', 'balanced', 'Plain', {
    'button-weight': '700', 'button-plain-border': 'transparent', 'button-plain-border-hover': 'transparent', 'button-plain-bg': wash('accent', 13), 'button-plain-bg-hover': wash('accent', 22),
    'row-radius': '999px', 'row-inset': '6px', 'row-bg-selected': wash('accent', 20), 'row-bg-highlighted': wash('accent', 10), 'field-bg': 'light-dark(#ffffff, color-mix(in oklab, black 25%, var(--forgo-bg)))',
    'panel-bg': 'light-dark(#ffffff, var(--forgo-surface-sunken))', 'panel-border': wash('accent', 18), 'badge-soft-border': 'transparent', 'alert-edge-width': '0px', 'alert-soft-border': 'transparent', 'tab-indicator-size': '3px', 'track-bg': wash('accent', 20),
  }),
  /* powder and silk: no outlines, soft shadows, plenty of room */
  blush: ready('Blush', 'Friendly', 'round', 'roomy', 'soft', 'Plain', {
    'button-weight': '700', 'button-plain-border': 'transparent', 'button-plain-border-hover': 'transparent', 'button-plain-bg': wash('accent', 12), 'button-plain-bg-hover': wash('accent', 20),
    'panel-bg': 'light-dark(#ffffff, var(--forgo-surface-sunken))', 'panel-border': 'transparent', 'panel-shadow': '0 6px 24px light-dark(rgb(150 40 80 / 0.1), rgb(0 0 0 / 0.35))',
    'field-bg': wash('accent', 7), 'field-border': wash('accent', 26), 'row-radius': '12px', 'row-inset': '6px', 'row-bg-selected': wash('accent', 18), 'row-bg-highlighted': wash('accent', 9),
    'badge-soft-border': 'transparent', 'alert-edge-width': '0px', 'alert-soft-border': 'transparent', 'mark-border': wash('accent', 85), 'track-bg': wash('accent', 18),
  }),
  /* fired clay: a darker edge along the bottom of whatever you press */
  terracotta: ready('Terracotta', 'Slab', 'soft', 'regular', 'balanced', 'Plain', {
    'button-weight': '600', 'button-shadow': 'inset 0 -3px 0 rgb(0 0 0 / 0.18)', 'button-shadow-hover': 'inset 0 -3px 0 rgb(0 0 0 / 0.24)', 'button-shadow-active': 'inset 0 0 0 rgb(0 0 0 / 0.18)', 'button-press': 'translateY(1px)',
    'field-bg': 'light-dark(#fffaf6, color-mix(in oklab, black 25%, var(--forgo-bg)))', 'field-shadow': 'inset 0 2px 0 light-dark(rgb(110 50 20 / 0.08), rgb(0 0 0 / 0.3))', 'panel-bg': 'light-dark(#fffaf6, var(--forgo-surface-sunken))', 'panel-shadow': '0 2px 0 light-dark(rgb(110 50 20 / 0.16), rgb(0 0 0 / 0.4))',
    'badge-radius': '6px', 'indicator-radius': '6px', 'tab-indicator-size': '3px', 'alert-edge-width': '5px', 'row-radius': '4px', 'row-inset': '4px', 'track-shadow': 'inset 0 1px 1px rgb(0 0 0 / 0.2)',
  }),
  /* a screen in the dark: capitals, brackets of light, the chosen line reversed */
  terminal: ready('Terminal', 'Mono', 'square', 'compact', 'balanced', 'Plain', {
    'button-case': 'uppercase', 'button-tracking': '0.06em', 'button-text-scale': '0.92', 'button-weight': '600', 'button-plain-bg': 'transparent', 'button-plain-border': wash('accent', 60), 'button-plain-border-hover': 'var(--forgo-accent)', 'button-plain-bg-hover': wash('accent', 16),
    'field-bg': 'transparent', 'field-border': wash('accent', 45), 'row-bg-selected': 'var(--forgo-accent)', 'row-fg-selected': PAPER, 'row-focus-selected': PAPER, 'row-bg-selected-highlighted': 'color-mix(in oklab, var(--forgo-fg) 20%, var(--forgo-accent))', 'row-bg-highlighted': wash('accent', 16),
    'panel-border': wash('accent', 35), 'popup-border': wash('accent', 70), 'mark-border': 'var(--forgo-accent)', 'badge-radius': '0px', 'indicator-radius': '0px', 'badge-case': 'uppercase', 'badge-tracking': '0.05em', 'switch-radius': '0px', 'switch-thumb-radius': '0px', 'track-radius': '0px', 'slider-thumb-radius': '0px', 'avatar-radius': '0px',
    'segmented-bg-selected': 'var(--forgo-accent)', 'segmented-fg-selected': PAPER, 'match-bg': 'transparent', 'match-decoration': 'underline', 'match-weight': '700',
  }),
  /* a swimming pool at noon: flat, saturated, sure of itself */
  cobalt: ready('Cobalt', 'Geometric', 'round', 'regular', 'balanced', 'Flat', {
    'popup-bg': 'light-dark(color-mix(in oklab, white 80%, var(--forgo-bg)), color-mix(in oklab, black 34%, var(--forgo-bg)))', 'button-weight': '700', 'tab-indicator-size': '4px',
  }),
  /* a street poster for lemonade */
  lemonade: ready('Lemonade', 'Headline', 'round', 'regular', 'bold', 'Poster'),
};
