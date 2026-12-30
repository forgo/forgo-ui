/**
 * Legibility: whatever a theme does to size, spacing, corners and fonts, every component
 * stays readable. At each extreme:
 *   - no text under 12px
 *   - labels sit in the middle of their control, by their letters rather than their line
 *     (within a pixel: browsers put text on whole ones, so allow a little over)
 *   - nothing is cut off unless it ends in "…"
 *   - rounded corners never cut into text
 */
import '../../src/index.js';
import { suite } from '../harness/core.js';
import { READY } from '../../docs/palettes.js';
import { mix, themeVars } from '../../docs/theme-make.js';

/* the looks that redraw the most */
const look = name => Object.entries(themeVars(mix(READY[name]))).map(([k, v]) => `${k}: ${v}`).join('; ').replaceAll('"', '&quot;');

const THEMES = {
  'as shipped': '',
  tight: '--forgo-density: .75; --forgo-text-scale: .7; --forgo-radius-control: 0px; --forgo-radius-panel: 0px',
  'large and round': '--forgo-density: 1.25; --forgo-text-scale: 1.35; --forgo-radius-control: 999px; --forgo-radius-panel: 28px',
  flat: look('porcelain'), tactile: look('midnight'), print: look('newsprint'), poster: look('lemonade'), glass: look('dusk'),
  'small and round': '--forgo-density: .75; --forgo-text-scale: 1.1; --forgo-radius-control: 999px; --forgo-radius-panel: 28px',
};

