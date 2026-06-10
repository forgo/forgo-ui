/**
 * <forgo-checkbox> — accessible checkbox with label, description, and indeterminate support.
 *
 * Usage:
 *   <forgo-checkbox label="I agree" name="agree" value="1"></forgo-checkbox>
 *   <forgo-checkbox checked label="Enabled" description="Turn on notifications"></forgo-checkbox>
 *   <forgo-checkbox indeterminate></forgo-checkbox>
 *   <forgo-checkbox label-position="left" label="Left-aligned"></forgo-checkbox>
 *
 * Attributes: checked, indeterminate, disabled, name, value, label, description, label-position, data-id
 * Properties: checked (boolean), indeterminate (boolean), value (string), disabled (boolean)
 * Events: change (bubbles: true)
 */
import { ForgoBase, css, html, esc } from '../base.js';

const styles = css`
  :host {
    display: inline-flex;
    align-items: flex-start;
    gap: var(--forgo-space-2, 8px);
    cursor: pointer;
    user-select: none;
  }
  :host([label-position="left"]) {
    flex-direction: row-reverse;
  }
  :host([disabled]) {
    opacity: 0.5;
    pointer-events: none;
  }

  .control {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 16px;
    height: 16px;
    margin-top: 1px;
    padding: 0;
    border: 1.5px solid var(--forgo-color-fg-3, #71717a);
    border-radius: 3px;
    background: transparent;
    color: #fff;
    cursor: pointer;
    flex-shrink: 0;
    transition: border-color var(--forgo-transition, 150ms ease),
                background var(--forgo-transition, 150ms ease),
                box-shadow var(--forgo-transition, 150ms ease);
    /* Override button defaults */
    min-height: auto;
    font: inherit;
    white-space: normal;
    overflow: visible;
    text-overflow: clip;
  }
  .control:focus-visible {
    box-shadow: var(--forgo-focus-ring, 0 0 0 1px #09090b, 0 0 0 3px #6d9cff);
    border-color: var(--forgo-color-accent, #6d9cff);
    outline: none;
  }
  .control:hover {
    border-color: var(--forgo-color-fg-2, #a1a1aa);
  }

  .check, .dash {
    width: 12px;
    height: 12px;
    display: none;
  }

  :host([checked]) .control {
    background: var(--forgo-color-accent, #6d9cff);
    border-color: var(--forgo-color-accent, #6d9cff);
  }
  :host([checked]) .control:hover {
    background: var(--forgo-color-accent-hover, #5586f0);
    border-color: var(--forgo-color-accent-hover, #5586f0);
  }
  :host([checked]) .check { display: block; }

  :host([indeterminate]) .control {
    background: var(--forgo-color-accent, #6d9cff);
    border-color: var(--forgo-color-accent, #6d9cff);
  }
  :host([indeterminate]) .control:hover {
    background: var(--forgo-color-accent-hover, #5586f0);
    border-color: var(--forgo-color-accent-hover, #5586f0);
  }
  :host([indeterminate]) .dash { display: block; }
  :host([indeterminate]) .check { display: none; }

  .text {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
  .label {
    font-size: var(--forgo-text-sm, 0.8125rem);
    color: var(--forgo-color-fg, #fafafa);
    line-height: 1.2;
  }
  .desc {
    font-size: var(--forgo-text-xs, 0.6875rem);
    color: var(--forgo-color-fg-3, #71717a);
    line-height: 1.4;
  }
`;

export class ForgoCheckbox extends ForgoBase {
  static formAssociated = true;
  static observedAttributes = ['checked', 'indeterminate', 'disabled', 'label', 'description', 'value'];

  constructor() {
    super();
    this._internals = this.attachInternals();
    this.createShadow(styles);
    this._toggle = this._toggle.bind(this);
    this._onKey = this._onKey.bind(this);
  }

  connectedCallback() {
    this._render();
    this._sync();
    this.addEventListener('click', this._toggle);
    this.addEventListener('keydown', this._onKey);
  }

  /* Mirror checked-state into the form value (ElementInternals submits under
     the host's `name`). Disabled or unchecked submits nothing, like native. */
  _sync() {
    const on = this.checked && !this.indeterminate && !this.disabled;
    this._internals.setFormValue(on ? (this.getAttribute('value') || 'on') : null);
  }

  disconnectedCallback() {
    this.removeEventListener('click', this._toggle);
    this.removeEventListener('keydown', this._onKey);
  }

  _render() {
    const label = this.getAttribute('label');
    const desc = this.getAttribute('description');
    const ariaChecked = this.indeterminate ? 'mixed' : this.checked ? 'true' : 'false';

    this.shadowRoot.innerHTML = html`
      <button type="button" class="control" role="checkbox" aria-checked="${ariaChecked}">
        <svg class="check" viewBox="0 0 12 12" fill="none" stroke="currentColor"
             stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M2.5 6l2.5 2.5 4.5-5"/>
        </svg>
        <svg class="dash" viewBox="0 0 12 12" fill="none" stroke="currentColor"
             stroke-width="2" stroke-linecap="round">
          <path d="M2.5 6h7"/>
        </svg>
      </button>
      ${(label || desc) ? html`
        <span class="text">
          ${label ? html`<span class="label">${esc(label)}</span>` : ''}
          ${desc ? html`<span class="desc">${esc(desc)}</span>` : ''}
        </span>
      ` : ''}
    `;
  }

  _toggle(e) {
    if (this.disabled) return;
    if (e && e.target && e.target.closest('a')) return;
    this.checked = !this.checked;
    this.indeterminate = false;
    this.dispatchEvent(new Event('change', { bubbles: true }));
  }

  _onKey(e) {
    if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      this._toggle();
    }
  }

  get checked() { return this.hasAttribute('checked'); }
  set checked(v) { this.toggleAttribute('checked', !!v); this._render(); this._sync(); }

  get indeterminate() { return this.hasAttribute('indeterminate'); }
  set indeterminate(v) { this.toggleAttribute('indeterminate', !!v); this._render(); this._sync(); }

  get disabled() { return this.hasAttribute('disabled'); }
  set disabled(v) {
    this.toggleAttribute('disabled', !!v);
    const btn = this.shadowRoot?.querySelector('.control');
    if (btn) btn.disabled = !!v;
    this._sync();
  }

  get value() { return this.getAttribute('value') || 'on'; }
  set value(v) { this.setAttribute('value', v); this._sync(); }

  attributeChangedCallback() {
    if (this.shadowRoot?.innerHTML) this._render();
    if (this._internals) this._sync();
  }
  focus() { this.shadowRoot?.querySelector('.control')?.focus(); }
}

customElements.define('forgo-checkbox', ForgoCheckbox);
