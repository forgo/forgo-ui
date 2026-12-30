/**
 * Several avatars, overlapping, that end in "+3" when there are more than fit. Pressing that
 * shows the others, with their names.
 *
 *   <forgo-avatar-group max="3" aria-label="On this project">
 *     <forgo-avatar name="Ada Lovelace"></forgo-avatar>
 *     <forgo-avatar name="Grace Hopper"></forgo-avatar> …
 *   </forgo-avatar-group>
 *
 * @tag forgo-avatar-group
 * @attr {number} max - How many to show; the rest become a number.
 * @attr {'xs'|'sm'|'md'|'lg'} [size=md] - The size of those that say no size themselves.
 * @slot - The avatars.
 * @csspart more - The number at the end.
 * @csspart panel - The list of the others.
 */
import { ForgoBase, css, sizeInheritStyles, syncLabel } from '../base.js';
import { DismissController } from '../../shared/dismiss-controller.js';
import { FloatingController } from '../../shared/floating-controller.js';
import { edge, popup } from '../../shared/kinds.js';
import { focusRing, hoverBg, popupShadow } from '../../shared/look.js';
import { popupStyles } from '../../shared/popup.js';
import { TEXT_BOX, panelPad, space } from '../../shared/shape.js';
import { focusIsWithin, onFocusLeave } from '../../shared/trigger.js';

const SIZE = 'var(--forgo-avatar-size, var(--_size-h, 32px))', EDGE = 'var(--forgo-avatar-ring, var(--forgo-bg, light-dark(#ffffff, #09090b)))';
const styles = css`
  :host { display: inline-flex; vertical-align: middle; }
  :host([hidden]) { display: none; }
  .group { display: flex; }
  /* a ring in the page's color keeps them apart */
  .group ::slotted(*), .more { border-radius: var(--forgo-avatar-radius, 50%); box-shadow: 0 0 0 2px ${EDGE}; }
  .group ::slotted(*), .more { margin-inline-start: calc(${SIZE} * -0.14) !important; }
  .more {
    display: grid; place-items: center; box-sizing: border-box; border: 0; margin: 0; font-family: inherit; cursor: pointer; min-width: ${SIZE}; height: ${SIZE}; padding: 0 0.4em; position: relative;
    background: var(--forgo-avatar-group-more-bg, var(--forgo-surface-raised, light-dark(#e7e7ea, #232329))); color: var(--forgo-avatar-group-more-fg, var(--forgo-fg, light-dark(#18181b, #fafafa)));
    font-size: max(12px, ${SIZE} * 0.36); font-weight: var(--forgo-weight-strong, 600); font-variant-numeric: tabular-nums; line-height: 1;
  }
  .more span { text-box: ${TEXT_BOX}; }
  .more:hover, .more[aria-expanded="true"] { background: color-mix(in oklab, ${hoverBg} 88%, var(--forgo-fg, light-dark(#18181b, #fafafa))); }
  .more:focus-visible { ${focusRing()} }
  .panel {
    display: none; max-height: 60vh; max-width: min(320px, 100vw - 16px); overflow-y: auto; padding: ${panelPad(space(8))}; background: ${popup.bg}; backdrop-filter: ${popup.backdrop};
    color: var(--forgo-fg, light-dark(#18181b, #fafafa)); border: 0 solid ${popup.border}; ${edge(popup)} border-radius: var(--forgo-radius-panel, 4px); box-shadow: ${popupShadow};
  }
  .panel.open { display: grid; gap: ${space(8)}; }
  .person { display: flex; align-items: center; gap: ${space(10)}; min-width: 0; font-size: var(--forgo-font-size-sm, max(0.875rem, 14px)); line-height: 1.4; }
  .person > span { min-width: 0; overflow-wrap: anywhere; }
  .person:has(.does) { cursor: pointer; }
  .more[hidden] { display: none; }
`;

export class ForgoAvatarGroup extends ForgoBase {
  static observedAttributes = ['max', 'aria-label'];

  constructor() {
    super();
    /* which ones show is ours to say, without touching them */
    const root = this.createShadow([popupStyles, sizeInheritStyles, styles], { slotAssignment: 'manual' });
    root.innerHTML = '<div class="group" role="group"><slot></slot><button class="more" part="more" type="button" aria-expanded="false" hidden><span aria-hidden="true"></span></button></div><div class="panel" part="panel" role="list" tabindex="-1"></div>';
    [this._group, this._panel] = root.children;
    this._slot = root.querySelector('slot');
    this._more = root.querySelector('.more');
    this._floating = new FloatingController(this._more, this._panel, { topLayer: true, placement: 'bottom', gap: 'var(--forgo-popup-gap, 4px)', onHide: () => this._close() });
    this._dismiss = new DismissController({ isInside: t => root.contains(t) || this.contains(t), onDismiss: () => this._close() });
    this._more.addEventListener('click', () => (this._floating.isOpen ? this._close() : this._open()));
    onFocusLeave(this._panel, () => this._close());
    this._watch = new MutationObserver(() => this._sync());
  }

  connectedCallback() { this._watch.observe(this, { childList: true, subtree: true, attributes: true, attributeFilter: ['name'] }); this._sync(); }
  disconnectedCallback() { this._watch.disconnect(); this._close(); }

  _open() { this._floating.open(); this._dismiss.enable(); this._more.setAttribute('aria-expanded', 'true'); }
  _close() {
    if (!this._floating.isOpen) return;
    this._floating.close();
    this._dismiss.disable();
    this._more.setAttribute('aria-expanded', 'false');
  }
  attributeChangedCallback() { if (this.isConnected) this._sync(); }

  _sync() {
    const all = [...this.children], max = Math.round(Number(this.getAttribute('max'))), shown = max > 0 && all.length > max ? all.slice(0, max) : all, rest = all.slice(shown.length);
    this._slot.assign(...shown);
    /* the first one has nothing to overlap */
    this._group.style.marginInlineStart = shown.length ? `calc(${SIZE} * 0.14)` : '';
    this._more.hidden = !rest.length;
    this._more.firstChild.textContent = `+${rest.length}`;
    const names = rest.map(a => a.getAttribute('name')).filter(Boolean);
    this._more.setAttribute('aria-label', `+${rest.length} more: ${names.join(', ')}`);
    this._panel.setAttribute('aria-label', `${rest.length} more`);
    /* the others are the page's own avatars, each in a row with its name */
    const had = focusIsWithin(this._panel), at = document.activeElement;
    const rows = rest.map(avatar => {
      const row = document.createElement('div'), slot = document.createElement('slot'), name = Object.assign(document.createElement('span'), { textContent: avatar.getAttribute('name') || '' });
      row.className = 'person';
      row.setAttribute('role', 'listitem');
      name.setAttribute('aria-hidden', 'true');           // the avatar says it
      slot.classList.toggle('does', ['href', 'pressable', 'commandfor'].some(a => avatar.hasAttribute(a)));
      name.addEventListener('click', () => avatar.button?.click());
      row.append(slot, name);
      return [row, slot, avatar];
    });
    this._panel.replaceChildren(...rows.map(([row]) => row));
    for (const [, slot, avatar] of rows) slot.assign(avatar);
    if (!rest.length) this._close(); else if (had && at?.isConnected && document.activeElement !== at) at.focus();
    syncLabel(this, null, this._group);
  }
}

customElements.define('forgo-avatar-group', ForgoAvatarGroup);
