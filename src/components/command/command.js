/**
 * A command palette: press a shortcut, type a few letters, go.
 *
 *   <forgo-command placeholder="Search…">
 *     <optgroup label="Pages">
 *       <option href="/orders">Orders</option>
 *     </optgroup>
 *     <option commandfor="settings" command="--show" description="Name, email, password">Settings</option>
 *   </forgo-command>
 *   palette.addEventListener('pick', e => run(e.detail.value));
 *   palette.source = async (query, { signal }) => results;
 *
 * Opens with ⌘K (Ctrl+K on Windows and Linux) unless `shortcut` says otherwise;
 * a button can open it with commandfor. Picking an option fires `pick`; unless
 * that's prevented, one with an `href` goes there and one with a `commandfor`
 * sends its command. ⌘ or Ctrl with Enter opens an href in a new tab.
 *
 * An option can also have:
 *   icon="cart"                 before its name
 *   shortcut="mod+shift+n"      after it; the key works while the palette is closed, too
 *   keywords="dark light"       other words that find it. First letters do as well: "so" finds "Ship orders"
 *   list="themes"               the id of a <datalist> with more options, which it opens in here.
 *                               Backspace in the empty field, or Escape, goes back
 *
 *   <option list="themes">Change theme…</option>
 *   <datalist id="themes"><option>Midnight</option><option>Porcelain</option></datalist>
 *
 * Built on the native <dialog>: the page behind is inert, focus stays in the
 * field (aria-activedescendant follows the arrows) and returns when it closes.
 * Options match case- and accent-insensitively, the best first, and stay in
 * their groups.
 *
 * @tag forgo-command
 * @attr {string} [shortcut=mod+k] - The key that opens it: "mod+k" (⌘ on a Mac, Ctrl elsewhere), "/", "ctrl+shift+p"… or "none".
 * @attr {string} [placeholder=Search…] - Placeholder text.
 * @attr {string} [label=Search] - Its accessible name.
 * @attr {number} [limit=50] - Most options shown at once.
 * @attr {number} [debounce=150] - Delay (ms) before asking a source.
 * @attr {string} recent - Shows what was picked last first. With a name, also after the page is loaded again (kept in the browser under it).
 * @attr {string} [recent-label=Recent] - The heading above those.
 * @attr {'replace'|'add'} [source-mode=replace] - What a source's options do to the ones in the page: take their place, or come after them when they arrive.
 * @attr {boolean} open - Open (set it, or use show() / hide()).
 * @prop {Function|null} source - (query, { signal, limit }) → options | Promise<options>; see source-mode. Each: { value, label, description, group, href, disabled, icon, keywords, list } (list: options, or a function that finds them).
 * @prop {string} shortcutLabel - The shortcut as people read it: "⌘K". Read-only.
 * @prop {boolean} open - Open.
 * @method setOptions(options) - Replace the options.
 * @method show() - Open.
 * @method hide() - Close.
 * @method toggle(force?) - Open or close.
 * @event open - Opened (doesn't bubble).
 * @event close - Closed (doesn't bubble).
 * @event pick - An option was chosen (cancelable; detail { value, option, newTab, path }: path is the options that led to it, from list to list).
 * @slot footer - Under the list: hints, a setting.
 * @csspart dialog - The palette.
 * @csspart field - The text field.
 * @csspart level - Before the field, the list you're in; it goes back.
 * @csspart list - The options.
 * @csspart group - A group's heading.
 * @csspart option - An option.
 * @csspart icon - An option's icon.
 * @csspart description - An option's second line.
 * @csspart shortcut - An option's keys.
 * @csspart message - "Nothing found", "Searching…".
 * @csspart footer - Under the list.
 * @cssstate slot-footer - It has a footer.
 */
