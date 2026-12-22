import '../../src/components/file-drop/file-drop.js';
import { suite } from '../harness/core.js';
import { a11yContract, disabledContract, formControlContract, lifecycleContract } from '../harness/conformance.js';

const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13]);
const ZIP = new Uint8Array([0x50, 0x4b, 3, 4, 20, 0]);
const f = (name, bytes = new TextEncoder().encode('hello'), type = '') => new File([bytes], name, { type, lastModified: 1 });
const zone = h => h.shadowRoot.querySelector('.zone');
const host = () => document.querySelector('forgo-file-drop');
const names = () => host().files.map(x => x.name);
const rows = () => [...host().shadowRoot.querySelectorAll('.file-name')].map(n => n.textContent);

/* the picker path: what the browser does after the user chooses files */
function pick(h, files) {
  const dt = new DataTransfer();
  files.forEach(x => dt.items.add(x));
  const input = h.shadowRoot.querySelector('input[type=file]');
  input.files = dt.files;
  input.dispatchEvent(new Event('change', { bubbles: true }));
}
function drop(h, files, type = 'drop') {
  const dt = new DataTransfer();
  files.forEach(x => dt.items.add(x));
  const ev = new DragEvent(type, { bubbles: true, cancelable: true, composed: true, dataTransfer: dt });
  zone(h).dispatchEvent(ev);
  return ev;
}

suite('forgo-file-drop', api => {
  const { test } = api;
  const markup = a => `<forgo-file-drop ${a}></forgo-file-drop>`;
  lifecycleContract(api, { markup: markup('aria-label="Docs"') });

  formControlContract(api, {
    markup, name: 'upload',
    initial: { attrs: '', value: null },
    change: async ({ expect }, h) => { pick(h, [f('a.txt')]); await expect(() => h.files.length).toBe(1); },
    changed: 'a.txt',
    label: zone,
    required: { attrs: 'required' },
  });

  disabledContract(api, { markup, part: zone, state: h => h.files.length, form: { name: 'upload' } });

  a11yContract(api, {
    variants: { default: markup('aria-label="Attachments"'), multiple: markup('aria-label="Docs" multiple accept=".pdf" max-size="5MB"') },
    part: zone, role: 'button', name: 'Attachments',
  });

  test('picker: adds files, lists them with sizes, fires change once', async ({ mount, expect }) => {
    const h = await mount(markup('name="docs" multiple aria-label="Docs"'));
    let changes = 0;
    h.addEventListener('change', () => changes++);
    pick(h, [f('a.txt'), f('b.txt', new Uint8Array(2048))]);
    await expect(rows).toEqual(['a.txt', 'b.txt']);
    await expect(() => [...h.shadowRoot.querySelectorAll('.file-size')].map(n => n.textContent)).toEqual(['5 B', '2.05 kB']);
    await expect(() => changes).toBe(1);
  });

  test('drop: files dropped on the zone are added; dragover shows state', async ({ mount, expect }) => {
    const h = await mount(markup('multiple aria-label="Docs"'));
    const over = drop(h, [f('x.txt')], 'dragenter');
    await expect(() => [over.defaultPrevented, h._internals.states.has('dragover')]).toEqual([true, true]);
    drop(h, [f('x.txt'), f('y.txt')]);
    await expect(names).toEqual(['x.txt', 'y.txt']);
    await expect(() => h._internals.states.has('dragover')).toBe(false);
  });

  test('single mode: a new file replaces the old one', async ({ mount, expect }) => {
    const h = await mount(markup('aria-label="Avatar"'));
    pick(h, [f('one.txt')]);
    await expect(names).toEqual(['one.txt']);
    pick(h, [f('two.txt')]);
    await expect(names).toEqual(['two.txt']);
  });

  test('rejects by content: a zip named .png', async ({ mount, expect }) => {
    const h = await mount(markup('multiple accept="image/png" aria-label="Images"'));
    const rejects = [];
    h.addEventListener('reject', e => rejects.push([e.detail.file.name, e.detail.reason]));
    pick(h, [f('real.png', PNG, 'image/png'), f('fake.png', ZIP, 'image/png')]);
    await expect(names).toEqual(['real.png']);
    await expect(() => rejects).toEqual([['fake.png', 'type']]);
    await expect(() => h.shadowRoot.querySelector('.errors').textContent).toBe('fake.png: type not allowed');
  });

  test('size, count and duplicate limits', async ({ mount, expect }) => {
    const h = await mount(markup('multiple max-files="2" max-size="1kB" aria-label="Docs"'));
    const reasons = [];
    h.addEventListener('reject', e => reasons.push(`${e.detail.file.name}:${e.detail.reason}:${e.detail.message}`));
    pick(h, [f('a.txt'), f('big.txt', new Uint8Array(5000)), f('a.txt'), f('b.txt'), f('c.txt')]);
    await expect(names).toEqual(['a.txt', 'b.txt']);
    await expect(() => reasons).toEqual(['big.txt:size:larger than 1 kB', 'a.txt:duplicate:already added', 'c.txt:too-many:more than 2 files']);
  });

  test('remove buttons: name the file, move focus to the next one, then the zone', async ({ mount, user, expect }) => {
    const h = await mount(markup('multiple aria-label="Docs"'));
    pick(h, [f('a.txt'), f('b.txt')]);
    const rm = i => () => h.shadowRoot.querySelectorAll('.remove')[i];
    await expect(rows).toEqual(['a.txt', 'b.txt']);        // content checks are async
    await expect(rm(0)).toHaveAccessibleName('Remove a.txt');
    await user.click(rm(0));
    await expect(names).toEqual(['b.txt']);
    await expect(rm(0)).toBeFocused();
    await user.press('Enter');
    await expect(names).toEqual([]);
    await expect(() => zone(h)).toBeFocused();
  });

  test('keyboard: Enter on the zone opens the picker', async ({ mount, user, expect }) => {
    const h = await mount(markup('aria-label="Docs"'));
    let opened = 0;
    h.shadowRoot.querySelector('input[type=file]').click = () => { opened++; };
    await user.click(zone(h));
    await user.press('Enter');
    await expect(() => opened).toBe(2);
  });

  test('hint: generated from accept / max-size unless slotted', async ({ mount, expect }) => {
    const h = await mount(markup('accept=".pdf,image/*" max-size="5MB" multiple max-files="3" aria-label="Docs"'));
    await expect(() => h.shadowRoot.querySelector('.auto').textContent).toBe('.pdf, image/* · up to 5 MB each · 3 files max');
    const h2 = await mount('<forgo-file-drop aria-label="x" accept=".pdf"><span slot="hint">Reports only</span></forgo-file-drop>');
    await expect(() => h2.shadowRoot.querySelector('.auto').textContent).toBe('');
  });

  test('announces additions and rejections politely', async ({ mount, expect }) => {
    const h = await mount(markup('accept=".txt" aria-label="Docs"'));
    pick(h, [f('a.txt')]);
    const live = () => h.shadowRoot.querySelector('[aria-live]').textContent;
    await expect(live).toBe('Added a.txt.');
    pick(h, [f('b.png', PNG)]);
    await expect(live).toBe('b.png not added: type not allowed.');
  });

  test('a disabled zone swallows drops (the browser must not open the file)', async ({ mount, expect }) => {
    const h = await mount(markup('disabled aria-label="Docs"'));
    const ev = drop(h, [f('a.txt')], 'dragover');
    await expect(() => ev.defaultPrevented).toBe(true);
    drop(h, [f('a.txt')]);
    await expect(names).toEqual([]);
  });
});
