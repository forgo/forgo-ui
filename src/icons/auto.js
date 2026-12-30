/**
 * auto.js — import it once, and every icon works by its name alone:
 *
 *   <script type="module" src="…/src/icons/auto.js"></script>      (or import it)
 *   <forgo-icon name="rocket"></forgo-icon>
 *
 * Each comes from the file beside this one, the first time something shows it. If you know which ones a page has,
 * import those instead: they're there from the start.
 */
import { loadIcons } from '../components/icon/draw.js';

loadIcons(async name => {
  /* a name may come from data: it's a file here and nowhere else */
  if (!/^[a-z\d]+(-[a-z\d]+)*$/.test(name)) return undefined;
  try { return (await import(`./${name}.js`)).default; } catch {
    const { formerly } = await import('./find.js'), now = formerly(name);
    if (now) console.warn(`forgo-ui: the icon "${name}" is called "${now}"`);
    return undefined;
  }
});
