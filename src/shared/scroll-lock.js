/**
 * Scroll lock — stop the page scrolling behind a modal surface, reference-
 * counted so stacked modals (a drawer over a drawer) unlock only when the
 * last one closes, and restore <html> exactly as it was. The scrollbar's room
 * is kept (scrollbar-gutter) so the page doesn't shift sideways.
 *
 *   const release = lockScroll();   // … later
 *   release();                      // idempotent
 */
let count = 0;
let saved = null;

export function lockScroll() {
  const html = document.documentElement;
  if (count++ === 0) {
    saved = { style: html.getAttribute('style'), overflow: html.style.overflow, gutter: html.style.scrollbarGutter };
    if (html.scrollHeight > html.clientHeight) html.style.scrollbarGutter = 'stable';
    html.style.overflow = 'hidden';
  }
  let released = false;
  return () => {
    if (released) return;
    released = true;
    if (--count > 0) return;
    html.style.overflow = saved.overflow;
    html.style.scrollbarGutter = saved.gutter;
    if (saved.style === null && !html.getAttribute('style')) html.removeAttribute('style');
    saved = null;
  };
}

export const scrollLocked = () => count > 0;
