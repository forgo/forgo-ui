/**
 * reel.js — the landing page's film: a hand plays the components, on its own.
 *
 * It runs in reel.html, inside an inert frame: nothing here can take the page's
 * focus, keys or clicks. The frame's owner (reel-view.js) is the camera:
 *
 *   window.reel = { play(), pause(), dress(theme), stage(view), speed, scene, errors }
 *   view.look(element, { scale, tilt })     point the camera
 *   view.wearing(theme)                     the theme changed
 *   view.echo(name, value)                  one variable did, by hand: the page can follow
 *
 * Everything moves on one clock, so pausing stops it mid-gesture.
 */
import '../src/index.js';
import { themeVars, surprise, PLAIN } from './theme-make.js';

const $ = id => document.getElementById(id);
const inside = (host, selector) => host.shadowRoot.querySelector(selector);
const insideAll = (host, selector) => [...host.shadowRoot.querySelectorAll(selector)];

/* ── the clock ──────────────────────────────────────────────────────── */
let playing = false, now = 0, last = 0, speed = 1;
const running = new Set();
const ease = t => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
const out = t => 1 - (1 - t) ** 3;
function tick(at) {
  if (playing) { now += Math.min(at - last, 40) * speed; for (const step of [...running]) step(); }
  last = at;
  requestAnimationFrame(tick);
}
requestAnimationFrame(tick);

/** draw(0 → 1) over some milliseconds */
const tween = (ms, draw, curve = ease) => new Promise(done => {
  const from = now;
  const step = () => { const t = Math.min(1, (now - from) / ms); draw(curve(t)); if (t === 1) { running.delete(step); done(); } };
  running.add(step);
});
const beat = ms => tween(ms, () => {});

/* ── the hand ───────────────────────────────────────────────────────── */
const cursor = $('cursor'), arrow = cursor.querySelector('svg'), ring = cursor.querySelector('i');
let hand = { x: 1560, y: 1080 };
const place = (x, y) => { hand = { x, y }; cursor.style.translate = `${x}px ${y}px`; };
/* popups open above everything: the hand goes above them */
const raise = () => { if (cursor.matches(':popover-open')) cursor.hidePopover(); cursor.showPopover(); };
document.addEventListener('open', () => requestAnimationFrame(raise), true);

const centerOf = (el, fx = 0.5, fy = 0.5) => { const r = el.getBoundingClientRect(); return { x: r.left + r.width * fx, y: r.top + r.height * fy }; };

/* along an arc, as a wrist does */
async function reach(el, { fx, fy, ms } = {}) {
  const from = { ...hand }, to = el instanceof Element ? centerOf(el, fx, fy) : el;
  const far = Math.hypot(to.x - from.x, to.y - from.y), bend = far * 0.14 * (to.x > from.x ? -1 : 1);
  const mid = { x: (from.x + to.x) / 2 + bend * (to.y - from.y) / (far || 1), y: (from.y + to.y) / 2 - bend * (to.x - from.x) / (far || 1) };
  await tween(ms ?? Math.min(900, 230 + far * 0.55), t => {
    const u = 1 - t;
    place(u * u * from.x + 2 * u * t * mid.x + t * t * to.x, u * u * from.y + 2 * u * t * mid.y + t * t * to.y);
  });
}

function splash() {
  tween(520, t => { ring.style.scale = 0.15 + t * 0.95; ring.style.opacity = 0.9 * (1 - t); }, out);
  tween(90, t => { arrow.style.scale = 1 - 0.2 * t; }).then(() => tween(180, t => { arrow.style.scale = 0.8 + 0.2 * t; }, out));
}

async function press(el, options) {
  await reach(el, options);
  splash();
  await beat(80);
  el.click();
}

/* ── what it does with them ─────────────────────────────────────────── */
async function pick(select, index) {
  await press(inside(select, '.forgo-combo-trigger'));
  await beat(200);
  await press(insideAll(select, '[role=option]')[index], { fx: 0.3 });
  await beat(120);
}

