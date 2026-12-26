/**
 * look-switch.js — wear any ready-made look on the docs themselves: a select in the top bar.
 * The choice is kept (localStorage); theme.js loads its stylesheet before the page is drawn.
 */
import '../src/components/select/select.js';
import { READY } from './palettes.js';

export function addLookSwitch(actions) {
  const pick = document.createElement('forgo-select');
  pick.id = 'look';
  pick.setAttribute('aria-label', 'Look of these pages');
  pick.setAttribute('search', 'false');
  pick.setAttribute('popup-width', 'content');
  pick.append(...[['', 'Plain'], ...Object.keys(READY).map(name => [name, name[0].toUpperCase() + name.slice(1)])].map(([value, text]) => Object.assign(document.createElement('option'), { value, textContent: text })));
  pick.setAttribute('value', window.forgoTheme.look());
  pick.addEventListener('change', () => window.forgoTheme.wear(pick.value));
  actions.querySelector('#theme-mode').before(pick);
}
