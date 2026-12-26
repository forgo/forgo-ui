/**
 * reel-view.js — the camera on the landing page's film (docs only).
 *
 *   const film = await openReel(box, { theme, onWear(theme), onEcho(name, value), focus: () => [x, y] })
 *   film.play()  film.pause()  film.playing
 *
 * The set (reel.html) is one large page in an inert frame. The camera moves the
 * frame itself, so popups, dialogs and text tilt and fly with everything else.
 * focus says where in the box the subject should be, from 0 to 1.
 */
const W = 3120, H = 2120;

export async function openReel(box, { theme, onWear = () => {}, onEcho = () => {}, focus = () => [0.5, 0.5] } = {}) {
  const frame = document.createElement('iframe');
  frame.inert = true;                             // never focused, never clicked, not in the reading order
  frame.tabIndex = -1;
  frame.setAttribute('aria-hidden', 'true');
  frame.title = 'Components playing by themselves';
  Object.assign(frame.style, { position: 'absolute', left: 0, top: 0, width: `${W}px`, height: `${H}px`, border: 0, transformOrigin: '0 0', willChange: 'transform', pointerEvents: 'none' });
  frame.src = new URL('./reel.html', import.meta.url);
  await new Promise(done => { frame.addEventListener('load', done, { once: true }); box.append(frame); });
  const set = frame.contentWindow, { reel } = set;
  /* light or dark: as the page */
  const page = document.documentElement, same = () => { const t = page.getAttribute('data-theme'); if (t) set.document.documentElement.setAttribute('data-theme', t); else set.document.documentElement.removeAttribute('data-theme'); };
  same();
  new MutationObserver(same).observe(page, { attributes: true, attributeFilter: ['data-theme'] });

  /* ── a camera with some weight: each value is a spring that never overshoots ── */
  const eye = { x: W / 2, y: H / 2, scale: 0.45, a: 34, b: 0, c: -16 }, speed = { x: 0, y: 0, scale: 0, a: 0, b: 0, c: 0 };
  let goal = { ...eye }, last = 0, clock = 0, playing = false;
  let slow = 0;
  const film = at => {
    const dt = Math.min(0.05, (at - last) / 1000 || 0);
    /* two seconds' worth of frames under 30 a second: make it easier */
    if (playing && last) { slow = at - last > 34 ? slow + 1 : Math.max(0, slow - 0.5); if (slow > 60) reel.light = true; }
    last = at;
    if (playing) clock += dt;
    const stiff = 3.6;
    for (const k of Object.keys(eye)) {
      const pull = stiff * stiff * (goal[k] - eye[k]) - 2 * stiff * speed[k];
      speed[k] += pull * dt;
      eye[k] += speed[k] * dt;
    }
    const [fx, fy] = focus(), w = box.clientWidth, h = box.clientHeight, fit = Math.min(1.15, Math.max(0.42, Math.min(w / 1500, h / 820)));
    const sway = n => Math.sin(clock * n);
    frame.style.transform = `translate(${w * fx}px, ${h * fy}px) perspective(2600px) rotateX(${eye.a + 2 * sway(0.7)}deg) rotateY(${eye.b + 2.5 * sway(0.5)}deg) rotateZ(${eye.c + sway(0.4)}deg) scale(${eye.scale * fit}) translate(${-eye.x}px, ${-eye.y}px)`;
    requestAnimationFrame(film);
  };
  requestAnimationFrame(film);

  if (theme) reel.dress(theme);
  reel.stage({
    look(subject, { scale, tilt: [a, b, c] }) { const r = subject.getBoundingClientRect(); goal = { x: r.left + r.width / 2, y: r.top + r.height / 2, scale, a, b, c }; },
    wearing: onWear,
    echo: onEcho,
  });
  return {
    get playing() { return playing; },
    get reel() { return reel; },
    play() { playing = true; reel.play(); },
    pause() { playing = false; reel.pause(); },
  };
}
