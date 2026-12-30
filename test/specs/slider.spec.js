import { ForgoSlider } from '../../src/components/slider/slider.js';
import '../../src/components/slider/slider.js';
import { suite } from '../harness/core.js';
import { disabledContract, formControlContract, a11yContract, lifecycleContract, upgradeContract } from '../harness/conformance.js';
import { units } from '../../src/shared/format.js';

const thumb = host => host.shadowRoot.querySelector('[role=slider]');
const thumbs = host => [...host.shadowRoot.querySelectorAll('[role=slider]')];
const pos = el => Number(el.style.getPropertyValue('--p'));
const tickLabels = host => [...host.shadowRoot.querySelectorAll('.tick-label')].map(t => t.textContent);
const tick = (host, label) => () => [...host.shadowRoot.querySelectorAll('.tick')].find(t => t.textContent === label);
const near = (a, b, eps = 1e-6) => Math.abs(a - b) <= eps;
const track = host => host.shadowRoot.querySelector('.track');
const markup = attrs => `<forgo-slider ${attrs}></forgo-slider>`;

suite('forgo-slider', api => {
  const { test, each } = api;
  upgradeContract(api, { cls: ForgoSlider, props: { value: '30' }, read: el => String(el.value), attrs: { 'aria-label': 'V' } });
  lifecycleContract(api, { markup: markup('aria-label="Volume" value="40"') });

  disabledContract(api, {
    markup: a => markup(`aria-label="Volume" value="40" ${a}`), part: thumb, state: h => h.value,
    form: { name: 'vol', valueAttrs: 'value="40"' },
  });

  formControlContract(api, {
    restore: { state: '75', value: '75' },
    markup, name: 'vol',
    initial: { attrs: 'value="40"', value: '40' },
    change: async ({ user }, host) => { await user.click(thumb(host)); await user.press('End'); },
    changed: '100',
    label: thumb,
  });

  a11yContract(api, {
    variants: { default: markup('aria-label="Volume" value="40"'), 'with value text': markup('aria-label="Zoom" value="100" min="50" max="200" value-text="{value}%" show-value') },
    part: thumb, role: 'slider', name: 'Volume',
  });

  test('exposes min / max / now and a value text', async ({ mount, expect }) => {
    const host = await mount(markup('aria-label="Zoom" min="50" max="200" step="10" value="100" value-text="{value}%"'));
    await expect(thumb(host)).toHaveAttribute('aria-valuemin', '50');
    await expect(thumb(host)).toHaveAttribute('aria-valuemax', '200');
    await expect(thumb(host)).toHaveAttribute('aria-valuenow', '100');
    await expect(thumb(host)).toHaveAttribute('aria-valuetext', '100%');
  });

  test('keys: arrows ±step, PageUp/Down ±10%, Home/End; input + change each key', async ({ mount, user, expect }) => {
    const host = await mount(markup('aria-label="V" value="50"'));
    let inputs = 0, changes = 0;
    host.addEventListener('input', () => inputs++);
    host.addEventListener('change', () => changes++);
    await user.click(thumb(host));
    const at = n => expect(() => host.value).toBe(n);
    await user.press('ArrowRight'); await at(51);
    await user.press('ArrowDown'); await at(50);
    await user.press('PageUp'); await at(60);
    await user.press('PageDown'); await at(50);
    await user.press('End'); await at(100);
    await user.press('ArrowRight'); await at(100);          // clamped, no event
    await user.press('Home'); await at(0);
    await expect(() => [inputs, changes]).toEqual([6, 6]);
  });

  test('clicking the track jumps there', async ({ mount, user, expect }) => {
    const host = await mount(`<div style="width:300px">${markup('aria-label="V" value="0"')}</div>`);
    const s = host.querySelector('forgo-slider');
    await user.click(track(s), { position: { x: track(s).getBoundingClientRect().width * 0.75, y: 8 } });
    await expect(() => Math.abs(s.value - 75) <= 3).toBe(true);
    await expect(thumb(s)).toBeFocused();
  });

  test('dragging the thumb: input while moving, one change on release', async ({ mount, user, expect }) => {
    const host = await mount(`<div style="width:300px">${markup('aria-label="V" value="10"')}</div>`);
    const s = host.querySelector('forgo-slider');
    let inputs = 0, changes = 0;
    s.addEventListener('input', () => inputs++);
    s.addEventListener('change', () => changes++);
    await user.drag(thumb(s), { x: 140, y: 0 });
    await expect(() => s.value > 50).toBe(true);
    await expect(() => inputs > 1).toBe(true);
    await expect(() => changes).toBe(1);
  });

  test('values snap to step without float drift', async ({ mount, user, expect }) => {
    const host = await mount(markup('aria-label="Opacity" min="0" max="1" step="0.1" value="0.3"'));
    await user.click(thumb(host));
    await user.press('ArrowRight');
    await expect(() => host.value).toBe(0.4);
    await expect(thumb(host)).toHaveAttribute('aria-valuenow', '0.4');
  });

  test('out-of-range / off-step values are clamped and snapped', async ({ mount, note, expect }) => {
    const host = await mount(markup('aria-label="V" min="0" max="10" step="2" value="7"'));
    await expect(() => host.value).toBe(8);
    await note('value = 99');
    host.value = 99;
    await expect(() => host.value).toBe(10);
  });

  test('no value → midpoint (like <input type=range>)', async ({ mount, expect }) => {
    const host = await mount(markup('aria-label="V" min="0" max="10"'));
    await expect(() => host.value).toBe(5);
  });

  each([{ size: '12px' }, { size: '24px' }], r => `themes via --forgo-slider-thumb-size=${r.size}`, async ({ mount, expect }, { size }) => {
    const host = await mount(`<forgo-slider aria-label="V" style="--forgo-slider-thumb-size:${size}"></forgo-slider>`);
    await expect(() => `${Math.round(thumb(host).getBoundingClientRect().width)}px`).toBe(size);
  });

  /* ── v2: scales, snapping, ticks, emission, layout, range ── */

  test('log scale: decades are evenly spaced; arrows move in log position space', async ({ mount, user, expect }) => {
    const host = await mount(markup('aria-label="Hz" scale="log" min="1" max="10000" value="100"'));
    await expect(() => near(pos(thumb(host)), 0.5)).toBe(true);
    await user.click(thumb(host));
    await user.press('ArrowRight');
    await expect(() => host.value > 101 && host.value < 102).toBe(true);     // one of ~600 detents
    await user.press('End');
    await expect(() => host.value).toBe(10000);                             // exact end
  });

  test('log ticks: power labels by preset', async ({ mount, expect }) => {
    const host = await mount(markup('aria-label="Hz" scale="log" min="1" max="10000" tick-preset="powers"'));
    await expect(() => tickLabels(host)).toEqual(['1', '10', '100', '1000', '10⁴']);
  });

  test('snap="e3": values snap to preferred numbers; arrows go stop to stop', async ({ mount, user, note, expect }) => {
    const host = await mount(markup('aria-label="R" scale="log" min="1" max="1e5" snap="e3" tick-preset="none"'));
    await note('value = 3000');
    host.value = 3000;
    await expect(() => host.value).toBe(2200);
    await user.click(thumb(host));
    await user.press('ArrowRight');
    await expect(() => host.value).toBe(4700);
    await user.press('ArrowRight');
    await expect(() => host.value).toBe(10000);
  });

  test('labelled ticks + snap="ticks": tick keys, tick click, active marks', async ({ mount, user, expect }) => {
    const host = await mount(markup('aria-label="Level" value="25" ticks="0:Off,25:Low,50:Med,75:High,100:Max" snap="ticks"'));
    await expect(() => tickLabels(host)).toEqual(['Off', 'Low', 'Med', 'High', 'Max']);
    let changes = 0;
    host.addEventListener('change', () => changes++);
    await user.click(tick(host, 'High'));
    await expect(() => host.value).toBe(75);
    await expect(() => changes).toBe(1);
    await expect(thumb(host)).toBeFocused();
    await user.press('ArrowLeft');
    await expect(() => host.value).toBe(50);
    await expect(() => host.shadowRoot.querySelectorAll('.tick.active').length).toBe(3);   // Off, Low, Med
  });

  test('tick-labels: all, the ends, or none; each says its value the way the readout does', async ({ mount, expect }) => {
    const host = await mount(`<div style="width:400px">${markup('aria-label="Load" ticks="0,25,50,75,100" value-text="{value}%"')}</div>`).then(w => w.firstElementChild);
    const shown = () => [...host.shadowRoot.querySelectorAll('.tick-label')].filter(l => getComputedStyle(l).visibility !== 'hidden' && getComputedStyle(l).display !== 'none' && l.textContent).map(l => l.textContent);
    await expect(shown).toEqual([]);
    host.setAttribute('tick-labels', 'all');
    await expect(shown).toEqual(['0%', '25%', '50%', '75%', '100%']);
    host.setAttribute('tick-labels', 'ends');
    await expect(shown).toEqual(['0%', '100%']);
    host.setAttribute('tick-labels', 'all');
    host.setAttribute('ticks', '0:Off,50,100:Max');
    await expect(shown).toEqual(['Off', '50%', 'Max']);              // a written label wins
    host.setAttribute('tick-labels', 'none');
    await expect(shown).toEqual([]);
  });

  test('labels that would overlap are left out, the ends last', async ({ mount, expect }) => {
    const wrap = await mount(`<div style="width:400px">${markup('aria-label="Load" tick-labels="all" min="0" max="100000" step="10000" ticks="0,10000,20000,30000,40000,50000,60000,70000,80000,90000,100000"')}</div>`);
    const host = wrap.firstElementChild;
    const boxes = () => [...host.shadowRoot.querySelectorAll('.tick-label')].filter(l => getComputedStyle(l).visibility !== 'hidden' && getComputedStyle(l).display !== 'none').map(l => l.getBoundingClientRect()).sort((a, b) => a.left - b.left);
    const clear = () => boxes().every((b, i, all) => !i || b.left >= all[i - 1].right);
    await expect(clear).toBe(true);
    const many = boxes().length;
    wrap.style.width = '160px';
    await expect(() => boxes().length < many && boxes().length >= 2 && clear()).toBe(true);
  });

  test('<option> children become ticks', async ({ mount, expect }) => {
    const host = await mount('<forgo-slider aria-label="T" value="1" min="0" max="2"><option value="0">Cold</option><option value="1">Warm</option><option value="2">Hot</option></forgo-slider>');
    await expect(() => tickLabels(host)).toEqual(['Cold', 'Warm', 'Hot']);
  });

  test('output-step quantizes the emitted value; keyboard-mode=output steps by it', async ({ mount, user, expect }) => {
    const host = await mount(markup('aria-label="Q" value="43" output-step="5" keyboard-mode="output"'));
    await expect(() => host.value).toBe(45);
    await user.click(thumb(host));
    await user.press('ArrowRight');
    await expect(() => host.value).toBe(50);
  });

  test('fractional steps reach the exact ends; Shift multiplies arrow steps', async ({ mount, user, expect }) => {
    const host = await mount(markup('aria-label="F" min="0" max="1" step="0.1" value="0.5"'));
    await user.click(thumb(host));
    await user.press('Shift+ArrowRight');
    await expect(() => host.value).toBe(1);
    await user.press('Shift+ArrowLeft');
    await expect(() => host.value).toBe(0);
    await user.press('ArrowRight');
    await user.press('ArrowRight');
    await user.press('ArrowRight');
    await expect(() => host.value).toBe(0.3);                                // not 0.30000000000000004
  });

  test('emit="change": input while dragging, one change on release', async ({ mount, user, expect }) => {
    const wrap = await mount(`<div style="width:300px">${markup('aria-label="E" value="10"')}</div>`);
    const s = wrap.querySelector('forgo-slider');
    const log = [];
    s.addEventListener('input', () => log.push('i'));
    s.addEventListener('change', () => log.push('c'));
    await user.drag(thumb(s), { x: 150, y: 0 });
    await expect(() => log.filter(x => x === 'i').length > 1).toBe(true);
    await expect(() => log.at(-1)).toBe('c');
    await expect(() => log.filter(x => x === 'c').length).toBe(1);
  });

  test('emit="release": the display follows, but input + change fire once on release', async ({ mount, user, expect }) => {
    const wrap = await mount(`<div style="width:300px">${markup('name="r" aria-label="E" value="10" emit="release"')}</div>`);
    const s = wrap.querySelector('forgo-slider');
    const log = [];
    s.addEventListener('input', () => log.push('i'));
    s.addEventListener('change', () => log.push('c'));
    await user.drag(thumb(s), { x: 150, y: 0 });
    await expect(() => log).toEqual(['i', 'c']);
    await expect(() => s.value > 50).toBe(true);
  });

  test('vertical: ArrowUp increases; clicking near the top picks a high value', async ({ mount, user, expect }) => {
    const host = await mount(markup('aria-label="V" vertical value="50"'));
    await expect(thumb(host)).toHaveAttribute('aria-orientation', 'vertical');
    await expect(() => Math.round(host.getBoundingClientRect().height)).toBe(200);
    await user.click(thumb(host));
    await user.press('ArrowUp');
    await expect(() => host.value).toBe(51);
    const r = host.shadowRoot.querySelector('.track').getBoundingClientRect();
    await user.click(() => host.shadowRoot.querySelector('.track'), { position: { x: r.width / 2, y: 12 } });
    await expect(() => host.value > 90).toBe(true);
  });

  test('reverse: the max sits at the start; arrows follow the visual direction', async ({ mount, user, expect }) => {
    const host = await mount(`<div style="width:300px">${markup('aria-label="R" reverse value="50"')}</div>`);
    const s = host.querySelector('forgo-slider');
    await user.click(thumb(s));
    await user.press('ArrowRight');
    await expect(() => s.value).toBe(49);
    await user.click(() => s.shadowRoot.querySelector('.track'), { position: { x: 4, y: 8 } });
    await expect(() => s.value > 95).toBe(true);
  });

  test('range: two named thumbs, blocking with min-gap, one form entry per thumb', async ({ mount, user, fixture, expect }) => {
    const host = await mount(markup('name="price" aria-label="Price" range value="20,80" min-gap="10"'), { form: true });
    const [lo, hi] = thumbs(host);
    await expect(() => thumbs(host).length).toBe(2);
    await expect(lo).toHaveAccessibleName('Price minimum');
    await expect(hi).toHaveAccessibleName('Price maximum');
    await expect(lo).toHaveAttribute('aria-valuemax', '70');               // bounded by the other thumb − gap
    await expect(hi).toHaveAttribute('aria-valuemin', '30');
    await expect(fixture.form).toHaveFormValue('price', ['20', '80']);
    await user.click(lo);
    await user.press('End');
    await expect(() => host.value).toEqual([70, 80]);                       // blocked, not crossed
    await user.click(hi);
    await user.press('Home');
    await expect(() => host.value).toEqual([70, 80]);
  });

  test('range: a track click moves the nearest thumb; thumb-labels name thumbs', async ({ mount, user, expect }) => {
    const wrap = await mount(`<div style="width:300px">${markup('aria-label="W" range value="20,80" thumb-labels="From,To"')}</div>`);
    const s = wrap.querySelector('forgo-slider');
    await expect(thumbs(s)[0]).toHaveAccessibleName('From');
    const r = s.shadowRoot.querySelector('.track').getBoundingClientRect();
    await user.click(() => s.shadowRoot.querySelector('.track'), { position: { x: r.width * 0.9, y: 8 } });
    await expect(() => s.value[0]).toBe(20);
    await expect(() => s.value[1] > 85).toBe(true);
  });

  test('formatter property drives aria-valuetext, tooltip and shown value', async ({ mount, note, expect }) => {
    const host = await mount(markup('aria-label="Freq" scale="log" min="1" max="1e10" value="1500" tooltip="always" show-value'));
    await note('formatter = units.hz');
    host.formatter = units.hz;
    await expect(thumb(host)).toHaveAttribute('aria-valuetext', '1.5 kHz');
    await expect(() => host.shadowRoot.querySelector('.tip').textContent).toBe('1.5 kHz');
    await expect(() => host.shadowRoot.querySelector('.value').textContent).toBe('1.5 kHz');
    await expect(() => host.shadowRoot.querySelector('.tip')).toBeVisible();
  });

  test('tooltip="drag" shows only while dragging', async ({ mount, expect }) => {
    const host = await mount(markup('aria-label="T" tooltip="drag" value="30"'));
    await expect(() => host.shadowRoot.querySelector('.tip')).not.toBeVisible();
  });

  const CUT = attrs => `<div style="overflow: clip; width: 220px; padding: 2px; margin-top: 60px"><forgo-slider aria-label="T" value="100" ${attrs}></forgo-slider></div>`;
  const tipOf = h => h.shadowRoot.querySelector('.tip');
  const seen = tip => { const r = tip.getBoundingClientRect(); return tip.matches(':popover-open') && r.width > 0 && r.left >= 0 && r.right <= innerWidth && r.top >= 0; };

  test('a tooltip on drag is not cut off by what is around the slider; it follows, and goes', async ({ mount, user, expect }) => {
    const box = await mount(CUT('tooltip="drag"')), h = box.firstElementChild;
    let during, moved;
    await user.drag(() => thumb(h), { x: -80, y: 0 }, { beforeRelease: async () => {
      during = seen(tipOf(h));
      const t = tipOf(h).getBoundingClientRect(), b = thumb(h).getBoundingClientRect();
      moved = [Math.abs((t.left + t.right) / 2 - (b.left + b.right) / 2) < 2, Math.round(b.top - t.bottom), t.top < box.getBoundingClientRect().top];
    } });
    await expect(during).toBe(true);
    await expect(moved).toEqual([true, 6, true]);
    await expect(() => tipOf(h).matches(':popover-open')).toBe(false);
  });

  test('a tooltip on focus shows with the keyboard, with its value, and goes with the focus', async ({ mount, user, expect }) => {
    const box = await mount(`<div><button>a</button>${CUT('tooltip="focus"')}</div>`), h = box.querySelector('forgo-slider');
    box.firstElementChild.focus();
    await user.press('Tab');
    await expect(() => seen(tipOf(h))).toBe(true);
    await user.press('ArrowLeft');
    await expect(() => tipOf(h).textContent).toBe('99');
    await user.press('Shift+Tab');
    await expect(() => tipOf(h).matches(':popover-open')).toBe(false);
    /* gone from the page while shown: nothing stays behind */
    await user.press('Tab');
    h.remove();
    await expect(() => document.querySelectorAll(':popover-open').length).toBe(0);
  });

  test('a tooltip that is always there has room of its own, at both ends too', async ({ mount, expect }) => {
    for (const place of ['top', 'bottom']) for (const value of [0, 50, 100]) {
      const box = await mount(CUT(`tooltip="always" tooltip-placement="${place}" value-text="{value} percent"`)), h = box.firstElementChild;
      h.value = value;
      const o = box.getBoundingClientRect(), t = tipOf(h).getBoundingClientRect();
      await expect([t.top >= o.top, t.bottom <= o.bottom, t.left >= o.left, t.right <= o.right, t.width > 0]).toEqual([true, true, true, true, true]);
    }
  });

  test('its tooltip looks as forgo-tooltip does; its own colors win; renderTooltip puts something in', async ({ mount, expect }) => {
    const box = await mount('<div style="--forgo-tooltip-bg: rgb(1, 2, 3); --forgo-tooltip-radius: 9px"><forgo-tooltip text="x" open></forgo-tooltip><forgo-slider aria-label="T" value="30" tooltip="always"></forgo-slider></div>');
    const [a, h] = box.children, look = el => ['background-color', 'color', 'font-size', 'border-top-left-radius', 'padding-left'].map(p => getComputedStyle(el).getPropertyValue(p));
    await expect(() => look(tipOf(h))).toEqual(look(a.shadowRoot.querySelector('.tip')));
    h.style.setProperty('--forgo-slider-tooltip-bg', 'rgb(7, 8, 9)');
    await expect(() => look(tipOf(h))[0]).toBe('rgb(7, 8, 9)');
    h.renderTooltip = (v, { text }) => [Object.assign(document.createElement('b'), { textContent: text }), '<i>'];
    await expect(() => tipOf(h).innerHTML).toBe('<b>30</b>&lt;i&gt;');
    h.renderTooltip = null;
    await expect(() => tipOf(h).innerHTML).toBe('30');
  });

  test('invalid config (log with min 0): disabled, marked, warned', async ({ mount, expect }) => {
    const warn = console.warn; const warned = [];
    console.warn = m => warned.push(m);
    try {
      const host = await mount(markup('aria-label="Bad" scale="log" min="0" max="10"'));
      await expect(host).toHaveAttribute('data-invalid');
      await expect(() => thumb(host).tabIndex).toBe(-1);
      await expect(() => warned.some(m => /log scale needs min > 0/.test(m))).toBe(true);
    } finally { console.warn = warn; }
  });

  test('pointer math stays right after the page scrolls', async ({ mount, user, note, expect }) => {
    const wrap = await mount('<div id=sc style="height:160px;overflow:auto;width:320px"><div style="height:600px;padding-top:300px"><forgo-slider aria-label="S" value="0"></forgo-slider></div></div>');
    const s = wrap.querySelector('forgo-slider');
    await note('scroll the container so the slider is in view');
    wrap.scrollTop = 240;
    const r = s.shadowRoot.querySelector('.track').getBoundingClientRect();
    await user.click(() => s.shadowRoot.querySelector('.track'), { position: { x: 8 + (r.width - 16) * 0.75, y: 8 } });
    await expect(() => Math.abs(s.value - 75) <= 1).toBe(true);
  });

  test('custom track: slotted gradient + no-fill (e.g. hue sliders)', async ({ mount, expect }) => {
    const host = await mount(`<forgo-slider aria-label="Hue" min="0" max="360" value="120" no-fill>
      <span slot="track" style="background:linear-gradient(to right, red, yellow, lime, cyan, blue, magenta, red)"></span></forgo-slider>`);
    const slotted = host.querySelector('[slot=track]');
    const rail = host.shadowRoot.querySelector('.rail').getBoundingClientRect();
    await expect(() => Math.round(slotted.getBoundingClientRect().width)).toBe(Math.round(rail.width));
    await expect(() => getComputedStyle(host.shadowRoot.querySelector('.fill')).display).toBe('none');
  });

  each([{ size: 'sm', px: 12 }, { size: 'lg', px: 22 }], r => `size="${r.size}" sets the thumb to ${r.px}px`, async ({ mount, expect }, { size, px }) => {
    const host = await mount(markup(`aria-label="S" size="${size}"`));
    await expect(() => Math.round(thumb(host).getBoundingClientRect().width)).toBe(px);
  });

  test('toggling range at runtime changes the thumb count', async ({ mount, note, expect }) => {
    const host = await mount(markup('aria-label="T" value="40"'));
    await note('setAttribute("range")');
    host.setAttribute('range', '');
    await expect(() => thumbs(host).length).toBe(2);
    await expect(() => host.value).toEqual([40, 100]);
    await note('removeAttribute("range")');
    host.removeAttribute('range');
    await expect(() => thumbs(host).length).toBe(1);
    await expect(() => host.value).toBe(40);
  });

  test('RTL: a horizontal slider runs right-to-left; ← increases, pointer maps mirrored', async ({ mount, user, expect }) => {
    await mount('<div dir="rtl" style="width:300px">' + markup('aria-label="V" value="50"') + '</div>');
    const h = document.querySelector('forgo-slider');
    h.shadowRoot.querySelector('.thumb').focus();
    await user.press('ArrowLeft');
    await expect(() => h.value).toBe(51);
    await user.press('ArrowRight');
    await expect(() => h.value).toBe(50);
    const t = h.shadowRoot.querySelector('.thumb').getBoundingClientRect(), r = h.getBoundingClientRect();
    await expect(() => t.left + t.width / 2 > r.left + r.width / 2 - 2).toBe(true);   // min at the right: 50 sits at centre
    h.value = 80;
    await expect(() => h.shadowRoot.querySelector('.thumb').getBoundingClientRect().left < r.left + r.width / 2).toBe(true);
  });

  /* the readout: the track must not resize as the value changes digits */
  const trackW = h => Math.round(h.shadowRoot.querySelector('.track').getBoundingClientRect().width);
  each([
    { attrs: 'show-value value-width="6ch"', name: 'value-width reserves the readout' },
    { attrs: 'show-value value-position="top"', name: 'value-position=top takes no track width' },
    { attrs: 'show-value value-position="bottom" value-align="thumb"', name: 'bottom + thumb-anchored' },
  ], r => `readout: ${r.name} — the track keeps its width from 1 to 1000.5`, async ({ mount, expect }, r) => {
    const host = await mount(`<div style="width:400px;flex:none"><forgo-slider aria-label="Gain" min="0" max="2000" step="0.5" value="1" ${r.attrs}></forgo-slider></div>`);
    const s = host.querySelector('forgo-slider');
    const before = trackW(s);
    for (const v of [9, 99.5, 1000.5, 1999.5]) { s.value = v; await expect(() => trackW(s)).toBe(before); }
  });

  test('value-align=thumb: the value text is centred on the thumb', async ({ mount, expect }) => {
    const host = await mount('<div style="width:400px;flex:none"><forgo-slider aria-label="A" value="25" show-value value-position="top" value-align="thumb"></forgo-slider></div>');
    const s = host.querySelector('forgo-slider');
    const mid = el => { const r = el.getBoundingClientRect(); return (r.left + r.right) / 2; };
    const thumb = () => s.shadowRoot.querySelector('.thumb'), text = () => s.shadowRoot.querySelector('.value-text');
    await expect(() => Math.abs(mid(thumb()) - mid(text())) < 1).toBe(true);
    s.value = 80;
    await expect(() => Math.abs(mid(thumb()) - mid(text())) < 1).toBe(true);
  });

  test('width sets the whole slider; the track takes what the readout leaves', async ({ mount, expect }) => {
    const s = await mount('<forgo-slider aria-label="A" value="5" show-value value-width="50" width="300"></forgo-slider>');
    await expect(() => Math.round(s.getBoundingClientRect().width)).toBe(300);
    await expect(() => trackW(s)).toBe(300 - 12 - 50);                          // minus the gap and the readout
  });

  test('the track keeps its width as the shown value gets longer', async ({ mount, expect }) => {
    await mount('<forgo-slider aria-label="Log" scale="log" min="1" max="1000" value="1" show-value style="width:400px"></forgo-slider>');
    const s = document.querySelector('forgo-slider');
    const width = () => Math.round(s.shadowRoot.querySelector('.track').getBoundingClientRect().width);
    const short = width();
    s.value = 123.4;
    await expect(width).toBe(short);
  });
});
