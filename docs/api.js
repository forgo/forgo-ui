/**
 * api.js — the components' API, from custom-elements.json (generated from the
 * JSDoc headers by scripts/build-manifest.mjs). Docs only.
 *
 *   await meta('forgo-badge') → { tagName, summary, attributes, members, events,
 *                                 slots, cssParts, cssProperties, cssStates, module }
 *   importLine(meta)          → 'import "forgo-ui/components/badge/badge.js";'
 *   unionValues(type)         → ['soft', 'solid'] for "'soft'|'solid'", else null
 */
const URL_ = new URL('../custom-elements.json', import.meta.url);
let pending;

export function loadManifest() {
  pending ||= fetch(URL_).then(r => r.json()).then(m => {
    const byTag = new Map();
    for (const mod of m.modules) for (const d of mod.declarations) byTag.set(d.tagName, { ...d, module: mod.path });
    return byTag;
  });
  return pending;
}

export async function meta(tag) { return (await loadManifest()).get(tag) || null; }

export const importLine = m => `import "forgo-ui/${m.module.replace(/^src\//, '')}";`;

export function unionValues(type) {
  const text = type?.text || '';
  /* a trailing `|string` means other words are allowed too (an app's own intent) */
  if (!/^\s*'[^']*'(\s*\|\s*'[^']*')*(\s*\|\s*string)?\s*$/.test(text)) return null;
  return [...text.matchAll(/'([^']*)'/g)].map(m => m[1]);
}