import { ForgoBase, css } from '../base.js';
import { drawIcon } from '../icon/draw.js';
import { renderIcon } from '../icon/registry.js';
import { popupApi, openAttribute, openOnConnect } from '../../shared/popup.js';
import { readOptions, observeOptions } from '../../shared/options.js';
import { OptionQuery, normalizeOptions, matchRange } from '../../shared/option-query.js';
import { matchContent, matchStyles } from '../../shared/match.js';
import { announce, liveRegion } from '../../shared/announce.js';
import { ariaShortcut, matchesShortcut, parseShortcut, shortcutKeys, shortcutLabel } from '../../shared/shortcut.js';
import { sendCommand } from '../../shared/commands.js';
import { lockScroll } from '../../shared/scroll-lock.js';
import { nextIndex } from '../../shared/list-keys.js';
import { trackSlots } from '../../shared/slots.js';
import { uid } from '../../shared/ids.js';
import { wrapTab } from '../../shared/tabbables.js';
import { overlay, shadow } from '../../shared/look.js';
import { fieldLine, onLine, panelPad, radiusBox, space, within } from '../../shared/shape.js';
import { edge, kbdStyles, panel, popup, row, rowStyles } from '../../shared/kinds.js';
import { spinnerStyles } from '../../shared/spinner.js';

const RADIUS = 'var(--forgo-command-radius, calc(var(--forgo-radius-panel, 4px) + 4px))';
const styles = css`
  :host { display: contents; }
  dialog {
    box-sizing: border-box; width: min(var(--forgo-command-width, 600px), 100vw - 24px); max-height: min(560px, 100dvh - 24px - var(--forgo-command-top, 12dvh));
    margin: var(--forgo-command-top, 12dvh) auto auto; padding: 0; flex-direction: column; overflow: hidden;
    background: var(--forgo-command-bg, ${popup.bg}); backdrop-filter: ${popup.backdrop}; color: var(--forgo-fg, light-dark(#18181b, #fafafa));
    border: 0 solid var(--forgo-command-border, ${panel.border}); ${edge(panel)}
    border-radius: ${RADIUS}; box-shadow: var(--forgo-command-shadow, ${shadow.lg});
    font-family: var(--forgo-font-sans, "Inter", system-ui, -apple-system, sans-serif);
  }
  dialog[open] { display: flex; }
  dialog::backdrop { background: var(--forgo-command-backdrop, ${overlay}); }
  .top { display: flex; align-items: center; gap: ${space(10)}; padding: 0 ${panelPad(space(16), RADIUS)}; border-bottom: var(--forgo-border-width, 1px) solid var(--forgo-command-border, var(--forgo-border, light-dark(#e0e0e4, #27272a))); color: var(--forgo-fg-muted, light-dark(#66666f, #8a8a94)); }
  .top svg { width: 18px; height: 18px; flex: none; }
  .top::before { ${fieldLine('calc(var(--forgo-control-h, 32px) * 1.6)')} font-size: var(--forgo-command-font-size, var(--forgo-font-size-base, max(1rem, 16px))); margin-inline-end: calc(-1 * ${space(10)}); }
  .field { flex: 1; min-width: 0; ${onLine} height: calc(var(--forgo-control-h, 32px) * 1.6); padding: 0; border: 0; outline: none; background: none; color: var(--forgo-fg, light-dark(#18181b, #fafafa)); font: inherit; font-size: var(--forgo-command-font-size, var(--forgo-font-size-base, max(1rem, 16px))); }
  .field::placeholder { color: var(--forgo-fg-muted, light-dark(#66666f, #8a8a94)); }
  .field::-webkit-search-cancel-button { display: none; }
  .level {
    display: inline-flex; align-items: center; gap: ${space(4)}; flex: none; max-width: 45%; margin: 0; padding: ${space(3)} ${space(8)} ${space(3)} ${space(4)}; border: 0; border-radius: ${radiusBox}; cursor: pointer;
    background: var(--forgo-command-level-bg, var(--forgo-surface-raised, light-dark(#e7e7ea, #232329))); color: var(--forgo-command-level-fg, var(--forgo-fg, light-dark(#18181b, #fafafa))); font: inherit; font-size: var(--forgo-font-size-sm, max(0.875rem, 14px)); line-height: 1.4;
  }
  .level[hidden] { display: none; }
  .level span { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .top .level svg { width: 14px; height: 14px; }
  .level:dir(rtl) svg, .into:dir(rtl) svg { scale: -1 1; }
  ${spinnerStyles('.busy')}
  .busy { font-size: 16px; }
  dialog:not([aria-busy="true"]) .busy { display: none; }
  .list { flex: 1; min-height: 0; overflow-y: auto; overscroll-behavior: contain; padding: ${space(6)}; scroll-padding: var(--forgo-control-h, 32px) ${space(6)}; }
  .list:empty { display: none; }
  .group { padding: ${space(10)} ${space(10)} ${space(4)}; font-size: var(--forgo-font-size-xs, max(0.8125rem, 13px)); font-weight: var(--forgo-weight-strong, 600); color: var(--forgo-fg-muted, light-dark(#66666f, #8a8a94)); }
  .option { display: flex; align-items: baseline; gap: ${space(12)}; padding: ${space(8)} ${space(10)}; border-radius: min(${radiusBox}, ${within(space(6), RADIUS)}); font-size: var(--forgo-font-size-sm, max(0.875rem, 14px)); cursor: pointer; line-height: 1.4; }
  ${rowStyles('.option', { highlighted: '.option[aria-selected="true"]', selected: '.option[aria-current]', hover: false })}
  .option[aria-selected="true"] { background: var(--forgo-command-option-bg-highlighted, ${row.bgHighlighted}); }
  .option[aria-disabled="true"] { opacity: var(--forgo-disabled-opacity, 0.5); cursor: var(--forgo-disabled-cursor, not-allowed); }
  .icon { flex: none; align-self: center; width: 16px; height: 16px; line-height: 0; color: var(--forgo-command-icon-fg, var(--forgo-fg-muted, light-dark(#66666f, #8a8a94))); }
  .icon svg, .into svg { width: 16px; height: 16px; }
  .into { flex: none; align-self: center; line-height: 0; margin-inline-start: auto; opacity: 0.7; }
  .keys { flex: none; margin-inline-start: auto; display: flex; gap: ${space(3)}; }
  .description ~ :is(.keys, .into) { margin-inline-start: 0; }
  ${kbdStyles('kbd')}
  .option .match-text { flex: 0 1 auto; min-width: 0; max-width: 70%; }
  .description { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; text-align: end; line-height: 1; padding-block: 0.1em; font-size: var(--forgo-font-size-xs, max(0.8125rem, 13px)); color: var(--forgo-fg-2, light-dark(#52525b, #a1a1aa)); }
  .message { margin: 0; padding: ${space(26)} ${space(16)}; text-align: center; font-size: var(--forgo-font-size-sm, max(0.875rem, 14px)); color: var(--forgo-fg-2, light-dark(#52525b, #a1a1aa)); }
  .message:empty { display: none; }
  .footer { display: none; padding: ${space(8)} ${panelPad(space(16), RADIUS)}; border-top: var(--forgo-border-width, 1px) solid var(--forgo-command-border, var(--forgo-border, light-dark(#e0e0e4, #27272a))); font-size: var(--forgo-font-size-xs, max(0.8125rem, 13px)); color: var(--forgo-fg-2, light-dark(#52525b, #a1a1aa)); }
  :host(:state(slot-footer)) .footer { display: block; }
`;

