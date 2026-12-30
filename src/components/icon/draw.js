/**
 * draw.js — icons by name, also those that come later.
 *
 *   addIcons({ sun: '<circle cx="12" cy="12" r="4"/>' })   what goes inside a 24 × 24 <svg>; before it's shown or after
 *   loadIcons(name => …)       asked for a name nobody added: gives its drawing, or a promise of it (icons/auto.js does)
 *   drawIcon(element, name)    draws it there. One still to come keeps its room, and shows when it's added
 *
 * A drawing is markup and goes in as it is: never one that a visitor wrote.
 */
import { icons, renderIcon, wrapIcon } from './registry.js';

const has = name => Object.hasOwn(icons, name);
/* name → the empty drawings that wait for it, weakly: most are gone before it comes */
const waiting = new Map(), loaders = [];

export function addIcons(drawings) {
  for (const [name, drawing] of Object.entries(drawings)) {
    icons[name] = () => drawing;
    for (const ref of waiting.get(name) ?? []) { const svg = ref.deref(); if (svg) svg.innerHTML = drawing; } // tenet-ok: the page's own drawing
    waiting.delete(name);
  }
}

/** The newest is asked first; one that has no such icon gives nothing. */
export function loadIcons(loader) {
  loaders.unshift(loader);
  for (const name of waiting.keys()) ask(name, [loader]);
}

async function ask(name, among) {
  for (const loader of among) {
    const drawing = await Promise.resolve(name).then(loader).catch(error => { console.warn(`forgo-ui: icon "${name}"`, error); });
    if (!waiting.has(name)) return;
    if (drawing) return addIcons({ [name]: drawing });
  }
}

export function drawIcon(element, name) {
  if (!name || has(name)) { element.innerHTML = renderIcon(name); return; } // tenet-ok: registry SVG
  element.innerHTML = wrapIcon(''); // tenet-ok: an empty one
  const known = waiting.get(name), ref = new WeakRef(element.firstElementChild);
  if (known) { known.add(ref); return; }
  waiting.set(name, new Set([ref]));
  ask(name, [...loaders]);
  /* the page may add it after the element: say so only when all of its modules have run */
  const say = () => setTimeout(() => { if (waiting.has(name)) console.warn(`forgo-ui: no icon named "${name}"`); }, 2000);
  if (document.readyState === 'complete') say(); else addEventListener('load', say, { once: true });
}
