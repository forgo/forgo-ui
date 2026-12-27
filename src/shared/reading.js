/**
 * Which section is being read: the last one whose top has passed a line a third of the way
 * down, or the last of all once there's nothing left to scroll.
 *
 *   readingAt(tops, line, atEnd)          the index, from numbers alone
 *   scrollerOf(el)                        what scrolls it, through shadow roots; else the page
 *   watchReading(sections, say, { at })   sections() → elements, say(section) when it changes
 *     → { update(), hold(section), stop() }
 *
 * hold(section) is for a link just clicked: that one is current, even if the page can't scroll
 * far enough to bring it to the line, until the reader scrolls on.
 */
export function readingAt(tops, line, atEnd = false) {
  if (atEnd) return tops.length - 1;
  let at = 0;
  tops.forEach((top, i) => { if (top <= line) at = i; });
  return tops.length ? at : -1;
}

const up = n => n.assignedSlot || n.parentElement || n.getRootNode().host || null;

export function scrollerOf(el) {
  for (let n = up(el); n && n !== document.body && n !== document.documentElement; n = up(n)) if (/auto|scroll/.test(getComputedStyle(n).overflowY)) return n;
  return document.scrollingElement;
}

export function watchReading(sections, say, { at = 0.3 } = {}) {
  const off = new AbortController(), on = { capture: true, passive: true, signal: off.signal };
  let last = null, held = null, frame = 0, follows = null;
  const update = () => {
    frame = 0;
    const all = sections();
    if (!all.length) return;
    const scroller = scrollerOf(all[0]), page = scroller === document.scrollingElement;
    if (scroller !== follows) {                      // its scrolling isn't heard outside a shadow root it's in
      follows?.removeEventListener('scroll', soon);
      (follows = scroller).addEventListener('scroll', soon, { passive: true, signal: off.signal });
    }
    const top = page ? 0 : scroller.getBoundingClientRect().top, end = scroller.scrollTop > 0 && scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 2;
    const now = held && all.includes(held) ? held : all[readingAt(all.map(s => s.getBoundingClientRect().top), top + scroller.clientHeight * at, end)];
    if (now !== last) say(last = now);
  };
  const soon = () => { frame ||= requestAnimationFrame(update); };
  document.addEventListener('scroll', soon, on);                                    // the page, or a scroller around the one we follow
  addEventListener('resize', soon, on);
  for (const type of ['wheel', 'touchmove', 'keydown', 'pointerdown']) document.addEventListener(type, () => { held = null; }, on);
  return { update, hold(section) { held = section; update(); }, stop() { cancelAnimationFrame(frame); off.abort(); } };
}
