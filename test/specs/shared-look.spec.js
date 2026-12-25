import '../../src/components/icon-button/icon-button.js';
import { suite } from '../harness/core.js';
import { INTENTS, VARIANTS, rest, hover, on, intentStyles, variantStyles, syncLook } from '../../src/shared/look.js';


/* any CSS color, painted over others → sRGB bytes */
const pen = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d', { willReadFrequently: true });
const paint = (...layers) => {
  pen.clearRect(0, 0, 1, 1);
  for (const c of layers) { pen.fillStyle = c; pen.fillRect(0, 0, 1, 1); }
  return [...pen.getImageData(0, 0, 1, 1).data].slice(0, 3);
};
const luminance = rgb => { const [r, g, b] = rgb.map(v => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
/* text on a fill on the page */
function contrast(el, page) {
  const s = getComputedStyle(el);
  const [hi, lo] = [luminance(paint(page, s.backgroundColor)), luminance(paint(page, s.backgroundColor, s.color))].sort((a, b) => b - a);
  return (hi + 0.05) / (lo + 0.05);
}
/* the look alone, with data-s="hover|active" standing in for the pointer */
const sheet = new CSSStyleSheet();
sheet.replaceSync(`${intentStyles()}${variantStyles('outline')} b { background: var(--_v-bg); color: var(--_v-fg); }`
  .replaceAll(':hover', '[data-s]').replaceAll(':active', '[data-s="active"]'));
if (!customElements.get('test-look')) customElements.define('test-look', class extends HTMLElement {
  static observedAttributes = ['variant', 'intent', 'color'];
  constructor() {
    super();
    this._i = this.attachInternals();
    this.attachShadow({ mode: 'open' }).adoptedStyleSheets = [sheet];
    this.shadowRoot.append(document.createElement('b'));
  }
  connectedCallback() { syncLook(this, this._i, { variant: 'outline' }); }
  attributeChangedCallback() { syncLook(this, this._i, { variant: 'outline' }); }
});
const part = h => h.shadowRoot.querySelector('b');
const STATES = ['', 'hover', 'active'];
/* its fill in a state */
function fill(h, state = '') {
  if (state) h.dataset.s = state; else delete h.dataset.s;
  return getComputedStyle(part(h)).backgroundColor;
}

suite('shared/look', ({ test, each }) => {
  each(['dark', 'light'], mode => `${mode}: every variant, intent and color reads at 4.5:1, at rest, hovered and held`, async ({ mount, expect }, mode) => {
    const looks = VARIANTS.flatMap(v => [...INTENTS.map(i => `intent="${i}"`), 'color="teal"', 'color="#7c5cff"', 'color="yellow"'].map(l => `variant="${v}" ${l}`));
    const wrap = await mount(`<div data-theme="${mode}">${looks.map(l => `<test-look ${l}>Aa</test-look>`).join('')}</div>`);
    const page = mode === 'dark' ? '#09090b' : '#ffffff';
    await expect(() => [...wrap.children].flatMap((h, k) => STATES.map(state => {
      fill(h, state);
      const r = contrast(part(h), page);
      return r < 4.5 ? `${looks[k]} ${state}: ${r.toFixed(2)}` : null;
    })).filter(Boolean)).toEqual([]);
  });

  test('one color set on any element moves its hover, tint, text and ring', async ({ mount, expect }) => {
    const wrap = await mount(`<div><div style="--forgo-accent: rgb(200, 0, 100)"><test-look variant="solid" intent="accent">A</test-look></div><test-look variant="solid" intent="accent">B</test-look></div>`);
    const [a, b] = wrap.querySelectorAll('test-look');
    await expect(() => fill(a)).toBe('rgb(200, 0, 100)');
    await expect(() => STATES.filter(s => fill(a, s) === fill(b, s))).toEqual([]);
    await expect(() => new Set(STATES.map(s => fill(a, s))).size).toBe(3);
  });

  test('an exact hover color wins in every variant; for one variant, by its state', async ({ mount, expect }) => {
    const wrap = await mount(`<div><style>.t { --forgo-accent-hover: rgb(1, 1, 1); } .t :state(ghost):state(accent) { --forgo-accent-hover: rgb(2, 2, 2); }</style>
      <div class=t>${VARIANTS.map(v => `<test-look variant="${v}" intent="accent">x</test-look>`).join('')}</div></div>`);
    /* a component that is ghost without saying so matches too */
    const quiet = document.createElement('forgo-icon-button');
    wrap.querySelector('.t').append(quiet);
    await expect(() => quiet.matches(':state(ghost):state(neutral)')).toBe(true);
    quiet.remove();
    const over = h => fill(h, 'hover');
    await expect(() => [...wrap.querySelector('.t').children].map(over)).toEqual(['rgb(1, 1, 1)', 'rgb(1, 1, 1)', 'rgb(1, 1, 1)', 'rgb(2, 2, 2)']);
  });

  test('states follow the attributes and their defaults', async ({ mount, expect }) => {
    const h = await mount('<test-look>x</test-look>');
    const is = (...s) => s.map(n => h.matches(`:state(${n})`));
    await expect(() => is('outline', 'neutral')).toEqual([true, true]);
    h.setAttribute('variant', 'solid'); h.setAttribute('intent', 'danger');
    await expect(() => is('outline', 'neutral', 'solid', 'danger')).toEqual([false, false, true, true]);
    h.removeAttribute('variant');
    await expect(() => is('outline', 'solid')).toEqual([true, false]);
  });

  test("an app's own intent is a line of CSS; without it the look is neutral", async ({ mount, expect }) => {
    const wrap = await mount('<div><style>[intent="vip"] { --forgo-intent: rgb(124, 58, 237); }</style><test-look variant="solid" intent="vip">x</test-look><test-look variant="solid" intent="nope">x</test-look><test-look variant="solid">x</test-look></div>');
    const [vip, nope, plain] = [...wrap.querySelectorAll('test-look')];
    await expect(() => fill(vip)).toBe('rgb(124, 58, 237)');
    await expect(() => fill(nope)).toBe(fill(plain));
  });

  test('color: any CSS color, live; an invalid one is ignored; the style attribute stays the page\'s', async ({ mount, expect }) => {
    const h = await mount('<test-look variant="solid" intent="danger" color="rgb(1, 2, 3)">x</test-look>');
    await expect(() => fill(h)).toBe('rgb(1, 2, 3)');
    h.setAttribute('color', 'rgb(4, 5, 6)');
    await expect(() => fill(h)).toBe('rgb(4, 5, 6)');
    await expect(() => h.hasAttribute('style')).toBe(false);
    h.setAttribute('color', 'red; } * { display: none');
    const danger = await mount('<test-look variant="solid" intent="danger">x</test-look>');
    await expect(() => fill(h)).toBe(fill(danger));
  });

  test('helpers name their variable first; an unknown intent throws', async ({ expect }) => {
    await expect(hover('accent').startsWith('var(--forgo-accent-hover, ')).toBe(true);
    await expect(on('warn').startsWith('var(--forgo-warn-fg, ')).toBe(true);
    let error = null;
    try { rest('confidential'); } catch (e) { error = e; }
    await expect(!!error).toBe(true);
  });
});
