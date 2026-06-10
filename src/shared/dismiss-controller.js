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

/** group name -> Set of enabled controllers in that group */
const _groups = new Map();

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
    this._onClick = e => {
      if (!this.opts.isInside(e.target)) this.opts.onDismiss();
    };
    this._onKeydown = e => {
      if (e.key === 'Escape') { e.preventDefault(); this.opts.onDismiss(); }
    };
  }

  enable() {
    if (this._enabled) return;
    this._enabled = true;
    /* Close peers in the same group before this one takes over. */
    const group = this.opts.group;
    if (group) {
      const set = _groups.get(group) || new Set();
      set.forEach(other => { if (other !== this) other.opts.onDismiss(); });
      set.add(this);
      _groups.set(group, set);
    }
    /* Listen on the next frame so the click that opened us isn't caught. */
    document.addEventListener('click', this._onClick);
    if (this.opts.escape !== false) document.addEventListener('keydown', this._onKeydown);
  }

  disable() {
    if (!this._enabled) return;
    this._enabled = false;
    document.removeEventListener('click', this._onClick);
    document.removeEventListener('keydown', this._onKeydown);
    const group = this.opts.group;
    if (group && _groups.has(group)) _groups.get(group).delete(this);
  }

  destroy() { this.disable(); }
}