const OPT = '<option value="a">Gypsy jargon</option><option value="b">Bishopsgate</option>';
/* markup, then how to open it */
const click = sel => h => h.shadowRoot.querySelector(sel).click();
const CASES = {
  button: ['<forgo-button>Copy page</forgo-button>'],
  'button lg': ['<forgo-button size="lg" variant="solid">Copy page</forgo-button>'],
  'button sm': ['<forgo-button size="sm">Copy page</forgo-button>'],
  badge: ['<forgo-badge>Shipping</forgo-badge>'],
  indicator: ['<forgo-indicator count="12"><forgo-button>Inbox</forgo-button></forgo-indicator>'],
  'badge xs': ['<forgo-badge size="xs">Shipping</forgo-badge>'],
  'badge count': ['<forgo-badge count="12" size="sm"></forgo-badge>'],
  input: ['<forgo-input aria-label="I" value="Typography"></forgo-input>'],
  'input invalid': ['<forgo-input aria-label="I" required error="Give a name"></forgo-input>'],
  textarea: ['<forgo-textarea aria-label="T" maxlength="90" show-count value="Typography&#10;goes on"></forgo-textarea>'],
  checkbox: ['<forgo-checkbox description="Every page of it">Agree to typography</forgo-checkbox>'],
  switch: ['<forgo-switch>Agree to typography</forgo-switch>'],
  radio: [`<forgo-radio-group aria-label="R" value="a">${OPT}</forgo-radio-group>`],
  segmented: ['<forgo-segmented aria-label="S" values="Day,Tag,Year"></forgo-segmented>'],
  select: [`<forgo-select aria-label="S" value="a">${OPT}</forgo-select>`, h => h.setAttribute('open', '')],
  'select searchable': [`<forgo-select searchable aria-label="S" value="a">${OPT}</forgo-select>`, h => h.setAttribute('open', '')],
  multiselect: [`<forgo-multiselect aria-label="M" value="a,b" style="width:140px">${OPT}</forgo-multiselect>`],
  tags: ['<forgo-tags aria-label="T" value="gypsy,paging"></forgo-tags>'],
  combobox: [`<forgo-combobox aria-label="C" value="b">${OPT}</forgo-combobox>`, h => h.shadowRoot.querySelector('input').focus()],
  card: ['<forgo-card heading="Typography">Every page of it<span slot="footer">Small print</span></forgo-card>'],
  nav: ['<forgo-nav aria-label="N" style="width: 200px"><a href="#a" aria-current="page">Typography</a><forgo-nav-group heading="Pages" collapsible open><a href="#b">Gypsy</a></forgo-nav-group></forgo-nav>'],
  'form-field': ['<forgo-form-field label="Typography" hint="Every page" error="Try again" count><forgo-input value="x"></forgo-input></forgo-form-field>'],
  avatar: ['<forgo-avatar name="Gypsy Page"></forgo-avatar>'],
  breadcrumbs: ['<forgo-breadcrumbs><a href="#a">Typography</a><span>Every page</span></forgo-breadcrumbs>'],
  pagination: ['<forgo-pagination pages="9" page="3"></forgo-pagination>'],
  steps: ['<forgo-steps current="2" aria-label="S"><forgo-step heading="Typography"></forgo-step><forgo-step heading="Pages">Gypsy</forgo-step><forgo-step heading="Jargon"></forgo-step></forgo-steps>'],
  'steps in a column': ['<forgo-steps current="2" orientation="vertical" aria-label="S"><forgo-step heading="Typography"></forgo-step><forgo-step heading="Pages">Gypsy</forgo-step><forgo-step heading="Jargon"></forgo-step></forgo-steps>'],
  empty: ['<forgo-empty heading="No typography yet" icon="folder">Every page of it<forgo-button slot="actions">Copy</forgo-button></forgo-empty>'],
  calendar: ['<forgo-calendar aria-label="C" value="2026-03-10" locale="en-US"></forgo-calendar>'],
  kbd: ['<forgo-kbd keys="mod+shift+k"></forgo-kbd>'],
  prose: ['<forgo-prose><h1>Typography</h1><p>Every <code>page</code> of it, and <kbd>Esc</kbd>.</p><h2>Gypsy</h2><ul><li>One</li></ul><small>Small print</small></forgo-prose>'],
  phone: ['<forgo-phone-input aria-label="P" country="GB" countries="GB IE FR" value="+442079460958" format="split"></forgo-phone-input>', h => h.setAttribute('open', '')],
  pin: ['<forgo-pin-input aria-label="P" value="128"></forgo-pin-input>'],
  creatable: ['<forgo-creatable aria-label="C" value="gypsy,paging"></forgo-creatable>', h => { h.show(); h._input.value = 'jargon'; h._input.dispatchEvent(new Event('input')); }],
  number: ['<forgo-number-field aria-label="N" value="128"></forgo-number-field>'],
  date: ['<forgo-date-picker aria-label="D" value="2028-02-14"></forgo-date-picker>', click('.open-btn')],
  presets: ['<forgo-date-picker aria-label="D" range presets="Today:today,Last week:last week" value="2028-02-14/2028-02-19"></forgo-date-picker>', click('.open-btn')],
  'date heading': ['<forgo-date-picker aria-label="D" value="2028-02-14"></forgo-date-picker>', click('.open-btn')],
  'date field': ['<forgo-date-picker aria-label="D" value="2028-02-14"></forgo-date-picker>'],
  'color format': ['<forgo-color-picker aria-label="C" value="#336699"></forgo-color-picker>'],
  time: ['<forgo-time-picker aria-label="T" value="12:30"></forgo-time-picker>', click('.open-btn')],
  slider: ['<forgo-slider aria-label="V" value="40" show-value tooltip="always" ticks="0:Off,50:Half,100:Max"></forgo-slider>'],
  tabs: ['<forgo-tabs-line value="a"><forgo-tab value="a">Typography</forgo-tab><forgo-tab value="b">Page</forgo-tab></forgo-tabs-line>'],
  'tabs box': ['<forgo-tabs-box value="a"><forgo-tab value="a">Typography</forgo-tab><forgo-tab value="b">Page</forgo-tab></forgo-tabs-box>'],
  'tabs folder': ['<forgo-tabs-folder value="a"><forgo-tab value="a">Typography</forgo-tab><forgo-tab value="b">Page</forgo-tab></forgo-tabs-folder>'],
  accordion: ['<forgo-accordion variant="outline"><forgo-accordion-item heading="Typography" open>Every page of it</forgo-accordion-item></forgo-accordion>'],
  table: ['<forgo-table sortable striped variant="outline"><table><caption>Orders</caption><thead><tr><th>Typography</th><th>Total</th></tr></thead><tbody><tr><td>Gypsy</td><td>21</td></tr><tr><td>Jargon</td><td>9</td></tr></tbody></table></forgo-table>'],
  toast: ['<forgo-toast></forgo-toast>', h => h.show('Every page of it', { heading: 'Typography', intent: 'warn', action: 'Copy', duration: 0 })],
  alert: ['<forgo-alert heading="Page saved" dismissible>Typography is ready.</forgo-alert>'],
  menu: ['<forgo-menu><forgo-button>Go</forgo-button><forgo-menu-item>Copy page</forgo-menu-item><forgo-menu-item>Paste</forgo-menu-item></forgo-menu>', h => h.show()],
  popover: ['<forgo-popover><forgo-button>Go</forgo-button><span slot="content">Typography</span></forgo-popover>', h => h.show()],
  'slider value': ['<forgo-slider aria-label="V" value="40" show-value></forgo-slider>'],
  progress: ['<forgo-progress aria-label="P" value="40" show-value></forgo-progress>'],
  code: ['<forgo-code language="js" code="let page = 1;" line-numbers></forgo-code>'],
  editor: ['<forgo-code-editor aria-label="C" value="let page = 1;" style="height:80px"></forgo-code-editor>'],
  tree: ['<forgo-tree aria-label="T"><forgo-tree-item selected>Typography</forgo-tree-item><forgo-tree-item>Page</forgo-tree-item></forgo-tree>'],
  'file drop': ['<forgo-file-drop aria-label="F" hint="Pages up to 5 MB" heading="Pages"></forgo-file-drop>'],
  color: ['<forgo-color-picker aria-label="C" value="#336699" palette="#ff0000,#00ff00"></forgo-color-picker>'],
  swatch: ['<forgo-color-swatch label="C" value="#336699" show-value></forgo-color-swatch>', h => h.shadowRoot.querySelector('.trigger').click()],
  'copy button': ['<forgo-copy-button value="x">Copy page</forgo-copy-button>'],
  toolbar: ['<forgo-toolbar aria-label="T" variant="soft"><forgo-button>Copy page</forgo-button><hr><forgo-button>Paste</forgo-button></forgo-toolbar>'],
  drawer: ['<forgo-drawer><span slot="header">Typography</span>Every page<forgo-button slot="footer">Copy page</forgo-button></forgo-drawer>', h => h.show()],
  command: ['<forgo-command shortcut="none"><optgroup label="Pages"><option>Typography</option><option>Page</option></optgroup></forgo-command>', h => h.show()],
};