async function drag(slider, to, ms = 520) {
  const from = Number(slider.value), thumb = inside(slider, '[part~=thumb]');
  await reach(thumb);
  splash();
  await tween(ms, t => {
    slider.value = from + (to - from) * t;
    slider.dispatchEvent(new Event('input'));
    const c = centerOf(thumb); place(c.x, c.y);
  });
}

async function type(field, text, each = 55) {
  for (const ch of text) {
    field.value += ch;
    field.dispatchEvent(new InputEvent('input', { bubbles: true, composed: true, data: ch }));
    await beat(each);
  }
}

/* ── themes ─────────────────────────────────────────────────────────── */
const root = document.documentElement;
let view = { look() {}, wearing() {}, echo() {} }, worn = PLAIN;
const set = (name, value) => { root.style.setProperty(name, value); view.echo(name, value); };

function dress(theme) {
  for (const [name, value] of Object.entries({ ...themeVars(theme), '--forgo-density': '1.2', '--forgo-text-scale': '1' })) root.style.setProperty(name, value);
  worn = theme;
}

/* the camera sees two or three cards: the rest needn't be drawn */
const cards = [...document.querySelectorAll('.card')];
function look(subject, shot) {
  view.look(subject, shot);
  const all = subject === $('world'), c = centerOf(subject);
  for (const card of cards) card.style.visibility = '';
  if (!all) beat(1000).then(() => { if (scene === subject) for (const card of cards) { const k = centerOf(card); card.style.visibility = Math.abs(k.x - c.x) > 1100 || Math.abs(k.y - c.y) > 900 ? 'hidden' : ''; } });
  scene = subject;
}
let scene = null, light = false;

