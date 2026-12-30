/**
 * Pills — what's chosen, inside the field that holds it (multiselect, tags, creatable): drawn,
 * taken away with a mouse or the keyboard, and all in one line if asked.
 *
 *   pillStyles              adopt it, after comboTriggerStyles
 *   new Pills({
 *     host, area,           the field; the element its pills stand in
 *     before,               the node in `area` they come before
 *     home(),               focus the field itself
 *     remove(value),        take one away, as the user
 *     live,                 a live region to say what went (leave out if the field says it)
 *   })
 *     .render(options)      [{ value, label, intent, color }]
 *     .renderPill           (option, { remove }) → Node | string | null: what's in it, before its ×
 *     .enter(e)             a key pressed in the field: goes into the pills if it's the arrow toward
 *                           them, and says whether it did
 *     .start() / .stop()    watch the width, for one-line (connect, disconnect)
 *
 * The field is one Tab stop. From it the arrow key goes to the last pill; arrows, Home and End move;
 * Delete takes a pill away and goes on to the next, Backspace to the one before; Escape or typing
 * goes back to the field. The × is what has the focus: a button, named "Remove Rye".
 *
 * With `one-line` on the host, pills that don't fit wait behind a "+3", which shows them until
 * focus leaves.
 */
import { css } from '../base.js';
import { renderIcon } from '../icon/registry.js';
import { announce } from '../../shared/announce.js';
import { setContent } from '../../shared/content.js';
import { isRtl } from '../../shared/dir.js';
import { field, pill } from '../../shared/kinds.js';
import { focusInside, INTENTS, madeFrom, rest, soft, text } from '../../shared/look.js';
import { fieldLine, space, trim } from '../../shared/shape.js';

const H = 'var(--_combo-h, var(--_size-h, 32px))';
const made = madeFrom('var(--_pill-color)');
export const pillStyles = css`
  .forgo-combo-pills {
    display: flex; flex-wrap: wrap; gap: ${space(3)}; flex: 1; min-width: 0;
    align-items: baseline; padding: 2px 0;
  }
  .forgo-combo-pills > .forgo-combo-placeholder { line-height: 1.4; }      /* or the line is higher than a small control */
  .forgo-combo-pills::before {
    ${fieldLine('calc(var(--_combo-h, var(--_size-h, 32px)) - 8px)')} height: auto; margin-inline-end: calc(-1 * ${space(3)});
    font-size: var(--_combo-text, var(--_size-text, 0.875rem));
  }
  .forgo-combo-pill, .forgo-combo-more {
    /* by its box, not its baseline: the room above and below is what's seen */
    align-self: center; display: inline-flex; align-items: center; flex: none; box-sizing: border-box; max-width: min(200px, 100%);
    height: calc(${H} - 10px); padding: 0; padding-inline-start: ${space(6)};
    background: var(--_pill-bg, var(--_combo-pill-bg, ${pill.bg})); color: var(--_pill-fg, var(--_combo-pill-fg, ${pill.fg}));
    border: ${pill.borderWidth} solid ${pill.border}; border-radius: ${pill.radius};
    font-family: inherit; font-size: var(--_combo-text, var(--_size-text, 0.875rem));      /* what's chosen is the field's value, so it's as large */
    font-weight: ${pill.weight}; line-height: 1; white-space: nowrap;
  }
  .forgo-combo-pill[hidden], .forgo-combo-more[hidden] { display: none; }
  .forgo-combo-pill:not(:has(.forgo-combo-pill-x)) { padding-inline-end: ${space(6)}; }
  ${INTENTS.map(name => `.forgo-combo-pill[data-intent="${name}"] { --_pill-bg: ${soft(name)}; --_pill-fg: ${text(name)}; }`).join('\n  ')}
  .forgo-combo-pill[data-own] { --_pill-bg: ${made.soft}; --_pill-fg: ${made.text}; }
  .forgo-combo-pill-text { ${trim()} line-height: 1.4; min-width: 0; overflow: clip; text-overflow: ellipsis; }
  .forgo-combo-pill-text.own { display: inline-flex; align-items: center; gap: ${space(4)}; padding-block: 0; text-box: normal; }
  /* as high as the pill and wider than it looks, so it's easy to hit */
  .forgo-combo-pill-x {
    align-self: stretch; flex: none; display: grid; place-items: center; width: calc(1em + ${space(6)}); min-width: 18px; margin: 0; padding: 0; border: 0;
    border-radius: inherit; background: none; color: inherit; font-size: inherit; cursor: pointer; opacity: 0.65;
  }
  .forgo-combo-pill-x svg { width: 0.85em; height: 0.85em; stroke-width: 2.75; }
  .forgo-combo-pill-x:is(:hover, :focus-visible) { opacity: 1; }
  .forgo-combo-pill-x:hover { background: color-mix(in srgb, currentColor 14%, transparent); }
  .forgo-combo-pill-x:focus-visible { outline: none; }
  .forgo-combo-pill:has(.forgo-combo-pill-x:focus-visible), .forgo-combo-more:focus-visible { ${focusInside({ color: 'currentColor' })} }
  .forgo-combo-more { padding-inline: ${space(6)}; cursor: pointer; background: none; color: var(--forgo-fg-2, light-dark(#52525b, #a1a1aa)); font-variant-numeric: tabular-nums; }
  .forgo-combo-more:hover { color: var(--forgo-fg, light-dark(#18181b, #fafafa)); }
  :host([one-line]) .forgo-combo-pills:not(.all) { flex-wrap: nowrap; overflow: clip; }
  .forgo-combo-tag-input {
    border: none; outline: none; background: transparent;
    color: var(--_combo-fg, var(--forgo-fg, light-dark(#18181b, #fafafa)));
    font-family: var(--forgo-font-sans, "Inter", system-ui, -apple-system, sans-serif);
    font-size: var(--_combo-text, var(--_size-text, 0.875rem));
    min-width: 40px; flex: 1; padding: 0; height: max(1.35em, var(--_combo-h, var(--_size-h, 32px)) - 8px); width: 0; margin-block: -3px;
  }
  /* what's typed isn't one of the pills: twice as far from the last as they are from each other */
  :is(.forgo-combo-pill, .forgo-combo-more):not([hidden]) ~ .forgo-combo-tag-input { margin-inline-start: ${space(3)}; }
  .forgo-combo-tag-input::placeholder { color: var(--_combo-placeholder, var(--forgo-fg-muted, light-dark(#66666f, #8a8a94))); }
  .forgo-creatable-ghost {
    background: transparent; opacity: 0.7;
    border: 1px dashed ${rest('accent')};
    color: ${text('accent')};
  }
  .forgo-creatable-ghost.invalid {
    border-color: ${rest('danger')};
    color: ${text('danger')};
    text-decoration: line-through;
  }
`;

