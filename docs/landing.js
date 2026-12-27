/* landing.js — the overview page: a film of components playing by themselves, then the same
   things to touch (ES module). Importing the barrel guarantees the elements are registered. */
import '../src/index.js';
import { codeBlock } from './snippets.js';
import { buildStage } from './theme-stage.js';
import { themeDrift, prefersStill } from './theme-drift.js';
import { surprise, lookName, PLAIN } from './theme-make.js';
import { openReel } from './reel-view.js';
import { addSearch } from './search.js';

addSearch(document.querySelector('.showcase-topbar-actions'));

const $ = id => document.getElementById(id);
const go = (id, href) => $(id).addEventListener('click', () => { location.href = href; });
go('cta-components', './component.html?name=button');
go('cta-studio', './studio.html');
buildStage($('stage'));

/* ── the page wears what the film wears ─────────────────────────────── */
const look = themeDrift(document.documentElement, {
  density: false,                                       // or the page would move under you
  steps: 20,                                            // the film needs the time more
  onChange(theme) {
    $('worn').textContent = theme.name;
    $('worn').href = theme === PLAIN ? './studio.html' : `./studio.html#look=${lookName(theme.look)}`;
  },
});
look.wear(surprise(PLAIN), { now: true });

/* ── the film ───────────────────────────────────────────────────────── */
const narrow = matchMedia('(max-width: 820px)');
let film = null, wanted = !prefersStill(), seen = true;
const sync = () => {
  if (film) { if (wanted && seen) film.play(); else film.pause(); }
  $('pause').textContent = wanted ? 'Pause' : 'Play';
};
$('pause').addEventListener('click', () => { wanted = !wanted; sync(); });
$('another').addEventListener('click', () => { const next = surprise(look.theme); look.wear(next); film?.reel.dress(next); });
$('plain').addEventListener('click', () => { look.wear(PLAIN); film?.reel.dress(PLAIN); });
/* scrolled past it, it stops, and so do the changes */
new IntersectionObserver(([box]) => { seen = box.isIntersecting; sync(); }, { threshold: 0.25 }).observe($('film'));
sync();

openReel($('reel'), { theme: look.theme, onWear: theme => look.wear(theme),
  onEcho: (name, value) => document.documentElement.style.setProperty(name, value), focus: () => (narrow.matches ? [0.5, 0.27] : [0.68, 0.5]) })
  .then(opened => { film = opened; $('reel').classList.add('on'); window.forgoFilm = film; sync(); });

/* ── install snippets: <forgo-code highlight> (copy built in) ───────── */
document.querySelectorAll('pre.lp-code').forEach(pre => {
  const language = pre.textContent.trim().startsWith('<') ? 'html' : 'js';
  const box = document.createElement('div'), about = document.createElement('forgo-prose');
  about.setAttribute('size', 'sm');
  about.append(Object.assign(document.createElement('p'), { textContent: pre.dataset.label }));
  box.append(about, codeBlock(pre.textContent.trim(), { language, label: pre.dataset.label }));
  pre.replaceWith(box);
});

window.forgoTheme.ready();