/* ── what's on screen ─────────────────────────────────────────────────── */
const pen = document.createElement('canvas').getContext('2d');
const parentOf = el => el.assignedSlot || el.parentElement || el.getRootNode().host || null;
const shown = el => el.checkVisibility?.({ visibilityProperty: true, opacityProperty: true }) ?? true;

function* elements(root) {
  yield root;
  for (const c of [...(root.shadowRoot?.children || []), ...root.children]) if (!/^(STYLE|SCRIPT|OPTION|OPTGROUP|svg)$/.test(c.tagName)) yield* elements(c);
}
const metrics = el => {
  const s = getComputedStyle(el);
  pen.font = `${s.fontStyle} ${s.fontWeight} ${s.fontSize} ${s.fontFamily}`;
  const m = pen.measureText('H');
  return { size: parseFloat(s.fontSize), tail: pen.measureText('gjpqy').actualBoundingBoxDescent, ascent: m.fontBoundingBoxAscent, descent: m.fontBoundingBoxDescent, cap: m.actualBoundingBoxAscent };
};
/* every line of text: where its capitals stand, not the box the font asks for */
function texts(root) {
  const out = [];
  for (const el of elements(root)) {
    if (!shown(el) || el.closest('.sr, [hidden]') || getComputedStyle(el).position === 'absolute' && el.offsetWidth <= 1) continue;
    if (el.localName === 'input' && el.value && el.clientWidth && !el.matches('.entry')) {
      const m = metrics(el), r = el.getBoundingClientRect(), base = (r.top + r.bottom) / 2 + (m.ascent - m.descent) / 2;
      out.push({ el, text: el.value, size: m.size, left: r.left + parseFloat(getComputedStyle(el).paddingLeft), right: r.right - 8, top: base - m.cap, bottom: base, low: base + m.tail });
    }
    for (const n of el.childNodes) {
      if (n.nodeType !== 3 || !n.data.trim()) continue;
      /* a count is centered by its own digits, which some fonts let hang below the line */
      const m = metrics(el), range = document.createRange(), digits = el.matches('.count') && pen.measureText(n.data.trim().replace(/\D/g, ''));
      range.selectNodeContents(n);
      for (const r of range.getClientRects()) {
        if (r.width < 1 || r.height < 1) continue;
        const base = r.top + (r.height - m.ascent - m.descent) / 2 + m.ascent;
        out.push({ el, text: n.data.trim(), size: m.size, left: r.left, right: r.right, top: base - (digits ? digits.actualBoundingBoxAscent : m.cap), bottom: base + (digits ? digits.actualBoundingBoxDescent : 0), low: base + m.tail });
      }
    }
  }
  return out;
}
const name = t => `"${t.text}" in ${t.el.localName}${t.el.className ? '.' + String(t.el.className).split(' ')[0] : ''}`;

