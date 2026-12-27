/**
 * Several avatars, overlapping, that end in "+3" when there are more than fit.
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
 */
import { ForgoBase, css, sizeInheritStyles, syncLabel } from '../base.js';
import { TEXT_BOX } from '../../shared/shape.js';

const SIZE = 'var(--forgo-avatar-size, var(--_size-h, 32px))', EDGE = 'var(--forgo-avatar-ring, var(--forgo-bg, light-dark(#ffffff, #09090b)))';
const styles = css`
  :host { display: inline-flex; vertical-align: middle; }
  :host([hidden]) { display: none; }
  .group { display: flex; }
  /* a ring in the page's color keeps them apart */
  ::slotted(*), .more { border-radius: var(--forgo-avatar-radius, 50%); box-shadow: 0 0 0 2px ${EDGE}; }
  ::slotted(*), .more { margin-inline-start: calc(${SIZE} * -0.14) !important; }
  .more {
    display: grid; place-items: center; box-sizing: border-box; min-width: ${SIZE}; height: ${SIZE}; padding: 0 0.4em; position: relative;
    background: var(--forgo-avatar-group-more-bg, var(--forgo-surface-raised, light-dark(#e7e7ea, #232329))); color: var(--forgo-avatar-group-more-fg, var(--forgo-fg, light-dark(#18181b, #fafafa)));
    font-size: max(12px, ${SIZE} * 0.36); font-weight: var(--forgo-weight-strong, 600); font-variant-numeric: tabular-nums; line-height: 1;
  }
  .more span { text-box: ${TEXT_BOX}; }
  .more[hidden] { display: none; }
`;

export class ForgoAvatarGroup extends ForgoBase {
  static observedAttributes = ['max', 'aria-label'];

  constructor() {
    super();
    /* which ones show is ours to say, without touching them */
    this.createShadow([sizeInheritStyles, styles], { slotAssignment: 'manual' }).innerHTML = '<div class="group" role="group"><slot></slot><div class="more" part="more" hidden><span aria-hidden="true"></span><span class="sr"></span></div></div>';
    this._group = this.shadowRoot.firstElementChild;
    this._slot = this.shadowRoot.querySelector('slot');
    this._more = this.shadowRoot.querySelector('.more');
    this._watch = new MutationObserver(() => this._sync());
  }

  connectedCallback() { this._watch.observe(this, { childList: true, subtree: true, attributes: true, attributeFilter: ['name'] }); this._sync(); }
  disconnectedCallback() { this._watch.disconnect(); }
  attributeChangedCallback() { if (this.isConnected) this._sync(); }

  _sync() {
    const all = [...this.children], max = Math.round(Number(this.getAttribute('max'))), shown = max > 0 && all.length > max ? all.slice(0, max) : all, rest = all.slice(shown.length);
    this._slot.assign(...shown);
    /* the first one has nothing to overlap */
    this._group.style.marginInlineStart = shown.length ? `calc(${SIZE} * 0.14)` : '';
    this._more.hidden = !rest.length;
    this._more.firstChild.textContent = `+${rest.length}`;
    this._more.lastChild.textContent = `and ${rest.length} more: ${rest.map(a => a.getAttribute('name')).filter(Boolean).join(', ')}`;
    syncLabel(this, null, this._group);
  }
}

customElements.define('forgo-avatar-group', ForgoAvatarGroup);
