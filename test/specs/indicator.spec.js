import '../../src/components/indicator/indicator.js';
import '../../src/components/icon-button/icon-button.js';
import '../../src/components/button/button.js';
import '../../src/components/avatar/avatar.js';
import { suite } from '../harness/core.js';
import { a11yContract, lifecycleContract } from '../harness/conformance.js';

const $ = (host, sel) => host.shadowRoot.querySelector(sel);
const mark = host => $(host, '.mark'), on = host => $(host, '.on'), box = el => el.getBoundingClientRect();
const middle = el => { const r = box(el); return [r.x + r.width / 2, r.y + r.height / 2]; };
const SQUARE = '<div style="width:100px;height:60px"></div>';

suite('forgo-indicator', api => {
  const { test, each } = api;
  a11yContract(api, {
    variants: {
      dot: '<forgo-indicator label="New"><button>Inbox</button></forgo-indicator>',
      count: '<forgo-indicator count="3" label="unread"><forgo-icon-button icon="mail" label="Inbox"></forgo-icon-button></forgo-indicator>',
      picture: '<forgo-indicator label="Online"><forgo-avatar name="Ada Lovelace"></forgo-avatar></forgo-indicator>',
    },
    focusVisible: false,
  });
  lifecycleContract(api, { markup: '<forgo-indicator count="3" label="unread"><button>Inbox</button></forgo-indicator>' });

  test('a dot by itself, a number with a count, no more than max', async ({ mount, expect }) => {
    const host = await mount(`<forgo-indicator>${SQUARE}</forgo-indicator>`);
    await expect(() => [Math.round(box(mark(host)).width), Math.round(box(mark(host)).height), mark(host).innerText.trim()]).toEqual([10, 10, '']);
    host.setAttribute('count', '120');
    await expect(() => $(host, '.count').textContent).toBe('120');
    host.setAttribute('max', '99');
    await expect(() => $(host, '.count').textContent).toBe('99+');
    await expect(() => box(mark(host)).height).toBe(18);
  });

  test('at 0 it goes, unless show-zero; off takes it away; dot hides the number', async ({ mount, expect }) => {
    const host = await mount(`<forgo-indicator count="0">${SQUARE}</forgo-indicator>`);
    await expect(host.shown).toBe(false);
    host.setAttribute('show-zero', '');
    await expect(host.shown).toBe(true);
    host.setAttribute('off', '');
    await expect([host.shown, host.matches(':state(shown)')]).toEqual([false, false]);
    host.removeAttribute('off');
    host.setAttribute('count', '4');
    host.setAttribute('dot', '');
    await expect([host.shown, mark(host).classList.contains('dot')]).toEqual([true, true]);
  });

  test('nothing moves when it comes and goes, and it adds nothing to scroll', async ({ mount, expect }) => {
    const scroller = await mount('<div style="width:200px;height:100px;overflow:auto;display:flex;justify-content:flex-end"><forgo-indicator count="0"><button style="width:80px;height:40px;margin:0">Inbox</button></forgo-indicator></div>');
    const host = scroller.firstElementChild, was = JSON.stringify([box(host), box(host.firstElementChild)]);
    host.setAttribute('count', '12000');
    await expect(() => on(host).classList.contains('cut')).toBe(true);
    await expect(JSON.stringify([box(host), box(host.firstElementChild)])).toBe(was);
    await expect([scroller.scrollWidth <= scroller.clientWidth, scroller.scrollHeight <= scroller.clientHeight]).toEqual([true, true]);
  });

  const AT = { 'top-start': [0, 0], top: [0.5, 0], 'top-end': [1, 0], left: [0, 0.5], right: [1, 0.5], 'bottom-start': [0, 1], bottom: [0.5, 1], 'bottom-end': [1, 1] };
  each(Object.keys(AT).flatMap(placement => ['ltr', 'rtl'].map(dir => ({ placement, dir }))), r => `${r.placement}, ${r.dir}: its middle is there`, async ({ mount, expect }, { placement, dir }) => {
    const host = (await mount(`<div dir="${dir}"><forgo-indicator placement="${placement}">${SQUARE}</forgo-indicator></div>`)).firstElementChild, r = box(host.firstElementChild);
    let [x, y] = AT[placement];
    if (dir === 'rtl' && placement.includes('-')) x = 1 - x;
    const [mx, my] = middle(mark(host));
    await expect([Math.abs(mx - (r.x + x * r.width)) < 1, Math.abs(my - (r.y + y * r.height)) < 1]).toEqual([true, true]);
  });

  test('offset: further out, in if it is negative, and in any length', async ({ mount, expect }) => {
    const host = await mount(`<forgo-indicator offset="-10">${SQUARE}</forgo-indicator>`), r = box(host.firstElementChild);
    const from = () => { const [x, y] = middle(mark(host)); return [Math.round(r.right - x), Math.round(y - r.top)]; };
    await expect(from()).toEqual([10, 10]);
    host.setAttribute('offset', '6');
    await expect(from()).toEqual([-6, -6]);
    host.setAttribute('offset', '-1em');
    await expect(from()[0] > 10).toBe(true);
    host.setAttribute('offset', 'far');
    await expect(from()).toEqual([0, 0]);
  });

  test('on a round corner it is on the curve: a picture, a pill, a corner that changes with the theme', async ({ mount, expect }) => {
    const wrap = await mount('<div><forgo-indicator><forgo-avatar name="Ada" style="--forgo-avatar-size:100px"></forgo-avatar></forgo-indicator> <forgo-indicator><button style="width:100px;height:40px;margin:0;border:0;border-radius:99px">A</button></forgo-indicator></div>');
    const from = host => { const r = box(host.firstElementChild), [x, y] = middle(mark(host)); return [Math.round(r.right - x), Math.round(y - r.top)]; };
    await expect(() => from(wrap.children[0])).toEqual([15, 15]);
    await expect(() => from(wrap.children[1])).toEqual([6, 6]);
    const themed = await mount('<div style="--forgo-radius-control:4px"><forgo-indicator><div style="width:100px;height:60px;border-radius:var(--forgo-radius-control)"></div></forgo-indicator></div>');
    await expect(() => from(themed.firstElementChild)).toEqual([1, 1]);
    themed.style.setProperty('--forgo-radius-control', '30px');
    await expect(() => from(themed.firstElementChild)).toEqual([9, 9]);
  });

  test('shape is of the mark: as the theme has it, a circle or a square, and it stays where it is', async ({ mount, expect }) => {
    const host = await mount(`<forgo-indicator count="3" style="--forgo-indicator-radius:2px">${SQUARE}</forgo-indicator>`), corner = () => parseFloat(getComputedStyle(mark(host)).borderTopRightRadius), was = middle(mark(host));
    await expect(corner()).toBe(2);
    host.setAttribute('shape', 'circle');
    await expect(corner() > 9).toBe(true);
    host.setAttribute('shape', 'square');
    await expect(() => corner() > 0 && corner() < 5).toBe(true);
    await expect(middle(mark(host))).toEqual(was);
  });

  test('what is under it is cut out around it, as wide as it is; no-cut leaves it whole', async ({ mount, expect }) => {
    const host = await mount(`<forgo-indicator count="3">${SQUARE}</forgo-indicator>`), wide = () => parseFloat($(host, '.all').style.getPropertyValue('--_w'));
    await expect(() => getComputedStyle(on(host)).maskImage.split('gradient(').length - 1).toBe(7);
    const small = wide();
    host.setAttribute('count', '12000');
    await expect(() => wide() > small + 15).toBe(true);
    await expect(() => Math.abs(wide() - box(mark(host)).width) < 0.5).toBe(true);
    host.setAttribute('no-cut', '');
    await expect(() => getComputedStyle(on(host)).maskImage).toBe('none');
    host.removeAttribute('no-cut');
    host.setAttribute('count', '0');
    await expect(() => getComputedStyle(on(host)).maskImage).toBe('none');
  });

  test('a press on the mark is one press on the button, over it and beside it; around it the page gets it', async ({ mount, mouse, expect }) => {
    const wrap = await mount('<div style="padding:40px"><forgo-indicator count="3"><button style="width:80px;height:40px;margin:0">Inbox</button></forgo-indicator></div>');
    const host = wrap.firstElementChild, button = host.firstElementChild, r = box(button);
    let pressed = 0, seen = 0;
    button.addEventListener('click', () => { pressed++; });
    wrap.addEventListener('click', () => { seen++; });
    await expect(() => on(host).classList.contains('cut')).toBe(true);
    const at = (x, y) => { let el = document.elementFromPoint(x, y); while (el?.shadowRoot?.elementFromPoint(x, y) && el.shadowRoot.elementFromPoint(x, y) !== el) el = el.shadowRoot.elementFromPoint(x, y); el.click(); };
    at(r.right - 4, r.top + 4);
    await expect([pressed, seen]).toEqual([1, 1]);
    at(r.right + 4, r.top - 4);
    await expect([pressed, seen]).toEqual([2, 2]);
    at(r.left - 20, r.top + 10);
    await expect([pressed, seen]).toEqual([2, 3]);
  });

  test('on a button its label is heard with it; yours stays; elsewhere the words are beside it', async ({ mount, expect }) => {
    const host = await mount('<forgo-indicator count="120" max="99" label="unread messages"><button>Inbox</button></forgo-indicator>'), button = host.firstElementChild;
    await expect([button.getAttribute('aria-description'), $(host, '.sr').textContent]).toEqual(['120 unread messages', '']);
    host.setAttribute('count', '0');
    await expect(button.hasAttribute('aria-description')).toBe(false);
    const own = await mount('<forgo-indicator count="2" label="unread"><button aria-description="Mine">Inbox</button></forgo-indicator>');
    await expect([own.firstElementChild.getAttribute('aria-description'), $(own, '.sr').textContent]).toEqual(['Mine', '2 unread']);
    const plain = await mount('<forgo-indicator label="Online"><span>Ada</span></forgo-indicator>');
    await expect([plain.firstElementChild.hasAttribute('aria-description'), $(plain, '.sr').textContent]).toEqual([false, 'Online']);
  });

  test('taken out of the page, it leaves nothing on the button; another child gets the words', async ({ mount, expect }) => {
    const wrap = await mount('<div><forgo-indicator count="2" label="unread"><button>A</button></forgo-indicator></div>'), host = wrap.firstElementChild, a = host.firstElementChild;
    const b = Object.assign(document.createElement('button'), { textContent: 'B' });
    a.replaceWith(b);
    await expect(() => [a.hasAttribute('aria-description'), b.getAttribute('aria-description')]).toEqual([false, '2 unread']);
    host.remove();
    await expect(b.hasAttribute('aria-description')).toBe(false);
    wrap.append(host);
    await expect(() => b.getAttribute('aria-description')).toBe('2 unread');
  });

  test('announce: a change is read out, the first state is not', async ({ mount, expect }) => {
    const host = await mount('<forgo-indicator count="2" label="unread" announce><button>Inbox</button></forgo-indicator>');
    await expect($(host, '[aria-live]')).toBe(null);
    host.setAttribute('count', '3');
    await expect(() => $(host, '[aria-live]')?.textContent).toBe('3 unread');
  });

  test('a mark of your own takes the place of the number, and says what it says', async ({ mount, expect }) => {
    const host = await mount('<forgo-indicator><button>Reports</button><span slot="mark">New</span></forgo-indicator>');
    await expect(() => [mark(host).classList.contains('dot'), box(mark(host)).width > 25, host.firstElementChild.getAttribute('aria-description')]).toEqual([false, true, 'New']);
  });

  test('the mark is above what comes after it, another indicator too', async ({ mount, expect }) => {
    const wrap = await mount('<div style="display:flex"><forgo-indicator><button style="margin:0;width:60px;height:40px">A</button><span slot="mark" style="pointer-events:auto">Something new</span></forgo-indicator><forgo-indicator><button style="margin:0;width:200px;height:40px">B</button></forgo-indicator></div>');
    const [first] = wrap.children, word = first.querySelector('span'), r = box(word), next = box(wrap.children[1]);
    await expect(() => box(word).right > next.left + 10 && box(word).bottom > next.top + 2).toBe(true);
    await expect(document.elementFromPoint(r.right - 4, r.bottom - 1)).toBe(word);
  });

  test('digits are in the middle by what is drawn of them, also where they hang below the line', async ({ mount, expect }) => {
    const off = [];
    for (const font of ['Georgia', 'Verdana', 'Rockwell']) for (const count of ['3', '6', '12', '120']) {
      const host = await mount(`<forgo-indicator count="${count}" max="99" style="--forgo-font-sans:${font};font-family:${font}">${SQUARE}</forgo-indicator>`), text = $(host, '.count'), pen = document.createElement('canvas').getContext('2d'), s = getComputedStyle(text);
      await new Promise(done => requestAnimationFrame(() => setTimeout(done)));
      pen.font = `${s.fontWeight} ${s.fontSize} ${s.fontFamily}`;
      const m = pen.measureText(text.textContent.replace('+', '')), line = pen.measureText('H'), range = document.createRange();
      range.selectNodeContents(text);
      const t = range.getBoundingClientRect(), base = (t.top + t.bottom) / 2 + (line.fontBoundingBoxAscent - line.fontBoundingBoxDescent) / 2;
      const by = base - (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2 - middle(mark(host))[1];
      if (Math.abs(by) > 1) off.push(`${font} ${count}: ${by.toFixed(2)}px`);
    }
    await expect(off).toEqual([]);
  });

  test('its color: the accent, an intent, your own; text on it can be read', async ({ mount, expect }) => {
    const host = await mount(`<forgo-indicator count="3" color="yellow">${SQUARE}</forgo-indicator>`), s = getComputedStyle(mark(host));
    await expect(() => s.backgroundColor).toBe('rgb(255, 255, 0)');
    await expect(() => /^(lab\(0|rgb\(0, 0, 0)/.test(s.color)).toBe(true);
  });

  test('fills the width it is given', async ({ mount, expect }) => {
    const wrap = await mount('<div style="width:300px"><forgo-indicator style="width:100%"><div style="height:20px"></div></forgo-indicator></div>');
    await expect(() => box(wrap.querySelector('forgo-indicator > div')).width).toBe(300);
  });
});
