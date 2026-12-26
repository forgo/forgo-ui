/* palettes-page.js — every palette, light and dark, on real components. */
import '../src/index.js';
import { addSearch } from './search.js';
import { PALETTES } from './palettes.js';
import { mix, themeVars, lookName } from './theme-make.js';

addSearch(document.querySelector('.showcase-topbar-actions'));

const HALF = `
  <b class="pal-title"></b><span class="pal-quiet">Saved a minute ago</span>
  <forgo-input aria-label="Name" value="Every page of it"></forgo-input>
  <div><forgo-button variant="solid" intent="accent">Publish</forgo-button><forgo-button>Cancel</forgo-button></div>
  <div><forgo-badge intent="success">Paid</forgo-badge><forgo-badge intent="warn">Late</forgo-badge><forgo-badge intent="danger">Lost</forgo-badge><forgo-switch checked size="sm" aria-label="On"></forgo-switch></div>`;

const cards = Object.entries(PALETTES).map(([name, { mood, types, shapes, contrasts }], i) => {
  const theme = mix({ palette: name, type: types[i % types.length], shape: shapes[i % shapes.length], contrast: contrasts.includes('balanced') ? 'balanced' : contrasts[0] });
  const card = document.createElement('li');
  card.dataset.mood = mood;
  for (const mode of ['light', 'dark']) {
    const half = document.createElement('div');
    half.className = 'pal-half';
    half.dataset.theme = mode;
    for (const [key, value] of Object.entries(themeVars(theme))) half.style.setProperty(key, value);
    half.innerHTML = HALF; // tenet-ok: a constant
    half.firstElementChild.textContent = name;
    half.inert = true;
    card.append(half);
  }
  const link = Object.assign(document.createElement('a'), { href: `./studio.html#look=${lookName(theme.look)}`, textContent: name });
  link.append(Object.assign(document.createElement('span'), { textContent: `${theme.look.type}, ${theme.look.shape}` }));
  card.append(link);
  return card;
});
document.getElementById('all').append(...cards);
document.getElementById('mood').addEventListener('change', e => {
  const mood = e.target.value;
  for (const card of cards) card.hidden = mood !== 'all' && card.dataset.mood !== mood;
});
