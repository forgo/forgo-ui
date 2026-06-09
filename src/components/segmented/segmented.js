/**
 * <forgo-segmented> — segmented button control (radio group).
 *
 * Usage:
 *   <forgo-segmented values="Public,Confidential" value="Public"></forgo-segmented>
 *   <forgo-segmented>
 *     <option value="a">Alpha</option>
 *     <option value="b">Beta</option>
 *   </forgo-segmented>
 *
 * Attributes: values (comma-separated), value
 * Properties: value (string)
 * Events: change (bubbles: true)
 */
import { ForgoBase, css, esc } from '../base.js';

const styles = css`
  :host {
    display: inline-flex;
  }
  .wrap {
    display: inline-flex;
    background: var(--forgo-color-bg-3, #232329);
    border-radius: var(--forgo-radius-sm, 4px);
    padding: 2px;
    gap: 1px;
  }
  button {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    padding: 0 var(--forgo-space-2, 8px);
    min-height: var(--forgo-control-h-sm, 24px);
    border: none;
    border-radius: calc(var(--forgo-radius-sm, 4px) - 1px);
    background: transparent;
    color: var(--forgo-color-fg-3, #71717a);
    font-family: inherit;
    font-size: var(--forgo-text-xs, 0.6875rem);
    font-weight: 600;
    letter-spacing: 0.04em;
    cursor: pointer;
    transition: color var(--forgo-transition, 150ms ease), background var(--forgo-transition, 150ms ease);
    line-height: 1;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    min-height: auto;
  }
  button:hover {
    color: var(--forgo-color-fg-2, #a1a1aa);
  }
  button.active {
    background: var(--forgo-color-bg-1, #111113);
    color: var(--forgo-color-fg, #fafafa);
    box-shadow: 0 1px 2px rgba(0, 0, 0, 0.2);
  }
  button:focus-visible {
    box-shadow: var(--forgo-focus-ring, 0 0 0 1px #09090b, 0 0 0 3px #6d9cff);
    outline: none;
  }
`;

export class ForgoSegmented extends ForgoBase {
  constructor() {
    super();
    this.createShadow(styles);
    this._options = [];
    this._buttons = [];
    this._value = '';
  }

  connectedCallback() {
    /* Parse options from <option> children or values attribute */
    const optEls = this.querySelectorAll('option');
    optEls.forEach(o => this._options.push({ value: o.value, label: o.textContent }));
    if (!this._options.length && this.getAttribute('values')) {
      this.getAttribute('values').split(',').forEach(v => {
        v = v.trim();
        this._options.push({ value: v, label: v });
      });
    }

    this._value = this.getAttribute('value') || (this._options[0]?.value) || '';
    this._render();
  }

  _render() {
    const wrap = document.createElement('div');
    wrap.className = 'wrap';
    wrap.setAttribute('role', 'radiogroup');

    this._buttons = [];
    this._options.forEach(opt => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = opt.value === this._value ? 'active' : '';
      btn.setAttribute('role', 'radio');
      btn.setAttribute('aria-checked', String(opt.value === this._value));
      btn.textContent = opt.label;
      btn.addEventListener('click', () => {
        if (opt.value === this._value) return;
        this._value = opt.value;
        this._sync();
        this.dispatchEvent(new Event('change', { bubbles: true }));
      });
      wrap.appendChild(btn);
      this._buttons.push({ el: btn, value: opt.value });
    });

    this.shadowRoot.innerHTML = '';
    this.shadowRoot.appendChild(wrap);
  }

  _sync() {
    this._buttons.forEach(b => {
      const active = b.value === this._value;
      b.el.classList.toggle('active', active);
      b.el.setAttribute('aria-checked', String(active));
    });
  }

  get value() { return this._value; }
  set value(v) { this._value = v; this._sync(); }
}

customElements.define('forgo-segmented', ForgoSegmented);
