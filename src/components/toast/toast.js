/**
 * Short messages at the edge of the window that go away by themselves.
 *
 *   ForgoToast.ok('Saved');
 *   ForgoToast.err('That didn’t save');
 *   ForgoToast.show('Album deleted', { action: 'Undo', onAction: restore });
 *
 *   const saving = ForgoToast.show('Saving…', { loading: true });
 *   saving.update('Saved', { intent: 'success' });
 *
 * That's all it takes: the first call puts a <forgo-toast> in the page. Write one yourself to say
 * where they appear and how long they stay:
 *   <forgo-toast placement="bottom" duration="5000"></forgo-toast>
 *
 * Options: intent, heading, icon (a name, or "none"), duration (ms; 0 stays), loading, action (a
 * button's text) with onAction, placement of the element made for you. What you get back has
 * update(text, options), close(), element, and closed: a promise of why it went ("time", "action",
 * "closed").
 *
 * Read out by screen readers when there's a pause; at once for danger and warn. The clock stops while
 * the pointer or the focus is on one, and while the page is in the background. F8 goes to the
 * newest; Escape closes it and goes back. While a modal is open they show inside it, or nobody
 * could reach them, and move to the page when it closes.
 *
 * @tag forgo-toast
 * @attr {'top-start'|'top'|'top-end'|'bottom-start'|'bottom'|'bottom-end'} [placement=top-end] - Where in the window.
 * @attr {number} duration - How long each stays, in milliseconds; 0 until it's closed (default: 3 seconds, or 8 with an action, danger or warn).
 * @attr {number} [max=5] - More than this, and the oldest leaves. Those that stay until closed don't.
 * @attr {string} [shortcut=f8] - The key that goes to the newest, or "none".
 * @attr {string} [label=Notifications] - The name of the region.
 * @method show(text, options?) - Show one here. Also ForgoToast.show(), from anywhere; ok() and err() are success and danger.
 * @method clear() - Close all of them.
 * @command --clear - Close all of them.
 * @csspart toast - One message.
 * @csspart icon - Its icon.
 * @csspart heading - Its heading.
 * @csspart text - What it says.
 * @csspart action - Its button.
 * @csspart close - The × button.
 */
import { ForgoBase, css } from '../base.js';
import { renderIcon } from '../icon/registry.js';
import { acceptCommands } from '../../shared/commands.js';
import { flatAncestors } from '../../shared/flat-tree.js';
import { INTENTS, focusRing, line, shadow, text as inked } from '../../shared/look.js';
import { buttonStyles, edge, iconButtonStyles, popup } from '../../shared/kinds.js';
import { panelPad, space } from '../../shared/shape.js';
import { matchesShortcut, parseShortcut } from '../../shared/shortcut.js';
import { spinnerStyles } from '../../shared/spinner.js';
import { deepActive, neighborTabbable } from '../../shared/tabbables.js';
import { focusIsWithin } from '../../shared/trigger.js';
import { uid } from '../../shared/ids.js';

