/**
 * palettes.js — the parts a look is mixed from, chosen by hand (docs only; no DOM).
 *
 *   PALETTES   name → { mood, light: [page, text, accent], dark: [page, text, accent], types, shapes, contrasts }
 *              the steps between page and text are worked out in theme-make.js; light and dark are drawn separately
 *   TYPES      name → { sans, heading?, tracking?, text? }      fonts people already have; text: a size correction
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
  Lemonade:    p('vivid', '#fff0a3 #2b2300 #0a4fd6', '#0d1f52 #fff6d6 #ffdc4a', ['Geometric', 'Slab', 'Friendly'], 'square round pill', CLEAR),
  Flamingo:    p('vivid', '#ffd0dc #4a0620 #a80440', '#4a0d2a #ffe7ee #ff9fbe', ['Friendly', 'Geometric'], 'round pill'),
  Mint:        p('vivid', '#bff3da #04301f #3c2fbf', '#05352a #dcfff0 #7ff0c0', ['Friendly', 'Geometric'], 'round pill'),
  Cobalt:      p('vivid', '#cddfff #06194a #1238c9', '#0b2a86 #eef4ff #ffd166', ['Geometric', 'System'], 'square soft round', CLEAR),
  Tangerine:   p('vivid', '#ffd6b0 #3d1500 #7b1560', '#40190b #ffeadb #ffa45c', ['Slab', 'Geometric', 'Friendly'], 'soft round pill'),
  Aqua:        p('vivid', '#b5ecf3 #04303a #075a85', '#04404c #e0fbff #6fe6f5', SANS, 'round pill'),
  Grape:       p('vivid', '#eacffc #2f0a4d #7a0fb5', '#3a0f5c #f8eaff #e9a0ff', ['Friendly', 'Geometric'], 'round pill'),
  Poppy:       p('vivid', '#ffe4dc #3a0a05 #b8230f', '#5a0e10 #ffecea #ffb39c', ['Geometric', 'Slab', 'Editorial'], 'square round', CLEAR),
  Peacock:     p('vivid', '#b2eae0 #052e33 #6a1fb0', '#063b44 #e0fbf7 #ff9ecb', ['Geometric', 'Editorial'], 'soft round'),
  Royal:       p('vivid', '#e0d9ff #1a1046 #960670', '#241a6b #f0edff #ff8fd8', ['Editorial', 'Geometric'], 'soft round pill'),
  Forest:      p('vivid', '#cdebd4 #0d2b18 #8a2c0d', '#0f3a24 #e6f7ea #ffb27a', ['Humanist', 'Editorial', 'Slab'], 'square soft round'),
};

export const TYPES = {
  System:    { sans: 'system-ui, sans-serif' },
  Friendly:  { sans: 'ui-rounded, "SF Pro Rounded", Nunito, Quicksand, "Trebuchet MS", system-ui, sans-serif' },
  Humanist:  { sans: 'Seravek, "Gill Sans Nova", Ubuntu, Calibri, "DejaVu Sans", sans-serif', text: 1.04 },
  Geometric: { sans: '"Avenir Next", Avenir, Montserrat, Corbel, "URW Gothic", sans-serif' },
  Editorial: { sans: 'system-ui, sans-serif', heading: '"Iowan Old Style", "Palatino Linotype", Palatino, "URW Palladio L", Georgia, serif' },
  Book:      { sans: 'Charter, "Bitstream Charter", "Sitka Text", Cambria, Georgia, serif', text: 1.04 },
  Slab:      { sans: 'Seravek, "Gill Sans Nova", Ubuntu, Calibri, "DejaVu Sans", sans-serif', heading: 'Rockwell, "Rockwell Nova", "Roboto Slab", "DejaVu Serif", serif', text: 1.04 },
  Mono:      { sans: 'ui-monospace, "SF Mono", "Cascadia Code", Consolas, monospace', tracking: '-0.01em', text: 0.95 },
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
const ready = (palette, type, shape, density = 'regular', contrast = 'balanced', character = 'Plain') => ({ palette, type, shape, density, contrast, character });
export const READY = {
  ink: ready('Ink', 'System', 'square', 'regular', 'bold'),
  porcelain: ready('Porcelain', 'Humanist', 'soft', 'regular', 'balanced', 'Flat'),
  linen: ready('Linen', 'Editorial', 'soft'),
  newsprint: ready('Newsprint', 'Book', 'square', 'regular', 'balanced', 'Print'),
  dusk: ready('Dusk', 'Geometric', 'round'),
  midnight: ready('Midnight', 'System', 'soft', 'regular', 'balanced', 'Tactile'),
  fern: ready('Fern', 'Friendly', 'pill'),
  blush: ready('Blush', 'Friendly', 'round', 'roomy', 'soft'),
  terracotta: ready('Terracotta', 'Slab', 'soft'),
  terminal: ready('Terminal', 'Mono', 'square', 'compact'),
  cobalt: ready('Cobalt', 'Geometric', 'round'),
  lemonade: ready('Lemonade', 'Geometric', 'pill', 'regular', 'bold'),
};
