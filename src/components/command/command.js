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
 * @attr {boolean} open - Open (set it, or use show() / hide()).
 * @prop {Function|null} source - (query, { signal, limit }) → options | Promise<options>; replaces the options in the page. Each: { value, label, description, group, href, disabled }.
 * @prop {string} shortcutLabel - The shortcut as people read it: "⌘K". Read-only.
 * @prop {boolean} open - Open.
 * @method setOptions(options) - Replace the options.
 * @method show() - Open.
 * @method hide() - Close.
 * @method toggle(force?) - Open or close.
 * @event open - Opened (doesn't bubble).
 * @event close - Closed (doesn't bubble).
 * @event pick - An option was chosen (cancelable; detail { value, option, newTab }).
 * @slot footer - Under the list: hints, a setting.
 * @csspart dialog - The palette.
 * @csspart field - The text field.
 * @csspart list - The options.
 * @csspart group - A group's heading.
 * @csspart option - An option.
 * @csspart description - An option's second line.
 * @csspart message - "Nothing found", "Searching…".
 * @csspart footer - Under the list.
 * @cssstate slot-footer - It has a footer.
 */
import { ForgoBase, css } from '../base.js';
import { renderIcon } from '../icon/registry.js';
import { popupApi, openAttribute, openOnConnect } from '../../shared/popup.js';
import { readOptions, observeOptions } from '../../shared/options.js';
import { OptionQuery, normalizeOptions, matchRange } from '../../shared/option-query.js';
import { matchContent, matchStyles } from '../../shared/match.js';
import { parseShortcut, matchesShortcut, shortcutLabel } from '../../shared/shortcut.js';
import { sendCommand } from '../../shared/commands.js';
import { lockScroll } from '../../shared/scroll-lock.js';
import { nextIndex } from '../../shared/list-keys.js';
import { trackSlots } from '../../shared/slots.js';
import { uid } from '../../shared/ids.js';
import { wrapTab } from '../../shared/tabbables.js';
import { overlay, shadow } from '../../shared/look.js';
import { fieldLine, onLine, panelPad, radiusBox, space, within } from '../../shared/shape.js';
import { edge, panel, popup, row, rowStyles } from '../../shared/kinds.js';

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
  .top::before { ${fieldLine('calc(var(--forgo-control-h, 32px) * 1.6)')} font-size: var(--forgo-command-font-size, var(--forgo-font-size-base, 1rem)); margin-inline-end: calc(-1 * ${space(10)}); }
  .field { flex: 1; min-width: 0; ${onLine} height: calc(var(--forgo-control-h, 32px) * 1.6); padding: 0; border: 0; outline: none; background: none; color: var(--forgo-fg, light-dark(#18181b, #fafafa)); font: inherit; font-size: var(--forgo-command-font-size, var(--forgo-font-size-base, 1rem)); }
  .field::placeholder { color: var(--forgo-fg-muted, light-dark(#66666f, #8a8a94)); }
  .field::-webkit-search-cancel-button { display: none; }
  .list { flex: 1; min-height: 0; overflow-y: auto; overscroll-behavior: contain; padding: ${space(6)}; scroll-padding: var(--forgo-control-h, 32px) ${space(6)}; }
  .list:empty { display: none; }
  .group { padding: ${space(10)} ${space(10)} ${space(4)}; font-size: var(--forgo-font-size-xs, 0.8125rem); font-weight: var(--forgo-weight-strong, 600); color: var(--forgo-fg-muted, light-dark(#66666f, #8a8a94)); }
  .option { display: flex; align-items: baseline; gap: ${space(12)}; padding: ${space(8)} ${space(10)}; border-radius: min(${radiusBox}, ${within(space(6), RADIUS)}); font-size: var(--forgo-font-size-sm, 0.875rem); cursor: pointer; }
  ${rowStyles('.option', { highlighted: '.option[aria-selected="true"]', selected: '.option[aria-current]', hover: false })}
  .option[aria-selected="true"] { background: var(--forgo-command-option-bg-highlighted, ${row.bgHighlighted}); }
  .option[aria-disabled="true"] { opacity: var(--forgo-disabled-opacity, 0.5); cursor: var(--forgo-disabled-cursor, not-allowed); }
  .option .match-text { flex: none; max-width: 70%; }
  .description { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; text-align: end; font-size: var(--forgo-font-size-xs, 0.8125rem); color: var(--forgo-fg-2, light-dark(#52525b, #a1a1aa)); }
  .message { margin: 0; padding: ${space(26)} ${space(16)}; text-align: center; font-size: var(--forgo-font-size-sm, 0.875rem); color: var(--forgo-fg-2, light-dark(#52525b, #a1a1aa)); }
  .message:empty { display: none; }
  .footer { display: none; padding: ${space(8)} ${panelPad(space(16), RADIUS)}; border-top: var(--forgo-border-width, 1px) solid var(--forgo-command-border, var(--forgo-border, light-dark(#e0e0e4, #27272a))); font-size: var(--forgo-font-size-xs, 0.8125rem); color: var(--forgo-fg-2, light-dark(#52525b, #a1a1aa)); }
  :host(:state(slot-footer)) .footer { display: block; }
`;

export class ForgoCommand extends ForgoBase {
  static observedAttributes = ['shortcut', 'placeholder', 'label', 'limit', 'debounce', 'open'];

  constructor() {
    super();
    const id = uid('cmd');
    const root = this.createShadow([matchStyles, styles]);
    root.innerHTML = // tenet-ok: static template; only the internal id is interpolated
      `<dialog part="dialog"><div class="top">${renderIcon('search')}<input class="field" part="field" type="search" role="combobox" aria-expanded="true" aria-autocomplete="list" ` +
      `aria-controls="${id}" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="go"></div>` +
      `<div class="list" part="list" role="listbox" id="${id}" tabindex="-1"></div><p class="message" part="message" role="status"></p>` +
      `<div class="footer" part="footer"><slot name="footer"></slot></div></dialog>`;
    [this._dialog, this._field, this._list, this._message] = ['dialog', '.field', '.list', '.message'].map(s => root.querySelector(s));
    this._internals = this.attachInternals();
    trackSlots(this, this._internals);
    this._id = id;
    this._options = null;                 // from code; else the page's
    this._shown = [];
    this._index = -1;
    this._query = new OptionQuery({ options: () => this._options ?? this._own(), debounce: 150, limit: 50, onResult: r => this._render(r) });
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
    this._shortcut = e => { if (!e.defaultPrevented && matchesShortcut(e, parseShortcut(this.getAttribute('shortcut') ?? 'mod+k'))) { e.preventDefault(); this.toggle(); } };
  }

  connectedCallback() {
    this._stop = observeOptions(this, () => { if (this.open && !this._options) this._ask(); });
    window.addEventListener('keydown', this._shortcut);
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
    for (const el of [this._dialog, this._field, this._list]) el.setAttribute('aria-label', this.getAttribute('label') ?? 'Search');
    const number = (name, usual) => { const v = parseFloat(this.getAttribute(name)); return Number.isFinite(v) ? v : usual; };
    this._query.limit = number('limit', 50);
    this._query.debounce = number('debounce', 150);
  }

  _own() { return readOptions(this).map(o => ({ ...o, href: o.el.getAttribute('href') })); }

  get shortcutLabel() { return shortcutLabel(parseShortcut(this.getAttribute('shortcut') ?? 'mod+k')); }
  get source() { return this._query.source; }
  set source(fn) { this._query.source = typeof fn === 'function' ? fn : null; if (this.open) this._ask(true); }
  setOptions(options) { this._options = normalizeOptions(options); if (this.open) this._ask(true); }

  show() {
    if (this.open || !this.isConnected) return;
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

  _ask(immediate = false) { this._query.run(this._field.value, { immediate }); }

  _render({ query, items, loading, error }) {
    if (loading) { if (!this._shown.length) this._message.textContent = 'Searching…'; return; }
    /* groups in the order of their best match, each kept together */
    const groups = new Map();
    for (const o of items) { const g = o.group || ''; if (!groups.has(g)) groups.set(g, []); groups.get(g).push(o); }
    this._shown = [...groups.values()].flat();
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
    this._list.scrollTop = 0;
    this._message.textContent = error ? 'Something went wrong. Try again.' : items.length ? '' : 'Nothing found.';
    this._mark(this._shown.findIndex(o => !o.disabled));
  }

  _row(option, i, query) {
    const row = Object.assign(document.createElement('div'), { className: 'option', id: `${this._id}-${i}` });
    row.setAttribute('part', 'option');
    row.setAttribute('role', 'option');
    if (option.disabled) row.setAttribute('aria-disabled', 'true');
    row.append(matchContent(option.label, matchRange(option.label, query)));
    if (option.description) {
      const more = Object.assign(document.createElement('span'), { className: 'description', textContent: option.description });
      more.setAttribute('part', 'description');
      row.append(more);
    }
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
      this.hide();
    }
  }

  _pick(option, e) {
    if (option.disabled) return;
    const newTab = !!(e.metaKey || e.ctrlKey);
    this.hide();
    const event = new CustomEvent('pick', { bubbles: true, cancelable: true, detail: { value: option.value, option, newTab } });
    if (!this.dispatchEvent(event)) return;
    if (option.href) { if (newTab) window.open(option.href, '_blank', 'noopener'); else window.location.assign(option.href); }
    else if (option.el) sendCommand(option.el);
  }
}

popupApi(ForgoCommand, el => el._dialog.open);
customElements.define('forgo-command', ForgoCommand);