const ICONS = { success: 'check-circle', warn: 'alert-triangle', danger: 'x-circle' };
const SHORT = 3000, LONG = 8000, EDGE = 'var(--forgo-toast-inset, var(--forgo-space-5, 20px))', RADIUS = 'var(--forgo-toast-radius, var(--forgo-radius-panel, 4px))';
const styles = css`
  :host { display: contents; }
  /* in the browser's top layer: over everything, whatever z-index a page uses */
  .stack {
    position: fixed; inset-block: ${EDGE} auto; inset-inline: auto ${EDGE}; margin: 0; padding: 0; border: 0; background: none; color: inherit; overflow: visible; pointer-events: none;
    width: max-content; max-width: min(var(--forgo-toast-max-width, 400px), 100vw - 2 * ${EDGE}); --_from: -10px;
  }
  .stack:popover-open { display: flex; flex-direction: column; align-items: flex-end; gap: var(--forgo-toast-gap, ${space(8)}); }
  :host([placement$="-start"]) .stack { align-items: flex-start; inset-inline: ${EDGE} auto; }
  :host([placement="top"]) .stack, :host([placement="bottom"]) .stack { align-items: center; inset-inline: 0; margin-inline: auto; }
  :host([placement^="bottom"]) .stack { inset-block: auto ${EDGE}; --_from: 10px; }
  .live { display: contents; }

  .toast {
    pointer-events: auto; display: flex; align-items: flex-start; gap: ${space(10)}; box-sizing: border-box; max-width: 100%; min-width: 0;
    padding: ${panelPad(space(10), RADIUS)} ${panelPad(space(12), RADIUS)}; border-radius: ${RADIUS};
    border: 0 solid var(--forgo-toast-border, var(--_line, ${popup.border})); ${edge(popup)}
    background: var(--forgo-toast-bg, ${popup.bg}); backdrop-filter: ${popup.backdrop}; box-shadow: var(--forgo-toast-shadow, ${shadow.lg});
    color: var(--forgo-toast-fg, var(--forgo-fg, light-dark(#18181b, #fafafa))); font-size: var(--forgo-toast-font-size, var(--forgo-font-size-sm, max(0.875rem, 14px))); line-height: 1.45;
    transition: opacity var(--forgo-transition, 150ms ease), translate var(--forgo-transition, 150ms ease);
  }
  @starting-style { .toast { opacity: 0; translate: 0 var(--_from); } }
  .toast.leaving { opacity: 0; translate: 0 var(--_from); pointer-events: none; }
  .toast:focus-visible { ${focusRing()} }
  .icon { flex: none; display: grid; place-items: center; height: 1lh; color: var(--_ink, inherit); }
  .icon svg { width: 16px; height: 16px; }
  .icon:empty { display: none; }
  .words { flex: 1; min-width: 0; overflow-wrap: anywhere; }
  .heading { font-weight: var(--forgo-weight-strong, 600); }
  .heading:empty { display: none; }
  .heading:not(:empty) + .text { color: var(--forgo-fg-2, light-dark(#52525b, #a1a1aa)); }
  /* as high as one line, so its buttons are level with the first one and add no height */
  .side { flex: none; display: flex; align-items: center; gap: ${space(6)}; height: 1lh; }
  ${buttonStyles('.action', { height: 'var(--forgo-control-h-xs, 22px)' })}
  ${iconButtonStyles('.close', { size: 'var(--forgo-control-h-xs, 22px)' })}
  .close { margin-inline: calc(-1 * ${space(2)}) calc(-1 * ${space(4)}); }
  ${spinnerStyles('.ring')}
  ${INTENTS.filter(n => n !== 'neutral').map(n => `.toast.${n} { --_ink: ${inked(n)}; --_line: ${line(n)}; }`).join('\n  ')}
`;

const MESSAGE = document.createElement('template');
MESSAGE.innerHTML = // tenet-ok: static
  '<div class="toast" part="toast" role="group" tabindex="-1" aria-atomic="true"><span class="icon" part="icon" aria-hidden="true"></span>' +
  '<div class="words"><div class="heading" part="heading"></div><div class="text" part="text"></div></div>' +
  `<div class="side"><button class="action" part="action" type="button" hidden></button><button class="close" part="close" type="button" aria-label="Close">${renderIcon('x')}</button></div></div>`;