const tooSmall = root => [
  ...texts(root).filter(t => t.size < 11.99).map(t => `${name(t)}: ${t.size}px`),
  ...[...elements(root)].filter(e => e.localName === 'input' && shown(e) && parseFloat(getComputedStyle(e).fontSize) < 11.99).map(() => 'a field'),
];

/* a box that hides what doesn't fit, without scrolling or ending it in "…" */
function cutOff(root) {
  const out = [...elements(root)].filter(e => e.localName === 'input' && shown(e) && e.clientHeight && e.type !== 'file' && !e.matches('.entry')).flatMap(e => {
    const m = metrics(e);
    return e.clientHeight + 1 < m.ascent + m.descent ? [`${e.className}: a line of ${m.ascent + m.descent} in a field of ${e.clientHeight}`] : [];
  });
  for (const el of elements(root)) {
    const s = getComputedStyle(el);
    if (!shown(el) || el.classList.contains('sr') || !el.clientWidth || el.localName === 'input' || el.localName === 'textarea') continue;
    if (/hidden|clip/.test(s.overflowX) && s.textOverflow !== 'ellipsis' && el.scrollWidth > el.clientWidth + 1) out.push(`${el.localName}.${el.className}: ${el.scrollWidth} wide in ${el.clientWidth}`);
    if (/hidden|clip/.test(s.overflowY) && s.textOverflow === 'ellipsis') {
      /* the line is taller than the box: it's the letters that must fit */
      const r = el.getBoundingClientRect();
      for (const t of texts(el)) if (t.top < r.top - 0.5 || t.low > r.bottom + 0.5) out.push(`${name(t)}: the letters are cut`);
      if (s.overflowY === 'hidden' && el.scrollHeight > el.clientHeight + 1) out.push(`${el.localName}.${el.className} can be scrolled`);
    } else if (/hidden|clip/.test(s.overflowY) && el.scrollHeight > el.clientHeight + 1) out.push(`${el.localName}.${el.className}: ${el.scrollHeight} high in ${el.clientHeight}`);
  }
  return out;
}

/* a point past the curve of a rounded box that is painted */
function pastCorner(x, y, el, s) {
  const r = el.getBoundingClientRect();
  if (r.width < 24 || x < r.left || x > r.right || y < r.top || y > r.bottom) return false;
  const corner = (a, b) => [a, b].map(parseFloat);
  const all = ['TopLeft', 'TopRight', 'BottomLeft', 'BottomRight'].map(c => corner(...`${s[`border${c}Radius`]} ${s[`border${c}Radius`]}`.split(' ')));
  const fit = Math.min(1, r.width / (all[0][0] + all[1][0] || 1), r.width / (all[2][0] + all[3][0] || 1), r.height / (all[0][1] + all[2][1] || 1), r.height / (all[1][1] + all[3][1] || 1));
  const right = x > (r.left + r.right) / 2, low = y > (r.top + r.bottom) / 2;
  const [rx, ry] = all[(low ? 2 : 0) + (right ? 1 : 0)].map(v => v * fit);
  const dx = rx - (right ? r.right - x : x - r.left), dy = ry - (low ? r.bottom - y : y - r.top);
  return rx > 0 && dx > 0 && dy > 0 && (dx / rx) ** 2 + (dy / ry) ** 2 > 1.02;
}
const clear = c => /^(transparent|rgba\(.*, 0\))$/.test(c);
function underCorners(root) {
  const out = [];
  for (const t of texts(root)) {
    for (let el = t.el; el && el !== root.parentElement; el = parentOf(el)) {
      const s = getComputedStyle(el);
      if (s.display === 'contents' || parseFloat(s.borderTopLeftRadius) < 1 || clear(s.backgroundColor) && (clear(s.borderTopColor) || !parseFloat(s.borderTopWidth))) continue;
      if ([[t.left, t.top], [t.right, t.top], [t.left, t.bottom], [t.right, t.bottom]].some(([x, y]) => pastCorner(x, y, el, s))) out.push(`${name(t)} under ${el.localName}.${el.className}`);
    }
  }
  return out;
}

