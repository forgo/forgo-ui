/**
 * frameThrottle(fn) — call `fn` at most once per animation frame,
 * leading-edge: the first call of a frame runs at once, later calls in the
 * same frame collapse into one trailing call (with the latest arguments) at
 * the next frame. For pointer moves, scroll and resize handlers.
 *
 *   const onScroll = frameThrottle(() => measure());
 *   el.addEventListener('scroll', onScroll);
 *   onScroll.flush();    // run a pending trailing call now
 *   onScroll.cancel();   // drop it
 */
export function frameThrottle(fn) {
  let pending = null, open = false, raf = 0;
  const trailing = () => {
    raf = 0; open = false;
    if (pending) { const args = pending; pending = null; fn(...args); }
  };
  const throttled = (...args) => {
    if (open) { pending = args; return; }
    open = true;
    fn(...args);
    raf = requestAnimationFrame(trailing);
  };
  throttled.flush = () => { if (raf) cancelAnimationFrame(raf); trailing(); };
  throttled.cancel = () => { if (raf) cancelAnimationFrame(raf); raf = 0; open = false; pending = null; };
  return throttled;
}
