/**
 * The promises that make a component portable, seen from a page of its own:
 *   - import one file and you get that component, alone and working (tenet 3)
 *   - it works where the page allows no inline style or script and no eval
 */
import { suite } from '../harness/core.js';

const { modules } = await (await fetch('/custom-elements.json')).json();
/* each folder's files that define elements, with the tags they define */
const FILES = modules.map(m => ({ path: `/${m.path}`, tags: (m.declarations ?? []).map(d => d.tagName).filter(Boolean) }))
  .filter(m => m.tags.length && m.path !== '/src/components/menu/menu-item.js');   // its menu defines it
/* helpers that define no element and may be shared (CLAUDE.md, tenet 3) */
const HELPERS = /^\/src\/(?:shared\/[\w-]+|components\/(?:base|form-control|icon\/(?:registry|draw)|select\/(?:listbox|combo-helpers|pills)|menu\/menu-item|nav\/links|color-picker\/(?:color-panel|color-host)))\.js$/;

async function page(mount, attrs) {
  const frame = await mount('<iframe title="page" style="width:600px;height:400px"></iframe>');
  await new Promise(done => { frame.addEventListener('load', done, { once: true }); Object.assign(frame, attrs); });
  return frame.contentWindow;
}

suite('portable', ({ test, each }) => {
  each(FILES, m => `${m.path.split('/').slice(3).join('/')} works alone, with only its folder and the shared files`, async ({ mount, expect }, m) => {
    const win = await page(mount, { srcdoc: `<!doctype html><title>x</title><script type="module" src="${m.path}"></${'script'}><body>${m.tags.map(t => `<${t} label="A" aria-label="A">A</${t}>`).join('')}` });
    const wrong = [];
    win.addEventListener('error', e => wrong.push(e.message));
    const own = m.path.slice(0, m.path.lastIndexOf('/') + 1);
    await expect(() => m.tags.filter(t => !win.customElements.get(t))).toEqual([]);
    await expect(() => m.tags.filter(t => !win.document.querySelector(t).shadowRoot)).toEqual([]);
    const asked = win.performance.getEntriesByType('resource').map(e => new URL(e.name).pathname).filter(f => f.startsWith('/src/'));
    await expect(asked.filter(f => !f.startsWith(own) && !HELPERS.test(f))).toEqual([]);
    await expect(wrong).toEqual([]);
  });

  test('every component works where inline styles and scripts are refused', async ({ mount, expect }) => {
    const win = await page(mount, { src: '/test/fixtures/strict.html' });
    await expect(() => win.refused, { timeout: 15000 }).toEqual([]);
  });
});