/** One message: what show() gives back. */
class Message {
  constructor(region, said, options) {
    this.region = region;
    this.options = {};
    this.closed = new Promise(done => { this._done = done; });
    const el = this.element = MESSAGE.content.firstElementChild.cloneNode(true), $ = c => el.querySelector(`.${c}`);
    for (const c of ['icon', 'heading', 'text', 'action']) this[`_${c}`] = $(c);
    this._x = $('close');
    this._text.id = uid('toast');
    el.setAttribute('aria-labelledby', this._text.id);
    this._action.addEventListener('click', () => { const run = this.options.onAction; this.close('action'); run?.(); });
    this._x.addEventListener('click', () => this.close());
    /* one with nothing to choose closes wherever it's pressed, unless someone is selecting its text */
    el.addEventListener('click', e => { if (!this.options.action && !e.target.closest('button') && !String(getSelection())) this.close(); });
    el.addEventListener('keydown', e => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); this.close(); } });
    this._write(said, options);
  }

  _write(said, options = {}) {
    const o = this.options = { ...this.options, ...options }, intent = INTENTS.includes(o.intent) ? o.intent : 'neutral', icon = o.icon === 'none' ? '' : o.icon || ICONS[intent];
    if (said != null) this._text.textContent = said;
    this._heading.textContent = o.heading ?? '';
    this.element.className = `toast ${intent}`;
    if (o.loading) this._icon.replaceChildren(Object.assign(document.createElement('span'), { className: 'ring' })); else this._icon.innerHTML = icon ? renderIcon(icon) : ''; // tenet-ok: registry SVG
    this._action.replaceChildren(Object.assign(document.createElement('span'), { textContent: o.action ?? '' }));
    this._action.hidden = !o.action;
    this.urgent = intent === 'danger' || intent === 'warn';
    const own = o.duration ?? (o.loading ? 0 : null), usual = parseFloat(this.region.getAttribute('duration'));
    this._left = own ?? (Number.isFinite(usual) ? usual : o.action || this.urgent ? LONG : SHORT);
    this.stays = !(this._left > 0);
  }

  /** Say something else in the same place, with a new clock. */
  update(said, options = {}) {
    if (this._gone) return this;
    this.pause();
    this._write(said, { loading: false, duration: undefined, ...options });
    this.region._place(this);
    this.region._clocks();
    return this;
  }

  run() {
    if (this.stays || this._timer || this._gone) return;
    this._since = performance.now();
    this._timer = setTimeout(() => {
      this._timer = 0;
      if (this.region._waits()) this._left = 1000; else this.close('time');      // someone just got to it
    }, Math.max(0, this._left));
  }
  pause() {
    if (!this._timer) return;
    clearTimeout(this._timer);
    this._timer = 0;
    this._left -= performance.now() - this._since;
  }

  close(why = 'closed') {
    if (this._gone) return;
    this.pause();
    this._gone = true;
    this.region._drop(this);
    this._done(why);
  }
}

const regions = new Set();

/* the modal that's open on top, if any: the focus is in it, else it's what a press anywhere would reach */
function openModal() {
  const modal = el => el && [el, ...flatAncestors(el)].find(n => n.localName === 'dialog' && n.matches(':modal'));
  let at = document.elementFromPoint(1, 1);
  while (at?.shadowRoot?.elementFromPoint(1, 1) && at.shadowRoot.elementFromPoint(1, 1) !== at) at = at.shadowRoot.elementFromPoint(1, 1);
  return modal(deepActive()) ?? modal(at) ?? null;
}

export class ForgoToast extends ForgoBase {
  static observedAttributes = ['label'];

  /** Show a message, in the page's <forgo-toast> or in one made for it. */
  static show(said, options = {}) { return ForgoToast._region(options.placement).show(said, options); }
  static ok(said, options) { return ForgoToast.show(said, { ...options, intent: 'success' }); }
  static err(said, options) { return ForgoToast.show(said, { ...options, intent: 'danger' }); }
  /** Close every message. */
  static clear() { for (const r of regions) r.clear(); }