/* the new look spreads in a circle from the hand; browsers without view transitions just change */
async function wear(theme = surprise(worn)) {
  view.wearing(theme);
  if (!document.startViewTransition || document.hidden || light) { dress(theme); return; }
  try {
    const change = document.startViewTransition(() => { dress(theme); raise(); });
    await change.ready;
    const { x, y } = hand, far = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    root.animate({ clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${far}px at ${x}px ${y}px)`] },
      { duration: 1150, easing: 'cubic-bezier(.6,0,.2,1)', pseudoElement: '::view-transition-new(root)' });
    await change.finished;
  } catch { if (worn !== theme) dress(theme); }
}

/* ── the set ────────────────────────────────────────────────────────── */
const desk = document.querySelector('.desk'), grid = document.querySelector('.grid'), bars = document.querySelector('.bars');
desk.append(...[62, 38, 80, 50, 70, 30].map((value, i) => { const s = document.createElement('forgo-slider'); for (const [k, v] of Object.entries({ vertical: '', value, step: 0.1, 'aria-label': `Channel ${i + 1}`, 'no-tooltip': '' })) if (k !== 'no-tooltip') s.setAttribute(k, v); return s; }));
grid.append(...Array.from({ length: 25 }, (_, i) => { const s = document.createElement('forgo-switch'); s.setAttribute('aria-label', `Light ${i + 1}`); return s; }));
const DATA = { Day: [30, 22, 18, 44, 71, 90, 84, 62, 95, 58, 40, 33], Week: [62, 70, 81, 77, 92, 48, 36, 55, 66, 80, 88, 97], Month: [40, 46, 52, 50, 61, 68, 64, 75, 83, 80, 91, 100] };
bars.append(...DATA.Day.map(v => { const b = document.createElement('i'); b.style.height = `${v}%`; return b; }));
const sliders = [...desk.children], lights = [...grid.children], columns = [...bars.children];

const chart = (name, total) => {
  const from = columns.map(b => parseFloat(b.style.height)), was = Number($('sum').textContent.replace(/\D/g, ''));
  columns.forEach((b, i) => beat(i * 28).then(() => tween(460, t => { b.style.height = `${from[i] + (DATA[name][i] - from[i]) * t}%`; }, out)));
  return tween(760, t => { $('sum').textContent = `€${Math.round(was + (total - was) * t).toLocaleString('en')}`; }, out);
};

/* ── the scenes ─────────────────────────────────────────────────────── */
const SCENES = {
  async deploy() {
    look($('deploy'), { scale: 0.98, tilt: [10, -14, 3] });
    await beat(500);
    await pick($('branch'), 1);
    await pick($('env'), 1);
    wear();
    await tween(900, t => { $('ship').value = Math.round(t * 100); });
  },
  async color() {
    look($('color'), { scale: 1.25, tilt: [6, 16, -3] });
    const picker = $('picker'), hue = inside(picker, '[part~=hue]'), from = Math.random() * 360;
    await reach(hue, { fx: from / 360 });
    splash();
    /* the whole world follows the hue under the hand */
    await tween(2300, t => {
      const h = (from + 330 * t) % 360, c = `hsl(${Math.round(h)} 85% 62%)`;
      picker.value = c;
      set('--forgo-accent', c);
      const p = centerOf(hue, h / 360); place(p.x, p.y);
    });
  },
  async sound() {
    look($('sound'), { scale: 1.2, tilt: [14, -12, -4] });
    await drag(sliders[1], 88, 420);
    await drag(sliders[4], 22, 420);
    await tween(1900, t => sliders.forEach((s, i) => { s.value = 50 + 42 * Math.sin(t * 13 + i * 0.95) * (1 - t * 0.4); }), t => t);
  },
  async dates() {
    look($('dates'), { scale: 1.12, tilt: [8, 14, 2] });
    const stay = $('stay');
    await press(inside(stay, '[part~=button]'));
    await beat(260);
    const day = n => insideAll(stay, '[part~=day]').find(d => d.textContent.trim() === String(n) && d.getAttribute('aria-disabled') !== 'true');
    await press(day(9));
    await beat(140);
    await press(day(17));
    $('nights').textContent = '8 nights';
    await beat(280);
    if (stay.open) stay.hide();
  },
  async people() {
    look($('people'), { scale: 1.18, tilt: [7, -16, -2] });
    const names = $('names'), field = inside(names, 'input');
    await reach(field, { fx: 0.12 });
    splash();
    names.show();
    for (const [typed, i] of [['ad', 0], ['gr', 0], ['ra', 0]]) {
      await type(field, typed, 75);
      await beat(120);
      const option = insideAll(names, '[role=option]').find(o => o.textContent.toLowerCase().startsWith(typed)) ?? insideAll(names, '[role=option]')[i];
      option?.click();
      field.value = '';
      await beat(150);
    }
    names.hide();
    for (const box of document.querySelectorAll('.tick')) { await press(inside(box, '[part~=control]'), { ms: 260 }); await beat(40); }
  },
  async code() {
    look($('code'), { scale: 0.95, tilt: [9, 15, -2] });
    const editor = $('editor');
    editor.value = '';
    await reach(editor, { fx: 0.2, fy: 0.2 });
    splash();
    const say = async (text, each = 26) => { for (const ch of text) { editor.command('type', { text: ch }); await beat(each); } };
    await say(':root {\n--forgo-radius-control: ');
    await say('99px', 90);
    tween(700, t => { set('--forgo-radius-control', `${4 + 26 * t}px`); set('--forgo-radius-panel', `${4 + 22 * t}px`); });
    await say(';\n--forgo-border-width: ');
    await say('4px', 90);
    tween(500, t => set('--forgo-border-width', `${1 + 3 * t}px`));
    await say(';\n--forgo-font-sans: Georgia');
    set('--forgo-font-sans', 'Georgia, serif');
    await say(';\n}');
    await beat(350);
    wear();
    await beat(500);
  },
  async switches() {
    look($('switches'), { scale: 1.2, tilt: [16, 10, 5] });
    await press(inside(lights[12], '[part~=track]'));
    /* a ripple from the middle one */
    const ripple = on => Promise.all(lights.map((s, i) => beat(75 * Math.hypot((i % 5) - 2, Math.floor(i / 5) - 2)).then(() => { s.checked = on(i); })));
    await ripple(() => true);
    await beat(160);
    await ripple(i => i % 2 === 0);
    await beat(160);
    await ripple(() => false);
  },
  async chart() {
    look($('chart'), { scale: 0.98, tilt: [10, -12, -3] });
    const options = insideAll($('period'), '[part~=option]');
    for (const [i, name, total] of [[1, 'Week', 86210], [2, 'Month', 341900], [0, 'Day', 12480]]) { await press(options[i], { ms: 330 }); await chart(name, total); }
  },
  async files() {
    look($('files'), { scale: 1.2, tilt: [8, 16, 3] });
    const item = v => $('tree').querySelector(`[value=${v}]`);
    for (const v of ['recipes', 'bread']) { await press(inside(item(v), '[part~=toggle]'), { ms: 380 }); item(v).setAttribute('expanded', ''); await beat(160); }
    await press(inside(item('sourdough'), '[part~=row]'), { fx: 0.4 });
    await beat(350);
    for (const v of ['bread', 'recipes']) item(v).removeAttribute('expanded');
  },
  async shop() {
    look($('shop'), { scale: 1.2, tilt: [6, -15, 2] });
    const menu = $('more');
    await press(menu.querySelector('forgo-icon-button'));
    await beat(260);
    await press(insideAll(menu, '[role=menuitem]')[2], { fx: 0.3 });
    $('basket').show();
    await beat(500);
    await reach($('basket').querySelector('forgo-button'));
    splash();
    await beat(250);
    $('basket').hide();
    wear();
    await beat(700);
  },
  async talk() {
    look($('talk'), { scale: 1.2, tilt: [9, 13, -4] });
    for (const tab of [...$('tabs').children].slice(1)) { await press(tab, { ms: 340 }); await beat(120); }
    await press($('send'));
    wear();
    await beat(900);
    $('tabs').value = 'a';
  },
  /* everyone at once, seen from above, while the looks go by */
  async everyone() {
    look($('world'), { scale: 0.52, tilt: [34, 0, -16] });
    reach({ x: 1560, y: 1060 });
    const wave = tween(6400, t => {
      sliders.forEach((s, i) => { s.value = 50 + 45 * Math.sin(t * 26 + i * 0.9); });
      lights.forEach((s, i) => { s.checked = Math.sin(t * 30 - ((i % 5) + Math.floor(i / 5)) * 0.8) > 0; });
      columns.forEach((b, i) => { b.style.height = `${55 + 42 * Math.sin(t * 22 + i * 0.55)}%`; });
      $('ship').value = Math.round(50 + 50 * Math.sin(t * 16));
      document.querySelectorAll('.tick').forEach((c, i) => { c.checked = Math.sin(t * 20 + i * 1.6) > 0; });
    }, t => t);
    for (let i = 0; i < 4; i++) {
      await beat(i ? 330 : 700);
      splash();
      await wear();
    }
    await wave;
  },
};
const RUN = ['deploy', 'color', 'sound', 'everyone', 'dates', 'code', 'switches', 'people', 'everyone', 'chart', 'shop', 'files', 'talk', 'everyone'];

const tidy = () => { for (const v of ['names']) $(v).clear?.(); $('ship').value = 0; for (const c of document.querySelectorAll('.tick')) c.checked = false; };

async function run() {
  await customElements.whenDefined('forgo-date-picker');
  place(hand.x, hand.y);
  raise();
  for (;;) {
    for (const name of RUN) {
      window.reel.scene = name;
      try { await SCENES[name](); } catch (e) { window.reel.errors.push(`${name}: ${e.message}`); await beat(400); }
    }
    tidy();
  }
}

window.reel = {
  scene: '', errors: [],
  get speed() { return speed; },
  set speed(v) { speed = v; },
  /** a slow computer: looks change at once, without the circle */
  set light(v) { light = v; },
  play() { playing = true; },
  pause() { playing = false; },
  dress,
  stage(v) { view = v; look($('world'), { scale: 0.52, tilt: [34, 0, -16] }); run(); },
};
