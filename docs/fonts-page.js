/* fonts-page.js — the fonts in theme/fonts, in real components, and in pairs. */
import '../src/index.js';
import { FONTS } from './fonts.js';
import { TYPES } from './palettes.js';
import { PLAIN, themeVars } from './theme-make.js';
import { putOn } from './theme-drift.js';

const card = (title, note, font) => {
  const li = document.createElement('li');
  li.className = 'font-card';
  putOn(li, themeVars({ ...PLAIN, font }));
  li.innerHTML = `<forgo-prose size="sm"><h2></h2><p>The dough rests for 18 hours, <strong>untouched</strong>. Il gèle à Kraków, 0O 1lI, €12,480.50.</p></forgo-prose>
    <forgo-input aria-label="Email" value="ada@example.com"></forgo-input>
    <div><forgo-button variant="solid" intent="accent">Publish</forgo-button><forgo-button>Cancel</forgo-button><forgo-badge intent="success">Paid</forgo-badge></div>
    <small></small>`; // tenet-ok: a constant
  li.querySelector('h2').textContent = title;
  li.querySelector('small').textContent = note;
  return li;
};
const family = f => FONTS[f]?.family;
const list = (heading, words, cards) => {
  const h = Object.assign(document.createElement('h2'), { textContent: heading }), p = Object.assign(document.createElement('p'), { className: 'pal-lede', textContent: words }), ul = document.createElement('ul');
  ul.append(...cards);
  return [h, p, ul];
};
document.getElementById('fonts').append(
  Object.assign(document.createElement('h1'), { textContent: 'Fonts' }),
  Object.assign(document.createElement('p'), { className: 'pal-lede', textContent: 'Free to use, for anything, and served from your own site. Each look loads only the one or two it uses.' }),
  ...list('In pairs', 'Each with its own size correction and letter spacing, so they read alike at one size. Set the type in the studio.',
    Object.entries(TYPES).filter(([, t]) => FONTS[t.sans]).map(([name, { sans, heading = sans }]) => card(name, heading === sans ? family(sans) : `${family(heading)} over ${family(sans)}`, name))),
);