  static _region(placement) {
    const modal = openModal(), page = [...regions].filter(r => !r._within && !flatAncestors(r).some(n => n.localName === 'dialog')).sort((a, b) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1))[0];
    const make = (from, into) => { const el = from ? from.cloneNode(false) : document.createElement('forgo-toast'); el.removeAttribute('id'); if (!from && placement) el.setAttribute('placement', placement); el._within = into === document.body ? null : into; into.append(el); return el; };
    if (!modal) return page ?? make(null, document.body);
    return [...regions].find(r => flatAncestors(r).includes(modal)) ?? make(page, modal);
  }

  constructor() {
    super();
    this.createShadow(styles).innerHTML = '<div class="stack" popover="manual"><div class="live" role="status"></div><div class="live" role="alert"></div></div>';
    this._stack = this.shadowRoot.firstElementChild;
    [this._polite, this._urgent] = this._stack.children;
    this._items = [];
    this._stack.addEventListener('mouseenter', () => this._clocks());
    this._stack.addEventListener('mouseleave', () => this._clocks());
    this._stack.addEventListener('focusin', e => { if (!this._stack.contains(e.relatedTarget)) this._from ??= e.relatedTarget; this._clocks(); });
    this._stack.addEventListener('focusout', e => { if (!this._stack.contains(e.relatedTarget)) { if (e.relatedTarget) this._from = null; setTimeout(() => this._clocks()); } });
    this._key = e => { if (!e.defaultPrevented && matchesShortcut(e, parseShortcut(this.getAttribute('shortcut') ?? 'f8'))) { e.preventDefault(); this.focus(); } };
    this._away = () => this._clocks();
    this._modalClosed = () => this.remove();
    acceptCommands(this, { '--clear': () => this.clear() });
  }

  connectedCallback() {
    regions.add(this);
    this._name();
    this._within?.addEventListener('close', this._modalClosed);
  }

  disconnectedCallback() {
    regions.delete(this);
    this._listen(false);
    this._within?.removeEventListener('close', this._modalClosed);
    const left = this._items;
    this._items = [];
    this._from = null;
    /* made for a modal that's gone: what it still had to say goes on in the page */
    if (this._within && left.length) queueMicrotask(() => { const page = ForgoToast._region(); for (const m of left) { m.region = page; page._add(m); } });
    else for (const m of left) { m.pause(); m._gone = true; m.element.remove(); m._done('closed'); }
  }
  attributeChangedCallback() { this._name(); }

  _name() { this._stack.setAttribute('aria-label', this.getAttribute('label') ?? 'Notifications'); }

  show(said, options = {}) {
    const message = new Message(this, said, options);
    this._add(message);
    return message;
  }

  clear() { for (const m of [...this._items]) m.close(); }

  /** Go to the newest. */
  focus() {
    const last = this._items.at(-1);
    if (!last || !last.element.isConnected) return;
    if (!focusIsWithin(this._stack)) this._from = deepActive();
    last.element.focus({ focusVisible: true });
  }

  _add(message) {
    const first = !this._items.length;
    this._items.push(message);
    const max = parseInt(this.getAttribute('max') ?? 5, 10) || 5;
    while (this._items.length > max) { const old = this._items.find(m => !m.stays && m !== message); if (!old) break; old.close('time'); }
    message.element.style.order = this._count = (this._count ?? 0) + 1;      // newest last, whichever region it's in
    if (first) {
      this._listen(true);
      this._stack.setAttribute('role', 'region');
      if (this._stack.matches(':popover-open')) this._stack.hidePopover();
      this._stack.showPopover();                                             // on top of whatever opened since
      this._ready = new Promise(done => setTimeout(done, 50));               // a live region has to be there before what it says
    }
    this._ready.then(() => { if (!message._gone && message.region === this) { this._place(message); this._clocks(); } });
  }

  _place(message) {
    const to = message.urgent ? this._urgent : this._polite, el = message.element;
    if (el.parentNode === to || (!el.parentNode && !this._items.includes(message))) return;
    const had = focusIsWithin(el);
    to.append(el);
    if (had) el.focus();
  }

  /* one leaves: the focus, if it was there, goes to the next one, else back to where it came from */
  _drop(message) {
    const i = this._items.indexOf(message), el = message.element;
    if (i < 0) return;
    this._items.splice(i, 1);
    if (focusIsWithin(el)) {
      const next = this._items[i] ?? this._items[i - 1], from = this._from;
      if (next) next.element.focus({ focusVisible: true });
      else { this._from = null; (from?.isConnected ? from : neighborTabbable(this))?.focus(); }
    }
    el.inert = true;
    el.classList.add('leaving');
    const moves = el.isConnected && !matchMedia('(prefers-reduced-motion: reduce)').matches ? el.getAnimations() : [];
    Promise.allSettled(moves.map(a => a.finished)).then(() => {
      el.remove();
      if (this._items.length || this._polite.childElementCount || this._urgent.childElementCount) { this._clocks(); return; }
      this._listen(false);
      this._stack.removeAttribute('role');
      if (this._stack.matches(':popover-open')) this._stack.hidePopover();
    });
  }

  _waits() { return document.hidden || this._stack.matches(':hover') || focusIsWithin(this._stack); }
  _clocks() {
    const wait = this._waits();
    for (const m of this._items) if (wait || !m.element.isConnected) m.pause(); else m.run();
  }

  _listen(on) {
    const to = on ? 'addEventListener' : 'removeEventListener';
    window[to]('keydown', this._key);
    document[to]('visibilitychange', this._away);
  }
}

customElements.define('forgo-toast', ForgoToast);
