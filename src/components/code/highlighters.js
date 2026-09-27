/**
 * The built-in highlighters, loaded on demand by <forgo-code highlight>.
 * Owned by the library — nothing external is fetched. Import one directly to
 * use it elsewhere, or set el.highlighter to any function of your own.
 *
 *   const hl = await loadHighlighter('html');   // (text) => Node[] | null
 */
const LOADERS = {
  html: () => import('./highlight-html.js'),
  xml: () => import('./highlight-html.js'),
  svg: () => import('./highlight-html.js'),
  css: () => import('./highlight-css.js'),
  js: () => import('./highlight-js.js'),
  javascript: () => import('./highlight-js.js'),
  mjs: () => import('./highlight-js.js'),
  ts: () => import('./highlight-js.js'),
  json: () => import('./highlight-js.js'),
};

const cache = new Map();

export function loadHighlighter(language) {
  const lang = String(language || '').toLowerCase();
  if (!LOADERS[lang]) return Promise.resolve(null);
  if (!cache.has(lang)) cache.set(lang, LOADERS[lang]().then(m => m.default));
  return cache.get(lang);
}