const make = (tag, className, props) => Object.assign(document.createElement(tag), { className, ...props });

export class Pills {
  constructor(opts) {
    Object.assign(this, opts);
    this.renderPill = null;
    this._more = make('button', 'forgo-combo-more', { type: 'button', tabIndex: -1, hidden: true });
    this._more.setAttribute('part', 'pill-more');
    this._more.onclick = e => { e.stopPropagation(); this._showAll(); };
    this.area.insertBefore(this._more, this.before);
    this.area.addEventListener('keydown', e => this._onKey(e));
    /* a moment later: focus passes through nowhere when what had it goes, and stays when the window loses it */
    this.host.addEventListener('focusout', () => {
      if (this._all) requestAnimationFrame(() => { if (this._all && !this.host.matches(':focus-within')) { this._all = false; this.fit(); } });
    });
    this._ro = new ResizeObserver(() => this.fit());
  }

  start() { this._ro.observe(this.area); }
  stop() { this._ro.disconnect(); }

  get _pills() { return [...this.area.querySelectorAll(':scope > .forgo-combo-pill:not(.forgo-creatable-ghost)')]; }
  /* what the arrows stop at, in order */
  get _stops() { return [...this._pills.filter(p => !p.hidden).map(p => p.querySelector('.forgo-combo-pill-x')), ...(this._more.hidden ? [] : [this._more])]; }

  render(options) {
    this._pills.forEach(p => p.remove());
    this._labels = new Map(options.map(o => [o.value, o.label]));
    for (const option of options) this.area.insertBefore(this._make(option), this._more);
    this.fit();
  }

