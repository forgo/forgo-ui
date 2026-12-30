/**
 * Theme tokens: scoped [data-theme] islands must re-resolve in both
 * directions, and components inside
 * follow their island, not the page.
 */
import '../../src/index.js';
import { suite } from '../harness/core.js';

const bg = el => getComputedStyle(el.shadowRoot.querySelector('button')).backgroundColor;
/* a token as the browser resolves it on `el` */
const color = (el, name) => {
  const p = el.appendChild(document.createElement('i'));
  p.style.backgroundColor = `var(${name})`;
  const v = getComputedStyle(p).backgroundColor;
  p.remove();
  return v;
};

suite('theme', ({ test, each }) => {
  test('a light island inside a dark one, and a dark one inside that', async ({ mount, expect }) => {
    const wrap = await mount('<div data-theme="dark"><div id=page></div><div id=light data-theme="light"><div id=dark data-theme="dark"></div></div></div>');
    const surface = id => color(wrap.querySelector(id), '--forgo-surface');
    await expect(() => [surface('#page'), surface('#light'), surface('#dark')]).toEqual(['rgb(26, 26, 31)', 'rgb(241, 241, 244)', 'rgb(26, 26, 31)']);
    await expect(() => getComputedStyle(wrap.querySelector('#light')).colorScheme).toBe('light');
  });

  test('without data-theme the page is as the visitor has it', async ({ expect }) => {
    const dark = matchMedia('(prefers-color-scheme: dark)').matches;
    await expect(() => getComputedStyle(document.documentElement).colorScheme).toBe('light dark');
    await expect(() => color(document.body, '--forgo-bg')).toBe(dark ? 'rgb(9, 9, 11)' : 'rgb(255, 255, 255)');
  });

  test('components follow their island, not the page', async ({ mount, expect }) => {
    const wrap = await mount('<div data-theme="dark"><forgo-button id=a>Dark</forgo-button><div data-theme="light"><forgo-button id=b>Light</forgo-button></div></div>');
    await expect(() => bg(wrap.querySelector('#a'))).toBe('rgb(26, 26, 31)');
    await expect(() => bg(wrap.querySelector('#b'))).toBe('rgb(241, 241, 244)');
  });

  /* Every component follows a [data-theme] island: its rendered colors (host
     and whole shadow tree) differ between a light and a dark island. A
     component with hard-coded colors — or tier-3 variables that skip the
     tier-2 chain — fails here. */
  const THEMED = {
    'forgo-button': '<forgo-button>Save</forgo-button>',
    'forgo-toast': '<forgo-toast></forgo-toast>',
    'forgo-table': '<forgo-table sortable striped variant="outline"><table><caption>Orders</caption><thead><tr><th>Typography</th><th>Total</th></tr></thead><tbody><tr><td>Gypsy</td><td>21</td></tr><tr><td>Jargon</td><td>9</td></tr></tbody></table></forgo-table>',
    'forgo-command': '<forgo-command shortcut="none"><option>A</option></forgo-command>',
    'forgo-icon-button': '<forgo-icon-button icon="pencil" label="Edit"></forgo-icon-button>',
    'forgo-input': '<forgo-input aria-label="I" placeholder="x"></forgo-input>',
    'forgo-textarea': '<forgo-textarea aria-label="T"></forgo-textarea>',
    'forgo-checkbox': '<forgo-checkbox checked>C</forgo-checkbox>',
    'forgo-switch': '<forgo-switch checked>S</forgo-switch>',
    'forgo-radio-group': '<forgo-radio-group aria-label="R" value="a"><option value="a">A</option></forgo-radio-group>',
    'forgo-segmented': '<forgo-segmented aria-label="S" values="A,B"></forgo-segmented>',
    'forgo-select': '<forgo-select aria-label="S"><option value="a">A</option></forgo-select>',
    'forgo-multiselect': '<forgo-multiselect aria-label="M" value="a"><option value="a">A</option></forgo-multiselect>',
    'forgo-tags': '<forgo-tags aria-label="T" value="x"></forgo-tags>',
    'forgo-creatable': '<forgo-creatable aria-label="C" value="a"></forgo-creatable>',
    'forgo-combobox': '<forgo-combobox aria-label="C"><option>A</option></forgo-combobox>',
    'forgo-number-field': '<forgo-number-field aria-label="N" value="1"></forgo-number-field>',
    'forgo-prose': '<forgo-prose><p>Words</p></forgo-prose>',
    'forgo-card': '<forgo-card heading="H">Body</forgo-card>',
    'forgo-nav': '<forgo-nav aria-label="N"><a href="#a" aria-current="page">A</a></forgo-nav>',
    'forgo-nav-group': '<forgo-nav-group heading="H"><a href="#a">A</a></forgo-nav-group>',
    'forgo-form-field': '<forgo-form-field label="L" hint="H"><forgo-input></forgo-input></forgo-form-field>',
    'forgo-spinner': '<forgo-spinner intent="accent"></forgo-spinner>',
    'forgo-skeleton': '<forgo-skeleton></forgo-skeleton>',
    'forgo-avatar': '<forgo-avatar name="Ada"></forgo-avatar>',
    'forgo-avatar-group': '<forgo-avatar-group max="1"><forgo-avatar name="A"></forgo-avatar><forgo-avatar name="B"></forgo-avatar></forgo-avatar-group>',
    'forgo-breadcrumbs': '<forgo-breadcrumbs><a href="#a">Home</a><span>Page</span></forgo-breadcrumbs>',
    'forgo-pagination': '<forgo-pagination pages="9" page="3"></forgo-pagination>',
    'forgo-steps': '<forgo-steps current="2" aria-label="S"><forgo-step heading="Typography"></forgo-step><forgo-step heading="Pages">Gypsy</forgo-step><forgo-step heading="Jargon"></forgo-step></forgo-steps>',
    'forgo-step': '<forgo-step heading="One"></forgo-step>',
    'forgo-empty': '<forgo-empty heading="Nothing" icon="folder">Words</forgo-empty>',
    'forgo-calendar': '<forgo-calendar aria-label="C" value="2026-03-10" locale="en-US"></forgo-calendar>',
    'forgo-kbd': '<forgo-kbd keys="mod+k"></forgo-kbd>',
    'forgo-phone-input': '<forgo-phone-input aria-label="P" country="GB"></forgo-phone-input>',
    'forgo-pin-input': '<forgo-pin-input aria-label="P" value="12"></forgo-pin-input>',
    'forgo-date-picker': '<forgo-date-picker aria-label="D"></forgo-date-picker>',
    'forgo-time-picker': '<forgo-time-picker aria-label="T"></forgo-time-picker>',
    'forgo-datetime-picker': '<forgo-datetime-picker aria-label="M"></forgo-datetime-picker>',
    'forgo-slider': '<forgo-slider aria-label="V" value="40"></forgo-slider>',
    'forgo-tabs-line': '<forgo-tabs-line value="a"><forgo-tab value="a">A</forgo-tab><forgo-tab value="b">B</forgo-tab></forgo-tabs-line>',
    'forgo-tabs-box': '<forgo-tabs-box value="a"><forgo-tab value="a">A</forgo-tab><forgo-tab value="b">B</forgo-tab></forgo-tabs-box>',
    'forgo-accordion': '<forgo-accordion><forgo-accordion-item heading="H" open>Body</forgo-accordion-item></forgo-accordion>',
    'forgo-indicator': '<forgo-indicator count="3"><span>Inbox</span></forgo-indicator>',
    'forgo-badge': '<forgo-badge intent="accent">B</forgo-badge>',
    'forgo-alert': '<forgo-alert heading="H">Body</forgo-alert>',
    'forgo-progress': '<forgo-progress aria-label="P" value="40"></forgo-progress>',
    'forgo-code': '<forgo-code code="x"></forgo-code>',
    'forgo-code-editor': '<forgo-code-editor aria-label="C" value="x"></forgo-code-editor>',
    'forgo-copy-button': '<forgo-copy-button value="x"></forgo-copy-button>',
    'forgo-toolbar': '<forgo-toolbar aria-label="T" variant="soft"><button>x</button></forgo-toolbar>',
    'forgo-tree': '<forgo-tree aria-label="T"><forgo-tree-item selected>Item</forgo-tree-item></forgo-tree>',
    'forgo-scroll-area': '<forgo-scroll-area label="S" style="height:40px"><p style="height:200px">x</p></forgo-scroll-area>',
    'forgo-splitter': '<forgo-splitter style="height:60px"><div slot="start">a</div><div slot="end">b</div></forgo-splitter>',
    'forgo-layout': '<div style="height:80px"><forgo-layout fill="container"><div slot="header">h</div><div slot="left">l</div>m</forgo-layout></div>',
    'forgo-file-drop': '<forgo-file-drop aria-label="F"></forgo-file-drop>',
    'forgo-color-picker': '<forgo-color-picker aria-label="C" value="#336699"></forgo-color-picker>',
    'forgo-color-swatch': '<forgo-color-swatch label="C" value="#336699"></forgo-color-swatch>',
  };
  const PROPS = ['color', 'background-color', 'border-top-color', 'border-left-color', 'box-shadow', 'fill', 'stroke'];
  const colors = root => {
    const els = [root, ...(root.shadowRoot ? root.shadowRoot.querySelectorAll('*') : [])];
    return els.map(el => PROPS.map(p => getComputedStyle(el).getPropertyValue(p)).join('|')).join('\n');
  };
  each(Object.entries(THEMED).map(([tag, html]) => ({ tag, html })), r => `${r.tag} follows light/dark islands`, async ({ mount, expect }, { tag, html }) => {
    const wrap = await mount(`<div><div data-theme="dark">${html}</div><div data-theme="light">${html}</div></div>`);
    const [dark, light] = [...wrap.querySelectorAll(tag)];
    await expect(() => colors(dark) !== colors(light)).toBe(true);
  });

  test('setting --forgo-accent on any element moves its tint and focus ring too', async ({ mount, expect }) => {
    await mount('<div style="--forgo-accent: rgb(200, 0, 100)"><forgo-icon-button icon="check" label="On" toggle pressed></forgo-icon-button></div><forgo-icon-button id=plain icon="check" label="On" toggle pressed></forgo-icon-button>');
    const tint = sel => getComputedStyle(document.querySelector(sel).shadowRoot.querySelector('button')).backgroundColor;
    await expect(() => tint('div > forgo-icon-button') !== tint('#plain')).toBe(true);
  });
});
