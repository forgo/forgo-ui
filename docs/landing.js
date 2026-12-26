/* landing.js — the overview page: it wears a new theme every few seconds (ES module).
   Importing the barrel guarantees the custom elements are registered. */
import '../src/index.js';
import { codeBlock } from './snippets.js';
import { buildStage } from './theme-stage.js';
import { themeDrift, prefersStill } from './theme-drift.js';
import { makeTheme, randomName, PLAIN } from './theme-make.js';

const $ = id => document.getElementById(id);
const go = (id, href) => $(id).addEventListener('click', () => { location.href = href; });
go('cta-components', './component.html?name=button');
go('cta-studio', './studio.html');

buildStage($('stage'));

/* ── the themes ─────────────────────────────────────────────────────── */
const drift = themeDrift(document.documentElement, {
  density: false,
  onChange(theme) {
    $('worn').textContent = theme.name;
    $('worn').href = theme === PLAIN ? './studio.html' : `./studio.html#name=${theme.name}`;
  },
});
let wanted = false;                                     // they (or we) asked for it to keep changing
const say = () => { $('drift').textContent = wanted ? 'Stop changing' : 'Keep changing'; };
const want = on => { wanted = on; if (on) drift.play(); else drift.pause(); say(); };

$('another').addEventListener('click', () => drift.next());
$('drift').addEventListener('click', () => { want(!wanted); if (wanted) drift.next(); });
$('plain').addEventListener('click', () => { want(false); drift.wear(PLAIN); });

drift.wear(makeTheme(randomName()), { now: true });
want(!prefersStill());
/* once you've scrolled on to read, it holds still */
new IntersectionObserver(([hero]) => { if (wanted) { if (hero.isIntersecting) drift.play(); else drift.pause(); } }).observe($('hero'));

/* ── install snippets: <forgo-code highlight> (copy built in) ───────── */
document.querySelectorAll('pre.lp-code').forEach(pre => {
  const language = pre.textContent.trim().startsWith('<') ? 'html' : 'js';
  pre.replaceWith(codeBlock(pre.textContent.trim(), { language, className: 'lp-code' }));
});