/* ── labels that belong in the middle of a box ───────────────────────── */
const inner = sel => h => h.shadowRoot.querySelector(sel);
const CENTERED = {
  button: inner('button'), 'button lg': inner('button'), 'button sm': inner('button'), badge: inner('.badge'), indicator: inner('.mark'), 'badge xs': inner('.badge'), 'badge count': inner('.badge'),
  input: h => h, number: inner('.control'), phone: inner('.control'), pin: inner('.box'), combobox: inner('.control'), 'date field': inner('.control'), segmented: inner('.wrap'), select: h => h, multiselect: inner('.forgo-combo-pill'), tags: inner('.forgo-combo-pill'), tabs: h => h.querySelector('forgo-tab'),
  'tabs box': h => h.querySelector('forgo-tab'), switch: h => h, tree: h => h.querySelector('forgo-tree-item').shadowRoot.querySelector('.row'),
  swatch: inner('.trigger'), 'slider value': h => h, progress: h => h, 'copy button': inner('button'), menu: inner('.forgo-menu-entry'), command: inner('.option'), date: inner('.day'), time: inner('.time'), presets: inner('.presets button'), 'date heading': inner('.jump'), 'color format': inner('.model'), code: inner('.copy'),
};
const FONTS = ['', 'Georgia', 'Rockwell', '"Avenir Next"', 'Verdana', '"Gill Sans"', 'Optima'];
const trims = CSS.supports('text-box', 'trim-both cap alphabetic');

async function show(mount, vars, [html, open]) {
  const wrap = await mount(`<div data-theme="dark" style="width:360px;${vars}">${html}</div>`);
  const host = wrap.firstElementChild;
  await document.fonts.ready;
  if (open) { open(host); await new Promise(r => setTimeout(r, 60)); }
  return host;
}

suite('legibility', ({ each }) => {
  const rows = Object.keys(THEMES).flatMap(theme => Object.keys(CASES).map(what => ({ theme, what })));
  each(rows, r => `${r.what}, ${r.theme}: 12px or more, nothing cut off, no text under a corner`, async ({ mount, expect }, { theme, what }) => {
    const host = await show(mount, THEMES[theme], CASES[what]);
    await expect(() => tooSmall(host)).toEqual([]);
    await expect(() => cutOff(host)).toEqual([]);
    await expect(() => underCorners(host)).toEqual([]);
  });

  each(Object.keys(CENTERED).map(what => ({ what })), r => `${r.what}: letters in the middle, in any font`, async ({ mount, expect }, { what }) => {
    const off = [];
    for (const font of FONTS) {
      const host = await show(mount, font && `--forgo-font-sans: ${font}; --forgo-font-mono: ${font}`, CASES[what]);
      const box = CENTERED[what](host).getBoundingClientRect(), t = texts(host).find(x => x.top > box.top - 2 && x.bottom < box.bottom + 2 && x.left >= box.left - 1 && x.right <= box.right + 1);
      const by = t ? (t.top + t.bottom) / 2 - (box.top + box.bottom) / 2 : NaN;
      if (!(Math.abs(by) <= (trims ? 1.2 : 4))) off.push(`${font || 'default'}: ${by.toFixed(2)}px`);
      host.parentElement.remove();
    }
    await expect(() => off).toEqual([]);
  });
});
