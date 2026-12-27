/**
 * looks.js — four complete looks, made of theme variables only. Every
 * component page tries its component in each; a page can add lines of its own.
 */
export const LOOKS = {
  Round: `
  --forgo-accent: light-dark(#7c3aed, #a78bfa);
  --forgo-border: light-dark(#ddd6f0, #3a3350);
  --forgo-radius-control: 99px;
  --forgo-radius-panel: 16px;
  --forgo-popup-gap: 6px;`,
  Paper: `
  --forgo-bg: light-dark(#fffaf3, #1d1712);
  --forgo-surface: light-dark(#f8ecdc, #2c231b);
  --forgo-surface-raised: light-dark(#f0dfc8, #3a2f26);
  --forgo-surface-sunken: light-dark(#fffdf9, #251e18);
  --forgo-border: light-dark(#e2cfb8, #4a3c30);
  --forgo-fg: light-dark(#3b2a1a, #f6eadb);
  --forgo-fg-2: light-dark(#6b5440, #d3bfa8);
  --forgo-fg-muted: light-dark(#7a624c, #ab967f);
  --forgo-accent: light-dark(#b4530a, #f0a35e);
  --forgo-font-sans: Georgia, "Iowan Old Style", serif;`,
  Terminal: `
  color-scheme: dark;
  --forgo-bg: #050805;
  --forgo-surface: #0c1f11;
  --forgo-surface-raised: #11391c;
  --forgo-surface-sunken: #050805;
  --forgo-border: #1f7a3a;
  --forgo-fg: #6dff94;
  --forgo-fg-2: #46d870;
  --forgo-fg-muted: #35a857;
  --forgo-accent: #6dff94;
  --forgo-font-sans: var(--forgo-font-mono);
  --forgo-radius-control: 0px;
  --forgo-radius-panel: 0px;
  --forgo-shadow-strength: 0;`,
  Poster: `
  color-scheme: light;
  --forgo-bg: #fff3b0;
  --forgo-surface: #ffffff;
  --forgo-surface-raised: #ffd60a;
  --forgo-surface-sunken: #ffffff;
  --forgo-border: #111111;
  --forgo-fg: #111111;
  --forgo-fg-2: #111111;
  --forgo-fg-muted: #4a4a4a;
  --forgo-accent: #1d3fff;
  --forgo-border-width: 2px;
  --forgo-radius-control: 0px;
  --forgo-radius-panel: 0px;
  --forgo-popup-gap: 6px;
  --forgo-popup-shadow: 5px 5px 0 #111111;`,
};

/** A look as a CSS rule, with a page's own lines after the theme's. */
export function lookCSS(name, own = '') {
  const lines = own.trim().split('\n').map(l => l.trim()).filter(Boolean);
  return `.look-${name.toLowerCase()} {${LOOKS[name]}${lines.length ? `\n\n  ${lines.join('\n  ')}` : ''}\n}`;
}
