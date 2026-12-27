/* palettes-page.js — every palette, light and dark, on real components. */
import '../src/index.js';
import { addSearch } from './search.js';
import { addLookSwitch } from './look-switch.js';
import { PALETTES } from './palettes.js';
import { cleanVars, mix, suits, themeVars, lookName } from './theme-make.js';
import { CHARACTERS } from './characters.js';
import { putOn } from './theme-drift.js';

addSearch(document.querySelector('.showcase-topbar-actions'));
addLookSwitch(document.querySelector('.showcase-topbar-actions'));

const HALF = `
  <b class="pal-title"></b><span class="pal-quiet">Saved a minute ago</span>
  <forgo-input aria-label="Name" value="Every page of it"></forgo-input>
  <div><forgo-button variant="solid" intent="accent">Publish</forgo-button><forgo-button>Cancel</forgo-button></div>
  <div><forgo-badge intent="success">Paid</forgo-badge><forgo-badge intent="warn">Late</forgo-badge><forgo-badge intent="danger">Lost</forgo-badge><forgo-switch checked size="sm" aria-label="On"></forgo-switch></div>`;

const cards = Object.entries(PALETTES).map(([name, { mood, types, shapes, contrasts }], i) => {
  const look = { palette: name, type: types[i % types.length], shape: shapes[i % shapes.length], contrast: contrasts.includes('balanced') ? 'balanced' : contrasts[0] };
  const fitting = Object.keys(CHARACTERS).filter(c => suits(c, look)), theme = mix({ ...look, character: fitting[(i + Math.floor(i / 3)) % fitting.length] });
  const item = document.createElement('li'), card = document.createElement('forgo-card'), art = document.createElement('div');
  item.dataset.mood = mood;
  card.setAttribute('linked', '');
  art.className = 'pal-art';
  art.slot = 'media';
  for (const mode of ['light', 'dark']) {
    const half = document.createElement('div');
    half.className = 'pal-half';
    half.dataset.theme = mode;
    putOn(half, { ...cleanVars(), ...themeVars(theme) });
    half.innerHTML = HALF; // tenet-ok: a constant
    half.firstElementChild.textContent = name;
    half.inert = true;
    art.append(half);
  }
  const link = Object.assign(document.createElement('a'), { href: `./studio.html#look=${lookName(theme.look)}`, textContent: name, slot: 'header' });
  card.append(art, link, Object.assign(document.createElement('small'), { slot: 'actions', textContent: [theme.look.type, theme.look.shape, theme.look.character].filter(w => w !== 'Plain').join(', ').toLowerCase() }));
  item.append(card);
  return item;
});
document.getElementById('all').append(...cards);
document.getElementById('mood').addEventListener('change', e => {
  const mood = e.target.value;
  for (const card of cards) card.hidden = mood !== 'all' && card.dataset.mood !== mood;
});

window.forgoTheme.ready();
