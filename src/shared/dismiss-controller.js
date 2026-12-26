/**
 * DismissController — outside-click + Escape dismissal for an open overlay.
 *
 * Listeners are attached on enable() and removed on disable(), so there is no
 * always-on document listener per component instance. Components call enable()
 * when they open and disable() when they close.
 *
 * An optional `group` makes opening one instance auto-close the others in the
 * same group (e.g. only one menu open at a time), replacing ad-hoc
 * `document.querySelectorAll('forgo-menu')` sweeps.
 *
 * The click that opens it never closes it: an app's own button can call show()
 * from its click handler, though that same click then travels on to the document.
 *
 * A click counts even if what was clicked stops it from travelling (another
 * popup's trigger, an app's own handler): it's noticed on the way down, and
 * acted on once its own handlers have run, so a button that toggles still can.
 *
 * Popups inside popups: Escape goes to the one opened last, and only to it,
 * whether that one listens here or handles the key itself (`escape: false`).
 *
 * belongsTo(element, host): clicks in `element` count as inside the popup of `host`
 * (a side panel that adjusts it, say), so they don't close it.
 *
 * Usage:
 *   this._dismiss = new DismissController({
 *     isInside: t => host.contains(t) || panel.contains(t),
 *     onDismiss: () => this.close(),
 *     group: 'menu',
 *   });
 *   this._dismiss.enable();   // on open
 *   this._dismiss.disable();  // on close
 *   this._dismiss.destroy();
 */

import { commandTarget } from './commands.js';

const _belongs = new WeakMap();
export function belongsTo(element, host) { _belongs.set(element, host); }

/** group name -> Set of enabled controllers in that group */
const _groups = new Map();
/** open controllers, the latest last — and who was on top when the key went down */
const _stack = [];
let _top = null;
const _noteTop = e => { if (e.key === 'Escape') _top = _stack.at(-1); };

export class DismissController {
  /**
   * @param {{
   *   isInside: (target:EventTarget) => boolean,
   *   onDismiss: () => void,
   *   escape?: boolean,   // default true
   *   group?: string,
   * }} opts
   */
  constructor(opts) {
    this.opts = opts || {};
    this._enabled = false;
    const judge = (at, target) => {
      if (!this._enabled || at <= this._since) return;   // it began before this opened: the click that did it
      if (!inside(target)) this.opts.onDismiss();
    };
    const inside = target => {
      for (let n = target; n; n = n.parentNode) {
        const host = _belongs.get(n) ?? commandTarget(n);         // a button for this popup is part of it
        if (host && this.opts.isInside(host)) return true;
      }
      return this.opts.isInside(target);
    };
    this._onClick = e => { this._arrived = e; judge(e.timeStamp, e.target); };
    this._onClickDown = e => {
      const { timeStamp, target } = e, was = inside(target);       // before a handler moves things about
      setTimeout(() => { if (!was && this._arrived !== e) judge(timeStamp, target); });
    };
    this._onKeydown = e => {
      if (e.key !== 'Escape' || _top !== this || e.defaultPrevented) return;
      e.preventDefault();
      this.opts.onDismiss();
    };
  }

  enable() {
    if (this._enabled) return;
    this._enabled = true;
    this._since = performance.now();
    /* Close peers in the same group before this one takes over. */
    const group = this.opts.group;
    if (group) {
      const set = _groups.get(group) || new Set();
      set.forEach(other => { if (other !== this) other.opts.onDismiss(); });
      set.add(this);
      _groups.set(group, set);
    }
    if (!_stack.length) document.addEventListener('keydown', _noteTop, true);
    _stack.push(this);
    document.addEventListener('click', this._onClick);
    document.addEventListener('click', this._onClickDown, true);
    if (this.opts.escape !== false) document.addEventListener('keydown', this._onKeydown);
  }

  disable() {
    if (!this._enabled) return;
    this._enabled = false;
    _stack.splice(_stack.indexOf(this), 1);
    if (!_stack.length) document.removeEventListener('keydown', _noteTop, true);
    document.removeEventListener('click', this._onClick);
    document.removeEventListener('click', this._onClickDown, true);
    this._arrived = null;
    document.removeEventListener('keydown', this._onKeydown);
    const group = this.opts.group;
    if (group && _groups.has(group)) _groups.get(group).delete(this);
  }

  destroy() { this.disable(); }
}