export class ForgoCommand extends ForgoBase {
  static observedAttributes = ['shortcut', 'placeholder', 'label', 'limit', 'debounce', 'recent', 'source-mode', 'open'];

  constructor() {
    super();
    const id = uid('cmd');
    const root = this.createShadow([matchStyles, styles]);
    root.innerHTML = // tenet-ok: static template; only the internal id is interpolated
      `<dialog part="dialog"><div class="top">${renderIcon('search')}<button class="level" part="level" type="button" tabindex="-1" hidden>${renderIcon('chevron-left')}<span></span></button><input class="field" part="field" type="search" role="combobox" aria-expanded="true" aria-autocomplete="list" ` +
      `aria-controls="${id}" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="go"><span class="busy" aria-hidden="true"></span></div>` +
      `<div class="list" part="list" role="listbox" id="${id}" tabindex="-1"></div><p class="message" part="message" role="status"></p>` +
      `<div class="footer" part="footer"><slot name="footer"></slot></div></dialog>`;
    [this._dialog, this._field, this._list, this._message, this._level] = ['dialog', '.field', '.list', '.message', '.level'].map(s => root.querySelector(s));
    this._internals = this.attachInternals();
    trackSlots(this, this._internals);
    this._id = id;
    this._options = null;                 // from code; else the page's
    this._source = null;
    this._levels = [];                    // the lists gone into: { option, options, source, query, title }
    this._live = liveRegion(this._dialog);
    this._shown = [];
    this._index = -1;
    this._query = new OptionQuery({ options: () => this._here(), debounce: 150, limit: 50, onResult: r => this._render(r) });
    this._level.addEventListener('mousedown', e => e.preventDefault());      // the focus stays in the field
    this._level.addEventListener('click', () => this._back());
    this._field.addEventListener('input', () => this._ask());
    this._field.addEventListener('keydown', e => this._key(e));
    this._dialog.addEventListener('keydown', e => wrapTab(e, this._dialog));
    this._dialog.addEventListener('close', () => this._closed());
    /* a click outside lands on the dialog itself, beyond its box */
    this._dialog.addEventListener('click', e => {
      if (e.target !== this._dialog) return;
      const r = this._dialog.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) this.hide();
    });
    this._shortcut = e => { if (!e.defaultPrevented && matchesShortcut(e, parseShortcut(this.getAttribute('shortcut') ?? 'mod+k'))) { e.preventDefault(); this.toggle(); return; }
      if (e.defaultPrevented || !(e.key?.length)) return;
      const keyed = this._keyed ??= (this._options ?? this._own()).filter(o => o.shortcut && !o.disabled).map(o => [o, parseShortcut(o.shortcut)]);
      const hit = keyed.find(([, s]) => matchesShortcut(e, s))?.[0];
      if (!hit) return;
      e.preventDefault();
      if (hit.list) this.show();
      this._pick(hit, {});
    };
  }

  connectedCallback() {
    this._stop = observeOptions(this, () => { this._keyed = null; if (this.open && !this._options) this._ask(); });
    window.addEventListener('keydown', this._shortcut);
    this._keyed = null;
    this._sync();
    openOnConnect(this);
  }

  disconnectedCallback() {
    this._stop?.();
    window.removeEventListener('keydown', this._shortcut);
    this._query.cancel();
    if (this._dialog.open) this._dialog.close();
    this._closed();
  }

  attributeChangedCallback(name) { if (!openAttribute(this, name)) this._sync(); }

  _sync() {
    this._field.placeholder = this.getAttribute('placeholder') ?? 'Search…';
    this._names();
    this._query.add = this.getAttribute('source-mode') === 'add';
    const number = (name, usual) => { const v = parseFloat(this.getAttribute(name)); return Number.isFinite(v) ? v : usual; };
    this._query.limit = number('limit', 50);
    this._query.debounce = number('debounce', 150);
  }

  _names() {
    const at = this._levels.at(-1);
    for (const el of [this._dialog, this._field, this._list]) el.setAttribute('aria-label', at?.title ?? this.getAttribute('label') ?? 'Search');
    this._level.hidden = !at;
    this._level.lastElementChild.textContent = at?.title ?? '';
    this._level.setAttribute('aria-label', at ? `Back from ${at.title}` : '');
  }

  _own(host = this) { return readOptions(host).map(o => ({ ...o, ...Object.fromEntries(['href', 'icon', 'shortcut', 'list'].map(a => [a, o.el.getAttribute(a)])) })); }

  /* the options of the list you're in; in the first one, what was picked lately leads, so it also wins a tie */
  _here() {
    const at = this._levels.at(-1);
    if (at) return at.options();
    const all = this._options ?? this._own(), late = this._recent();
    if (!late.length) return all;
    const known = new Map(all.map(o => [o.value, o])), first = late.map(v => known.get(v)).filter(Boolean);
    return [...first, ...all.filter(o => !first.includes(o))];
  }

  _recent() {
    const name = this.getAttribute('recent');
    if (name == null) return [];
    if (!this._late) { this._late = []; if (name) try { const kept = JSON.parse(localStorage.getItem(`forgo-command:${name}`)); if (Array.isArray(kept)) this._late = kept.map(String); } catch { /* no storage here, or not ours */ } }
    return this._late;
  }
  _remember(option) {
    const name = this.getAttribute('recent');
    if (name == null) return;
    this._late = [option.value, ...this._recent().filter(v => v !== option.value)].slice(0, 5);
    if (name) try { localStorage.setItem(`forgo-command:${name}`, JSON.stringify(this._late)); } catch { /* private window, or full */ }
  }

  /* into an option's own list, and back */
  _into(option) {
    const { list } = option, find = () => this.getRootNode().getElementById?.(list) ?? document.getElementById(list);
    if (typeof list === 'string' && !find()) { console.warn(`forgo-command: no <datalist id="${list}">`); return; }
    this._levels.push({
      option, query: this._field.value, title: option.label.replace(/\s*(…|\.{3})$/, ''),
      source: typeof list === 'function' ? list : null,
      options: typeof list === 'string' ? () => this._own(find()) : Array.isArray(list) ? () => normalizeOptions(list) : () => [],
    });
    this._move('');
  }
  _back() {
    const left = this._levels.pop();
    if (!left) return;
    this._move(left.query);
    this._mark(Math.max(0, this._shown.findIndex(o => o.value === left.option.value)));
  }
  _move(query) {
    this._field.value = query;
    this._field.focus();
    this._query.source = this._levels.length ? this._levels.at(-1).source : this._source;
    this._names();
    this._chosen = null;
    this._shown = [];
    announce(this._live, this._levels.at(-1)?.title ?? this.getAttribute('label') ?? 'Search');
    this._ask(true);
  }

  get shortcutLabel() { return shortcutLabel(parseShortcut(this.getAttribute('shortcut') ?? 'mod+k')); }
  get source() { return this._source; }
  set source(fn) { this._source = typeof fn === 'function' ? fn : null; if (!this._levels.length) this._query.source = this._source; if (this.open) this._ask(true); }
  setOptions(options) { this._options = normalizeOptions(options); this._keyed = null; if (this.open) this._ask(true); }

  show() {
    if (this.open || !this.isConnected) return;
    this._levels = [];
    this._query.source = this._source;
    this._chosen = null;
    this._names();
    this._field.value = '';
    this._pointer = null;
    this._dialog.showModal();
    this._release = lockScroll();
    this.setAttribute('open', '');
    this._ask(true);
    this._field.focus();
    this.dispatchEvent(new Event('open'));
  }

  hide() { if (this.open) this._dialog.close(); }

  _closed() {
    if (this._dialog.open || !this._release) return;
    this._release();
    this._release = null;
    this._query.cancel();
    this.removeAttribute('open');
    this.dispatchEvent(new Event('close'));
  }

  _ask(immediate = false) { this._chosen = null; this._query.run(this._field.value, { immediate }); }

  _render({ query, items, loading, error }) {
    this._dialog.setAttribute('aria-busy', String(!!loading));
    if (loading && !items.length) { if (!this._shown.length || this._query.add) { this._shown = []; this._list.replaceChildren(); this._mark(-1); this._message.textContent = 'Searching…'; } return; }
    /* groups in the order of their best match, each kept together */
    const groups = new Map();
    const late = query || this._levels.length ? [] : this._recent();
    const first = late.map(v => items.find(o => o.value === v)).filter(Boolean);      // a source knows nothing of them
    for (const o of [...first, ...items.filter(x => !first.includes(x))]) { const g = late.includes(o.value) ? this.getAttribute('recent-label') ?? 'Recent' : o.group || ''; if (!groups.has(g)) groups.set(g, []); groups.get(g).push(o); }
    this._shown = [...groups.values()].flat();
    this._icons = this._shown.some(o => o.icon);
    const kept = this._shown.findIndex(o => o.value === this._chosen), scrolled = this._list.scrollTop;
    let i = 0;
    const nodes = [];
    for (const [name, options] of groups) {
      const box = document.createElement('div');
      if (name) {
        const heading = Object.assign(document.createElement('div'), { className: 'group', id: `${this._id}-g${nodes.length}`, textContent: name });
        heading.setAttribute('part', 'group');
        box.setAttribute('role', 'group');
        box.setAttribute('aria-labelledby', heading.id);
        box.append(heading);
      }
      for (const o of options) box.append(this._row(o, i++, query));
      nodes.push(box);
    }
    this._list.replaceChildren(...nodes);
    this._list.scrollTop = kept >= 0 ? scrolled : 0;
    this._message.textContent = error && !items.length ? 'Something went wrong. Try again.' : items.length ? '' : 'Nothing found.';
    this._mark(kept >= 0 ? kept : this._shown.findIndex(o => !o.disabled));       // more came: stay on the one you're at
  }

  _row(option, i, query) {
    const row = Object.assign(document.createElement('div'), { className: 'option', id: `${this._id}-${i}` });
    row.setAttribute('part', 'option');
    row.setAttribute('role', 'option');
    if (option.disabled) row.setAttribute('aria-disabled', 'true');
    const span = name => Object.assign(document.createElement('span'), { className: name });
    if (this._icons) { const icon = span('icon'); icon.setAttribute('part', 'icon'); icon.setAttribute('aria-hidden', 'true'); if (option.icon) drawIcon(icon, option.icon); row.append(icon); }
    row.append(matchContent(option.label, matchRange(option.label, query)));
    if (option.description) {
      const more = Object.assign(span('description'), { textContent: option.description });
      more.setAttribute('part', 'description');
      row.append(more);
    }
    const keys = option.shortcut && parseShortcut(option.shortcut);
    if (keys) {
      const caps = span('keys');
      caps.setAttribute('part', 'shortcut');
      caps.setAttribute('aria-hidden', 'true');
      caps.append(...shortcutKeys(keys).map(({ cap }) => Object.assign(document.createElement('kbd'), { textContent: cap })));
      row.setAttribute('aria-keyshortcuts', ariaShortcut(keys));
      row.append(caps);
    }
    if (option.list) { const into = span('into'); into.innerHTML = renderIcon('chevron-right'); row.append(into); } // tenet-ok: registry SVG
    row.addEventListener('mousemove', e => { if (this._moved(e) && this._index !== i && !option.disabled) this._mark(i); });
    row.addEventListener('mousedown', e => e.preventDefault());
    row.addEventListener('click', e => this._pick(option, e));
    return row;
  }

  /* browsers report a move when the list changes under a resting pointer: only one that went somewhere counts */
  _moved({ clientX: x, clientY: y }) {
    const was = this._pointer;
    this._pointer = { x, y };
    return !!was && (was.x !== x || was.y !== y);
  }

  _mark(i) {
    this._list.querySelector('[aria-selected="true"]')?.setAttribute('aria-selected', 'false');
    this._index = i;
    this._chosen = this._shown[i]?.value ?? null;
    const row = i < 0 ? null : this._list.querySelector(`#${this._id}-${i}`);
    if (row) { row.setAttribute('aria-selected', 'true'); row.scrollIntoView({ block: 'nearest' }); this._field.setAttribute('aria-activedescendant', row.id); } else this._field.removeAttribute('aria-activedescendant');
  }

  _key(e) {
    if (e.isComposing) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      const i = nextIndex(e.key, this._shown.length, this._index, { orientation: 'vertical', isDisabled: k => !!this._shown[k].disabled });
      if (i >= 0) this._mark(i);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (this._index >= 0) this._pick(this._shown[this._index], e);
    } else if (e.key === 'Escape') {
      e.preventDefault();                 // a search field would only clear itself
      if (this._levels.length) this._back(); else this.hide();
    } else if (e.key === 'Backspace' && !this._field.value && this._levels.length) {
      e.preventDefault();
      this._back();
    }
  }

  _pick(option, e) {
    if (option.disabled) return;
    if (option.list) { this._into(option); return; }
    const path = this._levels.map(l => l.option);
    if (!path.length) this._remember(option);
    const newTab = !!(e.metaKey || e.ctrlKey);
    this.hide();
    const event = new CustomEvent('pick', { bubbles: true, cancelable: true, detail: { value: option.value, option, newTab, path } });
    if (!this.dispatchEvent(event)) return;
    if (option.href) { if (newTab) window.open(option.href, '_blank', 'noopener'); else window.location.assign(option.href); }
    else if (option.el) sendCommand(option.el);
  }
}

popupApi(ForgoCommand, el => el._dialog.open);
customElements.define('forgo-command', ForgoCommand);
