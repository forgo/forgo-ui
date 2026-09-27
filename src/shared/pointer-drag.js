/**
 * Pointer drag — one robust drag loop for sliders, splitters, color areas…
 *
 *   startDrag(downEvent, {
 *     surface,                 // element whose box defines fractions (e.g. a track)
 *     onMove(p, ev),           // p = { x, y, fx, fy } — client coords and 0..1 fractions
 *     onEnd({ cancelled }),    // after pointerup (flushes the last move first) or cancel
 *     offset: { x, y },        // optional grab offset subtracted from the pointer
 *   }) → { cancel() }
 *
 * - window listeners (works for trusted input and synthetic test events;
 *   no pointer capture needed)
 * - the surface rect is read fresh for every move (scrolling mid-drag is fine)
 * - moves are coalesced to one per animation frame, leading-edge: the first
 *   move of a frame is applied immediately, later ones in the same frame are
 *   batched; pointerup flushes the latest so the final position is exact
 * - Escape or window blur cancels (onEnd({ cancelled: true }))
 */

export function fractionsFor(surface, clientX, clientY, offset) {
  const r = surface.getBoundingClientRect();
  const x = clientX - (offset?.x || 0), y = clientY - (offset?.y || 0);
  const fx = r.width ? Math.min(1, Math.max(0, (x - r.left) / r.width)) : 0;
  const fy = r.height ? Math.min(1, Math.max(0, (y - r.top) / r.height)) : 0;
  return { x, y, fx, fy };
}

export function startDrag(down, { surface, onMove, onEnd, offset } = {}) {
  let latest = null, raf = 0, done = false, frameOpen = false;

  const apply = ev => onMove?.(fractionsFor(surface, ev.clientX, ev.clientY, offset), ev);
  const flush = () => { raf = 0; frameOpen = false; if (latest) { const ev = latest; latest = null; apply(ev); } };

  const move = ev => {
    if (!frameOpen) {                 // leading edge: apply now, open a frame window
      frameOpen = true;
      apply(ev);
      raf = requestAnimationFrame(flush);
    } else {
      latest = ev;                    // coalesce within the frame
    }
  };

  const finish = cancelled => {
    if (done) return;
    done = true;
    window.removeEventListener('pointermove', move);
    window.removeEventListener('pointerup', up);
    window.removeEventListener('pointercancel', cancel);
    window.removeEventListener('keydown', key, true);
    window.removeEventListener('blur', cancel);
    if (raf) cancelAnimationFrame(raf);
    if (!cancelled && latest) apply(latest);
    latest = null;
    onEnd?.({ cancelled });
  };
  const up = ev => { latest = ev; finish(false); };
  const cancel = () => finish(true);
  const key = ev => { if (ev.key === 'Escape') { ev.preventDefault(); ev.stopPropagation(); finish(true); } };

  window.addEventListener('pointermove', move);
  window.addEventListener('pointerup', up);
  window.addEventListener('pointercancel', cancel);
  window.addEventListener('keydown', key, true);
  window.addEventListener('blur', cancel);
  if (down) apply(down);
  return { cancel };
}
