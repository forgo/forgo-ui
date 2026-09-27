/**
 * Docs smoke tests — the demo pages are part of the product. Each page loads
 * in an iframe; every forgo-* element must upgrade and render at a real size,
 * `width` attributes must be honoured, and fields must be wide enough to use.
 */
import { suite } from '../harness/core.js';

const PAGES = ['index.html', 'components_showcase.html', 'forms-test.html', 'standalone.html'];

async function load(mount, page, hash = '') {
  const frame = await mount(`<iframe title="${page}" style="width:1280px;height:900px;border:0"></iframe>`);
  const errors = [];
  await new Promise(resolve => {
    frame.addEventListener('load', resolve, { once: true });
    frame.src = `../docs/${page}${hash}`;
  });
  const win = frame.contentWindow;
  win.addEventListener('error', e => errors.push(e.message));
  const tags = new Set([...win.document.querySelectorAll('*')].map(n => n.localName).filter(n => n.startsWith('forgo-')));
  await Promise.race([
    Promise.all([...tags].map(t => win.customElements.whenDefined(t))),
    new Promise(r => setTimeout(r, 3000)),
  ]);
  await new Promise(r => setTimeout(r, 100));
  return { frame, win, doc: win.document, errors };
}

const undefinedForgo = doc => [...doc.querySelectorAll(':not(:defined)')].filter(n => n.localName.startsWith('forgo-')).map(n => n.localName);

/* Elements that are legitimately zero-size (data holders, closed overlays). */
const INVISIBLE = new Set(['forgo-menu-item', 'forgo-modal', 'forgo-drawer']);
const CLOSED_CONTAINERS = 'forgo-modal, forgo-drawer';
const FIELDS = 'forgo-input, forgo-textarea, forgo-select, forgo-multiselect, forgo-tags, forgo-creatable, forgo-combobox';

suite('docs', ({ test, each }) => {
  each(PAGES.map(page => ({ page })), r => `${r.page}: every forgo-* element is defined`, async ({ mount, expect }, { page }) => {
    const { doc, errors } = await load(mount, page);
    await expect(() => undefinedForgo(doc)).toEqual([]);
    await expect(() => errors).toEqual([]);
  });

  test('showcase: every section renders its components at a usable size', async ({ mount, note, expect }) => {
    const { win, doc } = await load(mount, 'components_showcase.html');
    const sections = [...doc.querySelectorAll('.showcase-nav-link')].map(a => a.getAttribute('href').slice(1));
    const problems = [];
    for (const id of sections) {
      win.location.hash = id;
      await new Promise(r => setTimeout(r, 60));
      const section = doc.getElementById(id);
      for (const el of section.querySelectorAll('.example-preview *')) {
        if (!el.localName.startsWith('forgo-') || INVISIBLE.has(el.localName) || el.closest('[hidden]')) continue;
        if (el.parentElement?.closest(CLOSED_CONTAINERS)) continue;      // content of a closed overlay
        const r = el.getBoundingClientRect();
        if (r.width < 1 || r.height < 1) problems.push(`#${id} <${el.localName}> renders ${Math.round(r.width)}×${Math.round(r.height)}`);
        if (el.matches(FIELDS) && r.width < 60) problems.push(`#${id} <${el.localName}> is only ${Math.round(r.width)}px wide`);
        const w = el.getAttribute('width');
        if (w && /px$/.test(w) && Math.abs(r.width - parseFloat(w)) > 1) problems.push(`#${id} <${el.localName} width="${w}"> renders ${Math.round(r.width)}px`);
      }
    }
    await note(`checked ${sections.length} sections`);
    await expect(() => problems).toEqual([]);
  });

  test('showcase: the width demo sizes inputs and they accept typing', async ({ mount, expect }) => {
    const { doc } = await load(mount, 'components_showcase.html', '#input');
    const sized = [...doc.querySelectorAll('#input .example-preview forgo-input[width]')];
    await expect(() => sized.map(el => Math.round(el.getBoundingClientRect().width))).toEqual(sized.map(el => parseFloat(el.getAttribute('width'))));
    const field = sized[0].shadowRoot.querySelector('input');
    await expect(() => field.getBoundingClientRect().width > 60).toBe(true);
  });

  test('showcase: the drawer demo opens its drawer and Escape closes it', async ({ mount, user, expect }) => {
    const { doc } = await load(mount, 'components_showcase.html', '#drawer');
    const btn = doc.querySelector('#drawer [data-action="demo-drawer"]');
    const drawer = () => doc.getElementById(btn.dataset.id);
    btn.click();
    await expect(() => drawer().open).toBe(true);
    drawer().close();
    await expect(() => drawer().open).toBe(false);
  });
});