  _make(option) {
    const { value, label, intent, color } = option, take = () => this.remove(value);
    const el = make('span', 'forgo-combo-pill'), words = make('span', 'forgo-combo-pill-text', { textContent: label });
    el.dataset.value = value;
    el.setAttribute('part', 'pill');
    if (color && CSS.supports('color', color)) { el.dataset.own = ''; el.style.setProperty('--_pill-color', color); } else if (intent) el.dataset.intent = intent;
    if (this.renderPill && setContent(words, this.renderPill(option, { remove: take }))) words.classList.toggle('own', !!words.firstElementChild);
    const x = make('button', 'forgo-combo-pill-x', { type: 'button', tabIndex: -1 });
    x.innerHTML = renderIcon('x'); // tenet-ok: registry SVG
    x.setAttribute('aria-label', `Remove ${label}`);
    x.setAttribute('part', 'pill-remove');
    x.onclick = e => { e.stopPropagation(); take(); this._say(label); };
    el.append(words, x);
    return el;
  }

  _say(label) {
    if (!this.live) return;
    const left = this._pills.length;
    announce(this.live, `${label} removed. ${left ? `${left} left.` : 'None left.'}`);
  }

  /* one line: as many as fit, and how many don't */
  fit() {
    const pills = this._pills, one = this.host.hasAttribute('one-line') && !this._all;
    this.area.classList.toggle('all', !one);
    for (const p of pills) p.hidden = false;
    this._more.hidden = true;
    if (!one || !pills.length || !this.area.clientWidth) return;
    const gap = parseFloat(getComputedStyle(this.area).columnGap) || 0, field = this.area.querySelector(':scope > input');
    const room = this.area.clientWidth - (field ? parseFloat(getComputedStyle(field).minWidth) + gap * 2 : 0);
    const widths = pills.map(p => p.getBoundingClientRect().width + gap), total = widths.reduce((a, b) => a + b, 0);
    if (total - gap <= room + 0.5) return;
    this._more.hidden = false;
    this._more.textContent = `+${pills.length}`;
    let used = this._more.getBoundingClientRect().width, n = 0;
    while (n < pills.length && used + widths[n] <= room + 0.5) used += widths[n++];
    pills.slice(n).forEach(p => { p.hidden = true; });
    this._more.textContent = n ? `+${pills.length - n}` : `${pills.length}`;
    this._more.setAttribute('aria-label', `Show ${pills.length - n} more`);
  }

  _showAll() {
    const first = this._pills.findIndex(p => p.hidden);
    this._all = true;
    this.fit();
    this._stops[Math.max(0, first)]?.focus();
  }

  enter(e) {
    if (e.key !== (isRtl(this.host) ? 'ArrowRight' : 'ArrowLeft') || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return false;
    const last = this._stops.at(-1);
    if (!last) return false;
    e.preventDefault();
    last.focus();
    return true;
  }

  _onKey(e) {
    const stops = this._stops, i = stops.indexOf(e.target.closest('button'));
    if (i < 0) return;
    const rtl = isRtl(this.host), done = () => { e.preventDefault(); e.stopPropagation(); };
    if (e.key === 'Enter' || e.key === ' ') { e.stopPropagation(); return; }      // the button's own press
    if (e.key === (rtl ? 'ArrowRight' : 'ArrowLeft')) { done(); stops[Math.max(0, i - 1)].focus(); return; }
    if (e.key === (rtl ? 'ArrowLeft' : 'ArrowRight')) { done(); if (stops[i + 1]) stops[i + 1].focus(); else this.home(); return; }
    if (e.key === 'Home') { done(); stops[0].focus(); return; }
    if (e.key === 'End') { done(); stops.at(-1).focus(); return; }
    if (e.key === 'Escape') { done(); this.home(); return; }
    if (e.key === 'Delete' || e.key === 'Backspace') {
      done();
      const value = e.target.closest('.forgo-combo-pill')?.dataset.value;
      if (value === undefined) return;
      const before = this._pills.length, label = this._labels.get(value);
      this.remove(value);
      if (this._pills.length === before) return;
      this._say(label);
      const left = this._stops, next = left[e.key === 'Delete' ? Math.min(i, left.length - 1) : Math.max(0, i - 1)];
      if (next) next.focus(); else this.home();
      return;
    }
    /* Tab leaves the field, from the field; anything typed belongs to it too */
    if (!['Shift', 'Control', 'Alt', 'Meta'].includes(e.key) && !(e.ctrlKey || e.metaKey)) this.home();
  }
}
